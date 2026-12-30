import { loadMenu } from "restaurant-kit/lib/menu";
import { loadOrdering } from "restaurant-kit/lib/opening";
import { realtimeEnabled } from "restaurant-kit/lib/realtime";
import { getStore } from "restaurant-kit/lib/store";
import { CustomerLiveProvider } from "restaurant-kit/live/customer-live";
import { CartBar } from "restaurant-kit/shop/cart-bar";
import { CartProvider } from "restaurant-kit/shop/cart-context";
import { CartDrawer } from "restaurant-kit/shop/cart-drawer";
import { OrderingNotice } from "restaurant-kit/shop/ordering-notice";
import { SiteFooter } from "restaurant-kit/shop/site-footer";
import { SiteHeader } from "restaurant-kit/shop/site-header";
import { RESTAURANT_HOURS, TAX_RATE } from "@/brand/config";

// Staff can change prices at any time, so the shell reads the live menu.
export const dynamic = "force-dynamic";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const store = getStore();
  const [{ items }, ordering] = await Promise.all([
    loadMenu(store, { tolerant: true }),
    loadOrdering(store, RESTAURANT_HOURS, { tolerant: true }),
  ]);
  return (
    <CartProvider taxRate={TAX_RATE} menu={items} ordering={ordering}>
      <CustomerLiveProvider realtime={realtimeEnabled()}>
        <SiteHeader />
        <OrderingNotice />
        {children}
        <SiteFooter />
        <CartBar />
        <CartDrawer />
      </CustomerLiveProvider>
    </CartProvider>
  );
}
