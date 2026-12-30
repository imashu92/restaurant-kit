import type { OrderType } from "./orders";

/**
 * What an app must tell the kit about its business. The app exports it as `BRAND` from the file it maps to
 * `@brand/config` (see README). It is bundled into the browser: never put a secret here.
 */
export interface BrandSettings {
  /** Prefix for what the app saves in the browser. Changing it later forgets customers' carts. */
  id: string;
  /** Ways to order, in the order checkout shows them. */
  orderTypes: readonly OrderType[];
  /** Used at checkout unless the customer scanned a table QR code. */
  defaultOrderType: OrderType;
  /** Most of one item in an order. */
  maxQty: number;
  /** Advance and bulk ordering; null turns both off. */
  bulk: BulkSettings | null;
  searchPlaceholder: string;
  /** Adds "Staff sign in" to the footer: an app on the home screen has no address bar to type /login into. */
  staffLink: boolean;
}

export interface BulkSettings {
  /** From this many buckets an order counts as bulk and needs a date and time. */
  minBuckets: number;
  /** Notice the kitchen needs for a bulk order. */
  leadHours: number;
  /** How far ahead an order may be booked. */
  maxDaysAhead: number;
}
