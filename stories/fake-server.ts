import { buildMenu, loadMenu, type SavedMenu } from "../src/lib/menu";
import {
  changeMenu,
  MenuChangeSchema,
  toEditorMenu,
  type EditorMenu,
} from "../src/lib/menu-edit";
import { computeTotals } from "../src/lib/money";
import { staffEvents } from "../src/lib/notifications";
import {
  buildOrderLines,
  type HistoryKind,
  type Order,
  type OrderStatus,
} from "../src/lib/orders";
import { photoId } from "../src/lib/photo";
import { memoryStore } from "../src/lib/store/memory";
import { TAX_RATE } from "../example/src/brand/config";
import { MENU_BY_ID } from "../example/src/brand/menu";

const HOUR = 3_600_000;
const ago = (hours: number) =>
  new Date(Date.now() - hours * HOUR).toISOString();

function order(
  o: Pick<Order, "id" | "number" | "status" | "type"> & Partial<Order>,
  items: Parameters<typeof buildOrderLines>[0],
): Order {
  const { lines } = buildOrderLines(items, MENU_BY_ID, new Set());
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
      {
        itemId: "your-pizza",
        qty: 1,
        size: "large",
        options: ["crust/thin", "toppings/mushrooms", "toppings/pepperoni"],
      },
      { itemId: "iced-tea", qty: 2 },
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
    [{ itemId: "hot-pepperoni", qty: 2 }],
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
      { itemId: "baked-ziti-large", qty: 4 },
      { itemId: "baked-ziti-small", qty: 2 },
    ],
  ),
} satisfies Record<string, Order>;

/** What the demo's staff changed in the menu before the visitor came. */
const SAVED: SavedMenu = {
  soldOut: new Set(["green-salad", "+toppings/olives"]),
  overrides: { margherita: { price: 1475 }, "iced-tea": { hidden: true } },
  setup: { lists: {} },
};
export const EDITOR_MENU = toEditorMenu(buildMenu(SAVED));

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Answers the kit's API calls inside Storybook, so buttons work without a server. Orders live until the story is
 * reloaded. Everything else goes to the network as usual.
 */
export function startFakeServer() {
  const orders = new Map(Object.values(ORDERS).map((o) => [o.id, o]));
  const real = window.fetch;
  for (const key of SAVED.soldOut) void memoryStore.setSoldOut(key, true);
  for (const [id, change] of Object.entries(SAVED.overrides))
    void memoryStore.setMenuOverride(id, change);
  /** There is no server for new photos: show them from memory instead, by their own address. */
  const photos = new Map<string, string>();
  const shown = async (menu: EditorMenu) => {
    for (const item of [...menu.items, ...menu.removed]) {
      const id = photoId(item.image);
      const photo = id && (await memoryStore.getPhoto(id));
      if (!photo) continue;
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(photo.data)], { type: photo.type }),
      );
      photos.set(url, item.image!);
      item.image = url;
    }
    return menu;
  };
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
    if (url.pathname === "/api/owner/menu") {
      if (photos.has(body.dish?.image))
        body.dish.image = photos.get(body.dish.image);
      const change = MenuChangeSchema.safeParse(body);
      if (!change.success)
        return json({ error: change.error.issues[0].message }, 400);
      try {
        await changeMenu(memoryStore, change.data);
      } catch (e) {
        return json({ error: (e as Error).message }, 409);
      }
      return json({
        menu: await shown(toEditorMenu(await loadMenu(memoryStore))),
      });
    }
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
