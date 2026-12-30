import { loadMenu } from "restaurant-kit/lib/menu";
import { realtimeEnabled } from "restaurant-kit/lib/realtime";
import { getStore } from "restaurant-kit/lib/store";
import { CustomerLiveProvider } from "restaurant-kit/live/customer-live";
import { CartBar } from "restaurant-kit/shop/cart-bar";
import { CartProvider } from "restaurant-kit/shop/cart-context";
import { CartDrawer } from "restaurant-kit/shop/cart-drawer";
import { SiteFooter } from "restaurant-kit/shop/site-footer";
import { SiteHeader } from "restaurant-kit/shop/site-header";
import { TAX_RATE } from "@/brand/config";

// Staff can change prices at any time, so the shell reads the live menu.
export const dynamic = "force-dynamic";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { items } = await loadMenu(getStore(), { tolerant: true });
  return (
    <CartProvider taxRate={TAX_RATE} menu={items}>
      <CustomerLiveProvider realtime={realtimeEnabled()}>
        <SiteHeader />
        {children}
        <SiteFooter />
        <CartBar />
        <CartDrawer />
      </CustomerLiveProvider>
    </CartProvider>
  );
}
