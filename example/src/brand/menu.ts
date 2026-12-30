import type { Category, MenuItem } from "restaurant-kit/lib/menu-types";

export const CATEGORIES: Category[] = [
  { id: "pizza", name: "Pizza", blurb: "Stone-baked, 12 inch" },
  { id: "trays", name: "Party trays", blurb: "Pasta for a crowd" },
  { id: "sides", name: "Sides and drinks", blurb: "To go with it" },
];

/** Prices are in cents. Staff can change them, and mark dishes sold out, at /owner/menu. */
export const MENU: MenuItem[] = [
  {
    id: "margherita",
    name: "Margherita",
    category: "pizza",
    description: "Tomato, fresh mozzarella and basil.",
    price: 1450,
    veg: true,
    spice: 0,
    serves: "Serves 1–2",
    tag: "Bestseller",
    art: "pizza",
  },
  {
    id: "hot-pepperoni",
    name: "Hot Pepperoni",
    category: "pizza",
    description: "Pepperoni, chili flakes and hot honey.",
    price: 1695,
    veg: false,
    spice: 2,
    serves: "Serves 1–2",
    art: "pizza",
  },
  // One dish in two sizes: two items with the same `pack.dish`. Trays count towards bulk orders.
  {
    id: "baked-ziti-small",
    name: "Baked Ziti, Small tray",
    category: "trays",
    description: "Pasta baked with ricotta and tomato sauce.",
    price: 4500,
    veg: true,
    spice: 0,
    serves: "Feeds 6",
    art: "noodles",
    pack: { dish: "Baked Ziti", size: "Small tray", feeds: 6 },
  },
  {
    id: "baked-ziti-large",
    name: "Baked Ziti, Large tray",
    category: "trays",
    description: "Pasta baked with ricotta and tomato sauce.",
    price: 8500,
    veg: true,
    spice: 0,
    serves: "Feeds 12",
    art: "noodles",
    pack: { dish: "Baked Ziti", size: "Large tray", feeds: 12 },
  },
  {
    id: "green-salad",
    name: "Green Salad",
    category: "sides",
    description: "Leaves, cucumber and lemon dressing.",
    price: 795,
    veg: true,
    spice: 0,
    serves: "Serves 2",
    art: "salad",
  },
  {
    id: "iced-tea",
    name: "Iced Tea",
    category: "sides",
    description: "Black tea, lemon, lightly sweet.",
    price: 350,
    veg: true,
    spice: 0,
    serves: "1 glass",
    art: "drink",
  },
];

export const MENU_BY_ID: ReadonlyMap<string, MenuItem> = new Map(
  MENU.map((m) => [m.id, m]),
);
