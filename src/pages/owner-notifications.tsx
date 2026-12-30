import { NotificationFeed } from "../notifications/notification-feed";
import { requireRolePage } from "../lib/auth/server";
import { staffEvents } from "../lib/notifications";
import { realtimeEnabled } from "../lib/realtime";
import { getStore } from "../lib/store";

export const metadata = { title: "Notifications" };

/** Staff notification center: activity across ALL customers' orders. Owner and admin only. */
export default async function StaffNotificationsPage() {
  await requireRolePage("owner", "/owner/notifications");
  const events = realtimeEnabled()
    ? []
    : staffEvents(await getStore().listOrders(100));
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl font-semibold">Notifications</h1>
      <p className="mb-6 mt-1 text-sm text-muted">
        New orders and activity from all customers. Tap one to open the orders
        board.
      </p>
      <NotificationFeed mode="staff" initial={events} />
    </div>
  );
}
