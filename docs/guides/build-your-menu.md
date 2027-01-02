# Build your menu

There are two places to change the menu:

- **`/owner/menu`**, where staff add and change dishes from a phone. Customers see it the next time they open the menu.
- **`src/brand/menu.ts`**, the menu your site starts with. Staff changes are kept in the database, on top of it.

You can leave `menu.ts` small and do the rest at `/owner/menu`.

## What staff can do

- Add, change, copy, move and remove dishes, with a photo from the phone's camera. Removed dishes can be brought back.
- Switch off a dish, one size or one extra when it runs out. One tap, and it stays visible as "Sold out".
- Make lists of choices, and use one list on many dishes.
- Add, rename, move and remove categories.
- Put a dish from `menu.ts` back to the way it was with "Restore original".

Everyone with the owner passcode can do all of this. If two people change the same dish at the same time, the last one wins.

## Sizes, choices or packs?

| You sell                             | Use                                                                     |
| ------------------------------------ | ----------------------------------------------------------------------- |
| A dish in Small, Medium and Large    | **Sizes.** Each has its own full price                                  |
| Extras, a spice level, a side or dip | **Choices.** One list, used on many dishes, with an extra price or none |
| Trays or buckets that feed a group   | **Packs.** One item per size. These count towards a bulk order          |

## Sizes and choices in `menu.ts`

```ts
import type { ChoiceList, MenuItem } from "restaurant-kit/lib/menu-types";

const TOPPINGS: ChoiceList = {
  id: "toppings", // never change ids: orders and sold-out marks use them
  name: "Extra toppings",
  min: 0, // 1 or more: the customer has to choose
  max: 3,
  options: [
    { id: "mushrooms", name: "Mushrooms", price: 150, veg: true },
    { id: "pepperoni", name: "Pepperoni", price: 225, veg: false },
  ],
};

export const MENU: MenuItem[] = [
  {
    id: "your-pizza",
    name: "Your Own Pizza",
    // ...category, description and the rest
    price: 1250, // the lowest size
    sizes: [
      { id: "small", name: "Small", price: 1250 },
      { id: "large", name: "Large", price: 1950 },
    ],
    choices: [TOPPINGS],
  },
];
```

- A dish with a non-veg extra is marked non-veg in the cart, on the order and in the kitchen.
- The server works out every price again from the menu, and refuses choices that are missing or sold out.
- Orders keep the names and prices of what was picked, so later changes never alter them.

## Photos

Staff see a small picture of each dish at `/owner/menu` and tap it to take or choose a photo. "Missing photos" lists the dishes that
have none.

The browser makes each photo small (at most 1200 pixels and 300 KB) before sending it, and your own database stores it. For this your
site needs one file:

```ts
// src/app/menu-photos/[id]/route.ts
export { GET } from "restaurant-kit/api/menu-photo";
```

Use photos you took or may use.
