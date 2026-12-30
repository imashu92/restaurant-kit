import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

/**
 * Firebase Admin SDK (server only). Credentials come from FIREBASE_SERVICE_ACCOUNT: the service-account JSON,
 * either raw or base64-encoded. Locally, FIRESTORE_EMULATOR_HOST points everything at the emulators instead.
 */
interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

function parseServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith("{")
      ? raw
      : Buffer.from(raw, "base64").toString("utf8");
    const sa = JSON.parse(json) as ServiceAccount;
    // Keys pasted into env UIs sometimes carry literal "\n" sequences.
    return { ...sa, private_key: sa.private_key.replace(/\\n/g, "\n") };
  } catch {
    console.error(
      "[firebase] FIREBASE_SERVICE_ACCOUNT is set but could not be parsed (expected JSON or base64 JSON).",
    );
    return null;
  }
}

export const isFirebaseAdminConfigured = () =>
  !!parseServiceAccount() || !!process.env.FIRESTORE_EMULATOR_HOST;

export function adminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const sa = parseServiceAccount();
  if (sa) {
    return initializeApp({
      credential: cert({
        projectId: sa.project_id,
        clientEmail: sa.client_email,
        privateKey: sa.private_key,
      }),
      projectId: sa.project_id,
    });
  }
  return initializeApp({
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-restaurant",
  });
}

const g = globalThis as unknown as { __fsDb?: Firestore };
export function adminDb(): Firestore {
  if (!g.__fsDb) {
    g.__fsDb = getFirestore(adminApp());
    g.__fsDb.settings({ ignoreUndefinedProperties: true });
  }
  return g.__fsDb;
}

/**
 * Loaded lazily on purpose: firebase-admin/auth pulls in jwks-rsa -> jose (ESM-only), which crashes at import
 * time on Node < 22.12 (ERR_REQUIRE_ESM). Only the staff token route needs it, so it must not take down every page.
 */
export const adminAuth = async () =>
  (await import("firebase-admin/auth")).getAuth(adminApp());
export const adminMessaging = () => getMessaging(adminApp());
