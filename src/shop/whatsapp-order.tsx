"use client";

import { FaWhatsapp } from "react-icons/fa6";
import { RESTAURANT } from "@brand/config";
import {
  whatsappLink,
  whatsappOrderText,
  type WhatsappOrder,
} from "../lib/whatsapp";

/**
 * Opens the customer's WhatsApp with the cart written out as a message to the restaurant.
 * This does NOT place an order in our system: staff take it from the chat.
 */
export function WhatsAppOrderButton({
  order,
  className = "",
  onClick,
}: {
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
