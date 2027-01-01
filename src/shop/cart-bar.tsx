"use client";

import { usePathname } from "next/navigation";
import { FaChevronRight, FaWhatsapp } from "react-icons/fa6";
import { BRAND, RESTAURANT } from "@brand/config";
import { formatMoney } from "../lib/money";
import { whatsappLink, whatsappOrderText } from "../lib/whatsapp";
import { useCart } from "./cart-context";
import { useCartWhatsappOrder } from "./whatsapp-order";

/** Sticky bar for thumb reach on phones: view the cart, or send it on WhatsApp without leaving the menu. */
export function CartBar({
  paths = ["/"],
}: {
  /** The pages it shows on. */
  paths?: string[];
}) {
  const { ready, count, blocked, totals, setDrawerOpen } = useCart();
  const order = useCartWhatsappOrder();
  const pathname = usePathname();
  if (!paths.includes(pathname) || !ready || count + blocked.length === 0)
    return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto mx-auto flex max-w-md animate-bar-in gap-2">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="btn-primary min-w-0 flex-1 !min-h-14 justify-between !rounded-2xl text-left shadow-xl"
        >
          <span>
            <span className="block text-base leading-tight">View cart</span>
            <span
              key={count}
              className="block animate-tick text-sm font-medium tabular-nums leading-tight"
            >
              {blocked.length ? (
                "Something in it has changed"
              ) : (
                <>
                  {count} {count === 1 ? "item" : "items"} ·{" "}
                  {formatMoney(totals.total)}{" "}
                  <span className="whitespace-nowrap font-normal">
                    incl. {BRAND.region.tax.name}
                  </span>
                </>
              )}
            </span>
          </span>
          <FaChevronRight size={14} className="shrink-0" aria-hidden />
        </button>
        {order && (
          <a
            href={whatsappLink(
              RESTAURANT.phone,
              whatsappOrderText(RESTAURANT.name, order),
            )}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Order on WhatsApp"
            className="btn !min-h-14 shrink-0 !rounded-2xl border border-[#128C7E] bg-white !px-4 text-[#075E54] shadow-xl hover:bg-[#e9fbf0]"
          >
            <FaWhatsapp aria-hidden className="text-[#128C7E]" size={20} />
            WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
