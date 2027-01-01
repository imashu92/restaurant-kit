"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useRefreshWhenDue } from "../live/refresh-when-due";
import {
  formatClock,
  formatResume,
  type OrderingChange,
  type OrderingStatus,
} from "../lib/opening";

const PAUSES = [
  { label: "30 minutes", minutes: 30 },
  { label: "1 hour", minutes: 60 },
  { label: "Rest of today", minutes: null },
];

/** Shows whether customers can order, and lets staff stop for a while or stay open late. */
export function OrderingControl({
  ordering,
}: {
  /** From `loadOrdering`. */
  ordering: OrderingStatus;
}) {
  const router = useRouter();
  const [choosing, setChoosing] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState("");
  const busy = sending || refreshing;
  useRefreshWhenDue(ordering);

  // Someone else may have paused orders while this phone was locked.
  useEffect(() => {
    const onVisible = () =>
      document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  async function change(body: OrderingChange) {
    setSending(true);
    setError("");
    const res = await fetch("/api/owner/ordering", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    setSending(false);
    if (!res?.ok)
      return setError("That didn't work. Check your connection and try again.");
    setChoosing(false);
    startRefresh(() => router.refresh());
  }

  const paused = !ordering.open && ordering.reason === "paused";
  const text = ordering.open
    ? `Taking orders until ${formatClock(ordering.until)}`
    : `${paused ? "Orders are paused. They start again" : "Closed. Orders open"} ${formatResume(ordering.resumesAt)}`;

  return (
    <section
      aria-label="Taking orders"
      className={`mb-4 rounded-xl p-3 text-sm ${paused ? "bg-primary/10" : "bg-canvas-dark"}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p
          className="min-w-40 flex-1 font-semibold"
          role="status"
          suppressHydrationWarning
        >
          {text}
        </p>
        {ordering.open && !ordering.extended && !choosing && (
          <button
            type="button"
            className="btn-outline bg-white"
            onClick={() => setChoosing(true)}
          >
            Pause orders
          </button>
        )}
        {(paused || (ordering.open && ordering.extended)) && (
          <button
            type="button"
            className="btn-primary"
            disabled={busy}
            onClick={() => change({ action: "reset" })}
          >
            {paused ? "Start again now" : "Stop now"}
          </button>
        )}
        {!ordering.open && !paused && (
          <button
            type="button"
            className="btn-outline bg-white"
            disabled={busy}
            onClick={() => change({ action: "extend", minutes: 60 })}
          >
            Take orders for 1 hour
          </button>
        )}
      </div>
      {choosing && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-2">
            Customers can see the menu but can&apos;t order. For how long?
          </p>
          <div className="flex flex-wrap gap-2">
            {PAUSES.map(({ label, minutes }) => (
              <button
                key={label}
                type="button"
                className="btn-outline bg-white"
                disabled={busy}
                onClick={() => change({ action: "pause", minutes })}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setChoosing(false)}
            >
              Don&apos;t pause
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 font-medium text-primary-dark">
          {error}
        </p>
      )}
    </section>
  );
}
