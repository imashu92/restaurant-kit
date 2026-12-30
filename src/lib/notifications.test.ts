import { describe, expect, it } from "vitest";
import type { Order } from "./orders";
import {
  countsAsUnread,
  customerEvents,
  historyOf,
  staffEvents,
} from "./notifications";

const base: Order = {
  id: "abc123xyz",
  number: 101,
  status: "placed",
  type: "dine_in",
  table: "5",
  customer: { name: "Asha", phone: "9876543210" },
  lines: [],
  subtotal: 100,
  tax: 5,
  total: 105,
  payment: { method: "pay_at_counter", status: "pending" },
  createdAt: "2026-12-12T10:00:00.000Z",
  updatedAt: "2026-12-12T10:00:00.000Z",
};

describe("historyOf", () => {
  it("reconstructs history for orders saved before it existed", () => {
    const old = {
      ...base,
      status: "ready" as const,
      updatedAt: "2026-12-12T10:20:00.000Z",
    };
    expect(historyOf(old).map((h) => h.kind)).toEqual(["placed", "ready"]);
  });
  it("prefers recorded history", () => {
    const o = {
      ...base,
      history: [{ kind: "placed" as const, at: base.createdAt }],
    };
    expect(historyOf(o)).toHaveLength(1);
  });
});

describe("events", () => {
  const o: Order = {
    ...base,
    status: "ready",
    history: [
      { kind: "placed", at: "2026-12-12T10:00:00.000Z" },
      { kind: "accepted", at: "2026-12-12T10:01:00.000Z" },
      { kind: "ready", at: "2026-12-12T10:15:00.000Z" },
    ],
  };
  it("lists newest first", () => {
    expect(customerEvents([o]).map((e) => e.kind)).toEqual([
      "ready",
      "accepted",
      "placed",
    ]);
  });
  it("gives staff the customer details and a link to the board", () => {
    const placed = staffEvents([o]).find((e) => e.kind === "placed")!;
    expect(placed.title).toBe("New order #101");
    expect(placed.detail).toContain("Table 5");
    expect(placed.detail).toContain("Asha");
    expect(placed.href).toBe("/owner");
  });
  it("never leaks phone numbers into customer events and links to the order", () => {
    const json = JSON.stringify(customerEvents([o]));
    expect(json).not.toContain("9876543210");
    expect(customerEvents([o])[0].href).toBe("/order/abc123xyz");
  });
  it("only raises the badge for events the viewer didn't cause", () => {
    expect(countsAsUnread("staff", "placed")).toBe(true);
    expect(countsAsUnread("staff", "accepted")).toBe(false);
    expect(countsAsUnread("customer", "placed")).toBe(false);
    expect(countsAsUnread("customer", "ready")).toBe(true);
  });
  it("respects the limit", () => {
    expect(staffEvents([o], 2)).toHaveLength(2);
  });
});
