"use client";

import { BRAND } from "@brand/config";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useCustomerLive } from "../live/customer-live";
import { useStaffLive } from "../live/staff-live";
import { getMyOrderIds } from "../lib/my-orders";
import {
  countsAsUnread,
  type FeedMode,
  type NotificationEvent,
} from "../lib/notifications";

const seenKey = (m: FeedMode) => `${BRAND.id}.notif.seen.${m}`;
const SEEN_EVENT = "kit-notif-seen";

function subscribe(cb: () => void) {
  window.addEventListener(SEEN_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(SEEN_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

async function fetchEvents(mode: FeedMode): Promise<NotificationEvent[]> {
  const res =
    mode === "staff"
      ? await fetch("/api/owner/notifications", { cache: "no-store" })
      : await fetch("/api/notifications/mine", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: getMyOrderIds() }),
        });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { events: NotificationEvent[] }).events;
}

/**
 * Polls the right feed for the viewer's role and tracks what they've already seen (per device).
 * "Seen" is stored as the timestamp of the newest event, so server/client clock drift can't matter.
 */
export function useNotifications(
  mode: FeedMode,
  initial: NotificationEvent[] = [],
) {
  const [polled, setPolled] = useState(initial);
  const [polledLoaded, setLoaded] = useState(initial.length > 0);
  // Realtime mode (Firestore listeners): events come from the shared live provider and nothing is polled,
  // unless the listeners fail, in which case we fall back to the polling path below.
  const staffLive = useStaffLive();
  const customerLive = useCustomerLive();
  const live = mode === "staff" ? staffLive : customerLive;
  const liveOk = live.realtime && live.status === "live" && live.ready;
  const polling = !live.realtime || live.status === "error";
  const events = liveOk ? live.events : polled;
  const loaded = liveOk || polledLoaded;
  const [error, setError] = useState(false);
  const seen = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(seenKey(mode)) ?? "",
    () => "",
  );
  const latest = useRef(events);
  useEffect(() => {
    latest.current = events;
  }, [events]);

  const writeSeen = useCallback(
    (value: string) => {
      localStorage.setItem(seenKey(mode), value);
      window.dispatchEvent(new Event(SEEN_EVENT));
    },
    [mode],
  );

  const load = useCallback(async () => {
    try {
      const next = await fetchEvents(mode);
      setPolled(next);
      setError(false);
      // First ever visit on this device: start from "now" so old history doesn't show as unread.
      if (localStorage.getItem(seenKey(mode)) === null)
        writeSeen(next[0]?.at ?? new Date(0).toISOString());
    } catch {
      setError(true);
    } finally {
      setLoaded(true);
    }
  }, [mode, writeSeen]);

  useEffect(() => {
    // Live mode: first snapshot on this device starts from "now" so old history doesn't show as unread.
    if (liveOk && localStorage.getItem(seenKey(mode)) === null)
      writeSeen(live.events[0]?.at ?? new Date(0).toISOString());
  }, [liveOk, live.events, mode, writeSeen]);

  useEffect(() => {
    if (!polling) return;
    // Initial fetch: state is only set after the network call resolves, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const id = setInterval(
      () => document.visibilityState === "visible" && void load(),
      15000,
    );
    const onVisible = () =>
      document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, polling]);

  const markAllRead = useCallback(() => {
    const newest = latest.current[0]?.at;
    if (newest) writeSeen(newest);
  }, [writeSeen]);

  const isUnread = (e: NotificationEvent) =>
    countsAsUnread(mode, e.kind) && !!seen && e.at > seen;
  return {
    events,
    loaded,
    error,
    seen,
    unread: events.filter(isUnread).length,
    isUnread,
    markAllRead,
  };
}
