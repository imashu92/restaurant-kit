import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect } from "react";
import { toPublicOrder } from "../src/lib/public-order";
import type { OrderStatus } from "../src/lib/orders";
import type { OrderingStatus } from "../src/lib/opening";
import { CartBar } from "../src/shop/cart-bar";
import { CartProvider, useCart } from "../src/shop/cart-context";
import { CartDrawer } from "../src/shop/cart-drawer";
import { CheckoutForm } from "../src/shop/checkout-form";
import { MenuBrowser } from "../src/shop/menu-browser";
import { OrderTracker } from "../src/shop/order-tracker";
import { OrderingNotice } from "../src/shop/ordering-notice";
import { SiteFooter } from "../src/shop/site-footer";
import { SiteHeader } from "../src/shop/site-header";
import { TAX_RATE } from "../example/src/brand/config";
import { MENU } from "../example/src/brand/menu";
import { ORDERS } from "./fake-server";

const meta: Meta = {
  title: "Shop",
  parameters: { controls: { disable: true } },
};
export default meta;
type Story = StoryObj;

/** Puts dishes in the cart before showing the component. */
function WithCart({
  items,
  table = null,
  children,
}: {
  items: Record<string, number>;
  table?: string | null;
  children: React.ReactNode;
}) {
  const { ready, setQty, setTable } = useCart();
  useEffect(() => {
    if (!ready) return;
    for (const [id, qty] of Object.entries(items)) setQty(id, qty);
    setTable(table);
    // Once is enough: after that the visitor changes the cart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return children;
}

/** The whole ordering page: search, categories, cart button, cart. Add something and open the cart. */
export const Menu: Story = {
  parameters: { wide: true, nextjs: { navigation: { pathname: "/" } } },
  render: () => (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4">
        <MenuBrowser items={MENU} soldOutIds={["green-salad"]} />
      </main>
      <SiteFooter />
      <CartBar />
      <CartDrawer />
    </>
  ),
};

const CLOSED: OrderingStatus = {
  open: false,
  reason: "closed",
  title: "We're closed right now",
  detail: "Orders open tomorrow at 11:00 AM.",
  resumesAt: new Date(Date.now() + 12 * 3_600_000).toISOString(),
  changesInMs: 12 * 3_600_000,
};
const whileClosed = (children: React.ReactNode) => (
  <CartProvider taxRate={TAX_RATE} menu={MENU} ordering={CLOSED}>
    {children}
  </CartProvider>
);

/** Outside opening hours, or while staff have paused orders. The menu stays readable. */
export const MenuWhileClosed: Story = {
  ...Menu,
  render: () =>
    whileClosed(
      <>
        <SiteHeader />
        <OrderingNotice />
        <main className="mx-auto max-w-5xl px-4">
          <MenuBrowser items={MENU} soldOutIds={[]} />
        </main>
        <CartBar />
        <CartDrawer />
      </>,
    ),
};

/** A site that takes bookings asks for a later time; one that doesn't switches the button off. */
export const CheckoutWhileClosed: Story = {
  parameters: { wide: true },
  render: () =>
    whileClosed(
      <WithCart items={{ margherita: 1 }}>
        <div className="mx-auto max-w-5xl p-4">
          <CheckoutForm />
        </div>
      </WithCart>,
    ),
};

export const Checkout: Story = {
  parameters: { wide: true },
  render: () => (
    <WithCart items={{ margherita: 1, "iced-tea": 2 }}>
      <div className="mx-auto max-w-5xl p-4">
        <CheckoutForm />
      </div>
    </WithCart>
  ),
};

/** Arriving from a table's QR code chooses dine-in and fills the table number. */
export const CheckoutAtATable: Story = {
  ...Checkout,
  render: () => (
    <WithCart items={{ margherita: 1 }} table="5">
      <div className="mx-auto max-w-5xl p-4">
        <CheckoutForm />
      </div>
    </WithCart>
  ),
};

/** Enough party trays make a bulk order, which needs a date and notice. */
export const CheckoutBulkOrder: Story = {
  ...Checkout,
  render: () => (
    <WithCart items={{ "baked-ziti-large": 6 }}>
      <div className="mx-auto max-w-5xl p-4">
        <CheckoutForm />
      </div>
    </WithCart>
  ),
};

export const CheckoutEmptyCart: Story = { render: () => <CheckoutForm /> };

const tracker = (status: OrderStatus): Story => ({
  render: () => (
    <OrderTracker
      // Not one of the fake server's orders, so the state shown stays put.
      initial={toPublicOrder({
        ...ORDERS.delivery,
        id: `tracker-${status}`,
        status,
      })}
    />
  ),
});
/** Updates by itself as the kitchen works. */
export const OrderTrackerPreparing = tracker("preparing");
export const OrderTrackerOnTheWay = tracker("ready");
export const OrderTrackerDelivered = tracker("completed");
export const OrderTrackerCancelled = tracker("cancelled");
