import { CATEGORIES, MENU } from "@brand/menu";
import { afterEach, expect, it, vi } from "vitest";
import { buildMenu, loadMenu, toRecord, type SavedMenu } from "./menu";
import type { MenuItem } from "./menu-types";
import { memoryStore } from "./store/memory";

const saved = (s: Partial<SavedMenu> = {}): SavedMenu => ({
  soldOut: new Set(),
  overrides: {},
  setup: { lists: {} },
  ...s,
});
const ids = (items: MenuItem[]) => items.map((i) => i.id);
const added = (added: number, change = {}) => ({
  ...toRecord(MENU.find((i) => i.id === "butter-naan")!),
  name: "Roti",
  added,
  ...change,
});

it("is the menu in code until staff change something", () => {
  const menu = buildMenu(saved());
  expect(menu.items).toEqual(MENU);
  expect(menu.categories).toEqual(CATEGORIES);
  expect(menu.lists.map((l) => l.id)).toEqual(["heat", "extras"]);
  expect(menu.removed).toEqual([]);
});

it("changes only the fields staff edited", () => {
  const { byId } = buildMenu(
    saved({ overrides: { "butter-naan": { price: 60 } } }),
  );
  expect(byId.get("butter-naan")).toEqual({
    ...MENU.find((i) => i.id === "butter-naan"),
    price: 60,
  });
  expect(byId.get("chicken-mini")!.price).toBe(400);
});

it("adds, hides and orders dishes", () => {
  const menu = buildMenu(
    saved({
      overrides: {
        // The database gives these back in any order.
        "z-first": added(1),
        "a-second": added(2),
        "chicken-mini": { hidden: true },
        // Left over from a dish that is no longer in code.
        ghost: { price: 10 },
      },
      setup: { lists: {}, order: ["paneer-roll", "butter-naan"] },
    }),
  );
  expect(ids(menu.items)).toEqual([
    "paneer-roll",
    "butter-naan",
    "chicken-family",
    "z-first",
    "a-second",
  ]);
  expect(ids(menu.removed)).toEqual(["chicken-mini"]);
});

it("marks dishes, sizes and options sold out", () => {
  const { byId } = buildMenu(
    saved({
      soldOut: new Set(["butter-naan", "paneer-roll#large", "+extras/cheese"]),
    }),
  );
  expect(byId.get("butter-naan")!.soldOut).toBe(true);
  const roll = byId.get("paneer-roll")!;
  expect(roll.soldOut).toBeUndefined();
  expect(roll.sizes!.map((s) => !!s.soldOut)).toEqual([false, true]);
  expect(roll.choices![1].options.map((o) => !!o.soldOut)).toEqual([
    true,
    false,
  ]);
});

it("uses changed choice lists everywhere, and drops removed ones", () => {
  const heat = MENU.find((i) => i.choices)!.choices![0];
  const roll = (lists: SavedMenu["setup"]["lists"]) =>
    buildMenu(saved({ setup: { lists } })).byId.get("paneer-roll")!;
  expect(roll({ heat: { ...heat, name: "How hot?" } }).choices![0].name).toBe(
    "How hot?",
  );
  expect(roll({ heat: { removed: true } }).choices!.map((l) => l.id)).toEqual([
    "extras",
  ]);
});

it("never loses a dish because its category is missing", () => {
  const names = (categories: typeof CATEGORIES, category?: string) =>
    buildMenu(
      saved({
        overrides: category ? { roti: added(1, { category }) } : {},
        setup: { lists: {}, categories },
      }),
    ).categories.map((c) => c.name);
  expect(names([{ id: "biryani", name: "Rice", blurb: "" }])).toEqual([
    "Rice",
    "Breads",
  ]);
  expect(names(CATEGORIES, "gone")).toEqual([
    "Biryani",
    "Breads",
    "More dishes",
  ]);
});

afterEach(() => vi.restoreAllMocks());

it("shows the last menu that loaded while the database is down, but takes no orders from it", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const down = async () => {
    throw new Error("down");
  };
  const broken = { ...memoryStore, getMenuOverrides: down };
  const price = async (store = broken) =>
    (await loadMenu(store, { tolerant: true })).byId.get("butter-naan")!.price;
  expect(await price()).toBe(45);
  await memoryStore.setMenuOverride("butter-naan", { price: 60 });
  expect(await price(memoryStore as typeof broken)).toBe(60);
  expect(await price()).toBe(60);
  await expect(loadMenu(broken)).rejects.toThrow("down");
  await memoryStore.setMenuOverride("butter-naan", null);
});
