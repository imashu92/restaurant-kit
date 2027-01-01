"use client";

import { BRAND } from "@brand/config";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaMagnifyingGlass, FaPlus } from "react-icons/fa6";
import { CATEGORIES } from "@brand/menu";
import type { MenuItem } from "../lib/menu-types";
import { DishImage } from "../ui/dish-art";
import { Spice } from "../ui/spice";
import { VegMark } from "../ui/veg-mark";
import { formatMoney } from "../lib/money";
import { flyToCart } from "../lib/fly-to-cart";
import { useCart } from "./cart-context";
import { Stepper } from "./cart-drawer";

function MenuCard({
  item,
  soldOut,
  priority,
}: {
  item: MenuItem;
  soldOut: boolean;
  priority: boolean;
}) {
  const { qtyOf, setQty, ready } = useCart();
  const photoRef = useRef<HTMLDivElement>(null);
  const qty = ready ? qtyOf(item.id) : 0;
  return (
    <li className={`card reveal group flex gap-4 rounded-3xl p-4`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <VegMark veg={item.veg} />
          {item.tag && (
            <span className="rounded-full bg-accent/25 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-accent-ink">
              {item.tag}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 font-display text-xl font-semibold leading-tight">
          {item.name}
        </h3>
        <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
          {item.serves} <Spice level={item.spice} />
        </p>
        <p className="mt-2 text-sm text-ink/75">{item.description}</p>
        <p className="mt-2 text-lg font-bold tabular-nums">
          {formatMoney(item.price)}
        </p>
      </div>
      <div className="flex w-32 shrink-0 flex-col items-center gap-2 sm:w-36">
        <div
          ref={photoRef}
          className="relative aspect-square w-full overflow-hidden rounded-2xl bg-canvas-dark"
        >
          <div
            className={`size-full transition-transform duration-500 ease-out-soft group-hover:scale-107 ${soldOut ? "opacity-50 grayscale" : ""}`}
          >
            <DishImage item={item} sizes="144px" priority={priority} />
          </div>
        </div>
        {soldOut ? (
          <span className="btn bg-canvas-dark text-muted">Sold out</span>
        ) : qty > 0 ? (
          <Stepper
            qty={qty}
            onChange={(q) => setQty(item.id, q)}
            label={item.name}
          />
        ) : (
          <button
            type="button"
            className="btn-outline w-full uppercase tracking-wide disabled:opacity-100"
            // Until the saved cart is restored, adding could overwrite the quantity already in it.
            disabled={!ready}
            onClick={() => {
              flyToCart(photoRef.current);
              setQty(item.id, 1);
            }}
          >
            Add <FaPlus size={10} aria-hidden />
          </button>
        )}
      </div>
    </li>
  );
}

/** The menu: search, category tabs that follow the page, and a card for every dish. */
export function MenuBrowser({
  items,
  soldOutIds,
}: {
  /** The dishes, from `loadMenu`. */
  items: MenuItem[];
  /** Ids of dishes that can't be ordered now. They stay visible. */
  soldOutIds: string[];
}) {
  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [active, setActive] = useState<string>(CATEGORIES[0].id);
  const soldOut = useMemo(() => new Set(soldOutIds), [soldOutIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!vegOnly || i.veg) &&
        (!q || `${i.name} ${i.description}`.toLowerCase().includes(q)),
    );
  }, [items, query, vegOnly]);

  const sections = CATEGORIES.map((c) => ({
    ...c,
    items: filtered.filter((i) => i.category === c.id),
  })).filter((c) => c.items.length > 0);

  const sectionIds = sections.map((s) => s.id).join();

  // Highlight the category tab for whichever section is on screen.
  useEffect(() => {
    const els = sections
      .map((s) => document.getElementById(`cat-${s.id}`))
      .filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id.replace("cat-", ""));
      },
      { rootMargin: "-140px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sectionIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // Slide the dark pill to the active tab, and keep that tab in view as the page scrolls.
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    const tab = nav?.querySelector<HTMLElement>("[aria-current]");
    if (!nav || !pill) return;
    if (!tab) {
      pill.style.opacity = "0";
      return;
    }
    const place = () => {
      pill.style.opacity = "1";
      pill.style.width = `${tab.offsetWidth}px`;
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      nav.dataset.pill = "";
    };
    // Also fires once straight away, and again when the web font changes the tab widths.
    const ro = new ResizeObserver(place);
    ro.observe(tab);
    nav.scrollTo({
      left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2,
      behavior: "smooth",
    });
    return () => ro.disconnect();
  }, [active, sectionIds]);

  return (
    <section
      id="menu"
      className="scroll-mt-[-7rem]"
      aria-labelledby="menu-heading"
    >
      <h2 id="menu-heading" className="sr-only">
        Menu
      </h2>
      <div className="sticky top-16 z-20 -mx-4 border-b border-line bg-canvas/95 px-4 pb-3 pt-3 backdrop-blur">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Search the menu</span>
            <FaMagnifyingGlass
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={BRAND.searchPlaceholder}
              className="field !pl-10"
            />
          </label>
          <button
            type="button"
            role="switch"
            aria-checked={vegOnly}
            onClick={() => setVegOnly((v) => !v)}
            className={`btn shrink-0 border ${vegOnly ? "border-success bg-success/10 text-success" : "border-line bg-white text-ink/70"}`}
          >
            <VegMark veg /> Veg
          </button>
        </div>
        <nav
          ref={navRef}
          aria-label="Menu categories"
          className="group/nav relative -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
        >
          <span
            ref={pillRef}
            aria-hidden
            className="absolute left-0 top-0 h-11 rounded-full bg-ink opacity-0 transition-[transform,width] duration-400 ease-out-soft"
          />
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#cat-${s.id}`}
              aria-current={active === s.id ? "true" : undefined}
              className={`relative shrink-0 rounded-full px-4 py-3 text-sm font-semibold transition-colors duration-300 ${
                active === s.id
                  ? // The pill draws the background once it has been placed.
                    "bg-ink text-canvas group-data-pill/nav:bg-transparent"
                  : "text-ink/75 hover:bg-canvas-dark"
              }`}
            >
              {s.name}
            </a>
          ))}
        </nav>
      </div>

      {sections.length === 0 && (
        <p className="py-16 text-center text-muted">
          Nothing matches “{query}”. Try a different search.
        </p>
      )}

      {sections.map((s, si) => (
        <div key={s.id} id={`cat-${s.id}`} className="pt-8">
          <h3 className="font-display text-3xl font-bold">{s.name}</h3>
          <p className="mb-4 text-sm text-muted">{s.blurb}</p>
          <ul className="grid gap-3 lg:grid-cols-2">
            {s.items.map((item, ii) => (
              <MenuCard
                key={item.id}
                item={item}
                soldOut={soldOut.has(item.id)}
                priority={si === 0 && ii < 2}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
