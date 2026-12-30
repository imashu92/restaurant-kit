import { historyOf } from "../notifications";
import type { HistoryEntry, Order } from "../orders";
import type { PublicOrder } from "../public-order";

/**
 * Firestore layout for an order, split so customers can read their order without seeing private data:
 *   orders/{id}        public: everything a customer may see (no phone number or address)
 *   orderPrivate/{id}  staff + server only: phone number, address, push tokens
 * Pure functions, shared by the server store and the browser listeners.
 */
export interface PublicOrderDoc extends Omit<PublicOrder, "customer"> {
  customerName: string;
  history: HistoryEntry[];
  /** Numeric copy of createdAt so Firestore can order and range-filter on it. */
  createdAtMs: number;
  /** Same for scheduledFor; absent when the customer didn't choose a time. */
  scheduledForMs?: number;
}

export interface PrivateOrderDoc {
  phone: string;
  address?: string;
  createdAtMs: number;
  scheduledForMs?: number;
  fcmTokens?: string[];
}

const scheduledMs = (o: Order) =>
  o.scheduledFor ? Date.parse(o.scheduledFor) : undefined;

/** Firestore rejects `undefined`; a JSON round-trip drops those keys. */
const clean = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export function toPublicDoc(o: Order): PublicOrderDoc {
  const { customer, ...rest } = o;
  return clean({
    ...rest,
    customerName: customer.name,
    history: historyOf(o),
    createdAtMs: Date.parse(o.createdAt),
    scheduledForMs: scheduledMs(o),
  });
}

export const toPrivateDoc = (o: Order): PrivateOrderDoc =>
  clean({
    phone: o.customer.phone,
    address: o.customer.address,
    createdAtMs: Date.parse(o.createdAt),
    scheduledForMs: scheduledMs(o),
  });

export function publicOrderFromDoc(d: PublicOrderDoc): PublicOrder {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { customerName, createdAtMs, scheduledForMs, ...rest } = d;
  return { ...rest, customer: { name: customerName } };
}

/** Staff view: public doc + private doc (phone may be briefly empty until the private listener catches up). */
export function fromDocs(
  d: PublicOrderDoc,
  priv?: Pick<PrivateOrderDoc, "phone" | "address">,
): Order {
  return {
    ...publicOrderFromDoc(d),
    customer: {
      name: d.customerName,
      phone: priv?.phone ?? "",
      ...(priv?.address && { address: priv.address }),
    },
  };
}
