import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { staffEvents } from "../src/lib/notifications";
import { NotificationFeed } from "../src/notifications/notification-feed";
import { LoginForm } from "../src/staff/login-form";
import { MenuManager } from "../src/staff/menu-manager";
import { OrderingControl } from "../src/staff/ordering-control";
import { OrdersBoard } from "../src/staff/orders-board";
import { StaffNav } from "../src/staff/staff-nav";
import { MENU } from "../example/src/brand/menu";
import { ORDERS } from "./fake-server";

const soon = new Date(Date.now() + 1_800_000).toISOString();
const later = { resumesAt: soon, changesInMs: 1_800_000 };
const open = { open: true, until: soon, changesInMs: 1_800_000 } as const;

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
      <OrdersBoard
        initialOrders={Object.values(ORDERS)}
        ordering={{ ...open, extended: false }}
      />
    </main>
  ),
};

/** What staff see through the day: open, paused, closed, and kept open late. */
export const TakingOrders: Story = {
  render: () => (
    <main className="mx-auto max-w-3xl p-4">
      <OrderingControl ordering={{ ...open, extended: false }} />
      <OrderingControl
        ordering={{
          open: false,
          reason: "paused",
          title: "",
          detail: "",
          ...later,
        }}
      />
      <OrderingControl
        ordering={{
          open: false,
          reason: "closed",
          title: "",
          detail: "",
          ...later,
        }}
      />
      <OrderingControl ordering={{ ...open, extended: true }} />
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
