import { NextResponse } from "next/server";
import { requireRoleApi } from "../lib/auth/server";
import { notifyNewOrder } from "../lib/notify";
import type { Order } from "../lib/orders";

export async function POST() {
  const auth = await requireRoleApi("admin");
  if (auth instanceof NextResponse) return auth;
  const now = new Date().toISOString();
  const sample: Order = {
    id: "test",
    number: 0,
    status: "placed",
    type: "dine_in",
    table: "T1",
    customer: { name: "Test Customer", phone: "9999999999" },
    notes: "This is a test notification from the admin panel.",
    lines: [
      {
        itemId: "butter-naan",
        name: "Butter Naan",
        veg: true,
        unitPrice: 45,
        qty: 2,
      },
    ],
    subtotal: 90,
    tax: 5,
    total: 95,
    payment: { method: "pay_at_counter", status: "pending" },
    createdAt: now,
    updatedAt: now,
  };
  const results = await notifyNewOrder(sample);
  return NextResponse.json({ results });
}
