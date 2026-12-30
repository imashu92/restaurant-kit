import { BRAND } from "@brand/config";
import type { Order } from "../orders";
import type { Store } from "./types";

const DAY = 24 * 60 * 60 * 1000;

/**
 * What the staff board shows: the newest orders plus, for brands with advance ordering, everything still to come.
 * Without the second part an order booked days ahead would drop off the board before its day.
 */
export async function boardOrders(
  store: Store,
  { limit = 100, advance = !!BRAND.bulk, now = Date.now() } = {},
): Promise<Order[]> {
  const [recent, upcoming] = await Promise.all([
    store.listOrders(limit),
    advance ? store.listUpcoming(new Date(now - DAY), limit) : [],
  ]);
  const seen = new Set(recent.map((o) => o.id));
  return [...recent, ...upcoming.filter((o) => !seen.has(o.id))];
}
