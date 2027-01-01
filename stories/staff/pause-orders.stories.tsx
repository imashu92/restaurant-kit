import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { OrderingControl } from "../../src/staff/ordering-control";
import { CLOSED, OPEN, PAUSED } from "../helpers";

/**
 * Staff stop orders when the kitchen is full, or keep taking them for guests who are still seated after the last order. A pause
 * ends by itself, so nobody can forget to switch orders back on.
 *
 * The order board shows it when you pass `ordering`. It needs this route:
 *
 * ```ts
 * // src/app/api/owner/ordering/route.ts
 * export { PATCH } from "restaurant-kit/api/owner-ordering";
 * ```
 */
const meta = {
  title: "Staff/Pause orders",
  component: OrderingControl,
} satisfies Meta<typeof OrderingControl>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = { args: { ordering: OPEN } };
export const Paused: Story = { args: { ordering: PAUSED } };
export const Closed: Story = { args: { ordering: CLOSED } };
export const OpenLate: Story = {
  args: { ordering: { ...OPEN, extended: true } },
};
