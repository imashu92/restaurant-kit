import { computeTotals } from "../src/lib/money";
import { staffEvents } from "../src/lib/notifications";
import type { HistoryKind, Order, OrderStatus } from "../src/lib/orders";
import { TAX_RATE } from "../example/src/brand/config";
import { MENU_BY_ID } from "../example/src/brand/menu";

const HOUR = 3_600_000;
const ago = (hours: number) =>
  new Date(Date.now() - hours * HOUR).toISOString();

function order(
  o: Pick<Order, "id" | "number" | "status" | "type"> & Partial<Order>,
  items: [string, number][],
): Order {
  const lines = items.map(([itemId, qty]) => {
    const { name, veg, price } = MENU_BY_ID.get(itemId)!;
    return { itemId, name, veg, unitPrice: price, qty };
  });
  const at = o.createdAt ?? ago(0.2);
  return {
    customer: { name: "Sam Lee", phone: "2125550142" },
    lines,
    ...computeTotals(lines, TAX_RATE),
    payment: { method: "pay_at_counter", status: "pending" },
    history: [{ kind: "placed", at }],
    createdAt: at,
    updatedAt: at,
    ...o,
  };
}

export const ORDERS = {
  dineIn: order(
    {
      id: "dine-in",
      number: 128,
      status: "placed",
      type: "dine_in",
      table: "5",
    },
    [
      ["margherita", 1],
      ["iced-tea", 2],
    ],
  ),
  delivery: order(
    {
      id: "delivery",
      number: 127,
      status: "preparing",
      type: "delivery",
      customer: {
        name: "Ana Cruz",
        phone: "2125550143",
        address: "20 Sample Avenue, Apt 4, New York",
      },
      notes: "No chili, please",
      payment: { method: "pay_on_delivery", status: "pending" },
    },
    [["hot-pepperoni", 2]],
  ),
  bulk: order(
    {
      id: "bulk",
      number: 126,
      status: "placed",
      type: "takeaway",
      bulk: true,
      // 17:00 UTC is lunchtime in New York.
      scheduledFor: `${new Date(Date.now() + 72 * HOUR).toISOString().slice(0, 10)}T17:00:00.000Z`,
    },
    [
      ["baked-ziti-large", 4],
      ["baked-ziti-small", 2],
    ],
  ),
} satisfies Record<string, Order>;

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Answers the kit's API calls inside Storybook, so buttons work without a server. Orders live until the story is
 * reloaded. Everything else goes to the network as usual.
 */
export function startFakeServer() {
  const orders = new Map(Object.values(ORDERS).map((o) => [o.id, o]));
  const real = window.fetch;
  window.fetch = async (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : input,
      location.href,
    );
    if (!url.pathname.startsWith("/api/")) return real(input, init);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    const id = url.pathname.split("/").at(-1)!;
    if (url.pathname === "/api/owner/orders")
      return json({ orders: [...orders.values()] });
    if (url.pathname === "/api/owner/notifications")
      return json({ events: staffEvents([...orders.values()]) });
    if (url.pathname === "/api/notifications/mine") return json({ events: [] });
    if (url.pathname === "/api/auth/login")
      return json(
        { error: "This is a demo: there is nobody to sign in." },
        401,
      );
    if (url.pathname === "/api/orders")
      return json(
        { error: "This is a demo: the order was checked but not sent." },
        409,
      );
    const found = orders.get(id);
    if (found && init?.method === "PATCH") {
      const kind: HistoryKind = body.status ?? "paid";
      orders.set(id, {
        ...found,
        status: (body.status as OrderStatus) ?? found.status,
        payment: body.paid
          ? { ...found.payment, status: "paid" }
          : found.payment,
        history: [
          ...(found.history ?? []),
          { kind, at: new Date().toISOString() },
        ],
      });
      return json({ ok: true });
    }
    if (found) return json({ order: found });
    return json({ ok: true });
  };
  return () => {
    window.fetch = real;
  };
}
