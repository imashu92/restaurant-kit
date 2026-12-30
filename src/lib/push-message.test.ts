import { describe, expect, it } from "vitest";
import type { PublicOrder } from "./public-order";
import { customerPush, staffNewOrderPush } from "./push-message";

const order: PublicOrder = {
  id: "abc123xyz",
  number: 101,
  status: "ready",
  type: "dine_in",
  table: "5",
  customer: { name: "Asha" },
  lines: [],
  subtotal: 100,
  tax: 5,
  total: 105,
  payment: { method: "pay_at_counter", status: "pending" },
  createdAt: "2026-12-13T10:00:00.000Z",
  updatedAt: "2026-12-13T10:00:00.000Z",
};

describe("push messages", () => {
  it("notifies customers at milestones with a link to their order", () => {
    const m = customerPush(order, "ready")!;
    expect(m.title).toBe("Order #101 is ready");
    expect(m.body).toContain("table");
    expect(m.url).toBe("/order/abc123xyz");
    expect(customerPush(order, "accepted")).not.toBeNull();
    expect(customerPush(order, "cancelled")).not.toBeNull();
  });
  it("does not spam customers with their own actions or payment/completion", () => {
    expect(customerPush(order, "placed")).toBeNull();
    expect(customerPush(order, "paid")).toBeNull();
    expect(customerPush(order, "completed")).toBeNull();
  });
  it("tells staff about new orders with table and customer", () => {
    const m = staffNewOrderPush(order);
    expect(m.title).toBe("New order #101");
    expect(m.body).toContain("Table 5");
    expect(m.url).toBe("/owner");
  });
  it("only ever sends strings (FCM requirement)", () => {
    for (const v of Object.values(staffNewOrderPush(order)))
      expect(typeof v).toBe("string");
  });
});
