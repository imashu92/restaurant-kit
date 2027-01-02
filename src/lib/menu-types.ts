export interface Category {
  id: string;
  name: string;
  blurb: string;
}

/** Which illustration to show when a dish has no photo. */
export const DISH_ART = [
  "biryani",
  "chicken",
  "mutton",
  "egg",
  "fish",
  "bread",
  "paneer",
  "dal",
  "tikka",
  "pizza",
  "burger",
  "noodles",
  "salad",
  "dessert",
  "drink",
] as const;
export type DishArt = (typeof DISH_ART)[number];

export const DISH_TAGS = ["Bestseller", "Chef's pick", "Must try"] as const;
export type DishTag = (typeof DISH_TAGS)[number];

/** One size of a dish, with its own full price. */
export interface DishSize {
  /** Never change it: carts and sold-out marks use it. */
  id: string;
  name: string;
  price: number;
  /** Filled in by `loadMenu`. */
  soldOut?: boolean;
}

export interface ChoiceOption {
  /** Never change it: carts and sold-out marks use it. */
  id: string;
  name: string;
  /** Added to the dish's price. 0 is free. */
  price: number;
  /** A non-veg option makes the whole line non-veg. */
  veg: boolean;
  /** Filled in by `loadMenu`. */
  soldOut?: boolean;
}

/** A question asked for many dishes: "Spice level", "Extras". Write it once and give it to every dish that needs it. */
export interface ChoiceList {
  id: string;
  name: string;
  /** Fewest options the customer must pick. 0 makes the list optional. */
  min: number;
  /** Most options the customer may pick. */
  max: number;
  options: ChoiceOption[];
}

export interface MenuItem {
  id: string;
  name: string;
  /** A Category id. */
  category: string;
  description: string;
  /**
   * A whole number in the region's price unit: 320 is ₹320 in India, 1250 is $12.50 in the US. For a dish with `sizes`, the
   * lowest of their prices.
   */
  price: number;
  veg: boolean;
  /** 0 = mild, 1 = medium, 2 = hot, 3 = fiery */
  spice: 0 | 1 | 2 | 3;
  /** e.g. "Serves 1" */
  serves: string;
  tag?: DishTag;
  image?: string;
  art: DishArt;
  /** The customer picks exactly one. Not together with `pack`. */
  sizes?: DishSize[];
  choices?: ChoiceList[];
  /**
   * Set when this item is one size of a dish sold in packs (bucket, tray, box…). Every size is its own menu item, so each has
   * its own price and sold-out switch; items with the same `dish` are shown together. Packs count towards bulk.
   */
  pack?: { dish: string; size: string; feeds: number };
  /** Filled in by `loadMenu`. */
  soldOut?: boolean;
}
