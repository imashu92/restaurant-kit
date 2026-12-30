import type { Category, MenuItem } from "../../src/lib/menu-types";

export const CATEGORIES: Category[] = [
  { id: "biryani", name: "Biryani", blurb: "Sold by the bucket" },
  { id: "breads", name: "Breads", blurb: "From the clay oven" },
];

const chicken = {
  category: "biryani",
  description: "Long-grain basmati and chicken, slow-cooked under a seal.",
  veg: false,
  spice: 2,
  art: "biryani",
} as const;

export const MENU: MenuItem[] = [
  {
    ...chicken,
    id: "chicken-mini",
    name: "Chicken Biryani, Mini",
    price: 400,
    serves: "Serves 2",
    tag: "Bestseller",
    bucket: { dish: "Chicken Biryani", size: "Mini", feeds: 2 },
  },
  {
    ...chicken,
    id: "chicken-family",
    name: "Chicken Biryani, Family",
    price: 900,
    serves: "Serves 5",
    bucket: { dish: "Chicken Biryani", size: "Family", feeds: 5 },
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
];

export const MENU_BY_ID: ReadonlyMap<string, MenuItem> = new Map(
  MENU.map((m) => [m.id, m]),
);
