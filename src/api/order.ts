import { NextResponse } from "next/server";
import { toPublicOrder } from "../lib/public-order";
import { getStore } from "../lib/store";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  if (!/^[\w-]{6,40}$/.test(id))
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  const order = await getStore().getOrder(id);
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { order: toPublicOrder(order) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
