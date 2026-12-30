import { describe, expect, it } from "vitest";
import type { Order } from "../orders";
import { memoryStore } from "./memory";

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
