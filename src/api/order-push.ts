import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "../lib/rate-limit";
import { getStore } from "../lib/store";

const Body = z.object({ token: z.string().min(20).max(4096) });
const MAX_DEVICES_PER_ORDER = 5;

/**
 * A customer opts in to push for ONE order. Like the order tracking link, the unguessable order id
 * is the proof of ownership. Tokens live in the private doc, which customers can never read back.
 */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  if (!rateLimit(`push:${clientIp(req)}`, 20, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const { id } = await ctx.params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!/^[\w-]{6,40}$/.test(id) || !parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const store = getStore();
  if (!store.push) {
    return NextResponse.json(
      { error: "Push notifications are not available" },
      { status: 501 },
    );
  }
  if (!(await store.getOrder(id)))
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  const existing = await store.push.getOrderTokens(id);
  if (
    !existing.includes(parsed.data.token) &&
    existing.length >= MAX_DEVICES_PER_ORDER
  ) {
    return NextResponse.json(
      { error: "Too many devices for this order" },
      { status: 429 },
    );
  }
  await store.push.addOrderToken(id, parsed.data.token);
  return NextResponse.json({ ok: true });
}
