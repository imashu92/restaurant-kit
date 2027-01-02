import { beforeEach, describe, expect, it } from "vitest";
import { CATEGORIES } from "@brand/menu";
import { loadMenu, toRecord } from "./menu";
import {
  changeMenu,
  MenuChangeSchema,
  toEditorMenu,
  type MenuChangeInput,
} from "./menu-edit";
import { photoId } from "./photo";
import { memoryStore as store } from "./store/memory";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");

/** The way the API does it: check the shape, make the change, read the menu again. */
async function change(input: MenuChangeInput) {
  const parsed = MenuChangeSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  await changeMenu(store, parsed.data);
  return loadMenu(store);
}
const dish = async (id: string) =>
  toRecord((await loadMenu(store)).byId.get(id)!);

beforeEach(async () => {
  const { overrides, soldOut, setup } = await loadMenu(store);
  for (const id of Object.keys(overrides))
    await store.setMenuOverride(id, null);
  for (const key of soldOut) await store.setSoldOut(key, false);
  // No way back to "never changed" except a new database, so copy the defaults.
  await store.saveMenuSetup({ categories: CATEGORIES });
  await store.saveMenuSetup({ order: [] });
  for (const id of Object.keys(setup.lists))
    await store.saveChoiceList(id, { removed: true });
});

describe("dishes", () => {
  it("adds a dish with a readable id of its own", async () => {
    const naan = await dish("butter-naan");
    await change({
      action: "dish",
      dish: { ...naan, name: "Butter  naan!", price: 50 },
    });
    const menu = await change({
      action: "dish",
      dish: { ...naan, name: "Butter-Naan", price: 55 },
    });
    expect(menu.byId.get("butter-naan-2")).toMatchObject({ price: 50 });
    expect(menu.byId.get("butter-naan-3")).toMatchObject({ price: 55 });
    expect(menu.byId.get("butter-naan")).toMatchObject({ price: 45 });
    expect(toEditorMenu(menu).edited).toEqual([]);
  });
  it("stores only what differs from the original, and can go back to it", async () => {
    const naan = await dish("butter-naan");
    const save = (d: typeof naan) =>
      change({ action: "dish", id: "butter-naan", dish: d });
    let menu = await save({ ...naan, price: 60, tag: "Must try" });
    expect(menu.overrides["butter-naan"]).toEqual({
      price: 60,
      tag: "Must try",
    });
    expect(toEditorMenu(menu).edited).toEqual(["butter-naan"]);
    menu = await save(naan);
    expect(menu.overrides["butter-naan"]).toBeUndefined();
    await save({ ...naan, price: 60 });
    menu = await change({ action: "reset", id: "butter-naan" });
    expect(menu.byId.get("butter-naan")!.price).toBe(45);
  });
  it("gives new sizes an id and keeps the ids of renamed ones", async () => {
    const roll = await dish("paneer-roll");
    const menu = await change({
      action: "dish",
      id: "paneer-roll",
      dish: {
        ...roll,
        sizes: [
          { id: "large", name: "Big", price: 190 },
          { name: "Party size!", price: 900 },
        ],
      },
    });
    expect(menu.byId.get("paneer-roll")).toMatchObject({
      price: 190,
      sizes: [
        { id: "large", name: "Big", price: 190 },
        { id: "party-size", name: "Party size!", price: 900 },
      ],
    });
  });
  it("takes a dish off the menu and brings it back unchanged", async () => {
    const naan = await dish("butter-naan");
    await change({
      action: "dish",
      id: "butter-naan",
      dish: { ...naan, price: 60 },
    });
    let menu = await change({ action: "remove", id: "butter-naan" });
    expect(menu.byId.has("butter-naan")).toBe(false);
    expect(menu.removed.map((i) => i.id)).toEqual(["butter-naan"]);
    await change({ action: "bringBack", id: "butter-naan" });
    // A second tap does no harm.
    menu = await change({ action: "bringBack", id: "butter-naan" });
    expect(menu.byId.get("butter-naan")!.price).toBe(60);
    expect(menu.removed).toEqual([]);
  });
  it("adds a dish once when staff save it again after a lost answer", async () => {
    const add = async () =>
      change({
        action: "dish",
        dish: { ...(await dish("butter-naan")), name: "Lost Answer" },
      });
    await add();
    await expect(add()).rejects.toThrow("already is a “Lost Answer”");
  });
  it("starts a size as available, even where an old one was sold out", async () => {
    const naan = await dish("butter-naan");
    const save = (...names: string[]) =>
      change({
        action: "dish",
        id: "butter-naan",
        dish: { ...naan, sizes: names.map((name) => ({ name, price: 10 })) },
      });
    await save("Small", "Large");
    await change({
      action: "soldOut",
      key: "butter-naan#large",
      soldOut: true,
    });
    await save("Small");
    const { sizes } = (await save("Small", "Large")).byId.get("butter-naan")!;
    expect(sizes!.map((s) => [s.id, !!s.soldOut])).toEqual([
      ["small", false],
      ["large", false],
    ]);
  });
  it("refuses what would break the menu", async () => {
    const naan = { ...(await dish("butter-naan")), name: "New Naan" };
    const save = (d: Partial<typeof naan>) =>
      change({ action: "dish", dish: { ...naan, ...d } });
    const size = { name: "Large", price: 10 };
    await expect(save({ name: " " })).rejects.toThrow("name");
    await expect(save({ price: 0 })).rejects.toThrow("price");
    await expect(save({ price: 12.5 })).rejects.toThrow("price");
    await expect(save({ price: 1e9 })).rejects.toThrow("too high");
    await expect(save({ category: "nope" })).rejects.toThrow("category");
    await expect(save({ choices: ["nope"] })).rejects.toThrow("removed");
    await expect(save({ image: "https://evil.example/x.jpg" })).rejects.toThrow(
      "photo",
    );
    await expect(
      change({
        action: "dish",
        dish: { ...naan, sizes: [size, { ...size, name: "large" }] },
      }),
    ).rejects.toThrow("twice");
    await expect(
      change({
        action: "dish",
        dish: {
          ...naan,
          sizes: [size],
          pack: { dish: "Naan", size: "Box", feeds: 4 },
        },
      }),
    ).rejects.toThrow("pack");
    await expect(
      change({ action: "dish", id: "nope", dish: naan }),
    ).rejects.toThrow("no longer");
  });
});

describe("photos", () => {
  const photoOf = async (id: string) =>
    photoId((await loadMenu(store)).byId.get(id)!.image)!;

  it("keeps a photo while a copy of the dish uses it, then deletes it", async () => {
    const naan = await dish("butter-naan");
    await change({
      action: "dish",
      id: "butter-naan",
      dish: naan,
      photo: JPEG,
    });
    const first = await photoOf("butter-naan");
    expect((await store.getPhoto(first))?.type).toBe("image/jpeg");

    await change({
      action: "dish",
      dish: { ...(await dish("butter-naan")), name: "Butter Naan 2" },
    });
    await change({
      action: "dish",
      id: "butter-naan",
      dish: naan,
      photo: JPEG,
    });
    expect(await photoOf("butter-naan")).not.toBe(first);
    expect(await store.getPhoto(first)).not.toBeNull();

    await change({
      action: "dish",
      id: "butter-naan-2",
      dish: { ...(await dish("butter-naan-2")), image: null },
    });
    expect(await store.getPhoto(first)).toBeNull();
  });
  it("keeps a photo somebody else added while the dish was open", async () => {
    const { image: old, ...rest } = await dish("butter-naan");
    await change({
      action: "dish",
      id: "butter-naan",
      dish: rest,
      photo: JPEG,
    });
    const first = await photoOf("butter-naan");
    await change({
      action: "dish",
      id: "butter-naan",
      dish: { ...rest, price: 70 },
    });
    expect(await photoOf("butter-naan")).toBe(first);
    await change({
      action: "dish",
      id: "butter-naan",
      dish: { ...rest, image: old },
    });
    expect(await store.getPhoto(first)).toBeNull();
  });
  it("refuses a file that isn't a photo, and one that is too big", async () => {
    const save = async (bytes: Buffer) =>
      change({
        action: "dish",
        id: "butter-naan",
        dish: await dish("butter-naan"),
        photo: bytes.toString("base64"),
      });
    await expect(save(Buffer.from("<svg onload=alert(1)>"))).rejects.toThrow(
      "isn't a photo",
    );
    const big = Buffer.alloc(301 * 1024);
    big.set([0xff, 0xd8, 0xff]);
    await expect(save(big)).rejects.toThrow("too big");
  });
});

describe("categories", () => {
  it("adds, renames and orders them", async () => {
    const menu = await change({
      action: "categories",
      categories: [
        { name: "Cold drinks", blurb: "" },
        { ...CATEGORIES[1], name: "From the oven" },
        CATEGORIES[0],
      ],
    });
    expect(menu.categories.map((c) => [c.id, c.name])).toEqual([
      ["cold-drinks", "Cold drinks"],
      ["breads", "From the oven"],
      ["biryani", "Biryani"],
    ]);
  });
  it("keeps one that still has dishes", async () => {
    await expect(
      change({ action: "categories", categories: [CATEGORIES[0]] }),
    ).rejects.toThrow(
      "“Breads” still has 2 dishes. Move or remove them first.",
    );
  });
  it("doesn't let a new category pick up the removed dishes of an old one", async () => {
    await change({ action: "remove", id: "butter-naan" });
    await change({ action: "remove", id: "paneer-roll" });
    await change({ action: "categories", categories: [CATEGORIES[0]] });
    const menu = await change({
      action: "categories",
      categories: [CATEGORIES[0], { name: "Breads", blurb: "" }],
    });
    expect(menu.categories[1].id).toBe("breads-2");
  });
});

describe("choice lists and sold out", () => {
  const list = {
    name: "Dips",
    min: 0,
    max: 1,
    options: [{ name: "Mint", price: 10, veg: true }],
  };
  it("adds a list, uses it, marks an option sold out and removes the list", async () => {
    let menu = await change({ action: "list", list });
    const id = menu.lists.at(-1)!.id;
    expect(id).toMatch(/^dips/);
    await change({
      action: "dish",
      id: "butter-naan",
      dish: { ...(await dish("butter-naan")), choices: [id] },
    });
    menu = await change({
      action: "soldOut",
      key: `+${id}/mint`,
      soldOut: true,
    });
    expect(menu.byId.get("butter-naan")!.choices![0].options[0].soldOut).toBe(
      true,
    );
    menu = await change({ action: "removeList", id });
    expect(menu.byId.get("butter-naan")!.choices).toBeUndefined();
    // A new list with the same name must not appear on dishes that had the old one.
    menu = await change({ action: "list", list });
    expect(menu.byId.get("butter-naan")!.choices).toBeUndefined();
  });
  it("starts an option as available, even where an old one was sold out", async () => {
    const id = (await change({ action: "list", list })).lists.at(-1)!.id;
    const garlic = { name: "Garlic", price: 0, veg: true };
    await change({ action: "soldOut", key: `+${id}/mint`, soldOut: true });
    await change({ action: "list", id, list: { ...list, options: [garlic] } });
    const menu = await change({ action: "list", id, list });
    expect(menu.lists.at(-1)!.options[0]).toMatchObject({ id: "mint" });
    expect(menu.lists.at(-1)!.options[0].soldOut).toBeFalsy();
    await expect(change({ action: "list", list })).rejects.toThrow("already");
  });
  it("refuses rules nobody could follow", async () => {
    const save = (rule: object) =>
      change({ action: "list", list: { ...list, ...rule } });
    await expect(save({ min: 2, max: 2 })).rejects.toThrow("only one option");
    await expect(save({ max: 0 })).rejects.toThrow("able to pick one");
    await expect(
      save({
        min: 2,
        max: 1,
        options: [...list.options, { name: "Garlic", price: 0, veg: true }],
      }),
    ).rejects.toThrow("at least");
    await expect(save({ options: [] })).rejects.toThrow("Add an option");
  });
  it("only takes sold-out marks for things on the menu", async () => {
    await change({
      action: "soldOut",
      key: "paneer-roll#large",
      soldOut: true,
    });
    await expect(
      change({ action: "soldOut", key: "paneer-roll#huge", soldOut: true }),
    ).rejects.toThrow("no longer on the menu");
  });
});
