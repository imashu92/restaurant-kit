"use client";

import { usePathname } from "next/navigation";
import { FaChevronRight } from "react-icons/fa6";
import { formatINR } from "../lib/money";
import { useCart } from "./cart-context";

/** Sticky "view cart" bar for thumb reach on phones. */
export function CartBar({ paths = ["/"] }: { paths?: string[] }) {
  const { count, totals, setDrawerOpen, ready } = useCart();
  const pathname = usePathname();
  if (!paths.includes(pathname) || !ready || count === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        className="btn-primary animate-bar-in pointer-events-auto mx-auto flex w-full max-w-md !min-h-14 justify-between !rounded-2xl !px-5 text-base shadow-xl"
      >
        <span key={count} className="animate-tick">
          {count} {count === 1 ? "item" : "items"} ·{" "}
          {formatINR(totals.subtotal)}
        </span>
        <span className="inline-flex items-center gap-2">
          View cart <FaChevronRight size={12} aria-hidden />
        </span>
      </button>
    </div>
  );
}
