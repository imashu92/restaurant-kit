/**
 * Public Firebase web config. These values are identifiers, not secrets: they ship to every browser.
 * NOTE: Next.js only inlines NEXT_PUBLIC_* when written as literal `process.env.NEXT_PUBLIC_X`, so don't loop over them.
 */
export const firebaseClientConfig = () => ({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});

export const FIREBASE_VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

/** Local development against the Firebase emulators instead of the real project. */
export const USE_FIREBASE_EMULATOR =
  process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";

export function isFirebaseClientConfigured(): boolean {
  const c = firebaseClientConfig();
  return !!(c.apiKey && c.projectId && c.appId);
}
