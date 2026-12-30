import { customerCopy, staffCopy } from "./notifications";
import type { HistoryKind } from "./orders";
import type { PublicOrder } from "./public-order";

/** What goes to a device. FCM data values must all be strings. */
export interface PushMessage {
  title: string;
  body: string;
  /** Relative URL opened when the notification is tapped. */
  url: string;
  /** Same tag replaces an earlier notification instead of stacking. */
  tag: string;
}

/** Only milestones worth interrupting a customer for (not every internal step). */
const CUSTOMER_PUSH_KINDS: HistoryKind[] = [
  "accepted",
  "preparing",
  "ready",
  "cancelled",
];

export function customerPush(
  order: PublicOrder,
  kind: HistoryKind,
): PushMessage | null {
  if (!CUSTOMER_PUSH_KINDS.includes(kind)) return null;
  const { title, detail } = customerCopy(order, kind);
  return {
    title,
    body: detail ?? "",
    url: `/order/${order.id}`,
    tag: `order-${order.id}`,
  };
}

export function staffNewOrderPush(order: PublicOrder): PushMessage {
  const { title, detail } = staffCopy(order, "placed");
  return { title, body: detail ?? "", url: "/owner", tag: `new-${order.id}` };
}
