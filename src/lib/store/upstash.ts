import type { MenuOverrides } from "../menu";
import type { OrderingOverride } from "../opening";
import type { Order } from "../orders";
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
      // HGETALL returns a flat [field, value, field, value, ...] array over REST.
      const flat = (await db.one(["HGETALL", OVERRIDES_KEY])) as string[];
      const out: MenuOverrides = {};
      for (let i = 0; i + 1 < flat.length; i += 2) {
        try {
          out[flat[i]] = JSON.parse(flat[i + 1]);
        } catch {
          /* skip a corrupted entry rather than break the whole menu */
        }
      }
      return out;
    },
    async setMenuOverride(itemId, override) {
      await db.one(
        override
          ? ["HSET", OVERRIDES_KEY, itemId, JSON.stringify(override)]
          : ["HDEL", OVERRIDES_KEY, itemId],
      );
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
