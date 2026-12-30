export interface Category {
  id: string;
  name: string;
  blurb: string;
}

export interface MenuItem {
  id: string;
  name: string;
  /** A Category id. */
  category: string;
  description: string;
  /** Whole rupees, GST excluded. */
  price: number;
  veg: boolean;
  /** 0 = mild, 1 = medium, 2 = hot, 3 = fiery */
  spice: 0 | 1 | 2 | 3;
  /** e.g. "Serves 1" */
  serves: string;
  tag?: "Bestseller" | "Chef's pick" | "Must try";
  image?: string;
  /** Which illustration to show when there is no photo. */
  art:
    | "biryani"
    | "chicken"
    | "mutton"
    | "egg"
    | "fish"
    | "bread"
    | "paneer"
    | "dal"
    | "tikka";
  /**
   * Set when this item is one size of a dish sold by the bucket. Every size is its own menu item, so each has
   * its own price and sold-out switch; items with the same `dish` are shown together. Buckets count towards bulk.
   */
  bucket?: { dish: string; size: string; feeds: number };
}
