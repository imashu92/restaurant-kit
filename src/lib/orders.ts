import { z } from "zod";
import type { BrandSettings } from "./brand";
import type { MenuItem } from "./menu-types";
import { BRAND, TAX_RATE } from "@brand/config";
import { computeTotals } from "./money";
import { parsePhone, type Region } from "./region";

export const ORDER_STATUSES = [
  "placed",
  "accepted",
  "preparing",
  "ready",
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_TYPES = ["dine_in", "takeaway", "delivery"] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export interface OrderLine {
  itemId: string;
  name: string;
  veg: boolean;
  unitPrice: number;
  qty: number;
}

/** Things that happen to an order over its life; powers the notification center. */
export type HistoryKind = OrderStatus | "paid";
export interface HistoryEntry {
  kind: HistoryKind;
  at: string;
}

export interface Order {
  id: string;
  /** Short human-friendly number shown to customer and kitchen. */
  number: number;
  status: OrderStatus;
  type: OrderType;
  table?: string;
  /** Phone and address are private: staff only (see public-order.ts and firebase/convert.ts). */
  customer: { name: string; phone: string; address?: string };
  /** When the customer wants it, if they chose a time. */
  scheduledFor?: string;
  /** Enough packs to need advance notice (BRAND.bulk). */
  bulk?: boolean;
  notes?: string;
  lines: OrderLine[];
  subtotal: number;
  tax: number;
  total: number;
  payment: {
    method: "pay_at_counter" | "pay_on_delivery";
    status: "pending" | "paid";
  };
  /** Optional: orders saved before the notification center only have createdAt/updatedAt. */
  history?: HistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

/** Forward-only kitchen flow. Cancel is allowed until the order is completed. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  placed: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const canTransition = (from: OrderStatus, to: OrderStatus) =>
  NEXT_STATUS[from].includes(to);

export const isOpenStatus = (s: OrderStatus) =>
  s !== "completed" && s !== "cancelled";

const phoneSchema = ({ phone }: Region) =>
  z
    .string()
    .trim()
    .transform((input, ctx) => {
      const number = parsePhone(input, phone);
      if (number) return number;
      ctx.addIssue({ code: "custom", message: phone.error });
      return z.NEVER;
    });

export const createOrderSchema = (
  brand: Pick<BrandSettings, "orderTypes" | "maxQty" | "region">,
) =>
  z
    .object({
      type: z
        .enum(ORDER_TYPES)
        .refine(
          (t) => brand.orderTypes.includes(t),
          "This way of ordering isn't available",
        ),
      address: z.string().trim().max(300).optional(),
      /** Date-time field value on the restaurant's clock. Checked against the bulk rules once the menu is loaded. */
      when: z.string().max(16).optional(),
      table: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9]{1,4}$/, "Table must be 1-4 letters or digits")
        .optional()
        .or(z.literal("").transform(() => undefined)),
      name: z.string().trim().min(2, "Enter your name").max(60),
      phone: phoneSchema(brand.region),
      notes: z.string().trim().max(200).optional(),
      items: z
        .array(
          z.object({
            itemId: z.string().max(64),
            qty: z.number().int().min(1).max(brand.maxQty),
          }),
        )
        .min(1, "Your cart is empty")
        .max(30),
    })
    .refine((v) => v.type !== "dine_in" || !!v.table, {
      path: ["table"],
      message: "Enter your table number",
    })
    .refine((v) => v.type !== "delivery" || (v.address?.length ?? 0) >= 10, {
      path: ["address"],
      message: "Enter your full delivery address",
    });

export const CreateOrderSchema = createOrderSchema(BRAND);

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;

export class OrderError extends Error {
  constructor(
    message: string,
    /** The checkout field to point at, if one is to blame. */
    readonly field?: string,
  ) {
    super(message);
  }
}

/**
 * Builds the order lines and totals on the server from the effective menu — client-sent
 * prices are never trusted. Throws OrderError for unknown or sold-out items.
 */
export function buildOrderLines(
  items: CreateOrderInput["items"],
  menu: ReadonlyMap<string, MenuItem>,
  soldOut: ReadonlySet<string>,
  maxQty = BRAND.maxQty,
): { lines: OrderLine[]; subtotal: number; tax: number; total: number } {
  const merged = new Map<string, number>();
  for (const { itemId, qty } of items)
    merged.set(itemId, Math.min((merged.get(itemId) ?? 0) + qty, maxQty));

  const lines: OrderLine[] = [];
  for (const [itemId, qty] of merged) {
    const item = menu.get(itemId);
    if (!item)
      throw new OrderError("An item in your cart is no longer on the menu.");
    if (soldOut.has(itemId))
      throw new OrderError(`${item.name} is sold out right now.`);
    lines.push({
      itemId,
      name: item.name,
      veg: item.veg,
      unitPrice: item.price,
      qty,
    });
  }
  return { lines, ...computeTotals(lines, TAX_RATE) };
}
