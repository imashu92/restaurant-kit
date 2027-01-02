"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FaCheck } from "react-icons/fa6";
import { useCustomerLive } from "../live/customer-live";
import { PushButton } from "../live/push-button";
import { CookingPot, type CookingPotState } from "../ui/cooking-pot";
import { BRAND, RESTAURANT } from "@brand/config";
import { choicesText } from "../lib/choices";
import { formatMoney } from "../lib/money";
import { deliveryStatus, joinParts, orderSummary } from "../lib/order-copy";
import { rememberOrder } from "../lib/my-orders";
import { isOpenStatus, type OrderStatus } from "../lib/orders";
import type { PublicOrder } from "../lib/public-order";
import { Row } from "./cart-drawer";

const STEPS: { status: OrderStatus; label: string; hint: string }[] = [
  {
    status: "placed",
    label: "Order received",
    hint: "Waiting for the kitchen to confirm",
  },
  {
    status: "accepted",
    label: "Confirmed",
    hint: "The kitchen has your order",
  },
  {
    status: "preparing",
    label: "Being prepared",
    hint: "Your food is on the stove",
  },
  {
    status: "ready",
    label: "Ready",
    hint: "On its way to you / ready for pickup",
  },
  { status: "completed", label: "Completed", hint: "Enjoy your meal!" },
];

const POT: Record<OrderStatus, CookingPotState> = {
  placed: "resting",
  accepted: "resting",
  preparing: "simmering",
  ready: "open",
  completed: "open",
  cancelled: "resting",
};

/** Follows one order from placed to done, and updates by itself. */
export function OrderTracker({
  initial,
  pushAvailable = false,
}: {
  /** The order without private details, from `toPublicOrder`. */
  initial: PublicOrder;
  /** Offers phone notifications. Needs Firebase. */
  pushAvailable?: boolean;
}) {
  const live = useCustomerLive();
  const [polled, setOrder] = useState(initial);
  // Realtime: the Firestore listener delivers every status change instantly; polling is only the fallback.
  const liveOrder = live.orders[initial.id];
  const order = live.status === "live" && liveOrder ? liveOrder : polled;
  const polling = !live.realtime || live.status === "error";
  const [stale, setStale] = useState(false);

  // Opening a saved order link on a new device adds it to that device's notifications.
  useEffect(() => rememberOrder(initial.id), [initial.id]);

  useEffect(() => {
    if (!polling || !isOpenStatus(order.status)) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/orders/${order.id}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelled) {
          setOrder(data.order);
          setStale(false);
        }
      } catch {
        if (!cancelled) setStale(true);
      }
    };
    const id = setInterval(
      () => document.visibilityState === "visible" && tick(),
      5000,
    );
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [order.id, order.status, polling]);

  // Buzz the phone when the food is ready (Android; ignored elsewhere).
  const lastStatus = useRef(order.status);
  useEffect(() => {
    if (lastStatus.current !== order.status && order.status === "ready")
      navigator.vibrate?.([200, 100, 200]);
    lastStatus.current = order.status;
  }, [order.status]);

  const cancelled = order.status === "cancelled";
  const current = STEPS.findIndex((s) => s.status === order.status);

  return (
    <div className="space-y-6">
      <div className="card rounded-3xl p-6 text-center">
        <CookingPot state={POT[order.status]} className="mx-auto size-36" />
        <p className="text-sm font-semibold uppercase tracking-widest text-muted">
          Order number
        </p>
        <p className="font-display text-6xl font-bold text-primary">
          #{order.number}
        </p>
        <p className="mt-2 text-sm text-muted">
          {joinParts(orderSummary(order), order.customer.name)}
        </p>
      </div>

      {cancelled ? (
        <div
          role="status"
          className="card border-primary/40 bg-primary/5 p-5 text-center"
        >
          <p className="font-semibold text-primary-dark">
            This order was cancelled.
          </p>
          <p className="mt-1 text-sm text-muted">
            Sorry about that — please call us on{" "}
            <a className="underline" href={`tel:${RESTAURANT.phone}`}>
              {RESTAURANT.phone}
            </a>
            .
          </p>
        </div>
      ) : (
        <ol className="card rounded-3xl py-2" aria-label="Order progress">
          {STEPS.map((s, i) => {
            const done = i < current || order.status === "completed";
            const now = i === current && order.status !== "completed";
            return (
              <li
                key={s.status}
                aria-current={now ? "step" : undefined}
                className="relative flex items-center gap-3 px-5 py-3.5"
              >
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute left-9 top-1/2 -ml-px h-full w-0.5 bg-line"
                  >
                    <span
                      className={`block size-full origin-top bg-success transition-transform duration-700 ease-out-soft ${done ? "" : "scale-y-0"}`}
                    />
                  </span>
                )}
                <span
                  key={done ? "done" : now ? "now" : "next"}
                  className={`relative grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    done
                      ? "animate-pop bg-success text-white"
                      : now
                        ? "animate-ring bg-accent text-ink"
                        : "bg-canvas-dark text-muted"
                  }`}
                >
                  {done ? <FaCheck aria-hidden /> : i + 1}
                </span>
                <span className={done || now ? "" : "text-muted"}>
                  <span className="block font-semibold">
                    {deliveryStatus(order.type, s.status) ?? s.label}
                  </span>
                  {now && (
                    <span className="block text-sm text-muted">
                      {order.type === "delivery" && s.status === "ready"
                        ? "On its way to your address"
                        : s.hint}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {order.status === "ready" && (
        <p
          role="status"
          className="card border-success/40 bg-success/10 p-4 animate-pop text-center font-semibold text-success"
        >
          {order.type === "delivery"
            ? "Your order is on its way! 🛵"
            : "Your order is ready! 🍽️"}
        </p>
      )}
      {pushAvailable && isOpenStatus(order.status) && (
        <div className="card flex flex-col items-center gap-2 p-4 text-center">
          <p className="text-sm text-muted">
            Want a buzz when your food is ready, even with this page closed?
          </p>
          <PushButton
            endpoint={`/api/orders/${order.id}/push`}
            label="Notify me about this order"
          />
        </div>
      )}
      {stale && isOpenStatus(order.status) && (
        <p className="text-center text-xs text-muted">
          Having trouble refreshing — we'll keep trying.
        </p>
      )}

      <div className="card space-y-3 p-5">
        <h2 className="font-display text-xl">Your order</h2>
        <ul className="divide-y divide-line text-sm">
          {order.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 py-2">
              <span>
                {l.qty} × {l.name}
                {choicesText(l) && (
                  <span className="block text-muted">{choicesText(l)}</span>
                )}
              </span>
              <span className="tabular-nums">
                {formatMoney(l.unitPrice * l.qty)}
              </span>
            </li>
          ))}
        </ul>
        {order.notes && (
          <p className="rounded-lg bg-canvas-dark p-3 text-sm">
            📝 {order.notes}
          </p>
        )}
        <div className="space-y-1.5 border-t border-line pt-3 text-sm">
          <Row label="Subtotal" value={formatMoney(order.subtotal)} />
          <Row label={BRAND.region.tax.name} value={formatMoney(order.tax)} />
          <Row
            label={
              order.payment.status === "paid"
                ? "Paid"
                : order.type === "delivery"
                  ? "To pay on delivery"
                  : "To pay at counter"
            }
            value={formatMoney(order.total)}
            strong
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/#menu" className="btn-outline flex-1">
          Order something else
        </Link>
        <a
          href={`tel:${RESTAURANT.phone}`}
          className="btn-ghost flex-1 border border-line"
        >
          Call the restaurant
        </a>
      </div>
      <p className="text-center text-xs text-muted">
        Bookmark this page to check your order any time.
      </p>
    </div>
  );
}
