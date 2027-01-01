import "server-only";
import { RESTAURANT } from "@brand/config";
import { choicesText } from "./choices";
import { formatMoney } from "./money";
import { joinParts, orderPlace } from "./order-copy";
import type { Order } from "./orders";
import { pushConfigured, pushNewOrderToStaff } from "./push";
import { getStore } from "./store";

export interface NotifyResult {
  channel: string;
  ok: boolean;
  detail?: string;
}

export const notificationChannels = () => ({
  telegram: !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
  webhook: !!process.env.ORDER_WEBHOOK_URL,
  push: !!getStore().push && pushConfigured(),
});

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** One-tap "Open orders" button. Telegram rejects non-https (e.g. localhost) button URLs, so only add it for real domains. */
function ordersButton() {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!base?.startsWith("https://")) return {};
  return {
    reply_markup: {
      inline_keyboard: [[{ text: "Open orders", url: `${base}/owner` }]],
    },
  };
}

export function orderMessage(order: Order): string {
  const lines = order.lines
    .map((l) => {
      const choices = choicesText(l);
      return `• ${l.qty} × ${esc(l.name)}${choices && `\n   <i>${esc(choices)}</i>`}`;
    })
    .join("\n");
  return [
    `<b>🛎 New ${order.bulk ? "BULK " : ""}order #${order.number}</b> — ${esc(orderPlace(order))}`,
    lines,
    order.notes ? `📝 ${esc(order.notes)}` : "",
    `<b>${formatMoney(order.total)}</b> (${order.type === "delivery" ? "pay on delivery" : "pay at counter"})`,
    esc(joinParts(order.customer.name, order.customer.phone)),
    order.customer.address ? `📍 ${esc(order.customer.address)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Never throws: a notification failure must not fail the customer's order. */
export async function notifyNewOrder(order: Order): Promise<NotifyResult[]> {
  const jobs: Promise<NotifyResult>[] = [];
  const {
    TELEGRAM_BOT_TOKEN: bot,
    TELEGRAM_CHAT_ID: chat,
    ORDER_WEBHOOK_URL: hook,
  } = process.env;

  if (bot && chat) {
    jobs.push(
      post(`https://api.telegram.org/bot${bot}/sendMessage`, {
        chat_id: chat,
        text: orderMessage(order),
        parse_mode: "HTML",
        ...ordersButton(),
      }).then((r) => ({ channel: "telegram", ...r })),
    );
  }
  if (hook) {
    jobs.push(
      post(hook, {
        event: "order.created",
        restaurant: RESTAURANT.name,
        order,
      }).then((r) => ({ channel: "webhook", ...r })),
    );
  }
  const store = getStore();
  if (store.push && pushConfigured()) {
    jobs.push(
      pushNewOrderToStaff(store, order).then(() => ({
        channel: "push",
        ok: true,
      })),
    );
  }
  // Future channels (WhatsApp Business API, SMS, email) slot in here.
  const results = await Promise.all(jobs);
  for (const r of results)
    if (!r.ok) console.error(`[notify] ${r.channel} failed: ${r.detail}`);
  return results;
}

async function post(
  url: string,
  body: unknown,
): Promise<{ ok: boolean; detail?: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    return { ok: res.ok, detail: res.ok ? undefined : `HTTP ${res.status}` };
  } catch (e) {
    return {
      ok: false,
      detail: e instanceof Error ? e.message : "unknown error",
    };
  }
}
