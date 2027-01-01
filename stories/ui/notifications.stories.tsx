import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { staffEvents } from "../../src/lib/notifications";
import { NotificationBell } from "../../src/notifications/notification-bell";
import { NotificationFeed } from "../../src/notifications/notification-feed";
import { ORDERS } from "../fake-server";

/**
 * What happened to which order, and a bell that counts what you haven't seen. Customers see only the orders placed from their own
 * phone; staff see all of them.
 *
 * ```tsx
 * import { NotificationBell } from "restaurant-kit/notifications/notification-bell";
 *
 * <NotificationBell mode="customer" href="/notifications" />;
 * ```
 *
 * The full lists are ready-made pages: `restaurant-kit/pages/customer-notifications` and
 * `restaurant-kit/pages/owner-notifications`.
 */
const meta = {
  title: "UI/Notifications",
  component: NotificationFeed,
  subcomponents: { NotificationBell } as Meta["subcomponents"],
  args: { mode: "staff", initial: staffEvents(Object.values(ORDERS)) },
} satisfies Meta<typeof NotificationFeed>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Feed: Story = {};
export const Bell: Story = {
  render: () => <NotificationBell mode="staff" href="/owner/notifications" />,
};
