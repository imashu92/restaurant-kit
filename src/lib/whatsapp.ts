import { BRAND } from "@brand/config";
import { formatMoney } from "./money";
import { ORDER_TYPE_LABEL } from "./order-copy";
import type { OrderType } from "./orders";
import { formatWhen } from "./schedule";

/** Digits only, as wa.me expects (country code, no "+", spaces or dashes). */
export const waNumber = (phone: string) => phone.replace(/\D/g, "");

/** A link that opens WhatsApp (app on phones, web/desktop elsewhere) with a chat to `phone` and `text` pre-filled. */
export function whatsappLink(phone: string, text?: string): string {
  const base = `https://wa.me/${waNumber(phone)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export interface WhatsappOrder {
  lines: {
    name: string;
    /** What was picked: "Large · Hot". */
    details?: string;
    qty: number;
    unitPrice: number;
  }[];
  subtotal: number;
  tax: number;
  total: number;
  type?: OrderType;
  table?: string | null;
  name?: string;
  address?: string;
  /** ISO time the customer wants it. */
  scheduledFor?: string;
  notes?: string;
}

/**
 * The order as a WhatsApp message (WhatsApp renders *text* as bold). Prices are for the customer's reference only:
 * this order is not placed in our system, so staff confirm the final bill in the chat.
 */
export function whatsappOrderText(
  restaurant: string,
  o: WhatsappOrder,
): string {
  const out = [`Hi ${restaurant}, I'd like to order:`, ""];
  for (const l of o.lines) {
    out.push(`• ${l.qty} × ${l.name} — ${formatMoney(l.unitPrice * l.qty)}`);
    if (l.details) out.push(`   ${l.details}`);
  }
  out.push(
    "",
    `Subtotal: ${formatMoney(o.subtotal)}`,
    `${BRAND.region.tax.name}: ${formatMoney(o.tax)}`,
    `*Total: ${formatMoney(o.total)}*`,
  );
  const details: string[] = [];
  if (o.type === "dine_in")
    details.push(
      o.table
        ? `${ORDER_TYPE_LABEL.dine_in} · Table ${o.table}`
        : ORDER_TYPE_LABEL.dine_in,
    );
  else if (o.type) details.push(ORDER_TYPE_LABEL[o.type]);
  if (o.scheduledFor) details.push(`For: ${formatWhen(o.scheduledFor)}`);
  if (o.name?.trim()) details.push(`Name: ${o.name.trim()}`);
  if (o.address?.trim()) details.push(`Address: ${o.address.trim()}`);
  if (o.notes?.trim()) details.push(`Notes: ${o.notes.trim()}`);
  if (details.length) out.push("", ...details);
  return out.join("\n");
}
