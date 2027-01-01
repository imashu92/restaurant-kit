"use client";

import { BRAND } from "@brand/config";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { FaMinus, FaPlus, FaXmark } from "react-icons/fa6";
import { formatMoney } from "../lib/money";
import { CookingPot } from "../ui/cooking-pot";
import { VegMark } from "../ui/veg-mark";
import { useCart } from "./cart-context";
import { ClosedMessage } from "./ordering-notice";
import { useCartWhatsappOrder, WhatsAppOrderButton } from "./whatsapp-order";

/** Minus, amount, plus. Going below 1 is how a dish leaves the cart. */
export function Stepper({
  qty,
  onChange,
  label,
}: {
  qty: number;
  /** Gets the new amount. 0 means remove it. */
  onChange: (q: number) => void;
  /** The dish, for screen readers: "Add one Margherita". */
  label: string;
}) {
  return (
    <div className="inline-flex h-11 items-center rounded-full border border-primary/40 bg-white text-primary">
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-primary/5"
        onClick={() => onChange(qty - 1)}
        aria-label={`Remove one ${label}`}
      >
        <FaMinus size={12} aria-hidden />
      </button>
      <span
        className="min-w-6 text-center text-sm font-bold tabular-nums"
        aria-live="polite"
      >
        <span key={qty} className="inline-block animate-tick">
          {qty}
        </span>
      </span>
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-primary/5 disabled:opacity-40"
        onClick={() => onChange(qty + 1)}
        disabled={qty >= BRAND.maxQty}
        aria-label={`Add one more ${label}`}
      >
        <FaPlus size={12} aria-hidden />
      </button>
    </div>
  );
}

/** The cart, sliding up from the bottom of a phone. Opens from the header and the cart bar. */
export function CartDrawer() {
  const { drawerOpen, setDrawerOpen, lines, totals, canOrder, setQty, clear } =
    useCart();
  const whatsappOrder = useCartWhatsappOrder();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // The native dialog traps focus, closes on Escape and hands focus back; CSS animates it both ways.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!drawerOpen || !dialog) return;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const close = () => setDrawerOpen(false);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Your cart"
      className="cart-sheet bg-canvas text-ink shadow-2xl"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // The inner panel fills the dialog, so a click on the dialog itself is a click on the backdrop.
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="flex max-h-[88dvh] flex-col overflow-y-auto sm:h-full sm:max-h-none">
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-2xl">Your order</h2>
          <button
            type="button"
            onClick={close}
            className="btn-ghost -mr-2 size-11 !px-0"
            aria-label="Close cart"
          >
            <FaXmark aria-hidden />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <CookingPot state="resting" className="size-28" />
            <p className="font-display text-xl">Your cart is empty</p>
            <p className="text-sm text-muted">
              Pick something delicious from the menu.
            </p>
            <button type="button" className="btn-primary" onClick={close}>
              Browse the menu
            </button>
          </div>
        ) : (
          <>
            <ul className="min-h-28 flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-5">
              {lines.map(({ item, qty }) => (
                <li key={item.id} className="flex items-start gap-3 py-4">
                  <VegMark veg={item.veg} className="mt-1" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug">{item.name}</p>
                    <p className="text-sm text-muted">
                      {formatMoney(item.price)} each
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Stepper
                      qty={qty}
                      onChange={(q) => setQty(item.id, q)}
                      label={item.name}
                    />
                    <p className="font-semibold tabular-nums">
                      {formatMoney(item.price * qty)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="shrink-0 space-y-2 border-t border-line bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-sm">
              <Row label="Subtotal" value={formatMoney(totals.subtotal)} />
              <Row
                label={BRAND.region.tax.name}
                value={formatMoney(totals.tax)}
              />
              <Row label="Total" value={formatMoney(totals.total)} strong />
              <ClosedMessage className="mt-3 rounded-xl bg-accent/25 p-3" />
              <button
                type="button"
                disabled={!canOrder}
                onClick={() => {
                  router.push("/checkout");
                  close();
                }}
                className="btn-primary mt-3 w-full !min-h-12 text-base"
              >
                Continue to checkout
              </button>
              {whatsappOrder && <WhatsAppOrderButton order={whatsappOrder} />}
              <button
                type="button"
                onClick={clear}
                className="btn-ghost w-full text-muted"
              >
                Clear cart
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

export function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${strong ? "text-base font-bold" : "text-muted"}`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
