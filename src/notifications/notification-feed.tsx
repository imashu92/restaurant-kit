"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  FaBan,
  FaBell,
  FaBellConcierge,
  FaBowlFood,
  FaCheck,
  FaFire,
  FaMoneyBillWave,
  FaThumbsUp,
} from "react-icons/fa6";
import type { FeedMode, NotificationEvent } from "../lib/notifications";
import type { HistoryKind } from "../lib/orders";
import { timeAgo } from "../lib/time";
import { useNotifications } from "./use-notifications";

const ICON: Record<
  HistoryKind,
  { icon: React.ComponentType<{ "aria-hidden"?: boolean }>; tone: string }
> = {
  placed: { icon: FaBellConcierge, tone: "bg-primary/10 text-primary" },
  accepted: { icon: FaThumbsUp, tone: "bg-accent/25 text-accent-ink" },
  preparing: { icon: FaFire, tone: "bg-accent/25 text-accent-ink" },
  ready: { icon: FaBowlFood, tone: "bg-success/15 text-success" },
  completed: { icon: FaCheck, tone: "bg-success/15 text-success" },
  cancelled: { icon: FaBan, tone: "bg-primary/10 text-primary-dark" },
  paid: { icon: FaMoneyBillWave, tone: "bg-success/15 text-success" },
};

/** Everything that happened to orders, newest first. */
export function NotificationFeed({
  mode,
  initial,
}: {
  /** `customer`: this phone's own orders. `staff`: all orders. */
  mode: FeedMode;
  /** What to show before the first update. */
  initial?: NotificationEvent[];
}) {
  const { events, loaded, error, unread, isUnread, markAllRead } =
    useNotifications(mode, initial);
  const [filter, setFilter] = useState<"all" | "new">("all");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  // Leaving the page counts as having read everything shown (the unread dots stay while you're here).
  const markRef = useRef(markAllRead);
  useEffect(() => {
    markRef.current = markAllRead;
  }, [markAllRead]);
  useEffect(() => () => markRef.current(), []);

  const shown =
    mode === "staff" && filter === "new"
      ? events.filter((e) => e.kind === "placed")
      : events;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {mode === "staff" ? (
          <div role="tablist" aria-label="Filter" className="flex gap-2">
            {(
              [
                ["all", "All activity"],
                ["new", "New orders"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={filter === id}
                onClick={() => setFilter(id)}
                className={`btn ${filter === id ? "bg-ink text-canvas" : "bg-white text-ink/70 ring-1 ring-line"}`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <button
          onClick={markAllRead}
          disabled={unread === 0}
          className="btn-outline"
        >
          <FaCheck aria-hidden /> Mark all as read
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-primary/10 p-3 text-sm font-medium text-primary-dark"
        >
          Couldn't refresh just now — showing the last update. We'll keep
          trying.
        </p>
      )}

      {!loaded ? (
        <p className="card p-10 text-center text-muted">Loading…</p>
      ) : shown.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <FaBell className="text-3xl text-line" aria-hidden />
          <p className="font-display text-xl">No notifications yet</p>
          <p className="max-w-sm text-sm text-muted">
            {mode === "staff"
              ? "New customer orders will appear here the moment they're placed."
              : "Place an order from this device and we'll keep you posted on every step. Orders from other devices won't show up here."}
          </p>
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {shown.map((e) => {
            const { icon: Icon, tone } = ICON[e.kind];
            const fresh = isUnread(e);
            return (
              <li key={e.id}>
                <Link
                  href={e.href}
                  className={`relative flex items-start gap-3 p-4 transition hover:bg-canvas-dark/50 ${fresh ? "bg-primary/[0.04]" : ""}`}
                >
                  {fresh && (
                    <span
                      aria-hidden
                      className="absolute left-1 top-1/2 size-2 -translate-y-1/2 rounded-full bg-primary"
                    />
                  )}
                  <span
                    className={`mt-0.5 grid size-10 shrink-0 place-items-center rounded-full ${tone}`}
                  >
                    <Icon aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block">
                      <span
                        className={`font-semibold ${fresh ? "" : "text-ink/80"}`}
                      >
                        {e.title}
                      </span>
                      {fresh && <span className="sr-only"> (unread)</span>}
                    </span>
                    {e.detail && (
                      <span className="block text-sm text-muted">
                        {e.detail}
                      </span>
                    )}
                  </span>
                  <time
                    dateTime={e.at}
                    className="shrink-0 pt-0.5 text-xs text-muted"
                    suppressHydrationWarning
                  >
                    {timeAgo(e.at, now)}
                  </time>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
