"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  publicOrderFromDoc,
  type PublicOrderDoc,
} from "../lib/firebase/convert";
import { getMyOrderIds, MY_ORDERS_EVENT } from "../lib/my-orders";
import { customerEvents, type NotificationEvent } from "../lib/notifications";
import type { PublicOrder } from "../lib/public-order";
import type { LiveStatus } from "./types";

/** Each watched order costs a read per change, so keep the set small (most recent orders only). */
const MAX_WATCHED = 6;

interface CustomerLive {
  realtime: boolean;
  status: LiveStatus;
  /** True once every watched order has delivered its first snapshot (or there is nothing to watch). */
  ready: boolean;
  orders: Record<string, PublicOrder>;
  events: NotificationEvent[];
}

const Ctx = createContext<CustomerLive>({
  realtime: false,
  status: "off",
  ready: true,
  orders: {},
  events: [],
});
export const useCustomerLive = () => useContext(Ctx);

/**
 * Real-time view of the orders placed from this device. Uses Firestore listeners (1 read + 1 per change)
 * instead of polling, which keeps a free-plan project far below its daily read quota.
 * Loads the Firebase SDK only when this device actually has orders.
 */
export function CustomerLiveProvider({
  realtime,
  children,
}: {
  realtime: boolean;
  children: React.ReactNode;
}) {
  const [orders, setOrders] = useState<Record<string, PublicOrder>>({});
  const [status, setStatus] = useState<LiveStatus>(realtime ? "idle" : "off");
  const [ready, setReady] = useState(true);

  useEffect(() => {
    if (!realtime) return;
    const subs = new Map<string, () => void>();
    const gotFirst = new Set<string>();
    let cancelled = false;

    async function sync() {
      const ids = getMyOrderIds().slice(0, MAX_WATCHED);
      for (const [id, off] of subs) {
        if (!ids.includes(id)) {
          off();
          subs.delete(id);
        }
      }
      const missing = ids.filter((id) => !subs.has(id));
      if (!ids.length) {
        setStatus("idle");
        setReady(true);
        return;
      }
      if (!missing.length) return;
      setReady(false);
      setStatus((s) => (s === "live" ? s : "connecting"));
      try {
        const fb = await import("../lib/firebase/client");
        await fb.ensureSignedIn();
        const { doc, onSnapshot } = await import("firebase/firestore");
        if (cancelled) return;
        for (const id of missing) {
          if (subs.has(id)) continue;
          subs.set(
            id,
            onSnapshot(
              doc(fb.firestore(), "orders", id),
              (snap) => {
                if (snap.exists()) {
                  const order = publicOrderFromDoc(
                    snap.data() as PublicOrderDoc,
                  );
                  setOrders((prev) => ({ ...prev, [id]: order }));
                }
                gotFirst.add(id);
                if (
                  getMyOrderIds()
                    .slice(0, MAX_WATCHED)
                    .every((i) => gotFirst.has(i))
                ) {
                  setReady(true);
                }
                setStatus("live");
              },
              () => setStatus("error"),
            ),
          );
        }
      } catch {
        setStatus("error");
      }
    }

    void sync();
    window.addEventListener(MY_ORDERS_EVENT, sync);
    return () => {
      cancelled = true;
      window.removeEventListener(MY_ORDERS_EVENT, sync);
      subs.forEach((off) => off());
    };
  }, [realtime]);

  const value = useMemo<CustomerLive>(
    () => ({
      realtime,
      status,
      ready,
      orders,
      events: customerEvents(Object.values(orders)),
    }),
    [realtime, status, ready, orders],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
