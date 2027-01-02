import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Order } from "../orders";
import { memoryStore } from "./memory";
import { createUpstashStore } from "./upstash";

const mk = (id: string, createdAt: string): Order => ({
  id,
  number: 1,
  status: "placed",
  type: "takeaway",
  customer: { name: "A", phone: "9876543210" },
  lines: [],
  subtotal: 0,
  tax: 0,
  total: 0,
  payment: { method: "pay_at_counter", status: "pending" },
  createdAt,
  updatedAt: createdAt,
});

describe("memoryStore", () => {
  it("issues increasing order numbers", async () => {
    const a = await memoryStore.nextOrderNumber();
    expect(await memoryStore.nextOrderNumber()).toBe(a + 1);
  });
  it("lists newest first and returns copies", async () => {
    await memoryStore.saveOrder(mk("old", "2026-01-01T00:00:00Z"));
    await memoryStore.saveOrder(mk("new", "2026-01-02T00:00:00Z"));
    const list = await memoryStore.listOrders(10);
    expect(list.map((o) => o.id).slice(0, 2)).toEqual(["new", "old"]);
    list[0].status = "cancelled";
    expect((await memoryStore.getOrder("new"))!.status).toBe("placed");
  });
  it("tracks sold-out items", async () => {
    await memoryStore.setSoldOut("x", true);
    expect((await memoryStore.getSoldOut()).has("x")).toBe(true);
    await memoryStore.setSoldOut("x", false);
    expect((await memoryStore.getSoldOut()).has("x")).toBe(false);
  });
  it("remembers and forgets a pause", async () => {
    expect(await memoryStore.getOrderingOverride()).toBeNull();
    const pause = { open: false, until: "2027-01-01T10:00:00.000Z" };
    await memoryStore.setOrderingOverride(pause);
    expect(await memoryStore.getOrderingOverride()).toEqual(pause);
    await memoryStore.setOrderingOverride(null);
    expect(await memoryStore.getOrderingOverride()).toBeNull();
  });
  it("stores and clears menu overrides", async () => {
    await memoryStore.setMenuOverride("butter-naan", { price: 60 });
    expect((await memoryStore.getMenuOverrides())["butter-naan"]).toEqual({
      price: 60,
    });
    await memoryStore.setMenuOverride("butter-naan", null);
    expect(
      (await memoryStore.getMenuOverrides())["butter-naan"],
    ).toBeUndefined();
  });
});

/** Just enough Redis to test our commands against: hashes and plain values. */
function fakeRedis() {
  const values = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const hash = (key: string) => {
    if (!hashes.has(key)) hashes.set(key, new Map());
    return hashes.get(key)!;
  };
  const run = ([cmd, key, ...args]: string[]) => {
    switch (cmd) {
      case "GET":
        return values.get(key) ?? null;
      case "SET":
        return values.set(key, args[0]) && "OK";
      case "DEL":
        return Number(values.delete(key));
      case "HSET":
        for (let i = 0; i < args.length; i += 2)
          hash(key).set(args[i], args[i + 1]);
        return 1;
      case "HDEL":
        return Number(hash(key).delete(args[0]));
      case "HGETALL":
        return [...hash(key)].flat();
      default:
        throw new Error(`Not in the fake: ${cmd}`);
    }
  };
  return async (_url: string, init: RequestInit) =>
    Response.json(
      (JSON.parse(String(init.body)) as string[][]).map((c) => ({
        result: run(c),
      })),
    );
}

// Firestore runs the same checks in the sites, which have its emulator.
describe.each([
  ["memory", () => memoryStore],
  ["upstash", () => createUpstashStore("https://redis.example", "token")],
])("menu in %s", (_, create) => {
  beforeAll(() => void vi.stubGlobal("fetch", fakeRedis()));
  afterAll(() => void vi.unstubAllGlobals());

  it("keeps categories, order and lists apart", async () => {
    const store = create();
    expect(await store.getMenuSetup()).toEqual({ lists: {} });
    const categories = [{ id: "a", name: "A", blurb: "" }];
    await store.saveMenuSetup({ categories });
    await store.saveMenuSetup({ order: ["x", "y"] });
    await store.saveMenuSetup({ order: ["y"] });
    const list = { id: "l", name: "L", min: 0, max: 1, options: [] };
    await store.saveChoiceList("l", list);
    await store.saveChoiceList("gone", { removed: true });
    expect(await store.getMenuSetup()).toEqual({
      categories,
      order: ["y"],
      lists: { l: list, gone: { removed: true } },
    });
  });
  it("stores a whole dish and forgets it again", async () => {
    const store = create();
    const dish = { price: 60, sizes: null, choices: ["l"], hidden: true };
    await store.setMenuOverride("naan", dish);
    expect((await store.getMenuOverrides()).naan).toEqual(dish);
    await store.setMenuOverride("naan", null);
    expect((await store.getMenuOverrides()).naan).toBeUndefined();
  });
  it("gives a photo back byte for byte, until it is deleted", async () => {
    const store = create();
    const data = Uint8Array.from({ length: 256 }, (_, i) => i);
    await store.savePhoto("p", { type: "image/webp", data });
    const photo = await store.getPhoto("p");
    expect(photo?.type).toBe("image/webp");
    expect(new Uint8Array(photo!.data)).toEqual(data);
    await store.deletePhoto("p");
    expect(await store.getPhoto("p")).toBeNull();
  });
});
