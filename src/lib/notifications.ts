import { formatMoney } from "./money";
import type { HistoryEntry, HistoryKind } from "./orders";
import { deliveryStatus, joinParts, orderPlace } from "./order-copy";
import type { PublicOrder } from "./public-order";

/**
 * Notification events are derived from each order's history, so there is nothing extra to store.
 * Staff and customers see different wording for the same underlying event.
 */
export interface NotificationEvent {
  id: string;
  orderId: string;
  orderNumber: number;
  kind: HistoryKind;
  at: string;
  title: string;
  detail?: string;
  /** Where tapping the notification goes. */
  href: string;
}

export type FeedMode = "staff" | "customer";

/** The order's history, reconstructed for orders saved before history existed. */
export function historyOf(o: PublicOrder): HistoryEntry[] {
  if (o.history?.length) return o.history;
  const h: HistoryEntry[] = [{ kind: "placed", at: o.createdAt }];
  if (o.status !== "placed") h.push({ kind: o.status, at: o.updatedAt });
  return h;
}

/**
 * Whether an event should raise the unread badge. You don't need to be alerted about something you just did:
 * staff are alerted to new customer orders; customers to progress made by the kitchen.
 */
export const countsAsUnread = (mode: FeedMode, kind: HistoryKind) =>
  mode === "staff" ? kind === "placed" : kind !== "placed";

export function staffCopy(
  o: PublicOrder,
  kind: HistoryKind,
): Pick<NotificationEvent, "title" | "detail"> {
  const n = `#${o.number}`;
  switch (kind) {
    case "placed":
      return {
        title: `New ${o.bulk ? "bulk " : ""}order ${n}`,
        detail: joinParts(orderPlace(o), formatMoney(o.total), o.customer.name),
      };
    case "accepted":
      return { title: `Order ${n} accepted`, detail: orderPlace(o) };
    case "preparing":
      return { title: `Order ${n} is being cooked`, detail: orderPlace(o) };
    case "ready":
      return {
        title: `Order ${n} is ${deliveryStatus(o.type, "ready")?.toLowerCase() ?? "ready"}`,
        detail: orderPlace(o),
      };
    case "completed":
      return { title: `Order ${n} completed`, detail: orderPlace(o) };
    case "cancelled":
      return { title: `Order ${n} cancelled`, detail: orderPlace(o) };
    case "paid":
      return {
        title: `Payment received for ${n}`,
        detail: formatMoney(o.total),
      };
  }
}

export function customerCopy(
  o: PublicOrder,
  kind: HistoryKind,
): Pick<NotificationEvent, "title" | "detail"> {
  const n = `#${o.number}`;
  switch (kind) {
    case "placed":
      return {
        title: `Order ${n} received`,
        detail: "We've sent it to the kitchen.",
      };
    case "accepted":
      return {
        title: `Order ${n} confirmed`,
        detail: "The kitchen has accepted your order.",
      };
    case "preparing":
      return { title: "Your food is being prepared", detail: `Order ${n}` };
    case "ready":
      if (o.type === "delivery")
        return {
          title: `Order ${n} is on its way`,
          detail: "Please keep your phone close.",
        };
      return {
        title: `Order ${n} is ready`,
        detail:
          o.type === "dine_in"
            ? "It's on its way to your table."
            : "Please pick it up at the counter.",
      };
    case "completed":
      return {
        title: "Enjoy your meal!",
        detail:
          o.type === "delivery"
            ? `Order ${n} was delivered. Thank you for ordering with us.`
            : `Order ${n} is complete. Thank you for dining with us.`,
      };
    case "cancelled":
      return {
        title: `Order ${n} was cancelled`,
        detail: "Please call the restaurant if you need help.",
      };
    case "paid":
      return {
        title: "Payment received",
        detail: `Thank you — ${formatMoney(o.total)} paid for order ${n}.`,
      };
  }
}

function build(
  orders: PublicOrder[],
  mode: FeedMode,
  limit: number,
): NotificationEvent[] {
  const copy = mode === "staff" ? staffCopy : customerCopy;
  return orders
    .flatMap((o) =>
      historyOf(o).map((h) => ({
        id: `${o.id}:${h.kind}`,
        orderId: o.id,
        orderNumber: o.number,
        kind: h.kind,
        at: h.at,
        href: mode === "staff" ? "/owner" : `/order/${o.id}`,
        ...copy(o, h.kind),
      })),
    )
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}

/** Everything happening across all customers' orders. Owner/admin only — never expose via a public route. */
export const staffEvents = (orders: PublicOrder[], limit = 100) =>
  build(orders, "staff", limit);

/** Customer-safe wording; contains no phone numbers or other customers' data. */
export const customerEvents = (orders: PublicOrder[], limit = 100) =>
  build(orders, "customer", limit);
