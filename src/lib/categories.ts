import { CATEGORIES } from "@brand/menu";
import type { Category, MenuItem } from "./menu-types";

/**
 * Adds the categories that dishes need and the list lacks: one that was added to `@brand/menu` after staff changed their
 * categories, or that was removed while its dish was off the menu. A dish must never be invisible by accident.
 */
export function withEveryCategory(
  categories: readonly Category[],
  items: readonly MenuItem[],
  known: readonly Category[] = CATEGORIES,
): Category[] {
  const all = [...categories];
  for (const { category } of items)
    if (!all.some((c) => c.id === category))
      all.push(
        known.find((c) => c.id === category) ?? {
          id: category,
          name: "More dishes",
          blurb: "",
        },
      );
  return all;
}
