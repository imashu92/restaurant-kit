import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "../lib/auth/server";
import { canTransition, ORDER_STATUSES } from "../lib/orders";
import { historyOf } from "../lib/notifications";
import { pushOrderUpdate } from "../lib/push";
import { getStore } from "../lib/store";

const Body = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  paid: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const store = getStore();
  const order = await store.getOrder((await ctx.params).id);
  if (!order)
    return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const { status, paid } = parsed.data;
  const previousStatus = order.status;
  const nowIso = new Date().toISOString();
  if (status && status !== order.status) {
    if (!canTransition(order.status, status)) {
      return NextResponse.json(
        { error: `Cannot move an order from ${order.status} to ${status}` },
        { status: 409 },
      );
    }
    order.status = status;
    order.history = [...historyOf(order), { kind: status, at: nowIso }];
  }
  if (paid !== undefined) {
    const wasPaid = order.payment.status === "paid";
    order.payment.status = paid ? "paid" : "pending";
    if (paid && !wasPaid) {
      order.history = [...historyOf(order), { kind: "paid", at: nowIso }];
    }
  }
  order.updatedAt = nowIso;
  await store.saveOrder(order);
  if (status && status !== previousStatus) {
    // Web push to the customer if they opted in; runs after the response so the owner's tap stays instant.
    after(() => pushOrderUpdate(store, order, status));
  }
  return NextResponse.json({ order });
}
