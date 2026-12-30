import { describe, expect, it } from "vitest";
import { fromDocs, toPrivateDoc, toPublicDoc } from "./firebase/convert";
import { customerCopy, staffCopy } from "./notifications";
import { orderPlace } from "./order-copy";
import type { Order } from "./orders";
import { toPublicOrder } from "./public-order";
import { boardOrders } from "./store/board";
import { memoryStore } from "./store/memory";
import { whatsappOrderText } from "./whatsapp";

const order: Order = {
  id: "abc123",
  number: 101,
  status: "placed",
  type: "delivery",
  customer: {
    name: "Asha",
    phone: "9876543210",
    address: "12 Lanka Road, Sampletown",
  },
  scheduledFor: "2027-01-02T14:00:00.000Z",
  bulk: true,
  lines: [],
  subtotal: 100,
  tax: 5,
  total: 105,
  payment: { method: "pay_on_delivery", status: "pending" },
  history: [{ kind: "placed", at: "2026-12-30T10:00:00.000Z" }],
  createdAt: "2026-12-30T10:00:00.000Z",
  updatedAt: "2026-12-30T10:00:00.000Z",
};

describe("delivery orders", () => {
  it("never shows the address or phone to customers", () => {
    for (const seen of [toPublicOrder(order), toPublicDoc(order)]) {
      expect(JSON.stringify(seen)).not.toContain("Lanka");
      expect(JSON.stringify(seen)).not.toContain("9876543210");
    }
  });
  it("gives staff the full order back from the two documents", () => {
    expect(fromDocs(toPublicDoc(order), toPrivateDoc(order))).toEqual(order);
  });
  it("uses delivery wording", () => {
    expect(orderPlace(order)).toMatch(/^Delivery · Sat, 2 Jan/);
    expect(staffCopy(order, "placed").title).toBe("New bulk order #101");
    expect(customerCopy(order, "ready").title).toContain("on its way");
  });
  it("puts the address and time in the WhatsApp message", () => {
    const text = whatsappOrderText("Sample", {
      lines: [],
      subtotal: 100,
      tax: 5,
      total: 105,
      type: "delivery",
      address: "12 Lanka Road",
      scheduledFor: order.scheduledFor,
    });
    expect(text).toContain("Address: 12 Lanka Road");
    expect(text).toMatch(/For: Sat, 2 Jan/);
  });
});

describe("staff board", () => {
  it("keeps orders booked ahead even when many newer ones arrived", async () => {
    await memoryStore.saveOrder(order);
    for (let i = 0; i < 3; i++)
      await memoryStore.saveOrder({
        ...order,
        id: `newer-${i}`,
        scheduledFor: undefined,
        createdAt: `2026-12-31T10:0${i}:00.000Z`,
      });
    const now = Date.parse("2027-01-01T00:00:00Z");
    const ids = async (advance: boolean, at = now) =>
      (await boardOrders(memoryStore, { limit: 2, advance, now: at })).map(
        (o) => o.id,
      );
    expect(await ids(false)).not.toContain("abc123");
    expect(await ids(true)).toContain("abc123");
    // Gone once its day has passed.
    expect(await ids(true, Date.parse("2027-01-05T00:00:00Z"))).not.toContain(
      "abc123",
    );
  });
});
