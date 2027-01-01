"use client";

import { BRAND } from "@brand/config";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FaLock, FaStore } from "react-icons/fa6";
import { CookingPot } from "../ui/cooking-pot";
import { VegMark } from "../ui/veg-mark";
import { choicesText } from "../lib/choices";
import { formatMoney } from "../lib/money";
import { rememberOrder } from "../lib/my-orders";
import { ORDER_TYPE_LABEL } from "../lib/order-copy";
import type { OrderType } from "../lib/orders";
import { earliestTime, parseLocalTime, toLocalInput } from "../lib/schedule";
import { ONLINE_PAYMENTS_ENABLED } from "../lib/payments";
import { useCart } from "./cart-context";
import { BlockedLines, lineLabel, Row, Stepper } from "./cart-drawer";
import { ClosedMessage } from "./ordering-notice";
import { whatsappLines, WhatsAppOrderButton } from "./whatsapp-order";

const TYPE_HINT: Record<OrderType, string> = {
  dine_in: "Served to your table",
  takeaway: "Pick up at the counter",
  delivery: "Brought to your door",
};
const PROFILE_KEY = `${BRAND.id}.profile.v1`;

/** Everything needed to place the order in the cart: how, when, who, and the bill. Settings come from `BRAND`. */
export function CheckoutForm() {
  const router = useRouter();
  const {
    ready,
    lines,
    blocked,
    packs,
    bulk,
    totals,
    ordering,
    canOrder,
    table,
    setTable,
    setQty,
    clear,
  } = useCart();
  const [type, setType] = useState<OrderType | null>(null);
  const [name, setName] = useState(() => readProfile().name);
  const [phone, setPhone] = useState(() => readProfile().phone);
  const [tableInput, setTableInput] = useState<string | null>(null);
  const [address, setAddress] = useState(() => readProfile().address);
  const [when, setWhen] = useState("");
  // The earliest time offered; the server checks again when the order arrives.
  const [openedAt] = useState(() => new Date());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<{
    message: string;
    field?: string;
    /** Refused because orders have stopped. */
    closed?: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Default to dine-in when the customer arrived via a table QR code.
  const effectiveType: OrderType =
    type ??
    (table && BRAND.orderTypes.includes("dine_in")
      ? "dine_in"
      : BRAND.defaultOrderType);
  const delivery = effectiveType === "delivery";
  // A guest at a table is found by the table number, so name and phone are up to them.
  const anonymous = effectiveType === "dine_in";
  const optional = anonymous ? " (optional)" : "";
  const closed = ordering?.open === false ? ordering : null;
  const mustBook = bulk || !!closed;
  const earliest = () => {
    const soonest = earliestTime(openedAt, packs, BRAND.bulk!);
    const resumes = closed && new Date(closed.resumesAt);
    return resumes && resumes > soonest ? resumes : soonest;
  };
  const effectiveTable =
    effectiveType === "dine_in" ? (tableInput ?? table ?? "") : "";

  if (!ready)
    return <p className="py-20 text-center text-muted">Loading your cart…</p>;
  if (lines.length + blocked.length === 0) {
    return (
      <div className="py-20 text-center">
        <CookingPot state="resting" className="mx-auto size-32" />
        <p className="font-display text-2xl">Your cart is empty</p>
        <Link href="/#menu" className="btn-primary mt-4">
          Browse the menu
        </Link>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: effectiveType,
          table: effectiveTable || undefined,
          name,
          phone,
          address: delivery ? address : undefined,
          when: when || undefined,
          notes: notes || undefined,
          items: lines.map((l) => ({
            itemId: l.item.id,
            qty: l.qty,
            ...l.selection,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError({
          message: data.error ?? "Something went wrong. Please try again.",
          field: data.field,
          closed: data.closed,
        });
        // Orders stopped, or the menu changed, while this page was open: show it everywhere.
        if (res.status === 409) router.refresh();
        return;
      }
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ name, phone, address }),
      );
      if (effectiveType === "dine_in" && effectiveTable)
        setTable(effectiveTable.toUpperCase());
      rememberOrder(data.order.id);
      clear();
      router.push(`/order/${data.order.id}`);
    } catch {
      setError({
        message: "You seem to be offline. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="space-y-6">
        <fieldset className="card p-5">
          <legend className="sr-only">How would you like your order?</legend>
          <h2 className="font-display text-xl">How would you like it?</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {BRAND.orderTypes.map((value) => (
              <label
                key={value}
                className={`cursor-pointer rounded-xl border p-3.5 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                  effectiveType === value
                    ? "border-primary bg-primary/5"
                    : "border-line hover:bg-canvas-dark/50"
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value={value}
                  checked={effectiveType === value}
                  onChange={() => setType(value)}
                  className="sr-only"
                />
                <span className="block font-semibold">
                  {ORDER_TYPE_LABEL[value]}
                </span>
                <span className="block text-xs text-muted">
                  {TYPE_HINT[value]}
                </span>
              </label>
            ))}
          </div>
          {effectiveType === "dine_in" && (
            <label className="mt-4 block">
              <span className="text-sm font-medium">Table number</span>
              <input
                className="field mt-1 uppercase"
                value={tableInput ?? table ?? ""}
                onChange={(e) =>
                  setTableInput(
                    e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 4),
                  )
                }
                placeholder="e.g. 5"
                inputMode="text"
                autoComplete="off"
                required
                aria-invalid={error?.field === "table"}
              />
            </label>
          )}
          {delivery && (
            <label className="mt-4 block">
              <span className="text-sm font-medium">Delivery address</span>
              <textarea
                className="field mt-1 py-2.5"
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House or flat, street, area and a landmark"
                autoComplete="street-address"
                required
                minLength={10}
                maxLength={300}
                aria-invalid={error?.field === "address"}
              />
            </label>
          )}
          {BRAND.bulk && (
            <label className="mt-4 block">
              <span className="text-sm font-medium">
                {mustBook ? "Date and time" : "Date and time (optional)"}
              </span>
              <input
                type="datetime-local"
                className="field mt-1"
                value={when}
                min={toLocalInput(earliest())}
                onChange={(e) => setWhen(e.target.value)}
                required={mustBook}
                aria-invalid={error?.field === "when"}
              />
              <span className="mt-1 block text-xs text-muted">
                {bulk
                  ? `This is a bulk order (${packs} ${BRAND.bulk.unit.many}), so we need at least ${BRAND.bulk.leadHours} hours' notice.`
                  : closed
                    ? "We're not taking orders for now, so choose a later time."
                    : "Leave empty to get it as soon as it's ready."}
              </span>
            </label>
          )}
        </fieldset>

        <div className="card space-y-4 p-5">
          <h2 className="font-display text-xl">Your details</h2>
          <label className="block">
            <span className="text-sm font-medium">Name{optional}</span>
            <input
              className="field mt-1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required={!anonymous}
              minLength={2}
              maxLength={60}
              aria-invalid={error?.field === "name"}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Mobile number{optional}</span>
            <input
              className="field mt-1"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder={BRAND.region.phone.hint}
              required={!anonymous}
              aria-invalid={error?.field === "phone"}
            />
            <span className="mt-1 block text-xs text-muted">
              So we can reach you if there's a question about your order.
            </span>
          </label>
          <label className="block">
            <span className="text-sm font-medium">
              Cooking notes (optional)
            </span>
            <textarea
              className="field mt-1 py-2.5"
              rows={2}
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Less spicy, no onion, allergies…"
            />
          </label>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-xl">Payment</h2>
          <div className="mt-3 space-y-3">
            <label className="flex items-start gap-3 rounded-xl border border-primary bg-primary/5 p-3.5">
              <input
                type="radio"
                name="pay"
                defaultChecked
                readOnly
                className="mt-1 accent-primary"
              />
              <span>
                <span className="flex items-center gap-2 font-semibold">
                  <FaStore aria-hidden />{" "}
                  {delivery ? "Pay on delivery" : "Pay at the counter"}
                </span>
                <span className="block text-sm text-muted">
                  {delivery
                    ? `${BRAND.region.payInPerson} when your order arrives.`
                    : `${BRAND.region.payInPerson} once you've enjoyed your meal.`}
                </span>
              </span>
            </label>
            {/* PLACEHOLDER: enable via ONLINE_PAYMENTS_ENABLED once lib/payments.ts is implemented. */}
            <label className="flex items-start gap-3 rounded-xl border border-line p-3.5 opacity-60">
              <input type="radio" name="pay" disabled className="mt-1" />
              <span>
                <span className="flex items-center gap-2 font-semibold">
                  <FaLock aria-hidden /> Pay online
                  {!ONLINE_PAYMENTS_ENABLED && (
                    <span className="rounded-full bg-canvas-dark px-2 py-0.5 text-[11px] font-bold uppercase text-muted">
                      Coming soon
                    </span>
                  )}
                </span>
                <span className="block text-sm text-muted">
                  Pay securely from your phone.
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>

      <aside className="card h-fit space-y-3 p-5 lg:sticky lg:top-24">
        <h2 className="font-display text-xl">Order summary</h2>
        <BlockedLines />
        <ul className="divide-y divide-line">
          {lines.map((l) => (
            <li
              key={l.key}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 py-3 text-sm"
            >
              <VegMark veg={l.veg} />
              <span className="font-medium">{l.item.name}</span>
              <span className="font-semibold tabular-nums">
                {formatMoney(l.unitPrice * l.qty)}
              </span>
              {choicesText(l) && (
                <span className="col-span-2 col-start-2">{choicesText(l)}</span>
              )}
              <span className="col-start-2">
                <Stepper
                  qty={l.qty}
                  max={l.maxQty}
                  onChange={(q) => setQty(l.key, q)}
                  label={lineLabel(l)}
                />
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 border-t border-line pt-3 text-sm">
          <Row label="Subtotal" value={formatMoney(totals.subtotal)} />
          <Row label={BRAND.region.tax.name} value={formatMoney(totals.tax)} />
          <Row label="To pay" value={formatMoney(totals.total)} strong />
        </div>
        <ClosedMessage className="rounded-xl bg-accent/25 p-3" />
        {/* Once the message above says it, don't say it twice. */}
        {error && !(error.closed && closed) && (
          <p
            role="alert"
            className="rounded-lg bg-primary/10 p-3 text-sm font-medium text-primary-dark"
          >
            {error.message}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !canOrder}
          className="btn-primary w-full !min-h-12 text-base"
        >
          {busy
            ? "Placing order…"
            : `Place order · ${formatMoney(totals.total)}`}
        </button>
        <p className="text-center text-xs text-muted">
          You won't be charged online.{" "}
          {delivery ? "Pay on delivery." : "Pay at the counter."}
        </p>
        {!closed && !blocked.length && (
          <>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" /> or{" "}
              <span className="h-px flex-1 bg-line" />
            </div>
            <WhatsAppOrderButton
              order={{
                lines: whatsappLines(lines),
                ...totals,
                type: effectiveType,
                table: effectiveTable.toUpperCase() || null,
                name,
                address: delivery ? address : undefined,
                scheduledFor: parseLocalTime(when)?.toISOString(),
                notes,
              }}
            />
            <p className="text-center text-xs text-muted">
              Opens WhatsApp with your order written out. We confirm it in the
              chat; it won&apos;t show on the order tracker.
            </p>
          </>
        )}
      </aside>
    </form>
  );
}

function readProfile(): { name: string; phone: string; address: string } {
  const empty = { name: "", phone: "", address: "" };
  if (typeof window === "undefined") return empty;
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "{}");
    const text = (v: unknown) => (typeof v === "string" ? v : "");
    return {
      name: text(p.name),
      phone: text(p.phone),
      address: text(p.address),
    };
  } catch {
    return empty;
  }
}
