import { randomBytes } from "node:crypto";
import { BRAND, RESTAURANT_HOURS } from "@brand/config";
import { after, NextResponse } from "next/server";
import {
  buildOrderLines,
  CreateOrderSchema,
  OrderError,
  type Order,
} from "../lib/orders";
import { notifyNewOrder } from "../lib/notify";
import { clientIp, rateLimit } from "../lib/rate-limit";
import { loadMenu } from "../lib/menu";
import { orderingStatus } from "../lib/opening";
import { getStore } from "../lib/store";
import { toPublicOrder } from "../lib/public-order";
import {
  countPacks,
  formatWhen,
  isBulk,
  parseLocalTime,
  scheduleProblem,
} from "../lib/schedule";

const tooMany = () =>
  NextResponse.json(
    { error: "Too many orders in a short time. Please call the restaurant." },
    { status: 429 },
  );

export async function POST(req: Request) {
  // Everyone on the restaurant's Wi-Fi, and many phones on one mobile network, share an address: allow a full house.
  const ip = clientIp(req);
  if (!rateLimit(`order:${ip}`, 60, 10 * 60_000)) return tooMany();
  const parsed = CreateOrderSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first?.message ?? "Invalid order", field: first?.path[0] },
      { status: 400 },
    );
  }
  const input = parsed.data;
  const store = getStore();

  try {
    const [menu, override] = await Promise.all([
      loadMenu(store),
      store.getOrderingOverride(),
    ]);
    const now = new Date();
    const ordering = orderingStatus(RESTAURANT_HOURS, override, now);
    const built = buildOrderLines(input.items, menu.byId, menu.soldOut);
    const packs = countPacks(
      built.lines.map((l) => ({ item: menu.byId.get(l.itemId), qty: l.qty })),
    );
    const when = BRAND.bulk && input.when ? parseLocalTime(input.when) : null;
    const problem =
      BRAND.bulk && input.when && !when
        ? "Please pick a valid date and time."
        : scheduleProblem(when, packs, BRAND.bulk, RESTAURANT_HOURS, now);
    if (problem) throw new OrderError(problem, "when");
    if (!ordering.open) {
      if (!when)
        return NextResponse.json(
          { error: `${ordering.title}. ${ordering.detail}`, closed: true },
          { status: 409 },
        );
      // Closed for the night doesn't stop a booking; a pause does, until it ends.
      if (ordering.reason === "paused" && when < new Date(ordering.resumesAt))
        throw new OrderError(
          `Please pick a time after ${formatWhen(ordering.resumesAt)}.`,
          "when",
        );
    }
    // One table or one phone number is one party. Only orders that would go through count, not corrected forms.
    const party =
      input.type === "dine_in" ? `${ip}:${input.table}` : input.phone;
    if (!rateLimit(`party:${input.type}:${party}`, 10, 10 * 60_000))
      return tooMany();
    const at = now.toISOString();
    const order: Order = {
      id: randomBytes(9).toString("base64url"), // 72 bits: unguessable, used as the customer's tracking link
      number: await store.nextOrderNumber(),
      status: "placed",
      type: input.type,
      table: input.type === "dine_in" ? input.table : undefined,
      customer: {
        name: input.name,
        phone: input.phone,
        address: input.type === "delivery" ? input.address : undefined,
      },
      scheduledFor: when?.toISOString(),
      bulk: isBulk(packs, BRAND.bulk) || undefined,
      notes: input.notes || undefined,
      ...built,
      payment: {
        method:
          input.type === "delivery" ? "pay_on_delivery" : "pay_at_counter",
        status: "pending",
      },
      createdAt: at,
      history: [{ kind: "placed", at }],
      updatedAt: at,
    };
    await store.saveOrder(order);
    after(() => notifyNewOrder(order)); // runs after the response is sent
    return NextResponse.json({ order: toPublicOrder(order) }, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError)
      return NextResponse.json(
        { error: e.message, field: e.field },
        { status: 409 },
      );
    console.error("[orders] create failed", e);
    return NextResponse.json(
      { error: "Could not place your order. Please try again." },
      { status: 500 },
    );
  }
}
