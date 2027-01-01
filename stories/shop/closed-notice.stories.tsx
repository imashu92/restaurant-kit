import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { OrderingNotice } from "../../src/shop/ordering-notice";
import { page, WhileClosed } from "../helpers";

/**
 * Tells customers why they can't order now and when they can. It shows nothing while the restaurant takes orders, and appears
 * and disappears on time by itself.
 *
 * Put it under the header, inside `CartProvider`:
 *
 * ```tsx
 * import { OrderingNotice } from "restaurant-kit/shop/ordering-notice";
 *
 * <OrderingNotice paths={["/"]} />;
 * ```
 *
 * The hours are `RESTAURANT_HOURS` in your config. The server refuses orders outside them, whatever the customer's phone says.
 */
const meta = {
  title: "Shop/Closed notice",
  component: OrderingNotice,
  parameters: page(140),
} satisfies Meta<typeof OrderingNotice>;
export default meta;

export const Closed: StoryObj<typeof meta> = {
  render: (args) => (
    <WhileClosed>
      <OrderingNotice {...args} />
    </WhileClosed>
  ),
};
