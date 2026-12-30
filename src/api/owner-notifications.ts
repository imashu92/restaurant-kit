import { NextResponse } from "next/server";
import { requireRoleApi } from "../lib/auth/server";
import { staffEvents } from "../lib/notifications";
import { getStore } from "../lib/store";

/** Owner/admin only: notifications for every customer's orders. */
export async function GET() {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;
  const orders = await getStore().listOrders(100);
  return NextResponse.json({ events: staffEvents(orders) });
}
