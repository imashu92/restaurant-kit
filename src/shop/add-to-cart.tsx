"use client";

import { useState } from "react";
import { FaPlus } from "react-icons/fa6";
import { BRAND } from "@brand/config";
import { hasChoices, isSoldOut, type Selection } from "../lib/choices";
import type { MenuItem } from "../lib/menu-types";
import { useCart } from "./cart-context";
import { Stepper } from "./cart-drawer";
import { ChoiceSheet } from "./choice-sheet";

/**
 * The button on a dish. Adds with one tap and turns into minus and plus; for a dish with sizes or choices it asks for those first.
 * Use it in your own menu layouts, so that new kinds of dishes work there too.
 */
export function AddToCart({
  item,
  soldOut = false,
  vegOnly = false,
  onAdd,
  className = "",
}: {
  /** From `loadMenu`. */
  item: MenuItem;
  /** Only needed if `item` doesn't come from `loadMenu`, which marks sold-out dishes itself. */
  soldOut?: boolean;
  /** Leaves non-veg extras out of the choices. */
  vegOnly?: boolean;
  /** Called when a dish goes into the cart from here: for `flyToCart`, for example. */
  onAdd?: () => void;
  /** Added to the "Add" button. */
  className?: string;
}) {
  const { ready, lines, qtyOf, add, setQty, setDrawerOpen } = useCart();
  // Counts up each time the sheet opens, so it starts empty. 0: never opened, so not on the page.
  const [visit, setVisit] = useState(0);
  const [open, setOpen] = useState(false);
  const qty = ready ? qtyOf(item.id) : 0;
  const choices = hasChoices(item);
  // Anything else in the cart was put there when the dish still had choices. Only the cart can change that.
  const plain = !choices && lines.find((l) => l.key === item.id)?.qty === qty;

  if (soldOut || isSoldOut(item))
    return (
      <span className="btn shrink-0 bg-canvas-dark text-muted">Sold out</span>
    );
  if (qty > 0 && plain)
    return (
      <Stepper
        qty={qty}
        onChange={(q) => setQty(item.id, q)}
        label={item.name}
      />
    );

  const put = (selection?: Selection) => {
    onAdd?.();
    add(item.id, selection);
  };
  return (
    <>
      <button
        type="button"
        className={`btn-outline disabled:opacity-100 ${className}`}
        aria-label={`Add ${item.name}`}
        aria-haspopup={choices ? "dialog" : undefined}
        // Until the saved cart is restored, adding could overwrite the quantity already in it.
        disabled={!ready || qty >= BRAND.maxQty}
        onClick={() => {
          if (!choices) return put();
          setVisit((n) => n + 1);
          setOpen(true);
        }}
      >
        Add <FaPlus size={10} aria-hidden />
      </button>
      {qty > 0 && (
        <button
          type="button"
          className="tap justify-center text-sm font-semibold text-muted"
          onClick={() => setDrawerOpen(true)}
          aria-label={`${qty} ${item.name} in your cart. Open the cart`}
        >
          {qty} in cart
        </button>
      )}
      {visit > 0 && (
        <ChoiceSheet
          key={visit}
          item={item}
          open={open}
          vegOnly={vegOnly}
          onClose={() => setOpen(false)}
          onAdd={(selection) => {
            setOpen(false);
            put(selection);
          }}
        />
      )}
    </>
  );
}
