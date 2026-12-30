import { describe, expect, it } from "vitest";
import type { Order } from "../orders";
import {
  fromDocs,
  publicOrderFromDoc,
  toPrivateDoc,
  toPublicDoc,
} from "./convert";

const order: Order = {
  id: "abc",
  number: 101,
  status: "placed",
  type: "takeaway",
  notes: undefined,
  customer: { name: "Asha", phone: "9876543210" },
  lines: [],
  subtotal: 0,
  tax: 0,
  total: 0,
  payment: { method: "pay_at_counter", status: "pending" },
  createdAt: "2026-12-13T10:00:00.000Z",
  updatedAt: "2026-12-13T10:00:00.000Z",
};

describe("order <-> Firestore documents", () => {
  it("never puts the phone number in the public doc", () => {
    expect(JSON.stringify(toPublicDoc(order))).not.toContain("9876543210");
    expect(toPrivateDoc(order).phone).toBe("9876543210");
  });
  it("drops undefined fields (Firestore rejects them) and adds history + sortable time", () => {
    const d = toPublicDoc(order);
    expect("notes" in d).toBe(false);
    expect(d.history).toEqual([{ kind: "placed", at: order.createdAt }]);
    expect(d.createdAtMs).toBe(Date.parse(order.createdAt));
  });
  it("round-trips for staff and strips private/internal fields for customers", () => {
    const d = toPublicDoc(order);
    expect(fromDocs(d, { phone: "9876543210" }).customer.phone).toBe(
      "9876543210",
    );
    expect(fromDocs(d).customer.phone).toBe("");
    const pub = publicOrderFromDoc(d);
    expect(pub.customer).toEqual({ name: "Asha" });
    expect("createdAtMs" in pub).toBe(false);
  });
});
