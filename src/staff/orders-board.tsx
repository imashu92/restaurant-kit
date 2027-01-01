"use client";

import { BRAND } from "@brand/config";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaBell, FaBellSlash, FaLocationDot, FaPhone } from "react-icons/fa6";
import { PushButton } from "../live/push-button";
import { useStaffLive } from "../live/staff-live";
import { VegMark } from "../ui/veg-mark";
import { choicesText } from "../lib/choices";
import { formatMoney } from "../lib/money";
import type { OrderingStatus } from "../lib/opening";
import { deliveryStatus, joinParts, orderPlace } from "../lib/order-copy";
import { phoneHref } from "../lib/region";
import {
  byDue,
  isOpenStatus,
  type Order,
  type OrderStatus,
} from "../lib/orders";
import { OrderingControl } from "./ordering-control";

const TABS = [
  { id: "new", label: "New", match: (o: Order) => o.status === "placed" },
  {
    id: "kitchen",
    label: "In kitchen",
    match: (o: Order) => o.status === "accepted" || o.status === "preparing",
  },
  {
    id: "ready",
    label: BRAND.orderTypes.includes("delivery") ? "Ready / out" : "Ready",
    match: (o: Order) => o.status === "ready",
  },
  { id: "done", label: "Done", match: (o: Order) => !isOpenStatus(o.status) },
] as const;
type TabId = (typeof TABS)[number]["id"];

const NEXT_ACTION: Partial<
  Record<OrderStatus, { to: OrderStatus; label: string }>
> = {
  placed: { to: "accepted", label: "Accept order" },
  accepted: { to: "preparing", label: "Start cooking" },
  preparing: { to: "ready", label: "Mark ready" },
  ready: { to: "completed", label: "Complete" },
};

/** Delivery orders leave the kitchen with a rider instead of waiting at the counter. */
const nextAction = (o: Order) => {
  const action = NEXT_ACTION[o.status];
  if (o.type !== "delivery" || !action) return action;
  if (action.to === "ready") return { ...action, label: "Send out" };
  if (action.to === "completed") return { ...action, label: "Mark delivered" };
  return action;
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "New",
  accepted: "Accepted",
  preparing: "Cooking",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

function ago(iso: string, now: number) {
  const m = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  return `${Math.floor(m / 60)}h ${m % 60}m ago`;
}

/** The kitchen's screen: new orders ring, and one button moves each order to its next step. */
export function OrdersBoard({
  initialOrders,
  ordering,
  pushAvailable = false,
}: {
  /** Orders to show first. With Firebase live updates, pass `[]`. */
  initialOrders: Order[];
  /** From `loadOrdering`. Adds the pause button. */
  ordering?: OrderingStatus;
  /** Offers phone notifications. Needs Firebase. */
  pushAvailable?: boolean;
}) {
  const router = useRouter();
  const live = useStaffLive();
  const [polled, setOrders] = useState(initialOrders);
  // Realtime (Firestore listeners) replaces polling; polling stays as the fallback if listeners fail.
  const liveOk = live.realtime && live.status === "live" && live.ready;
  const polling = !live.realtime || live.status === "error";
  const orders = liveOk ? live.orders : polled;
  const [tab, setTab] = useState<TabId>("new");
  const [alerts, setAlerts] = useState(false);
  const [online, setOnline] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const seen = useRef(new Set(initialOrders.map((o) => o.id)));
  const audioRef = useRef<AudioContext | null>(null);
  const alertsRef = useRef(false);

  const beep = useCallback(() => {
    const ctx = audioRef.current;
    if (!ctx) return;
    [0, 0.22, 0.44].forEach((t, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = i === 2 ? 1175 : 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        ctx.currentTime + t + 0.18,
      );
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.2);
    });
  }, []);

  const enableAlerts = async () => {
    if (alerts) {
      alertsRef.current = false;
      return setAlerts(false);
    }
    // Needs a user gesture to unlock audio + notification permission.
    audioRef.current ??= new AudioContext();
    await audioRef.current.resume();
    if ("Notification" in window && Notification.permission === "default")
      await Notification.requestPermission();
    alertsRef.current = true;
    setAlerts(true);
    beep();
  };

  /** Detects orders we haven't seen yet (chime + notification). */
  const handleIncoming = useCallback(
    (list: Order[]) => {
      const fresh = list.filter(
        (o) => !seen.current.has(o.id) && o.status === "placed",
      );
      list.forEach((o) => seen.current.add(o.id));
      if (fresh.length && alertsRef.current) {
        beep();
        if ("Notification" in window && Notification.permission === "granted") {
          const o = fresh[0];
          new Notification(`New order #${o.number}`, {
            body: `${orderPlace(o)} · ${formatMoney(o.total)}`,
            tag: o.id,
          });
        }
      }
    },
    [beep],
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/owner/orders", { cache: "no-store" });
      if (res.status === 401 || res.status === 403)
        return router.replace("/login?next=/owner");
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { orders: Order[] };
      handleIncoming(data.orders);
      setOrders(data.orders);
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }, [handleIncoming, router]);

  // Live snapshots: the first one only primes `seen` (no chime for orders that already existed).
  const primed = useRef(false);
  useEffect(() => {
    if (!liveOk) return;
    if (!primed.current) {
      primed.current = true;
      live.orders.forEach((o) => seen.current.add(o.id));
      return;
    }
    handleIncoming(live.orders);
  }, [liveOk, live.orders, handleIncoming]);

  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 30000);
    if (!polling) return () => clearInterval(clock);
    const poll = setInterval(
      () => document.visibilityState === "visible" && refresh(),
      4000,
    );
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, polling]);

  const newCount = orders.filter((o) => o.status === "placed").length;
  useEffect(() => {
    document.title = newCount
      ? `(${newCount}) New orders · Staff`
      : "Orders · Staff";
  }, [newCount]);

  async function update(
    id: string,
    body: { status?: OrderStatus; paid?: boolean },
  ) {
    setBusyId(id);
    setActionError("");
    const res = await fetch(`/api/owner/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    setBusyId(null);
    if (!res?.ok) {
      const data = await res?.json().catch(() => ({}));
      setActionError(
        data?.error ?? "Could not update the order. Check your connection.",
      );
    }
    if (polling) await refresh(); // live mode: the listener shows the change on its own
  }

  const matching = orders.filter(TABS.find((t) => t.id === tab)!.match);
  // Work to do: longest waiting first. Finished orders: latest first, as they come.
  const visible = tab === "done" ? matching : [...matching].sort(byDue);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold">Orders</h1>
        <div className="flex items-center gap-3">
          <span
            className={`text-xs font-semibold ${online ? "text-success" : "text-primary"}`}
          >
            ●{" "}
            {live.realtime && !liveOk && !polling
              ? "Connecting…"
              : online
                ? "Live"
                : "Offline — retrying"}
          </span>
          <button
            onClick={enableAlerts}
            className={alerts ? "btn-outline" : "btn-primary"}
            aria-pressed={alerts}
          >
            {alerts ? <FaBell aria-hidden /> : <FaBellSlash aria-hidden />}
            {alerts ? "Alerts on" : "Turn on sound alerts"}
          </button>
        </div>
      </div>
      {ordering && <OrderingControl ordering={ordering} />}
      {pushAvailable && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-canvas-dark p-3 text-sm">
          <span className="flex-1">
            Get a phone notification for every new order, even when this page is
            closed.
          </span>
          <PushButton
            endpoint="/api/owner/push"
            label="Enable push on this device"
          />
        </div>
      )}
      {!alerts && (
        <p className="mb-4 rounded-xl bg-accent/20 p-3 text-sm">
          Tap <strong>Turn on sound alerts</strong> and keep this page open to
          hear a chime for every new order.
        </p>
      )}
      {actionError && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-primary/10 p-3 text-sm font-medium text-primary-dark"
        >
          {actionError}
        </p>
      )}

      <div role="tablist" className="mb-5 flex gap-2 overflow-x-auto">
        {TABS.map((t) => {
          const n = orders.filter(t.match).length;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`btn shrink-0 ${tab === t.id ? "bg-ink text-canvas" : "bg-white text-ink/70 ring-1 ring-line"}`}
            >
              {t.label}
              <span
                className={`rounded-full px-2 text-xs ${
                  t.id === "new" && n > 0
                    ? "bg-primary text-white"
                    : tab === t.id
                      ? "bg-white/20"
                      : "bg-canvas-dark"
                }`}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="card p-10 text-center text-muted">
          No orders here right now.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((o) => {
            const action = nextAction(o);
            const open = isOpenStatus(o.status);
            return (
              <li
                key={o.id}
                className={`card flex flex-col p-4 ${o.status === "placed" ? "ring-2 ring-primary" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-2xl font-semibold">
                      #{o.number}
                    </p>
                    <p className="text-sm font-semibold">{orderPlace(o)}</p>
                    {o.bulk && (
                      <span className="mt-1 inline-block rounded-full bg-accent/25 px-2 py-0.5 text-[11px] font-bold uppercase text-accent-ink">
                        Bulk order
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="rounded-full bg-canvas-dark px-2.5 py-1 text-xs font-bold uppercase">
                      {deliveryStatus(o.type, o.status) ??
                        STATUS_LABEL[o.status]}
                    </span>
                    <p
                      className="mt-1 text-xs text-muted"
                      suppressHydrationWarning
                    >
                      {ago(o.createdAt, now)}
                    </p>
                  </div>
                </div>
                <ul className="my-3 flex-1 space-y-1 border-y border-line py-3 text-sm">
                  {o.lines.map((l, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <VegMark veg={l.veg} className="mt-0.5" />
                      <span className="font-bold tabular-nums">
                        {l.qty}×
                      </span>{" "}
                      <span className="min-w-0">
                        {l.name}
                        {choicesText(l) && (
                          <span className="block font-semibold">
                            {choicesText(l)}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                {o.notes && (
                  <p className="mb-3 rounded-lg bg-accent/20 p-2.5 text-sm">
                    📝 {o.notes}
                  </p>
                )}
                {o.customer.address && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.customer.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap text-sm"
                  >
                    <FaLocationDot size={12} className="shrink-0" aria-hidden />
                    {o.customer.address}
                  </a>
                )}
                <div className="mb-3 flex items-center justify-between gap-3 text-sm">
                  {o.customer.phone ? (
                    <a
                      href={phoneHref(o.customer.phone, BRAND.region)}
                      className="tap min-w-0"
                    >
                      <FaPhone size={12} className="shrink-0" aria-hidden />
                      <span className="min-w-0 break-words">
                        {joinParts(o.customer.name, o.customer.phone)}
                      </span>
                    </a>
                  ) : (
                    <span className="min-w-0 break-words">
                      {o.customer.name}
                    </span>
                  )}
                  <span className="font-bold tabular-nums">
                    {formatMoney(o.total)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {action && (
                    <button
                      disabled={busyId === o.id}
                      onClick={() => update(o.id, { status: action.to })}
                      className="btn-primary flex-1"
                    >
                      {action.label}
                    </button>
                  )}
                  {o.payment.status === "pending" &&
                  o.status !== "cancelled" ? (
                    <button
                      disabled={busyId === o.id}
                      onClick={() => update(o.id, { paid: true })}
                      className="btn-outline"
                    >
                      Mark paid
                    </button>
                  ) : o.payment.status === "paid" ? (
                    <span className="btn bg-success/10 text-success">
                      Paid ✓
                    </span>
                  ) : null}
                  {open && (
                    <button
                      disabled={busyId === o.id}
                      onClick={() =>
                        confirm(`Cancel order #${o.number}?`) &&
                        update(o.id, { status: "cancelled" })
                      }
                      className="btn-ghost text-primary"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {/* Staff stay on the tab they are working in; this tells them something new came in. */}
      {tab !== "new" && newCount > 0 && (
        <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => {
              setTab("new");
              window.scrollTo({ top: 0 });
            }}
            className="btn !min-h-12 bg-ink text-canvas shadow-xl"
          >
            {newCount === 1
              ? "1 new order waiting"
              : `${newCount} new orders waiting`}
          </button>
        </div>
      )}
    </div>
  );
}
