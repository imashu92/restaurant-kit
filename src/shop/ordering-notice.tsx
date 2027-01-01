"use client";

import { BRAND } from "@brand/config";
import { usePathname } from "next/navigation";
import { FaClock } from "react-icons/fa6";
import { useRefreshWhenDue } from "../live/refresh-when-due";
import { useCart } from "./cart-context";

/** Why orders can't be placed now and when they can. Shows nothing while the restaurant takes orders. */
export function ClosedMessage({ className = "" }: { className?: string }) {
  const { ordering, table } = useCart();
  if (!ordering || ordering.open) return null;
  return (
    <p
      role="status"
      className={`flex items-start gap-3 text-sm text-ink ${className}`}
    >
      <FaClock aria-hidden className="mt-0.5 shrink-0 text-accent-ink" />
      <span>
        <strong className="block">{ordering.title}</strong>
        {ordering.detail}
        {BRAND.bulk && " You can order now for a later time."}
        {table && " At a table? Please ask our staff."}
      </span>
    </p>
  );
}

/** The same message as a strip under the header. Put it in the shop layout: it also keeps the open/closed state fresh. */
export function OrderingNotice({
  paths = ["/"],
}: {
  /** The pages it shows on. Checkout has its own message. */
  paths?: string[];
}) {
  const { ordering } = useCart();
  const pathname = usePathname();
  useRefreshWhenDue(ordering);
  if (!paths.includes(pathname)) return null;
  return (
    <div className="bg-accent/25 empty:hidden">
      <ClosedMessage className="mx-auto max-w-5xl px-4 py-3" />
    </div>
  );
}
