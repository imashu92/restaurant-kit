import type { MenuOverrides, MenuSetup } from "../menu";
import type { OrderingOverride } from "../opening";
import type { Order } from "../orders";
import type { Photo } from "../photo";
import type { Store } from "./types";

/**
 * Minimal Upstash Redis REST client (what Vercel's "Upstash Redis" / legacy "KV" integration provides).
 * Uses fetch directly so there is no extra dependency.
 */
type Cmd = (string | number)[];

function makeClient(url: string, token: string) {
  async function pipeline(cmds: Cmd[]): Promise<unknown[]> {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(cmds),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash request failed: ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    return out.map((r) => {
      if (r.error) throw new Error(`Upstash error: ${r.error}`);
      return r.result;
    });
  }
  return { pipeline, one: async (cmd: Cmd) => (await pipeline([cmd]))[0] };
}

const ORDER_KEY = (id: string) => `order:${id}`;
const INDEX_KEY = "orders:index"; // sorted set, score = createdAt millis
const UPCOMING_KEY = "orders:upcoming"; // sorted set, score = scheduledFor millis
const SEQ_KEY = "orders:seq";
const SOLD_OUT_KEY = "menu:soldout";
const ORDERING_KEY = "ordering:override";
const OVERRIDES_KEY = "menu:overrides"; // hash: itemId -> JSON override
const SETUP_KEY = "menu:setup"; // hash: "categories", "order" or "list:<id>" -> JSON
const LIST_FIELD = "list:";
const PHOTO_KEY = (id: string) => `menu:photo:${id}`;

export function createUpstashStore(url: string, token: string): Store {
  const db = makeClient(url, token);
  /** Runs a command that returns order ids, then loads those orders in the same sequence. */
  async function load(idsCommand: Cmd): Promise<Order[]> {
    const ids = (await db.one(idsCommand)) as string[];
    if (!ids.length) return [];
    const raws = (await db.one(["MGET", ...ids.map(ORDER_KEY)])) as (
      string | null
    )[];
    return raws
      .filter((r): r is string => !!r)
      .map((r) => JSON.parse(r) as Order);
  }
  /** A hash whose values are JSON. HGETALL returns a flat [field, value, field, value, ...] array over REST. */
  async function jsonHash(key: string): Promise<[string, unknown][]> {
    const flat = (await db.one(["HGETALL", key])) as string[];
    const out: [string, unknown][] = [];
    for (let i = 0; i + 1 < flat.length; i += 2) {
      try {
        out.push([flat[i], JSON.parse(flat[i + 1])]);
      } catch {
        /* skip a corrupted entry rather than break the whole menu */
      }
    }
    return out;
  }
  return {
    kind: "upstash",
    push: null,
    async nextOrderNumber() {
      // Start numbering at 101 so order numbers look like real tickets.
      const n = Number(await db.one(["INCR", SEQ_KEY]));
      return n + 100;
    },
    async saveOrder(order) {
      await db.pipeline([
        ["SET", ORDER_KEY(order.id), JSON.stringify(order)],
        ["ZADD", INDEX_KEY, Date.parse(order.createdAt), order.id],
        ...(order.scheduledFor
          ? [
              [
                "ZADD",
                UPCOMING_KEY,
                Date.parse(order.scheduledFor),
                order.id,
              ] as Cmd,
            ]
          : []),
      ]);
    },
    async getOrder(id) {
      const raw = (await db.one(["GET", ORDER_KEY(id)])) as string | null;
      return raw ? (JSON.parse(raw) as Order) : null;
    },
    listOrders: (limit) => load(["ZREVRANGE", INDEX_KEY, 0, limit - 1]),
    listUpcoming: (since, limit) =>
      load([
        "ZRANGEBYSCORE",
        UPCOMING_KEY,
        since.getTime(),
        "+inf",
        "LIMIT",
        0,
        limit,
      ]),
    async getSoldOut() {
      return new Set((await db.one(["SMEMBERS", SOLD_OUT_KEY])) as string[]);
    },
    async setSoldOut(itemId, soldOut) {
      await db.one([soldOut ? "SADD" : "SREM", SOLD_OUT_KEY, itemId]);
    },
    async getMenuOverrides() {
      return Object.fromEntries(await jsonHash(OVERRIDES_KEY)) as MenuOverrides;
    },
    async setMenuOverride(itemId, override) {
      await db.one(
        override
          ? ["HSET", OVERRIDES_KEY, itemId, JSON.stringify(override)]
          : ["HDEL", OVERRIDES_KEY, itemId],
      );
    },
    async getMenuSetup() {
      const setup: MenuSetup = { lists: {} };
      for (const [field, value] of await jsonHash(SETUP_KEY))
        if (field.startsWith(LIST_FIELD))
          setup.lists[field.slice(LIST_FIELD.length)] =
            value as MenuSetup["lists"][string];
        else Object.assign(setup, { [field]: value });
      return setup;
    },
    async saveMenuSetup(part) {
      const fields = Object.entries(part);
      await db.one([
        "HSET",
        SETUP_KEY,
        ...fields.flatMap(([k, v]) => [k, JSON.stringify(v)]),
      ]);
    },
    async saveChoiceList(id, list) {
      await db.one(["HSET", SETUP_KEY, LIST_FIELD + id, JSON.stringify(list)]);
    },
    async getPhoto(id) {
      const raw = (await db.one(["GET", PHOTO_KEY(id)])) as string | null;
      if (!raw) return null;
      const [type, data] = raw.split(",");
      return {
        type: type as Photo["type"],
        data: Buffer.from(data, "base64"),
      };
    },
    async savePhoto(id, { type, data }) {
      const text = `${type},${Buffer.from(data).toString("base64")}`;
      await db.one(["SET", PHOTO_KEY(id), text]);
    },
    async deletePhoto(id) {
      await db.one(["DEL", PHOTO_KEY(id)]);
    },
    async getOrderingOverride() {
      const raw = (await db.one(["GET", ORDERING_KEY])) as string | null;
      return raw ? (JSON.parse(raw) as OrderingOverride) : null;
    },
    async setOrderingOverride(override) {
      await db.one(
        override
          ? ["SET", ORDERING_KEY, JSON.stringify(override)]
          : ["DEL", ORDERING_KEY],
      );
    },
  };
}
