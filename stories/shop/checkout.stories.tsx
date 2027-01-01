import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CheckoutForm } from "../../src/shop/checkout-form";
import { page, WhileClosed, WithCart } from "../helpers";

/**
 * How, when, who, and the bill. It has no options of its own: `BRAND` in your config decides which ways to order it offers and
 * whether customers can book ahead. Names and phone numbers are checked for your country.
 *
 * The ready-made page needs one file, and a second one to receive the order:
 *
 * ```tsx
 * // src/app/(shop)/checkout/page.tsx
 * export { default, metadata } from "restaurant-kit/pages/checkout";
 *
 * // src/app/api/orders/route.ts
 * export { POST } from "restaurant-kit/api/orders";
 * ```
 *
 * In this demo the order is checked but not sent.
 */
const meta = {
  title: "Shop/Checkout",
  component: CheckoutForm,
  parameters: page(760),
  decorators: (Story) => (
    <div className="mx-auto max-w-5xl p-4">
      <Story />
    </div>
  ),
} satisfies Meta<typeof CheckoutForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Delivery: Story = {
  render: () => (
    <WithCart items={{ margherita: 1, "iced-tea": 2 }}>
      <CheckoutForm />
    </WithCart>
  ),
};

/** Arriving from a table's QR code chooses dine-in and fills the table number. Name and phone are optional. */
export const AtATable: Story = {
  render: () => (
    <WithCart items={{ margherita: 1 }} table="5">
      <CheckoutForm />
    </WithCart>
  ),
};

/** Enough party trays make a bulk order, which needs a date and notice. */
export const BulkOrder: Story = {
  render: () => (
    <WithCart items={{ "baked-ziti-large": 6 }}>
      <CheckoutForm />
    </WithCart>
  ),
};

/** A site that takes bookings asks for a later time; one that doesn't switches the button off. */
export const WhenClosed: Story = {
  render: () => (
    <WhileClosed>
      <WithCart items={{ margherita: 1 }}>
        <CheckoutForm />
      </WithCart>
    </WhileClosed>
  ),
};

export const EmptyCart: Story = { parameters: page(360) };
