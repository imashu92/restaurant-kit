import type { Order } from "./orders";

/** What a customer may see about their own order (no phone number or address echoed back). */
export type PublicOrder = Omit<Order, "customer"> & {
  customer: { name: string };
};

export const toPublicOrder = (o: Order): PublicOrder => ({
  ...o,
  customer: { name: o.customer.name },
});
