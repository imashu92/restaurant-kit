import type {
  Category,
  ChoiceList,
  MenuItem,
} from "restaurant-kit/lib/menu-types";

export const CATEGORIES: Category[] = [
  { id: "pizza", name: "Pizza", blurb: "Stone-baked, 12 inch" },
  { id: "trays", name: "Party trays", blurb: "Pasta for a crowd" },
  { id: "sides", name: "Sides and drinks", blurb: "To go with it" },
];

// Choice lists are written once and used on as many dishes as you like.
const CRUST: ChoiceList = {
  id: "crust",
  name: "Crust",
  min: 1, // a customer has to pick one
  max: 1,
  options: [
    { id: "classic", name: "Classic", price: 0, veg: true },
    { id: "thin", name: "Thin", price: 0, veg: true },
    { id: "stuffed", name: "Cheese-stuffed", price: 250, veg: true },
  ],
};
const TOPPINGS: ChoiceList = {
  id: "toppings",
  name: "Extra toppings",
  min: 0, // optional
  max: 3,
  options: [
    { id: "mushrooms", name: "Mushrooms", price: 150, veg: true },
    { id: "olives", name: "Black olives", price: 150, veg: true },
    { id: "peppers", name: "Roast peppers", price: 150, veg: true },
    { id: "pepperoni", name: "Pepperoni", price: 225, veg: false },
  ],
};

/** Prices are in cents. Staff can change everything here at /owner/menu. */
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
  {
    id: "your-pizza",
    name: "Your Own Pizza",
    category: "pizza",
    description: "Tomato and mozzarella. The rest is up to you.",
    price: 1250, // the lowest size
    veg: true,
    spice: 0,
    serves: "Serves 1–4",
    art: "pizza",
    sizes: [
      { id: "small", name: "Small, 10 inch", price: 1250 },
      { id: "medium", name: "Medium, 12 inch", price: 1450 },
      { id: "large", name: "Large, 16 inch", price: 1950 },
    ],
    choices: [CRUST, TOPPINGS],
  },
  // Packs count towards bulk orders, so each size is its own item with the same `pack.dish`.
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
