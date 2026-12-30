import { NextResponse } from "next/server";
import { requireRoleApi } from "../lib/auth/server";
import { getStore } from "../lib/store";
import { boardOrders } from "../lib/store/board";

export async function GET() {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;
  const orders = await boardOrders(getStore());
  return NextResponse.json({ orders, serverTime: new Date().toISOString() });
}
