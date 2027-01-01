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
import type { MenuItem } from "../lib/menu-types";
import type { OrderingStatus } from "../lib/opening";
import { countPacks, isBulk } from "../lib/schedule";
import { computeTotals, type Totals } from "../lib/money";

interface State {
  items: Record<string, number>; // itemId -> qty
  table: string | null;
}
type Action =
  | { type: "hydrate"; state: State }
  | { type: "set"; itemId: string; qty: number }
  | { type: "table"; table: string | null }
  | { type: "clear" };

const STORAGE_KEY = `${BRAND.id}.cart.v1`;

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "set": {
      const items = { ...state.items };
      const qty = Math.min(Math.max(Math.floor(action.qty), 0), BRAND.maxQty);
      if (qty === 0) delete items[action.itemId];
      else items[action.itemId] = qty;
      return { ...state, items };
    }
    case "table":
      return state.table === action.table
        ? state
        : { ...state, table: action.table };
    case "clear":
      return { ...state, items: {} };
  }
}

export interface CartLine {
  item: MenuItem;
  qty: number;
}

interface CartApi {
  ready: boolean;
  lines: CartLine[];
  count: number;
  /** Items sold by the pack; enough of them make the order a bulk order. */
  packs: number;
  bulk: boolean;
  totals: Totals;
  /** Whether the restaurant takes orders now. The server checks again when an order arrives. */
  ordering: OrderingStatus | null;
  /** False while closed, unless this brand takes bookings for later. */
  canOrder: boolean;
  table: string | null;
  qtyOf: (itemId: string) => number;
  setQty: (itemId: string, qty: number) => void;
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
  const [state, dispatch] = useReducer(reducer, { items: {}, table: null });
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Restore after mount (keeps server and first client render identical).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as State;
        const items = Object.fromEntries(
          Object.entries(parsed.items ?? {}).filter(
            ([, q]) => Number.isInteger(q) && q > 0,
          ),
        );
        dispatch({
          type: "hydrate",
          state: {
            items,
            table: typeof parsed.table === "string" ? parsed.table : null,
          },
        });
      }
    } catch {
      /* corrupted storage: start fresh */
    }
    // Reading localStorage is only possible after mount; this is the one-time sync with that external system.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, ready]);

  // Stable callbacks: consumers put these in effect dependency arrays.
  const setQty = useCallback(
    (itemId: string, qty: number) => dispatch({ type: "set", itemId, qty }),
    [],
  );
  const setTable = useCallback(
    (table: string | null) => dispatch({ type: "table", table }),
    [],
  );
  const clear = useCallback(() => dispatch({ type: "clear" }), []);

  const api = useMemo<CartApi>(() => {
    const lines = Object.entries(state.items).flatMap(([id, qty]) => {
      const item = menuById.get(id);
      return item ? [{ item, qty }] : [];
    });
    const packs = countPacks(lines);
    return {
      ready,
      lines,
      packs,
      bulk: isBulk(packs, BRAND.bulk),
      count: lines.reduce((n, l) => n + l.qty, 0),
      totals: computeTotals(
        lines.map((l) => ({ unitPrice: l.item.price, qty: l.qty })),
        taxRate,
      ),
      ordering,
      canOrder: !!BRAND.bulk || ordering?.open !== false,
      table: state.table,
      qtyOf: (id) => state.items[id] ?? 0,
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
