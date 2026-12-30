import type { BrandSettings } from "restaurant-kit/lib/brand";
import { USA } from "restaurant-kit/lib/region";

/** Everything that makes this site this restaurant. Bundled into the browser: no secrets. */
export const RESTAURANT = {
  name: "Corner Kitchen",
  tagline: "Wood-fired pizza and good salads",
  phone: "+12125550142",
  address: "1 Sample Street, New York, NY",
  hours: "11:00 AM – 10:00 PM, every day",
} as const;

/** The same hours on a 24-hour clock. Orders are taken until `lastOrder`; booked times must fall inside the hours. */
export const RESTAURANT_HOURS = {
  opens: "11:00",
  closes: "22:00",
  lastOrder: "21:30",
} as const;

export const BRAND: BrandSettings = {
  id: "corner-kitchen",
  region: USA,
  orderTypes: ["delivery", "takeaway", "dine_in"],
  orderTypeLabels: { takeaway: "Pickup" },
  defaultOrderType: "delivery",
  maxQty: 20,
  bulk: {
    unit: { one: "tray", many: "trays" },
    minPacks: 5,
    leadHours: 24,
    maxDaysAhead: 60,
  },
  searchPlaceholder: "Search pizza, salad…",
  vegMarks: false,
  staffLink: true,
};

/** How many table QR codes /admin/qr prints. */
export const TABLE_COUNT = 8;

/** 0.08 = 8%. */
export const TAX_RATE = 0.08;

export const IS_PROD = process.env.NODE_ENV === "production";
