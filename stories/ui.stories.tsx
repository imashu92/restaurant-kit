import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { Stepper } from "../src/shop/cart-drawer";
import { CookingPot } from "../src/ui/cooking-pot";
import { DishImage } from "../src/ui/dish-art";
import { Spice } from "../src/ui/spice";
import type { MenuItem } from "../src/lib/menu-types";
import { MENU } from "../example/src/brand/menu";

const meta: Meta = {
  title: "UI",
  parameters: { controls: { disable: true } },
};
export default meta;
type Story = StoryObj;

function QuantityDemo() {
  const [qty, setQty] = useState(2);
  return <Stepper qty={qty} onChange={setQty} label="Margherita" />;
}
export const Quantity: Story = { render: () => <QuantityDemo /> };

/** Drawn in the theme's colours. The order tracker uses it to show progress. */
export const Pot: Story = {
  render: () => (
    <div className="flex flex-wrap gap-8 text-center text-sm">
      {(["resting", "simmering", "open"] as const).map((state) => (
        <div key={state}>
          <CookingPot state={state} className="size-32" />
          {state}
        </div>
      ))}
    </div>
  ),
};

/** 0 shows nothing. */
export const SpiceLevel: Story = {
  render: () => (
    <div className="flex gap-6">
      <Spice level={1} />
      <Spice level={2} />
      <Spice level={3} />
    </div>
  ),
};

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
/** Shown until a dish has a photo, so the menu never looks broken. Set `art` on the dish; `image` replaces it. */
export const DishPictures: Story = {
  render: () => (
    <ul className="flex flex-wrap gap-4 text-center text-sm">
      {ART.map((art) => (
        <li key={art}>
          <div className="relative size-24 overflow-hidden rounded-2xl">
            <DishImage item={{ ...MENU[0], art }} sizes="96px" />
          </div>
          {art}
        </li>
      ))}
    </ul>
  ),
};
