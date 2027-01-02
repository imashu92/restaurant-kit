import { FaCircleCheck, FaTriangleExclamation } from "react-icons/fa6";
import { TelegramSetup } from "../staff/telegram-setup";
import { TestNotification } from "../staff/test-notification";
import { requireRolePage } from "../lib/auth/server";
import { BRAND, IS_PROD, TAX_RATE } from "@brand/config";
import { notificationChannels } from "../lib/notify";
import { ONLINE_PAYMENTS_ENABLED } from "../lib/payments";
import { isFirebaseClientConfigured } from "../lib/firebase/config";
import { isFirebaseAdminConfigured } from "../lib/firebase/admin";
import { pushAvailable, realtimeEnabled } from "../lib/realtime";
import { loadMenu } from "../lib/menu";
import { getStore } from "../lib/store";
import { expectedPasscode, getSecret } from "../lib/auth/session";

export const metadata = { title: "System" };

type Level = "ok" | "warn";
interface Check {
  label: string;
  level: Level;
  detail: string;
}

export default async function AdminPage() {
  await requireRolePage("admin", "/admin");
  const store = getStore();
  const menu = await loadMenu(store, { tolerant: true });
  const ch = notificationChannels();
  let storeError = "";
  let orderCount = 0;
  try {
    // Keep this cheap: on Firestore every document listed is a billed read.
    orderCount = (await store.listOrders(5)).length;
  } catch (e) {
    storeError = e instanceof Error ? e.message : "unreachable";
  }

  const checks: Check[] = [
    {
      label: "Order storage",
      level:
        (store.kind === "upstash" || store.kind === "firestore") && !storeError
          ? "ok"
          : "warn",
      detail: storeError
        ? `Storage error: ${storeError}`
        : store.kind === "firestore"
          ? "Firebase Firestore (persistent). Upstash can be kept as a backup: set STORE_BACKEND=upstash to switch back."
          : store.kind === "upstash"
            ? "Upstash Redis (persistent)."
            : "In-memory only. Orders are LOST on redeploy / cold start. Connect Upstash Redis (KV_REST_API_URL / KV_REST_API_TOKEN) before going live.",
    },
    {
      label: "Firebase server access",
      level: isFirebaseAdminConfigured() ? "ok" : "warn",
      detail: isFirebaseAdminConfigured()
        ? "FIREBASE_SERVICE_ACCOUNT is set."
        : "FIREBASE_SERVICE_ACCOUNT is not set, so Firestore storage, live updates and push are off.",
    },
    {
      label: "Firebase web config",
      level: isFirebaseClientConfigured() ? "ok" : "warn",
      detail: isFirebaseClientConfigured()
        ? "NEXT_PUBLIC_FIREBASE_* are set."
        : "NEXT_PUBLIC_FIREBASE_* are missing (they are baked in at build time; redeploy after adding them).",
    },
    {
      label: "Real-time updates",
      level: realtimeEnabled() ? "ok" : "warn",
      detail: realtimeEnabled()
        ? "On: customers and the owner board update instantly (Firestore listeners, no polling)."
        : "Off: the app falls back to polling every few seconds. Needs the Firestore store and the Firebase web config.",
    },
    {
      label: "Push notifications",
      level: pushAvailable() ? "ok" : "warn",
      detail: pushAvailable()
        ? "On: customers and staff can enable web push (Android; iPhone only when added to the Home Screen)."
        : "Off: needs real-time updates plus NEXT_PUBLIC_FIREBASE_VAPID_KEY.",
    },
    {
      label: "Session secret",
      level: getSecret() && process.env.AUTH_SECRET ? "ok" : "warn",
      detail: process.env.AUTH_SECRET
        ? "AUTH_SECRET is set."
        : "AUTH_SECRET is not set; " +
          (IS_PROD
            ? "staff login is disabled."
            : "using an insecure dev default."),
    },
    {
      label: "Owner passcode",
      level: process.env.OWNER_PASSCODE ? "ok" : "warn",
      detail: process.env.OWNER_PASSCODE
        ? "OWNER_PASSCODE is set."
        : expectedPasscode("owner")
          ? "Using the insecure dev default."
          : "Not set; owner login disabled.",
    },
    {
      label: "Admin passcode",
      level: process.env.ADMIN_PASSCODE ? "ok" : "warn",
      detail: process.env.ADMIN_PASSCODE
        ? "ADMIN_PASSCODE is set."
        : expectedPasscode("admin")
          ? "Using the insecure dev default."
          : "Not set; admin login disabled.",
    },
    {
      label: "Telegram alerts",
      level: ch.telegram ? "ok" : "warn",
      detail: ch.telegram
        ? "Configured."
        : "Not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID). The owner still gets in-dashboard alerts.",
    },
    {
      label: "Webhook alerts",
      level: ch.webhook ? "ok" : "warn",
      detail: ch.webhook
        ? "ORDER_WEBHOOK_URL is set."
        : "Not configured (optional).",
    },
    {
      label: "Online payments",
      level: "warn",
      detail: ONLINE_PAYMENTS_ENABLED
        ? "Enabled."
        : "Placeholder only — all orders are pay-at-counter. See lib/payments.ts in restaurant-kit.",
    },
  ];

  const facts: [string, string][] = [
    [
      "Environment",
      process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
    ],
    ["Commit", process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local"],
    ["Site URL", process.env.NEXT_PUBLIC_SITE_URL ?? "(not set)"],
    ["Menu items", String(menu.items.length)],
    ["Orders found (sample of 5)", String(orderCount)],
    [`${BRAND.region.tax.name} rate`, `${(TAX_RATE * 100).toFixed(1)}%`],
  ];

  return (
    <>
      <h1 className="font-display text-3xl font-semibold">System</h1>
      <p className="mb-6 mt-1 text-sm text-muted">
        Configuration health for the tech admin. Nothing here is shown to the
        owner or customers.
      </p>
      <ul className="card divide-y divide-line">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-3 p-4">
            {c.level === "ok" ? (
              <FaCircleCheck
                className="mt-1 shrink-0 text-success"
                aria-label="OK"
              />
            ) : (
              <FaTriangleExclamation
                className="mt-1 shrink-0 text-accent"
                aria-label="Needs attention"
              />
            )}
            <div>
              <p className="font-semibold">{c.label}</p>
              <p className="text-sm text-muted">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      <dl className="card mt-6 grid gap-x-8 gap-y-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              {k}
            </dt>
            <dd className="break-all font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <TelegramSetup />
      <TestNotification />
    </>
  );
}
