import { FIREBASE_VAPID_KEY } from "./config";

export type PushSupport = "ok" | "unsupported" | "denied";

/** Web push needs a service worker, the Push API and Notifications (iOS: only when installed to the Home Screen). */
export function pushSupport(): PushSupport {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  )
    return "unsupported";
  return Notification.permission === "denied" ? "denied" : "ok";
}

/** Asks permission (must be called from a tap), registers /sw.js and returns this device's FCM token. */
export async function getPushToken(): Promise<string> {
  if (!FIREBASE_VAPID_KEY) throw new Error("Push is not configured");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notifications were blocked");
  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const [{ getMessaging, getToken }, fb] = await Promise.all([
    import("firebase/messaging"),
    import("./client"),
  ]);
  const token = await getToken(getMessaging(fb.firebaseApp()), {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
  if (!token) throw new Error("Could not get a push token");
  return token;
}
