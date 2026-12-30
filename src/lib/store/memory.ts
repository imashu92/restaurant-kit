import type { MenuOverride } from "../menu";
import type { Order } from "../orders";
import type { Store } from "./types";

interface MemState {
  seq: number;
  orders: Map<string, Order>;
  soldOut: Set<string>;
  overrides: Map<string, MenuOverride>;
}

// Survives dev hot-reloads; NOT durable across serverless instances or redeploys.
const g = globalThis as unknown as { __memStore?: MemState };
const state = (g.__memStore ??= {
  seq: 100,
  orders: new Map(),
  soldOut: new Set(),
  overrides: new Map(),
});

export const memoryStore: Store = {
  kind: "memory",
  push: null,
  async nextOrderNumber() {
    return ++state.seq;
  },
  async saveOrder(order) {
    state.orders.set(order.id, structuredClone(order));
  },
  async getOrder(id) {
    const o = state.orders.get(id);
    return o ? structuredClone(o) : null;
  },
  async listOrders(limit) {
    return [...state.orders.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((o) => structuredClone(o));
  },
  async listUpcoming(since, limit) {
    const from = since.toISOString();
    return [...state.orders.values()]
      .filter((o) => o.scheduledFor && o.scheduledFor >= from)
      .sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!))
      .slice(0, limit)
      .map((o) => structuredClone(o));
  },
  async getSoldOut() {
    return new Set(state.soldOut);
  },
  async setSoldOut(itemId, soldOut) {
    if (soldOut) state.soldOut.add(itemId);
    else state.soldOut.delete(itemId);
  },
  async getMenuOverrides() {
    return Object.fromEntries(
      [...state.overrides].map(([k, v]) => [k, { ...v }]),
    );
  },
  async setMenuOverride(itemId, override) {
    if (override) state.overrides.set(itemId, { ...override });
    else state.overrides.delete(itemId);
  },
};
