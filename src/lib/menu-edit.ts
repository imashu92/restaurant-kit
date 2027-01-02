import { BRAND } from "@brand/config";
import { MENU } from "@brand/menu";
import { z } from "zod";
import { optionSoldOutKey, sizeSoldOutKey } from "./choices";
import {
  loadMenu,
  MAX_PRICE,
  toRecord,
  type DishRecord,
  type LoadedMenu,
  type MenuOverride,
} from "./menu";
import {
  DISH_ART,
  DISH_TAGS,
  type Category,
  type ChoiceList,
  type MenuItem,
} from "./menu-types";
import { MAX_PHOTO_BYTES, photoId, photoType, photoUrl } from "./photo";
import type { Store } from "./store/types";

/** Everything staff can do to the menu. Checked here, on the server; the editor's own checks are a courtesy. */

const named = (what: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${what} needs a name`)
    .max(max, `${what}: that name is too long`);
const price = (min: number) =>
  z
    .number()
    .int("Enter a valid price")
    .min(min, "Enter a valid price")
    .max(MAX_PRICE, "That price is too high");
/** Left out for something new. These characters have a meaning in sold-out and cart keys. */
const partId = z
  .string()
  .regex(/^[^/#|+]{1,64}$/)
  .optional();
const dishId = z.string().min(1).max(64);

export const DishSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Give the dish a name")
    .max(60, "The name is too long"),
  description: z.string().trim().max(200, "The description is too long"),
  category: z.string(),
  price: price(1),
  veg: z.boolean(),
  spice: z.literal([0, 1, 2, 3]),
  serves: z.string().trim().max(30, "“Serves” is too long"),
  tag: z.enum(DISH_TAGS).nullable(),
  /** Left out: the one it has now, which may be newer than the one staff see. */
  image: z.string().max(500).nullable().optional(),
  art: z.enum(DISH_ART),
  sizes: z
    .array(z.object({ id: partId, name: named("A size", 30), price: price(1) }))
    .min(1, "Add a size")
    .max(12, "That is too many sizes")
    .nullable(),
  choices: z.array(z.string()).max(12, "That is too many choice lists"),
  pack: z
    .object({
      dish: z.string().trim().min(2, "Name the dish this pack belongs to"),
      size: z.string().trim().min(1, "Name the size of the pack"),
      feeds: z.number().int().min(1, "How many does the pack feed?").max(1000),
    })
    .nullable(),
});
export type DishInput = z.input<typeof DishSchema>;

export const ListSchema = z.object({
  name: z.string().trim().min(2, "Give the list a name").max(40),
  min: z.number().int().min(0).max(40),
  max: z.number().int().min(1, "Customers must be able to pick one").max(40),
  options: z
    .array(
      z.object({
        id: partId,
        name: named("An option", 40),
        price: price(0),
        veg: z.boolean(),
      }),
    )
    .min(1, "Add an option")
    .max(40, "That is too many options"),
});
export type ListInput = z.input<typeof ListSchema>;

export const MenuChangeSchema = z.discriminatedUnion("action", [
  /** Without an id: a new dish. `photo` is a file in base64. */
  z.object({
    action: z.literal("dish"),
    id: dishId.optional(),
    dish: DishSchema,
    photo: z
      .base64()
      .max(Math.ceil(MAX_PHOTO_BYTES / 3) * 4, "The photo is too big")
      .optional(),
  }),
  /** `key`: a dish id, `sizeSoldOutKey` or `optionSoldOutKey`. */
  z.object({
    action: z.literal("soldOut"),
    key: z.string().max(200),
    soldOut: z.boolean(),
  }),
  /** Back to what `@brand/menu` says. */
  z.object({ action: z.literal("reset"), id: dishId }),
  z.object({ action: z.literal("remove"), id: dishId }),
  z.object({ action: z.literal("bringBack"), id: dishId }),
  /** All dish ids, in the new order. */
  z.object({ action: z.literal("order"), ids: z.array(dishId).max(2000) }),
  /** All categories, in the new order. */
  z.object({
    action: z.literal("categories"),
    categories: z
      .array(
        z.object({
          id: partId,
          name: named("A category", 40),
          blurb: z.string().trim().max(100),
        }),
      )
      .min(1, "Keep at least one category")
      .max(40),
  }),
  z.object({
    action: z.literal("list"),
    id: dishId.optional(),
    list: ListSchema,
  }),
  z.object({ action: z.literal("removeList"), id: dishId }),
]);
export type MenuChange = z.infer<typeof MenuChangeSchema>;
/** What the editor sends. */
export type MenuChangeInput = z.input<typeof MenuChangeSchema>;

/** The change can't be made, in words for staff. */
export class MenuEditError extends Error {}

/** A readable id that isn't in `taken`, and takes it: "paneer-tikka", "paneer-tikka-2". */
export function newId(name: string, taken: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "item";
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

/** Names and ids must be unique within a list, or customers and sold-out marks can't tell two entries apart. */
function withIds<T extends { id?: string; name: string }>(
  entries: T[],
  taken = new Set<string>(),
): (T & { id: string })[] {
  const names = new Set<string>();
  for (const { id, name } of entries) {
    const key = name.toLowerCase();
    if (names.has(key)) throw new MenuEditError(`“${name}” is there twice.`);
    names.add(key);
    if (id) taken.add(id);
  }
  const seen = new Set<string>();
  return entries.map((e) => {
    const id = e.id && !seen.has(e.id) ? e.id : newId(e.name, taken);
    seen.add(id);
    return { ...e, id };
  });
}

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
function refuseSecond(name: string, all: { name: string }[]) {
  if (all.some((x) => x.name.toLowerCase() === name.toLowerCase()))
    throw new MenuEditError(
      `There already is a “${name}”. If you don't see it, reload the page.`,
    );
}
const defaultDish = (id: string) => MENU.find((i) => i.id === id);

async function saveDish(
  store: Store,
  menu: LoadedMenu,
  { id, dish, photo }: Extract<MenuChange, { action: "dish" }>,
) {
  if (id && !menu.byId.has(id))
    throw new MenuEditError("This dish is no longer on the menu.");
  // Also what happens when the first answer got lost and staff save again.
  if (!id) refuseSecond(dish.name, menu.items);
  if (!menu.categories.some((c) => c.id === dish.category))
    throw new MenuEditError("Pick a category for the dish.");
  if (dish.choices.some((l) => !menu.lists.some((list) => list.id === l)))
    throw new MenuEditError("One of the choice lists was removed.");
  if (dish.pack && !BRAND.bulk)
    throw new MenuEditError("This site doesn't sell packs.");
  if (dish.pack && dish.sizes)
    throw new MenuEditError(
      "A pack can't have sizes too. Add each size as its own dish.",
    );
  // Any other address could break the page for customers, or show a picture somebody else controls.
  const known = [...MENU, ...menu.items, ...menu.removed].map((i) => i.image);
  if (dish.image && !photo && !known.includes(dish.image))
    throw new MenuEditError("Add the photo again.");

  const current = id ? menu.byId.get(id) : undefined;
  const sizes = dish.sizes && withIds(dish.sizes);
  const record: DishRecord = {
    ...dish,
    image: dish.image === undefined ? (current?.image ?? null) : dish.image,
    sizes,
    price: sizes ? Math.min(...sizes.map((s) => s.price)) : dish.price,
  };
  if (photo) {
    const data = Uint8Array.from(atob(photo), (c) => c.charCodeAt(0));
    const type = photoType(data);
    if (!type || data.length > MAX_PHOTO_BYTES)
      throw new MenuEditError("That file isn't a photo we can use.");
    const newPhoto = crypto.randomUUID();
    await store.savePhoto(newPhoto, { type, data });
    record.image = photoUrl(newPhoto);
  }

  const target =
    id ??
    newId(
      dish.name,
      new Set([...MENU.map((i) => i.id), ...Object.keys(menu.overrides)]),
    );
  const base = defaultDish(target);
  const before = menu.overrides[target];
  const override: MenuOverride = base
    ? // Keep only real changes, so later changes to `@brand/menu` still come through.
      Object.fromEntries(
        Object.entries(record).filter(
          ([k, v]) => !same(v, toRecord(base)[k as keyof DishRecord]),
        ),
      )
    : { ...record, added: before?.added ?? Date.now() };
  await saveOverride(store, menu, target, override);
  await startAvailable(
    store,
    menu,
    (sizes ?? [])
      .filter((s) => !current?.sizes?.some((c) => c.id === s.id))
      .map((s) => sizeSoldOutKey(target, s.id)),
  );
}

/** Something new may get the id of something removed while it was sold out. */
async function startAvailable(store: Store, menu: LoadedMenu, added: string[]) {
  for (const key of added)
    if (menu.soldOut.has(key)) await store.setSoldOut(key, false);
}

/** Saves a dish, and deletes its old photo unless another dish (a copy) still shows it. */
async function saveOverride(
  store: Store,
  menu: LoadedMenu,
  id: string,
  override: MenuOverride,
) {
  await store.setMenuOverride(
    id,
    Object.keys(override).length ? override : null,
  );
  const old = menu.overrides[id]?.image;
  const oldPhoto = photoId(old);
  const stillUsed =
    override.image === old ||
    Object.entries(menu.overrides).some(
      ([other, o]) => other !== id && o.image === old,
    );
  if (oldPhoto && !stillUsed) await store.deletePhoto(oldPhoto);
}

async function saveCategories(
  store: Store,
  menu: LoadedMenu,
  next: Extract<MenuChange, { action: "categories" }>["categories"],
) {
  const kept = new Set(next.map((c) => c.id));
  for (const c of menu.categories) {
    const n = menu.items.filter((i) => i.category === c.id).length;
    if (n && !kept.has(c.id))
      throw new MenuEditError(
        `“${c.name}” still has ${n === 1 ? "a dish" : `${n} dishes`}. Move or remove ${n === 1 ? "it" : "them"} first.`,
      );
  }
  // Removed dishes may still name an old category: a new one must not get them by chance.
  const taken = new Set([
    ...menu.categories.map((c) => c.id),
    ...menu.removed.map((i) => i.category),
  ]);
  const categories: Category[] = withIds(next, taken);
  await store.saveMenuSetup({ categories });
}

async function saveList(
  store: Store,
  menu: LoadedMenu,
  { id, list }: Extract<MenuChange, { action: "list" }>,
) {
  if (id && !menu.lists.some((l) => l.id === id))
    throw new MenuEditError("This list was removed.");
  if (!id) refuseSecond(list.name, menu.lists);
  if (list.min > list.options.length)
    throw new MenuEditError(
      `Customers must pick ${list.min}, but there ${list.options.length === 1 ? "is only one option" : `are only ${list.options.length} options`}.`,
    );
  if (list.max < list.min)
    throw new MenuEditError("“At most” can't be lower than “at least”.");
  const target =
    id ??
    newId(
      list.name,
      // Removed lists count: dishes may still name them.
      new Set([
        ...menu.lists.map((l) => l.id),
        ...Object.keys(menu.setup.lists),
      ]),
    );
  const saved: ChoiceList = {
    ...list,
    id: target,
    options: withIds(list.options),
  };
  await store.saveChoiceList(target, saved);
  const before = menu.lists.find((l) => l.id === target)?.options;
  await startAvailable(
    store,
    menu,
    saved.options
      .filter((o) => !before?.some((b) => b.id === o.id))
      .map((o) => optionSoldOutKey(target, o.id)),
  );
}

const soldOutKeys = (menu: LoadedMenu) =>
  new Set([
    ...menu.items.flatMap((i) => [
      i.id,
      ...(i.sizes ?? []).map((s) => sizeSoldOutKey(i.id, s.id)),
    ]),
    ...menu.lists.flatMap((l) =>
      l.options.map((o) => optionSoldOutKey(l.id, o.id)),
    ),
  ]);

/** Makes one change, or throws a MenuEditError that says why not. */
export async function changeMenu(store: Store, change: MenuChange) {
  const menu = await loadMenu(store);
  switch (change.action) {
    case "dish":
      return saveDish(store, menu, change);
    case "soldOut":
      if (!soldOutKeys(menu).has(change.key))
        throw new MenuEditError("This is no longer on the menu.");
      return store.setSoldOut(change.key, change.soldOut);
    case "reset":
      if (!defaultDish(change.id))
        throw new MenuEditError("This dish has no original to go back to.");
      return saveOverride(store, menu, change.id, {});
    case "remove":
      if (!menu.byId.has(change.id))
        throw new MenuEditError("This dish is no longer on the menu.");
      return store.setMenuOverride(change.id, {
        ...menu.overrides[change.id],
        hidden: true,
      });
    case "bringBack": {
      // Tapped twice.
      if (menu.byId.has(change.id)) return;
      if (!menu.removed.some((i) => i.id === change.id))
        throw new MenuEditError("This dish no longer exists.");
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { hidden, ...rest } = menu.overrides[change.id];
      return store.setMenuOverride(
        change.id,
        Object.keys(rest).length ? rest : null,
      );
    }
    case "order":
      return store.saveMenuSetup({ order: change.ids });
    case "categories":
      return saveCategories(store, menu, change.categories);
    case "list":
      return saveList(store, menu, change);
    case "removeList":
      return store.saveChoiceList(change.id, { removed: true });
  }
}

/** What the staff editor shows. */
export interface EditorMenu {
  items: MenuItem[];
  removed: MenuItem[];
  categories: Category[];
  lists: ChoiceList[];
  /** Dishes from `@brand/menu` that staff changed: these can go back to the original. */
  edited: string[];
}

export const toEditorMenu = (m: LoadedMenu): EditorMenu => ({
  items: m.items,
  removed: m.removed,
  categories: m.categories,
  lists: m.lists,
  edited: m.items
    .map((i) => i.id)
    .filter((id) => m.overrides[id] && defaultDish(id)),
});
