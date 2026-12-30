import { RESTAURANT_HOURS } from "@brand/config";
import { OrdersBoard } from "../staff/orders-board";
import { requireRolePage } from "../lib/auth/server";
import { loadOrdering } from "../lib/opening";
import { pushAvailable, realtimeEnabled } from "../lib/realtime";
import { getStore } from "../lib/store";
import { boardOrders } from "../lib/store/board";

export default async function OwnerOrdersPage() {
  await requireRolePage("owner", "/owner");
  // Realtime mode: the browser listens to Firestore itself, so don't spend 100 reads rendering this page.
  const [orders, ordering] = await Promise.all([
    realtimeEnabled() ? [] : boardOrders(getStore()),
    loadOrdering(getStore(), RESTAURANT_HOURS, { tolerant: true }),
  ]);
  return (
    <OrdersBoard
      initialOrders={orders}
      ordering={ordering}
      pushAvailable={pushAvailable()}
    />
  );
}
