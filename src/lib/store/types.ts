import type { MenuOverride, MenuOverrides } from "../menu";
import type { OrderingOverride } from "../opening";
import type { Order } from "../orders";

/** Web-push device tokens. Only some backends support push (Firestore); others expose `push: null`. */
export interface PushStore {
  addOrderToken(orderId: string, token: string): Promise<void>;
  getOrderTokens(orderId: string): Promise<string[]>;
  removeOrderTokens(orderId: string, tokens: string[]): Promise<void>;
  addStaffToken(token: string): Promise<void>;
  getStaffTokens(): Promise<string[]>;
  removeStaffTokens(tokens: string[]): Promise<void>;
}

/** Everything the app persists. Add a new backend by implementing this interface. */
export interface Store {
  readonly kind: "memory" | "upstash" | "firestore";
  readonly push: PushStore | null;
  nextOrderNumber(): Promise<number>;
  saveOrder(order: Order): Promise<void>;
  getOrder(id: string): Promise<Order | null>;
  /** Newest first. */
  listOrders(limit: number): Promise<Order[]>;
  /** Orders wanted at or after `since`, soonest first, however long ago they were placed. */
  listUpcoming(since: Date, limit: number): Promise<Order[]>;
  getSoldOut(): Promise<Set<string>>;
  setSoldOut(itemId: string, soldOut: boolean): Promise<void>;
  getMenuOverrides(): Promise<MenuOverrides>;
  /** Pass null to restore the code default for that item. */
  setMenuOverride(itemId: string, override: MenuOverride | null): Promise<void>;
  /** Staff paused orders or kept them open late; null means the opening hours decide. */
  getOrderingOverride(): Promise<OrderingOverride | null>;
  setOrderingOverride(override: OrderingOverride | null): Promise<void>;
}
