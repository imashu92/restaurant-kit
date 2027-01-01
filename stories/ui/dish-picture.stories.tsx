import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { MenuItem } from "../../src/lib/menu-types";
import { DishImage } from "../../src/ui/dish-art";
import { MENU } from "../../example/src/brand/menu";

const ART: MenuItem["art"][] = [
  "pizza",
  "burger",
  "noodles",
  "salad",
  "dessert",
  "drink",
  "biryani",
  "chicken",
  "mutton",
  "egg",
  "fish",
  "bread",
  "paneer",
  "dal",
  "tikka",
];

/**
 * A dish's photo, or a drawing until it has one, so the menu never looks broken. In `menu.ts`, set `art` to one of the names
 * below. When you have a photo, put it in `public/` and set `image`: it replaces the drawing.
 *
 * It fills the box around it, which needs a size:
 *
 * ```tsx
 * import { DishImage } from "restaurant-kit/ui/dish-art";
 *
 * <div className="relative size-24 overflow-hidden rounded-2xl">
 *   <DishImage item={dish} sizes="96px" />
 * </div>;
 * ```
 */
const meta = {
  title: "UI/Dish picture",
  component: DishImage,
  args: { item: MENU[0], sizes: "96px" },
} satisfies Meta<typeof DishImage>;
export default meta;

export const Drawings: StoryObj<typeof meta> = {
  render: (args) => (
    <ul className="flex flex-wrap gap-4 text-center text-sm">
      {ART.map((art) => (
        <li key={art}>
          <div className="relative size-24 overflow-hidden rounded-2xl">
            <DishImage {...args} item={{ ...args.item, art }} />
          </div>
          {art}
        </li>
      ))}
    </ul>
  ),
};
