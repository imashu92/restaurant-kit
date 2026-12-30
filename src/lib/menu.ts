import { z } from "zod";
import { BRAND } from "@brand/config";
import { MENU } from "@brand/menu";
import type { MenuItem } from "./menu-types";
import type { Store } from "./store/types";

/**
 * The effective menu = defaults in the app's `@brand/menu` + owner edits stored in the database.
 * Owners can change name, description and price; structure (category, veg, photo) stays in code.
 */
export const MAX_PRICE = 10_000 * 10 ** BRAND.region.priceDecimals;

export const MenuOverrideSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60).optional(),
  description: z
    .string()
    .trim()
    .min(5, "Description is too short")
    .max(200)
    .optional(),
  price: z.number().int("Enter a valid price").min(1).max(MAX_PRICE).optional(),
});
export type MenuOverride = z.infer<typeof MenuOverrideSchema>;
export type MenuOverrides = Record<string, MenuOverride>;

export function applyOverrides(
  base: readonly MenuItem[],
  overrides: MenuOverrides,
): MenuItem[] {
  return base.map((item) => {
    const o = overrides[item.id];
    if (!o) return item;
    return {
      ...item,
      ...(o.name && { name: o.name }),
      ...(o.description && { description: o.description }),
      ...(o.price && { price: o.price }),
    };
  });
}

export interface LoadedMenu {
  items: MenuItem[];
  byId: ReadonlyMap<string, MenuItem>;
  soldOut: ReadonlySet<string>;
  overrides: MenuOverrides;
}

/**
 * strict (default): storage errors propagate — used when placing orders so we never charge a stale price.
 * tolerant: fall back to the code defaults so a storage hiccup can't take the public menu down.
 */
export async function loadMenu(
  store: Store,
  { tolerant = false }: { tolerant?: boolean } = {},
): Promise<LoadedMenu> {
  let soldOut: ReadonlySet<string> = new Set();
  let overrides: MenuOverrides = {};
  try {
    [soldOut, overrides] = await Promise.all([
      store.getSoldOut(),
      store.getMenuOverrides(),
    ]);
  } catch (e) {
    if (!tolerant) throw e;
    console.error("[menu] storage unavailable, using defaults", e);
  }
  const items = applyOverrides(MENU, overrides);
  return {
    items,
    byId: new Map(items.map((i) => [i.id, i])),
    soldOut,
    overrides,
  };
}
