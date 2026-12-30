import "server-only";
import { adminMessaging } from "./firebase/admin";
import type { HistoryKind } from "./orders";
import type { PublicOrder } from "./public-order";
import {
  customerPush,
  staffNewOrderPush,
  type PushMessage,
} from "./push-message";
import type { Store } from "./store/types";

export const pushConfigured = () =>
  !!process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

/** Errors meaning "this device token is dead, stop sending to it". */
const DEAD_TOKEN = [
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
  "messaging/invalid-argument",
];

/**
 * Data-only web push (our service worker builds the visible notification), sent via FCM.
 * Returns the tokens FCM reports as dead so callers can delete them. Never throws.
 */
export async function sendPush(
  tokens: string[],
  msg: PushMessage,
): Promise<string[]> {
  if (!tokens.length) return [];
  try {
    const res = await adminMessaging().sendEachForMulticast({
      tokens,
      data: { title: msg.title, body: msg.body, url: msg.url, tag: msg.tag },
      webpush: { headers: { Urgency: "high", TTL: "900" } },
    });
    const dead: string[] = [];
    res.responses.forEach((r, i) => {
      if (!r.success && r.error && DEAD_TOKEN.includes(r.error.code))
        dead.push(tokens[i]);
      else if (!r.success)
        console.error(`[push] send failed: ${r.error?.code}`);
    });
    return dead;
  } catch (e) {
    console.error(
      "[push] FCM request failed",
      e instanceof Error ? e.message : e,
    );
    return [];
  }
}

/** Tell the customer about a status change (if they opted in on this order). */
export async function pushOrderUpdate(
  store: Store,
  order: PublicOrder,
  kind: HistoryKind,
) {
  if (!store.push || !pushConfigured()) return;
  const msg = customerPush(order, kind);
  if (!msg) return;
  const tokens = await store.push.getOrderTokens(order.id).catch(() => []);
  const dead = await sendPush(tokens, msg);
  if (dead.length)
    await store.push.removeOrderTokens(order.id, dead).catch(() => {});
}

/** Alert every enabled staff device about a new order. */
export async function pushNewOrderToStaff(store: Store, order: PublicOrder) {
  if (!store.push || !pushConfigured()) return;
  const tokens = await store.push.getStaffTokens().catch(() => []);
  const dead = await sendPush(tokens, staffNewOrderPush(order));
  if (dead.length) await store.push.removeStaffTokens(dead).catch(() => {});
}
