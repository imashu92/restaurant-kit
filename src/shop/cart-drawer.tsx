"use client";

import { BRAND } from "@brand/config";
import { useRouter } from "next/navigation";
import { FaMinus, FaPlus } from "react-icons/fa6";
import { choicesText } from "../lib/choices";
import { formatMoney } from "../lib/money";
import { CookingPot } from "../ui/cooking-pot";
import { Sheet, SheetBody, SheetFooter } from "../ui/sheet";
import { VegMark } from "../ui/veg-mark";
import { useCart, type CartLine } from "./cart-context";
import { ClosedMessage } from "./ordering-notice";
import { useCartWhatsappOrder, WhatsAppOrderButton } from "./whatsapp-order";

/** Minus, amount, plus. Going below 1 is how a dish leaves the cart. */
export function Stepper({
  qty,
  onChange,
  label,
  max = BRAND.maxQty,
}: {
  qty: number;
  /** Gets the new amount. 0 means remove it. */
  onChange: (q: number) => void;
  /** The dish, for screen readers: "Add one Margherita". */
  label: string;
  /** Most of it there can be. Normally `BRAND.maxQty`. */
  max?: number;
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
        disabled={qty >= max}
        aria-label={`Add one more ${label}`}
      >
        <FaPlus size={12} aria-hidden />
      </button>
    </div>
  );
}

/** Lines that can no longer be ordered, each with its own way out. Draws nothing when there are none. */
export function BlockedLines({ className = "" }: { className?: string }) {
  const { blocked, setQty } = useCart();
  if (!blocked.length) return null;
  return (
    <div
      role="alert"
      className={`rounded-xl bg-primary/10 p-3 text-sm ${className}`}
    >
      <p className="font-semibold text-primary-dark">
        Take {blocked.length === 1 ? "this" : "these"} out to order the rest
      </p>
      <ul>
        {blocked.map((l) => (
          <li key={l.key} className="flex items-center gap-3">
            <p className="min-w-0 flex-1 py-1 wrap-anywhere">
              <span className="font-medium">{l.name}</span>
              <span className="block text-ink/75">{l.reason}</span>
            </p>
            <button
              type="button"
              className="tap shrink-0 justify-center font-semibold text-primary-dark"
              aria-label={`Take out ${l.name}`}
              onClick={() => setQty(l.key, 0)}
            >
              Take out
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The cart, sliding up from the bottom of a phone. Opens from the header and the cart bar. */
export function CartDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    lines,
    blocked,
    totals,
    canOrder,
    setQty,
    clear,
  } = useCart();
  const whatsappOrder = useCartWhatsappOrder();
  const router = useRouter();
  const close = () => setDrawerOpen(false);

  return (
    <Sheet
      open={drawerOpen}
      onClose={close}
      label="Your cart"
      title="Your order"
      closeLabel="Close cart"
    >
      {lines.length + blocked.length === 0 ? (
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
          <SheetBody>
            <BlockedLines className="mt-4" />
            <ul className="divide-y divide-line">
              {lines.map((l) => (
                <li key={l.key} className="flex items-start gap-3 py-4">
                  <VegMark veg={l.veg} className="mt-1" />
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p className="font-medium leading-snug">{l.item.name}</p>
                    {choicesText(l) && (
                      <p className="text-sm">{choicesText(l)}</p>
                    )}
                    <p className="text-sm text-muted">
                      {formatMoney(l.unitPrice)} each
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Stepper
                      qty={l.qty}
                      max={l.maxQty}
                      onChange={(q) => setQty(l.key, q)}
                      label={lineLabel(l)}
                    />
                    <p className="font-semibold tabular-nums">
                      {formatMoney(l.unitPrice * l.qty)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </SheetBody>
          <SheetFooter className="space-y-2 text-sm">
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
          </SheetFooter>
        </>
      )}
    </Sheet>
  );
}

/** "Paneer Roll, Large · Hot": tells two lines of the same dish apart for screen readers. */
export const lineLabel = (l: CartLine) =>
  [l.item.name, choicesText(l)].filter(Boolean).join(", ");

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
