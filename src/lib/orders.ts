import { z } from "zod";
import {
  lineKey,
  priceLine,
  type LineChoices,
  type Selection,
} from "./choices";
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

export interface OrderLine extends LineChoices {
  itemId: string;
  name: string;
  /** False when the dish or anything picked with it is non-veg. */
  veg: boolean;
  /** With the size and the extras. */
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
  /**
   * Phone and address are private: staff only (see public-order.ts and firebase/convert.ts).
   * Name and phone are empty when a guest at a table gave none.
   */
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

/** When the kitchen should think about an order: the time the customer chose, or when it came in. */
export const byDue = (a: Order, b: Order) =>
  (a.scheduledFor ?? a.createdAt).localeCompare(b.scheduledFor ?? b.createdAt);

export const isOpenStatus = (s: OrderStatus) =>
  s !== "completed" && s !== "cancelled";

/** Empty is allowed here: who must give a number depends on the order type, checked below. */
const phoneSchema = ({ phone }: Region) =>
  z
    .string()
    .trim()
    .default("")
    .transform((input, ctx) => {
      if (!input) return "";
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
      name: z.string().trim().max(60).default(""),
      phone: phoneSchema(brand.region),
      notes: z.string().trim().max(200).optional(),
      items: z
        .array(
          z.object({
            itemId: z.string().max(64),
            qty: z.number().int().min(1).max(brand.maxQty),
            size: z.string().max(64).optional(),
            /** `optionKey`s from lib/choices. */
            options: z.array(z.string().max(130)).max(60).optional(),
          }),
        )
        .min(1, "Your cart is empty")
        .max(60, "That is too many different dishes for one order"),
    })
    // Guests at a table can be found by their table number, so only they may stay anonymous.
    .refine((v) => v.type === "dine_in" || v.name.length >= 2, {
      path: ["name"],
      message: "Enter your name",
    })
    .refine((v) => v.type === "dine_in" || !!v.phone, {
      path: ["phone"],
      message: brand.region.phone.error,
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
 * prices are never trusted. Throws OrderError for anything unknown or sold out, and for choices that are missing or not allowed.
 */
export function buildOrderLines(
  items: CreateOrderInput["items"],
  menu: ReadonlyMap<string, MenuItem>,
  soldOut: ReadonlySet<string>,
  maxQty = BRAND.maxQty,
): { lines: OrderLine[]; subtotal: number; tax: number; total: number } {
  const merged = new Map<string, Selection & { itemId: string; qty: number }>();
  for (const line of items) {
    const key = lineKey(line.itemId, line);
    const qty = (merged.get(key)?.qty ?? 0) + line.qty;
    merged.set(key, { ...line, qty: Math.min(qty, maxQty) });
  }

  const lines: OrderLine[] = [];
  const perDish = new Map<string, number>();
  for (const { itemId, qty, ...selection } of merged.values()) {
    const item = menu.get(itemId);
    if (!item)
      throw new OrderError("An item in your cart is no longer on the menu.");
    if (soldOut.has(itemId))
      throw new OrderError(`${item.name} is sold out right now.`);
    const { problem, ...priced } = priceLine(item, selection);
    if (problem)
      throw new OrderError(
        problem.missing ? `${item.name}: ${problem.message}.` : problem.message,
      );
    const count = (perDish.get(itemId) ?? 0) + qty;
    perDish.set(itemId, count);
    if (count > maxQty)
      throw new OrderError(
        `One order can have at most ${maxQty} of ${item.name}.`,
      );
    lines.push({ itemId, name: item.name, ...priced, qty });
  }
  return { lines, ...computeTotals(lines, TAX_RATE) };
}
