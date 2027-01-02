"use client";

import { BRAND } from "@brand/config";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import { readCart, setLine, type SavedCart } from "../lib/cart-storage";
import {
  isSoldOut,
  lineKey,
  priceLine,
  type PricedLine,
  type Selection,
} from "../lib/choices";
import type { MenuItem } from "../lib/menu-types";
import type { OrderingStatus } from "../lib/opening";
import { countPacks, isBulk } from "../lib/schedule";
import { computeTotals, type Totals } from "../lib/money";

type Action =
  | { type: "hydrate"; state: SavedCart }
  | { type: "add"; itemId: string; selection: Selection }
  | { type: "set"; key: string; qty: number }
  | { type: "table"; table: string | null }
  | { type: "clear" };

const STORAGE_KEY = `${BRAND.id}.cart.v2`;
/** Where versions before 0.5 kept the cart. */
const OLD_STORAGE_KEY = `${BRAND.id}.cart.v1`;

function reducer(state: SavedCart, action: Action): SavedCart {
  const { lines } = state;
  const find = (key: string) =>
    lines.find((l) => lineKey(l.itemId, l) === key) ?? { itemId: key, qty: 0 };
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "add": {
      const { itemId, selection } = action;
      const { qty } = find(lineKey(itemId, selection));
      return {
        ...state,
        lines: setLine(lines, { itemId, ...selection }, qty + 1, BRAND.maxQty),
      };
    }
    case "set":
      return {
        ...state,
        lines: setLine(lines, find(action.key), action.qty, BRAND.maxQty),
      };
    case "table":
      return state.table === action.table
        ? state
        : { ...state, table: action.table };
    case "clear":
      return { ...state, lines: [] };
  }
}

/** A dish in the cart, with its price, veg mark and the names of what was picked. */
export interface CartLine extends Omit<PricedLine, "problem"> {
  /** The dish id, plus what was picked. For `setQty`. */
  key: string;
  item: MenuItem;
  qty: number;
  selection: Selection;
  /** How many of this line there can be, given the other lines of the same dish. */
  maxQty: number;
}

/** A line that can't be ordered any more. */
export interface BlockedLine {
  key: string;
  name: string;
  /** What is wrong, as a sentence. */
  reason: string;
}

interface CartApi {
  ready: boolean;
  /** What will be ordered. */
  lines: CartLine[];
  /** Lines the menu no longer allows. The customer has to take them out first; they don't count in anything below. */
  blocked: BlockedLine[];
  count: number;
  /** Items sold by the pack; enough of them make the order a bulk order. */
  packs: number;
  bulk: boolean;
  totals: Totals;
  /** Whether the restaurant takes orders now. The server checks again when an order arrives. */
  ordering: OrderingStatus | null;
  /** False while closed, unless this brand takes bookings for later, and while there are `blocked` lines. */
  canOrder: boolean;
  table: string | null;
  /** How many of a dish there are, whatever was picked with it. */
  qtyOf: (itemId: string) => number;
  /** Adds one of a dish with these choices. */
  add: (itemId: string, selection?: Selection) => void;
  /** Takes a line's `key`. For a dish without choices that is its id. 0 removes the line. */
  setQty: (key: string, qty: number) => void;
  setTable: (table: string | null) => void;
  clear: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}

const CartContext = createContext<CartApi | null>(null);

/** Holds the customer's cart and keeps it on their phone. Wrap the customer pages in it; everything in `shop/` needs it. */
export function CartProvider({
  children,
  taxRate,
  menu,
  ordering = null,
}: {
  children: React.ReactNode;
  /** `TAX_RATE` from your config: 0.08 for 8%. */
  taxRate: number;
  /** The menu from `loadMenu`, with the staff's price changes, so the cart shows what the server will charge. */
  menu: MenuItem[];
  /** From `loadOrdering`. Left out: the site looks open, but the server still refuses orders while closed. */
  ordering?: OrderingStatus | null;
}) {
  const menuById = useMemo(() => new Map(menu.map((m) => [m.id, m])), [menu]);
  const [state, dispatch] = useReducer(reducer, { lines: [], table: null });
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Restore after mount (keeps server and first client render identical).
  useEffect(() => {
    const json =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(OLD_STORAGE_KEY);
    if (json) dispatch({ type: "hydrate", state: readCart(json) });
    // Reading localStorage is only possible after mount; this is the one-time sync with that external system.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const lines = state.lines.map((l) => ({
      ...l,
      name: menuById.get(l.itemId)?.name ?? l.name,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lines }));
    localStorage.removeItem(OLD_STORAGE_KEY);
  }, [state, ready, menuById]);

  // Stable callbacks: consumers put these in effect dependency arrays.
  const add = useCallback(
    (itemId: string, selection: Selection = {}) =>
      dispatch({ type: "add", itemId, selection }),
    [],
  );
  const setQty = useCallback(
    (key: string, qty: number) => dispatch({ type: "set", key, qty }),
    [],
  );
  const setTable = useCallback(
    (table: string | null) => dispatch({ type: "table", table }),
    [],
  );
  const clear = useCallback(() => dispatch({ type: "clear" }), []);

  const api = useMemo<CartApi>(() => {
    const qtyOf = (id: string) =>
      state.lines.reduce((n, l) => n + (l.itemId === id ? l.qty : 0), 0);
    const lines: CartLine[] = [];
    const blocked: BlockedLine[] = [];
    for (const { itemId, qty, name, ...selection } of state.lines) {
      const key = lineKey(itemId, selection);
      const item = menuById.get(itemId);
      if (!item) {
        blocked.push({
          key,
          name: name ?? "A dish in your cart",
          reason: "No longer on the menu.",
        });
        continue;
      }
      const { problem, ...priced } = priceLine(item, selection);
      if (isSoldOut(item))
        blocked.push({ key, name: item.name, reason: "Sold out right now." });
      else if (problem)
        blocked.push({
          key,
          name: item.name,
          // The dish got choices, or a new required one, after it was put in the cart.
          reason: problem.missing
            ? "This dish now has choices to make. Take it out and add it again."
            : problem.message,
        });
      else
        lines.push({
          key,
          item,
          qty,
          selection,
          maxQty: BRAND.maxQty - qtyOf(itemId) + qty,
          ...priced,
        });
    }
    const packs = countPacks(lines);
    return {
      ready,
      lines,
      blocked,
      packs,
      bulk: isBulk(packs, BRAND.bulk),
      count: lines.reduce((n, l) => n + l.qty, 0),
      totals: computeTotals(lines, taxRate),
      ordering,
      canOrder: !blocked.length && (!!BRAND.bulk || ordering?.open !== false),
      table: state.table,
      qtyOf,
      add,
      setQty,
      setTable,
      clear,
      drawerOpen,
      setDrawerOpen,
    };
  }, [
    state,
    ready,
    taxRate,
    ordering,
    drawerOpen,
    menuById,
    add,
    setQty,
    setTable,
    clear,
  ]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
