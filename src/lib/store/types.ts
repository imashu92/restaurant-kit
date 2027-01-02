import type { MenuOverride, MenuOverrides, MenuSetup } from "../menu";
import type { OrderingOverride } from "../opening";
import type { Order } from "../orders";
import type { Photo } from "../photo";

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
  /** Dishes, sizes and options: see `sizeSoldOutKey` and `optionSoldOutKey` in lib/choices. */
  getSoldOut(): Promise<Set<string>>;
  setSoldOut(key: string, soldOut: boolean): Promise<void>;
  getMenuOverrides(): Promise<MenuOverrides>;
  /** Pass null to restore the code default for that item. */
  setMenuOverride(itemId: string, override: MenuOverride | null): Promise<void>;
  /** Categories, order of dishes and choice lists, as far as staff changed them. */
  getMenuSetup(): Promise<MenuSetup>;
  /** Replaces the parts it is given and leaves the others. */
  saveMenuSetup(
    part: Pick<MenuSetup, "categories"> | Pick<MenuSetup, "order">,
  ): Promise<void>;
  saveChoiceList(id: string, list: MenuSetup["lists"][string]): Promise<void>;
  getPhoto(id: string): Promise<Photo | null>;
  savePhoto(id: string, photo: Photo): Promise<void>;
  deletePhoto(id: string): Promise<void>;
  /** Staff paused orders or kept them open late; null means the opening hours decide. */
  getOrderingOverride(): Promise<OrderingOverride | null>;
  setOrderingOverride(override: OrderingOverride | null): Promise<void>;
}
