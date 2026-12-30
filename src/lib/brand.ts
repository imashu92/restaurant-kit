import type { OrderType } from "./orders";
import type { Region } from "./region";

/**
 * What an app must tell the kit about its business. The app exports it as `BRAND` from the file it maps to
 * `@brand/config` (see README). It is bundled into the browser: never put a secret here.
 */
export interface BrandSettings {
  /** Prefix for what the app saves in the browser. Changing it later forgets customers' carts. */
  id: string;
  /** Country settings: INDIA, USA or UK from `lib/region`, or your own. */
  region: Region;
  /** Ways to order, in the order checkout shows them. */
  orderTypes: readonly OrderType[];
  /** Other words for them, e.g. `{ takeaway: "Pickup" }`. */
  orderTypeLabels?: Partial<Record<OrderType, string>>;
  /** Used at checkout unless the customer scanned a table QR code. */
  defaultOrderType: OrderType;
  /** Most of one item in an order. */
  maxQty: number;
  /** Advance and bulk ordering; null turns both off. */
  bulk: BulkSettings | null;
  searchPlaceholder: string;
  /** The green and red vegetarian marks used in India. Shown unless set to false. */
  vegMarks?: boolean;
  /** Adds "Staff sign in" to the footer: an app on the home screen has no address bar to type /login into. */
  staffLink: boolean;
}

/** `RESTAURANT_HOURS` in `@brand/config`: 24-hour clock, the restaurant's time. Closing may be after midnight. */
export interface OpeningHours {
  opens: string;
  closes: string;
  /** When the kitchen stops taking orders; closing time if left out. */
  lastOrder?: string;
}

export interface BulkSettings {
  /** What customers call a pack: `{ one: "bucket", many: "buckets" }`, or tray, box, platter… */
  unit: { one: string; many: string };
  /** From this many packs an order counts as bulk and needs a date and time. */
  minPacks: number;
  /** Notice the kitchen needs for a bulk order. */
  leadHours: number;
  /** How far ahead an order may be booked. */
  maxDaysAhead: number;
}
