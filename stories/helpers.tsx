import { useEffect } from "react";
import type { OrderingStatus } from "../src/lib/opening";
import { CartProvider, useCart } from "../src/shop/cart-context";
import { TAX_RATE } from "../example/src/brand/config";
import { MENU } from "../example/src/brand/menu";

const HOUR = 3_600_000;
const inHours = (hours: number) => ({
  resumesAt: new Date(Date.now() + hours * HOUR).toISOString(),
  changesInMs: hours * HOUR,
});

/** A page needs the whole width and its own frame: bars stuck to the screen would cover the docs page. */
export const page = (height: number) => ({
  wide: true,
  docs: { story: { inline: false, height: `${height}px` } },
});

export const OPEN = {
  open: true,
  until: inHours(2).resumesAt,
  changesInMs: 2 * HOUR,
  extended: false,
} satisfies OrderingStatus;
export const CLOSED: OrderingStatus = {
  open: false,
  reason: "closed",
  title: "We're closed right now",
  detail: "Orders open tomorrow at 11:00 AM.",
  ...inHours(12),
};
export const PAUSED: OrderingStatus = {
  open: false,
  reason: "paused",
  title: "We're not taking orders right now",
  detail: "Please try again in half an hour.",
  ...inHours(0.5),
};

/** Shows its children as customers see them outside opening hours. */
export const WhileClosed = ({ children }: { children: React.ReactNode }) => (
  <CartProvider taxRate={TAX_RATE} menu={MENU} ordering={CLOSED}>
    {children}
  </CartProvider>
);

/** Puts dishes in the cart before showing the component. */
export function WithCart({
  items,
  pizza = false,
  table = null,
  open = false,
  children,
}: {
  items: Record<string, number>;
  /** Adds a dish with choices too. */
  pizza?: boolean;
  table?: string | null;
  open?: boolean;
  children: React.ReactNode;
}) {
  const { ready, add, setQty, setTable, setDrawerOpen } = useCart();
  useEffect(() => {
    if (!ready) return;
    for (const [id, qty] of Object.entries(items)) setQty(id, qty);
    if (pizza)
      add("your-pizza", {
        size: "large",
        options: ["crust/thin", "toppings/pepperoni"],
      });
    setTable(table);
    setDrawerOpen(open);
    // Once is enough: after that the visitor changes the cart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return children;
}
