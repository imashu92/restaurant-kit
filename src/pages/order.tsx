import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderTracker } from "../shop/order-tracker";
import { toPublicOrder } from "../lib/public-order";
import { pushAvailable } from "../lib/realtime";
import { getStore } from "../lib/store";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = /^[\w-]{6,40}$/.test(id) ? await getStore().getOrder(id) : null;
  if (!order) notFound();
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="mb-6 font-display text-3xl font-semibold">Thank you!</h1>
      <OrderTracker
        initial={toPublicOrder(order)}
        pushAvailable={pushAvailable()}
      />
    </main>
  );
}
