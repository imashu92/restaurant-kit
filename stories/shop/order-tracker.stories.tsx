import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { toPublicOrder } from "../../src/lib/public-order";
import type { OrderStatus } from "../../src/lib/orders";
import { OrderTracker } from "../../src/shop/order-tracker";
import { ORDERS } from "../fake-server";

// Not one of the fake server's orders, so the state shown stays put.
const order = (status: OrderStatus) => ({
  initial: toPublicOrder({
    ...ORDERS.delivery,
    id: `tracker-${status}`,
    status,
  }),
});

/**
 * Where customers land after ordering. It follows the kitchen by itself, so nobody has to ask. The link is private: its id
 * can't be guessed, and the page never shows the phone number.
 *
 * ```tsx
 * // src/app/(shop)/order/[id]/page.tsx
 * export { default, metadata } from "restaurant-kit/pages/order";
 * export const dynamic = "force-dynamic";
 * ```
 */
const meta = {
  title: "Shop/Order tracker",
  component: OrderTracker,
} satisfies Meta<typeof OrderTracker>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Preparing: Story = { args: order("preparing") };
export const OnTheWay: Story = { args: order("ready") };
export const Delivered: Story = { args: order("completed") };
export const Cancelled: Story = { args: order("cancelled") };
