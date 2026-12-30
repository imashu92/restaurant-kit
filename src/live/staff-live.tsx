"use client";

import { BRAND } from "@brand/config";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  fromDocs,
  type PrivateOrderDoc,
  type PublicOrderDoc,
} from "../lib/firebase/convert";
import { staffEvents, type NotificationEvent } from "../lib/notifications";
import type { Order } from "../lib/orders";
import type { LiveStatus } from "./types";

const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_ORDERS = 100;

interface StaffLive {
  realtime: boolean;
  status: LiveStatus;
  /** True after the first snapshot of orders has arrived. */
  ready: boolean;
  orders: Order[];
  events: NotificationEvent[];
}

const Ctx = createContext<StaffLive>({
  realtime: false,
  status: "off",
  ready: false,
  orders: [],
  events: [],
});
export const useStaffLive = () => useContext(Ctx);

/**
 * One shared pair of Firestore listeners for the whole staff area (board, notifications, bell):
 * today's orders + their private docs (phone numbers). Mounted once in the staff layout, so
 * navigating between staff pages never re-reads anything.
 */
export function StaffLiveProvider({
  realtime,
  children,
}: {
  realtime: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<LiveStatus>(
    realtime ? "connecting" : "off",
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!realtime) return;
    const unsubs: (() => void)[] = [];
    let cancelled = false;

    async function start() {
      try {
        const fb = await import("../lib/firebase/client");
        const signedIn = await fb.signInAsStaff();
        if (signedIn === "unauthorized") {
          setStatus("error");
          router.replace("/login");
          return;
        }
        if (signedIn !== "ok") throw new Error("staff sign-in failed");
        const { collection, limit, onSnapshot, orderBy, query, where } =
          await import("firebase/firestore");
        if (cancelled) return;

        const db = fb.firestore();
        const since = Date.now() - WINDOW_MS;
        const recent = (name: string) =>
          query(
            collection(db, name),
            where("createdAtMs", ">", since),
            orderBy("createdAtMs", "desc"),
            limit(MAX_ORDERS),
          );
        // Orders booked ahead stay on the board until their day, however long ago they were placed.
        const upcoming = (name: string) =>
          query(
            collection(db, name),
            where("scheduledForMs", ">", since),
            orderBy("scheduledForMs"),
            limit(MAX_ORDERS),
          );
        const pub = new Map<string, PublicOrderDoc>();
        const pubAhead = new Map<string, PublicOrderDoc>();
        const priv = new Map<string, PrivateOrderDoc>();
        const privAhead = new Map<string, PrivateOrderDoc>();
        const publish = () =>
          setOrders(
            [...new Map([...pubAhead, ...pub]).values()]
              .sort((a, b) => b.createdAtMs - a.createdAtMs)
              .map((d) => fromDocs(d, priv.get(d.id) ?? privAhead.get(d.id))),
          );

        unsubs.push(
          onSnapshot(
            recent("orders"),
            (snap) => {
              pub.clear();
              snap.docs.forEach((d) =>
                pub.set(d.id, d.data() as PublicOrderDoc),
              );
              publish();
              setReady(true);
              setStatus("live");
            },
            () => setStatus("error"),
          ),
          onSnapshot(
            recent("orderPrivate"),
            (snap) => {
              priv.clear();
              snap.docs.forEach((d) =>
                priv.set(d.id, d.data() as PrivateOrderDoc),
              );
              publish();
            },
            () => {
              /* the public listener decides overall status; phones just stay blank */
            },
          ),
        );
        if (BRAND.bulk)
          unsubs.push(
            onSnapshot(
              upcoming("orders"),
              (snap) => {
                pubAhead.clear();
                snap.docs.forEach((d) =>
                  pubAhead.set(d.id, d.data() as PublicOrderDoc),
                );
                publish();
              },
              () => setStatus("error"),
            ),
            onSnapshot(
              upcoming("orderPrivate"),
              (snap) => {
                privAhead.clear();
                snap.docs.forEach((d) =>
                  privAhead.set(d.id, d.data() as PrivateOrderDoc),
                );
                publish();
              },
              () => {},
            ),
          );
      } catch {
        setStatus("error");
      }
    }

    void start();
    return () => {
      cancelled = true;
      unsubs.forEach((off) => off());
    };
  }, [realtime, router]);

  const value = useMemo<StaffLive>(
    () => ({ realtime, status, ready, orders, events: staffEvents(orders) }),
    [realtime, status, ready, orders],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
