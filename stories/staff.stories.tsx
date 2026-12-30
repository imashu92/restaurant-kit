import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { staffEvents } from "../src/lib/notifications";
import { NotificationFeed } from "../src/notifications/notification-feed";
import { LoginForm } from "../src/staff/login-form";
import { MenuManager } from "../src/staff/menu-manager";
import { OrdersBoard } from "../src/staff/orders-board";
import { StaffNav } from "../src/staff/staff-nav";
import { MENU } from "../example/src/brand/menu";
import { ORDERS } from "./fake-server";

const meta: Meta = {
  title: "Staff",
  parameters: { controls: { disable: true }, wide: true },
};
export default meta;
type Story = StoryObj;

/** Accept an order and follow it across the tabs. The buttons work. */
export const Orders: Story = {
  render: () => (
    <main className="mx-auto max-w-5xl p-4">
      <OrdersBoard initialOrders={Object.values(ORDERS)} />
    </main>
  ),
};

/** Change a price or mark a dish sold out: customers see it at once, with no code. */
export const MenuAndPrices: Story = {
  render: () => (
    <main className="mx-auto max-w-3xl p-4">
      <MenuManager
        items={MENU}
        defaults={MENU}
        initialSoldOut={["green-salad"]}
        initialEdited={["margherita"]}
      />
    </main>
  ),
};

export const Notifications: Story = {
  render: () => (
    <main className="mx-auto max-w-3xl p-4">
      <NotificationFeed
        mode="staff"
        initial={staffEvents(Object.values(ORDERS))}
      />
    </main>
  ),
};

/** What a tech admin sees; an owner sees only Orders and Menu. */
export const Navigation: Story = {
  parameters: { nextjs: { navigation: { pathname: "/owner" } } },
  render: () => <StaffNav role="admin" name="Corner Kitchen" />,
};

export const SignIn: Story = {
  render: () => (
    <main className="mx-auto max-w-sm p-4">
      <LoginForm next="/owner" />
    </main>
  ),
};
