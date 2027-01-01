"use client";

import Link from "next/link";
import { FaBagShopping, FaChair } from "react-icons/fa6";
import { NotificationBell } from "../notifications/notification-bell";
import { RESTAURANT } from "@brand/config";
import { useCart } from "./cart-context";

/** Name, table number, notifications and cart. Stays at the top while scrolling. */
export function SiteHeader() {
  const { count, table, setDrawerOpen, ready } = useCart();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3 min-[360px]:gap-3 min-[360px]:px-4">
        <Link
          href="/"
          // Smaller next to a table number, so the name still fits on a phone.
          className={`min-w-0 truncate font-display text-lg leading-11 font-bold tracking-tight text-primary ${table ? "sm:text-2xl sm:leading-11" : "min-[360px]:text-2xl min-[360px]:leading-11"}`}
        >
          {RESTAURANT.name}
        </Link>
        <div className="flex items-center gap-2">
          {table && (
            <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-accent/20 px-2.5 py-1.5 text-xs font-semibold text-ink min-[380px]:inline-flex">
              <FaChair className="hidden sm:block" aria-hidden /> Table {table}
            </span>
          )}
          <NotificationBell mode="customer" href="/notifications" />
          <button
            type="button"
            data-cart-target
            onClick={() => setDrawerOpen(true)}
            className="btn-primary relative !px-4"
            aria-label={`Open cart, ${ready ? count : 0} items`}
          >
            <FaBagShopping aria-hidden />
            <span className="hidden sm:inline">Cart</span>
            <span
              // Remounts on every change, which replays the pop.
              key={count}
              className="grid min-w-5 animate-pop place-items-center rounded-full bg-white px-1 text-xs font-bold text-primary"
              suppressHydrationWarning
            >
              {ready ? count : 0}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
