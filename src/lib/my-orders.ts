import { BRAND } from "@brand/config";
/**
 * Customers have no accounts, so this device remembers the (unguessable) ids of orders it placed.
 * That is what powers the customer's notification center. Clearing browser data forgets them;
 * the order link itself still works.
 */
const KEY = `${BRAND.id}.orders.v1`;
const MAX = 20;
/** Fired (same tab) whenever this device remembers a new order, so live listeners can pick it up. */
export const MY_ORDERS_EVENT = "kit-my-orders";

export function getMyOrderIds(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string").slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function rememberOrder(id: string) {
  try {
    const ids = [id, ...getMyOrderIds().filter((x) => x !== id)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(MY_ORDERS_EVENT));
  } catch {
    /* storage unavailable (private mode): notifications simply won't persist */
  }
}
