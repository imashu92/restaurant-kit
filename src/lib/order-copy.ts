import { BRAND } from "@brand/config";
import type { Order, OrderStatus, OrderType } from "./orders";
import { formatWhen } from "./schedule";

/** Wording that depends on how the food reaches the customer. */
export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  dine_in: "Dine in",
  takeaway: "Takeaway",
  delivery: "Delivery",
  ...BRAND.orderTypeLabels,
};

type Placed = Pick<Order, "type" | "table" | "scheduledFor">;

/** For staff: "Table 5", "Takeaway" or "Delivery · Sat, 2 Jan, 7:30 pm". */
export function orderPlace(o: Placed): string {
  const place =
    o.type === "dine_in" ? `Table ${o.table}` : ORDER_TYPE_LABEL[o.type];
  return o.scheduledFor ? `${place} · ${formatWhen(o.scheduledFor)}` : place;
}

/** For the customer: like orderPlace, but dine-in says so. */
export const orderSummary = (o: Placed) =>
  o.type === "dine_in"
    ? `${ORDER_TYPE_LABEL.dine_in} · Table ${o.table}`
    : orderPlace(o);

/** Joins the parts that are there: a guest at a table may have given no name or number. */
export const joinParts = (...parts: (string | undefined)[]) =>
  parts.filter(Boolean).join(" · ");

const DELIVERY_STATUS: Partial<Record<OrderStatus, string>> = {
  ready: "Out for delivery",
  completed: "Delivered",
};

export const deliveryStatus = (type: OrderType, status: OrderStatus) =>
  type === "delivery" ? DELIVERY_STATUS[status] : undefined;
