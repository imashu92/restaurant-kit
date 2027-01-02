import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CartBar } from "../../src/shop/cart-bar";
import { CartProvider } from "../../src/shop/cart-context";
import { CartDrawer } from "../../src/shop/cart-drawer";
import { TAX_RATE } from "../../example/src/brand/config";
import { MENU } from "../../example/src/brand/menu";
import { page, WithCart } from "../helpers";

/**
 * Three parts that belong together. `CartProvider` holds the cart and keeps it on the customer's phone. `CartBar` is the button
 * within thumb reach. `CartDrawer` is the cart itself.
 *
 * Put all three in the layout of your customer pages:
 *
 * ```tsx
 * import { CartBar } from "restaurant-kit/shop/cart-bar";
 * import { CartProvider } from "restaurant-kit/shop/cart-context";
 * import { CartDrawer } from "restaurant-kit/shop/cart-drawer";
 *
 * <CartProvider taxRate={TAX_RATE} menu={items} ordering={ordering}>
 *   {children}
 *   <CartBar />
 *   <CartDrawer />
 * </CartProvider>;
 * ```
 *
 * Your own components can read and change the cart:
 *
 * ```tsx
 * import { useCart } from "restaurant-kit/shop/cart-context";
 *
 * const { lines, blocked, count, totals, canOrder, add, setQty } = useCart();
 * add("your-pizza", { size: "large", options: ["crust/thin"] });
 * setQty(lines[0].key, 2);
 * ```
 *
 * The same dish with other choices is a line of its own. `blocked` holds lines that were sold out or removed since: the cart asks
 * the customer to take them out.
 *
 * The prices here are for show. The server works out every order again from its own menu.
 */
const meta = {
  title: "Shop/Cart",
  component: CartProvider,
  subcomponents: { CartBar, CartDrawer } as Meta["subcomponents"],
  args: { taxRate: TAX_RATE, menu: MENU, children: null },
  parameters: { ...page(620), controls: { disable: true } },
} satisfies Meta<typeof CartProvider>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Shows once there is something in the cart, with the amount to pay. */
export const Bar: Story = {
  parameters: page(200),
  render: () => (
    <WithCart items={{ margherita: 1, "iced-tea": 2 }}>
      <p className="p-4">Your page</p>
      <CartBar />
    </WithCart>
  ),
};

export const Drawer: Story = {
  render: () => (
    <WithCart items={{ margherita: 1, "iced-tea": 2 }} pizza open>
      <p className="p-4">Your page</p>
      <CartDrawer />
    </WithCart>
  ),
};

/** A dish was taken off the menu after the customer put it in the cart. */
export const SomethingChanged: Story = {
  render: () => (
    <WithCart items={{ margherita: 1, "last-week-special": 1 }} open>
      <p className="p-4">Your page</p>
      <CartDrawer />
    </WithCart>
  ),
};
