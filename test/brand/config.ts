import type { BrandSettings } from "../../src/lib/brand";
import { INDIA } from "../../src/lib/region";

/** Sample business used by the unit tests: every feature switched on. */
export const RESTAURANT = {
  name: "Sample Kitchen",
  tagline: "Every component in one place",
  phone: "+910000000000",
  address: "Sample Street",
  hours: "11:00 AM – 11:00 PM, all days",
};
export const RESTAURANT_HOURS = { opens: "11:00", closes: "23:00" };
export const TABLE_COUNT = 4;
export const TAX_RATE = 0.05;
export const IS_PROD = process.env.NODE_ENV === "production";

export const BRAND: BrandSettings = {
  id: "sample-kitchen",
  region: INDIA,
  orderTypes: ["delivery", "takeaway", "dine_in"],
  defaultOrderType: "delivery",
  maxQty: 20,
  bulk: {
    unit: { one: "bucket", many: "buckets" },
    minPacks: 10,
    leadHours: 24,
    maxDaysAhead: 60,
  },
  searchPlaceholder: "Search the menu…",
  staffLink: true,
};
