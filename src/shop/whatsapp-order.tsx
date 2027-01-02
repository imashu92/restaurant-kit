"use client";

import { FaWhatsapp } from "react-icons/fa6";
import { RESTAURANT } from "@brand/config";
import {
  whatsappLink,
  whatsappOrderText,
  type WhatsappOrder,
} from "../lib/whatsapp";
import { choicesText } from "../lib/choices";
import { useCart, type CartLine } from "./cart-context";

/** Cart lines the way the message shows them. */
export const whatsappLines = (lines: CartLine[]): WhatsappOrder["lines"] =>
  lines.map((l) => ({
    name: l.item.name,
    details: choicesText(l),
    qty: l.qty,
    unitPrice: l.unitPrice,
  }));

/** The current cart as a WhatsApp order, or null while it can't be ordered: empty, still loading, closed, or a line has to go. */
export function useCartWhatsappOrder(): WhatsappOrder | null {
  const { ready, lines, blocked, totals, table, ordering } = useCart();
  if (!ready || !lines.length || blocked.length || ordering?.open === false)
    return null;
  return {
    lines: whatsappLines(lines),
    ...totals,
    table,
    type: table ? "dine_in" : undefined,
  };
}

/** Footer link: carries the cart when there is one, otherwise opens an empty chat for questions. */
export function WhatsAppChatLink({ className }: { className?: string }) {
  const order = useCartWhatsappOrder();
  return (
    <a
      href={whatsappLink(
        RESTAURANT.phone,
        order ? whatsappOrderText(RESTAURANT.name, order) : undefined,
      )}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      <FaWhatsapp className="text-[#25D366]" aria-hidden />{" "}
      {order ? "Order on WhatsApp" : "WhatsApp"}
    </a>
  );
}

/**
 * Opens the customer's WhatsApp with the cart written out as a message to the restaurant.
 * This does NOT place an order in our system: staff take it from the chat.
 */
export function WhatsAppOrderButton({
  order,
  className = "",
  onClick,
}: {
  /** The cart from `useCartWhatsappOrder()`, or your own. */
  order: WhatsappOrder;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <a
      href={whatsappLink(
        RESTAURANT.phone,
        whatsappOrderText(RESTAURANT.name, order),
      )}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`btn w-full border border-[#128C7E] bg-white text-[#075E54] hover:bg-[#25D366]/10 ${className}`}
    >
      <FaWhatsapp aria-hidden className="text-[#128C7E]" size={18} />
      Order on WhatsApp
    </a>
  );
}
