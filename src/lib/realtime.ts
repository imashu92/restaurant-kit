import "server-only";
import {
  FIREBASE_VAPID_KEY,
  isFirebaseClientConfigured,
} from "./firebase/config";
import { getStore } from "./store";

/** Live (listener-based) updates need the Firestore backend AND the public web config in the browser. */
export const realtimeEnabled = () =>
  getStore().kind === "firestore" && isFirebaseClientConfigured();

/** Web push additionally needs the VAPID key and a backend that can store device tokens. */
export const pushAvailable = () =>
  realtimeEnabled() && !!getStore().push && !!FIREBASE_VAPID_KEY;
