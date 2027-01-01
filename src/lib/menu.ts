import { cache } from "react";
import { BRAND } from "@brand/config";
import { CATEGORIES, MENU } from "@brand/menu";
import { optionSoldOutKey, sizeSoldOutKey } from "./choices";
import type { Category, ChoiceList, DishSize, MenuItem } from "./menu-types";
import type { Store } from "./store/types";

/**
 * The effective menu = the dishes, categories and choice lists in the app's `@brand/menu` + what staff changed, which is stored
 * in the database. lib/menu-edit.ts makes those changes.
 */
export const MAX_PRICE = 10_000 * 10 ** BRAND.region.priceDecimals;

/** Everything about a dish that staff can change. null means "none", so it can replace a value from `@brand/menu`. */
export interface DishRecord extends Omit<
  MenuItem,
  "id" | "tag" | "image" | "sizes" | "choices" | "pack" | "soldOut"
> {
  tag: NonNullable<MenuItem["tag"]> | null;
  image: string | null;
  sizes: DishSize[] | null;
  /** ChoiceList ids. */
  choices: string[];
  pack: NonNullable<MenuItem["pack"]> | null;
}

/** For a dish in `@brand/menu`: only what differs. For a dish staff added: all of it, and when. */
export type MenuOverride = Partial<DishRecord> & {
  hidden?: boolean;
  added?: number;
};
export type MenuOverrides = Record<string, MenuOverride>;

/** The parts of the menu that aren't dishes. */
export interface MenuSetup {
  /** Replaces the ones in `@brand/menu`. */
  categories?: Category[];
  /** Dish ids. Dishes that aren't in it come last. */
  order?: string[];
  /** Changed, added and removed choice lists by id. */
  lists: Record<string, ChoiceList | { removed: true }>;
}

/** What the database knows about the menu. */
export interface SavedMenu {
  soldOut: ReadonlySet<string>;
  overrides: MenuOverrides;
  setup: MenuSetup;
}

export interface LoadedMenu extends SavedMenu {
  /** What customers can see, in order. */
  items: MenuItem[];
  byId: ReadonlyMap<string, MenuItem>;
  categories: Category[];
  lists: ChoiceList[];
  /** Dishes staff took off the menu. */
  removed: MenuItem[];
}

const lowest = (sizes: DishSize[]) => Math.min(...sizes.map((s) => s.price));

export function toRecord(item: MenuItem): DishRecord {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, soldOut, sizes, ...rest } = item;
  return {
    ...rest,
    price: sizes?.length ? lowest(sizes) : item.price,
    tag: item.tag ?? null,
    image: item.image ?? null,
    sizes: sizes?.length
      ? sizes.map((s) => ({ id: s.id, name: s.name, price: s.price }))
      : null,
    choices: (item.choices ?? []).map((l) => l.id),
    pack: item.pack ?? null,
  };
}

function fromRecord(
  id: string,
  r: DishRecord,
  lists: ReadonlyMap<string, ChoiceList>,
  soldOut: ReadonlySet<string>,
): MenuItem {
  const choices = r.choices.flatMap((l) => lists.get(l) ?? []);
  return {
    id,
    name: r.name,
    category: r.category,
    description: r.description,
    price: r.sizes?.length ? lowest(r.sizes) : r.price,
    veg: r.veg,
    spice: r.spice,
    serves: r.serves,
    art: r.art,
    ...(r.tag && { tag: r.tag }),
    ...(r.image && { image: r.image }),
    ...(r.sizes?.length && {
      sizes: r.sizes.map((s) =>
        soldOut.has(sizeSoldOutKey(id, s.id)) ? { ...s, soldOut: true } : s,
      ),
    }),
    ...(choices.length && { choices }),
    ...(r.pack && { pack: r.pack }),
    ...(soldOut.has(id) && { soldOut: true }),
  };
}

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

export function buildMenu(
  { soldOut, overrides, setup }: SavedMenu,
  defaults: readonly MenuItem[] = MENU,
  categories: readonly Category[] = CATEGORIES,
): LoadedMenu {
  const lists = new Map<string, ChoiceList>();
  for (const list of defaults.flatMap((i) => i.choices ?? []))
    if (!lists.has(list.id)) lists.set(list.id, list);
  for (const [id, saved] of Object.entries(setup.lists))
    if ("removed" in saved) lists.delete(id);
    else lists.set(id, saved);
  for (const [id, list] of lists)
    lists.set(id, {
      ...list,
      options: list.options.map((o) =>
        soldOut.has(optionSoldOutKey(id, o.id)) ? { ...o, soldOut: true } : o,
      ),
    });

  const dish = (id: string, record: DishRecord) =>
    fromRecord(id, record, lists, soldOut);
  const ids = new Set(defaults.map((i) => i.id));
  const all = [
    ...defaults.map((i) =>
      dish(i.id, { ...toRecord(i), ...overrides[i.id] } as DishRecord),
    ),
    ...Object.entries(overrides)
      // Changes to a dish that has since left `@brand/menu` are not a dish.
      .filter(([id, o]) => o.added && !ids.has(id))
      .sort(([, a], [, b]) => a.added! - b.added!)
      .map(([id, o]) => dish(id, o as DishRecord)),
  ];
  const place = new Map(setup.order?.map((id, i) => [id, i]));
  const at = (i: MenuItem) => place.get(i.id) ?? place.size;
  all.sort((a, b) => at(a) - at(b));

  const items = all.filter((i) => !overrides[i.id]?.hidden);
  return {
    soldOut,
    overrides,
    setup,
    items,
    byId: new Map(items.map((i) => [i.id, i])),
    categories: withEveryCategory(
      setup.categories ?? categories,
      items,
      categories,
    ),
    lists: [...lists.values()],
    removed: all.filter((i) => overrides[i.id]?.hidden),
  };
}

async function read(store: Store): Promise<SavedMenu> {
  const [soldOut, overrides, setup] = await Promise.all([
    store.getSoldOut(),
    store.getMenuOverrides(),
    store.getMenuSetup(),
  ]);
  return { soldOut, overrides, setup };
}
/** The layout and the page both need the menu: one page view reads it once. */
const readOnce = cache(read);

const g = globalThis as unknown as { __lastMenu?: SavedMenu };

/**
 * strict (default): storage errors propagate — used when placing orders so we never charge a stale price.
 * tolerant: fall back to the last menu that loaded, or the one in code, so a storage hiccup can't take the public menu down.
 */
export async function loadMenu(
  store: Store,
  { tolerant = false }: { tolerant?: boolean } = {},
): Promise<LoadedMenu> {
  if (!tolerant) return buildMenu(await read(store));
  try {
    g.__lastMenu = await readOnce(store);
  } catch (e) {
    console.error("[menu] storage unavailable, using the last known menu", e);
  }
  return buildMenu(
    g.__lastMenu ?? { soldOut: new Set(), overrides: {}, setup: { lists: {} } },
  );
}
