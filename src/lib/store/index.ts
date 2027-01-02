import { isFirebaseAdminConfigured } from "../firebase/admin";
import { createFirestoreStore } from "./firestore";
import { memoryStore } from "./memory";
import { createUpstashStore } from "./upstash";
import type { Store } from "./types";

export type { Store } from "./types";

const g = globalThis as unknown as {
  __firestoreStore?: Store;
  __upstashStore?: Store;
};

/**
 * Backend selection (first match wins):
 *   STORE_BACKEND=memory|upstash|firestore   explicit override — the emergency switch if one backend has trouble
 *   Firebase credentials present             Firestore (primary)
 *   Upstash credentials present              Upstash Redis (backup)
 *   otherwise                                in-memory (local dev only; not durable on Vercel)
 */
export function getStore(): Store {
  const forced = process.env.STORE_BACKEND;
  const upstashUrl =
    process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

  if (forced === "memory") return memoryStore;
  if (forced === "firestore" || (!forced && isFirebaseAdminConfigured())) {
    try {
      return (g.__firestoreStore ??= createFirestoreStore());
    } catch (e) {
      // A bad FIREBASE_SERVICE_ACCOUNT must not take the whole site down (500 on every page).
      // Forced mode still fails loudly; otherwise fall back to Upstash/memory and log why.
      console.error("[store] Firestore unavailable, falling back:", e);
      if (forced === "firestore") throw e;
    }
  }
  if (upstashUrl && upstashToken)
    // One object, so `cache` in lib/menu.ts can tell that two reads are the same.
    return (g.__upstashStore ??= createUpstashStore(upstashUrl, upstashToken));
  return memoryStore;
}

export const isPersistent = () => getStore().kind !== "memory";
