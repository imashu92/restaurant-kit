import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CartBar } from "../../src/shop/cart-bar";
import { CartDrawer } from "../../src/shop/cart-drawer";
import { MenuBrowser } from "../../src/shop/menu-browser";
import { OrderingNotice } from "../../src/shop/ordering-notice";
import { SiteFooter } from "../../src/shop/site-footer";
import { SiteHeader } from "../../src/shop/site-header";
import { MENU } from "../../example/src/brand/menu";
import { page, WhileClosed } from "../helpers";

/**
 * The menu customers order from: search, category tabs that follow the page, and a card for every dish. Dishes come from your
 * `menu.ts` with the staff's changes on top.
 *
 * ```tsx
 * import { loadMenu } from "restaurant-kit/lib/menu";
 * import { getStore } from "restaurant-kit/lib/store";
 * import { MenuBrowser } from "restaurant-kit/shop/menu-browser";
 *
 * export const dynamic = "force-dynamic"; // staff change the menu during service
 *
 * export default async function HomePage() {
 *   const { items, categories } = await loadMenu(getStore(), { tolerant: true });
 *   return <MenuBrowser items={items} categories={categories} />;
 * }
 * ```
 */
const meta = {
  title: "Shop/Menu",
  component: MenuBrowser,
  args: { items: MENU, soldOutIds: ["green-salad"] },
  parameters: page(700),
} satisfies Meta<typeof MenuBrowser>;
export default meta;
type Story = StoryObj<typeof meta>;

/** With the header, footer and cart, as in the example site. Add a dish and open the cart. */
export const WholePage: Story = {
  render: (args) => (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4">
        <MenuBrowser {...args} />
      </main>
      <SiteFooter />
      <CartBar />
      <CartDrawer />
    </>
  ),
};

/** Outside opening hours, or while staff have paused orders. The menu stays readable. */
export const WhenClosed: Story = {
  render: (args) => (
    <WhileClosed>
      <SiteHeader />
      <OrderingNotice />
      <main className="mx-auto max-w-5xl px-4">
        <MenuBrowser {...args} />
      </main>
      <CartBar />
      <CartDrawer />
    </WhileClosed>
  ),
};
