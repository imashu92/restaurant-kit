import { NextResponse } from "next/server";
import { z } from "zod";
import { customerEvents } from "../lib/notifications";
import type { Order } from "../lib/orders";
import { clientIp, rateLimit } from "../lib/rate-limit";
import { getStore } from "../lib/store";

const Body = z.object({
  ids: z.array(z.string().regex(/^[\w-]{6,40}$/)).max(20),
});

/**
 * Customer notifications. Customers have no accounts: the device sends the order ids it placed
 * (the same unguessable ids that open /order/[id]) and gets back only those orders' events.
 */
export async function POST(req: Request) {
  if (!rateLimit(`notif:${clientIp(req)}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const store = getStore();
  const orders = (
    await Promise.all(
      [...new Set(parsed.data.ids)].map((id) => store.getOrder(id)),
    )
  ).filter((o): o is Order => !!o);
  return NextResponse.json(
    { events: customerEvents(orders) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
