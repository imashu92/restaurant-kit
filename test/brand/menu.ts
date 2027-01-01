import type { Category, ChoiceList, MenuItem } from "../../src/lib/menu-types";

export const CATEGORIES: Category[] = [
  { id: "biryani", name: "Biryani", blurb: "Packs in two sizes" },
  { id: "breads", name: "Breads", blurb: "From the clay oven" },
];

const chicken = {
  category: "biryani",
  description: "Long-grain basmati and chicken, slow-cooked under a seal.",
  veg: false,
  spice: 2,
  art: "biryani",
} as const;

const HEAT: ChoiceList = {
  id: "heat",
  name: "Spice level",
  min: 1,
  max: 1,
  options: [
    { id: "mild", name: "Mild", price: 0, veg: true },
    { id: "hot", name: "Hot", price: 0, veg: true },
  ],
};
const EXTRAS: ChoiceList = {
  id: "extras",
  name: "Extras",
  min: 0,
  max: 2,
  options: [
    { id: "cheese", name: "Cheese", price: 20, veg: true },
    { id: "chicken", name: "Chicken", price: 60, veg: false },
  ],
};

export const MENU: MenuItem[] = [
  {
    ...chicken,
    id: "chicken-mini",
    name: "Chicken Biryani, Mini",
    price: 400,
    serves: "Serves 2",
    tag: "Bestseller",
    pack: { dish: "Chicken Biryani", size: "Mini", feeds: 2 },
  },
  {
    ...chicken,
    id: "chicken-family",
    name: "Chicken Biryani, Family",
    price: 900,
    serves: "Serves 5",
    pack: { dish: "Chicken Biryani", size: "Family", feeds: 5 },
  },
  {
    id: "butter-naan",
    name: "Butter Naan",
    category: "breads",
    description: "Soft leavened bread, brushed with butter.",
    price: 45,
    veg: true,
    spice: 0,
    serves: "1 piece",
    art: "bread",
  },
  {
    id: "paneer-roll",
    name: "Paneer Roll",
    category: "breads",
    description: "Paneer and onion in a soft flatbread.",
    price: 120,
    veg: true,
    spice: 1,
    serves: "Serves 1",
    art: "paneer",
    sizes: [
      { id: "regular", name: "Regular", price: 120 },
      { id: "large", name: "Large", price: 180 },
    ],
    choices: [HEAT, EXTRAS],
  },
];

export const MENU_BY_ID: ReadonlyMap<string, MenuItem> = new Map(
  MENU.map((m) => [m.id, m]),
);
