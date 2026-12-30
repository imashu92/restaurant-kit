import type { Metadata } from "next";
import Link from "next/link";
import { NotificationFeed } from "../notifications/notification-feed";
import { getSession } from "../lib/auth/server";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false },
};

/** Customer notification center: only orders placed from this device. */
export default async function CustomerNotificationsPage() {
  const session = await getSession();
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold">
        Your notifications
      </h1>
      <p className="mb-6 mt-1 text-sm text-muted">
        Updates on the orders you placed from this device.
      </p>
      {session && (
        <p className="mb-4 rounded-xl bg-saffron/20 p-3 text-sm">
          You're signed in as staff. This page only shows orders placed from
          this device —{" "}
          <Link href="/owner/notifications" className="font-semibold underline">
            open the staff notification center
          </Link>{" "}
          to see every customer's orders.
        </p>
      )}
      <NotificationFeed mode="customer" />
    </main>
  );
}
