import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { OrdersBoard } from "../../src/staff/orders-board";
import { ORDERS } from "../fake-server";
import { OPEN } from "../helpers";

/**
 * The kitchen's screen. New orders ring, the longest wait comes first, and one button moves an order to its next step. Made for a
 * phone or tablet next to the stove.
 *
 * ```tsx
 * // src/app/(staff)/owner/page.tsx
 * export { default } from "restaurant-kit/pages/owner-orders";
 * export const dynamic = "force-dynamic";
 * ```
 *
 * It also needs the `/api/owner/*` routes and `src/proxy.ts` from the example, which keep everyone but staff out.
 */
const meta = {
  title: "Staff/Order board",
  component: OrdersBoard,
  args: { initialOrders: Object.values(ORDERS), ordering: OPEN },
  parameters: { wide: true },
  decorators: (Story) => (
    <main className="mx-auto max-w-5xl p-4">
      <Story />
    </main>
  ),
} satisfies Meta<typeof OrdersBoard>;
export default meta;

/** The buttons work: accept an order and follow it across the tabs. */
export const Orders: StoryObj<typeof meta> = {};
