import { getApp, getApps, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  signOut,
  type Auth,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from "firebase/firestore";
import { firebaseClientConfig, USE_FIREBASE_EMULATOR } from "./config";

/**
 * Browser-side Firebase. ALWAYS import this dynamically (`await import(...)`) so the SDK (~100 KB+)
 * is only downloaded by visitors who actually need live data, not by every menu browser.
 * The browser only reads; every write goes through our API routes.
 */
export const firebaseApp = () =>
  getApps().length ? getApp() : initializeApp(firebaseClientConfig());

let authWired = false;
export function firebaseAuth(): Auth {
  const auth = getAuth(firebaseApp());
  if (USE_FIREBASE_EMULATOR && !authWired) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    authWired = true;
  }
  return auth;
}

let dbWired = false;
export function firestore(): Firestore {
  const db = getFirestore(firebaseApp());
  if (USE_FIREBASE_EMULATOR && !dbWired) {
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    dbWired = true;
  }
  return db;
}

/** Customers: an anonymous account (no sign-up) is enough to read an order they hold the link to. */
export async function ensureSignedIn(): Promise<void> {
  const auth = firebaseAuth();
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
}

export type StaffSignIn = "ok" | "unauthorized" | "error";

/** Staff: exchange our passcode session for a Firebase token carrying the role claim. */
export async function signInAsStaff(): Promise<StaffSignIn> {
  try {
    const res = await fetch("/api/owner/firebase-token", {
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) return "unauthorized";
    if (!res.ok) return "error";
    const { token } = (await res.json()) as { token: string };
    await signInWithCustomToken(firebaseAuth(), token);
    return "ok";
  } catch {
    return "error";
  }
}

export async function signOutFirebase(): Promise<void> {
  if (getApps().length) await signOut(firebaseAuth());
}
