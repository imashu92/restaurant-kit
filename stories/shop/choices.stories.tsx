import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { MENU } from "../../example/src/brand/menu";
import { AddToCart } from "../../src/shop/add-to-cart";
import { ChoiceSheet } from "../../src/shop/choice-sheet";
import { page } from "../helpers";

const dish = (id: string) => MENU.find((i) => i.id === id)!;

/**
 * The button on a dish. A plain dish goes into the cart with one tap. One with sizes or choices opens a sheet first, which says
 * what is still missing and adds up the price.
 *
 * `MenuBrowser` has it built in. Use it for your own menu layout:
 *
 * ```tsx
 * import { AddToCart } from "restaurant-kit/shop/add-to-cart";
 *
 * <AddToCart item={item} />;
 * ```
 *
 * It needs `CartProvider` around it. How to give dishes sizes and choices is in the guide "Build your menu".
 */
const meta = {
  title: "Shop/Sizes and choices",
  component: AddToCart,
  subcomponents: { ChoiceSheet } as Meta["subcomponents"],
  args: { item: dish("your-pizza") },
} satisfies Meta<typeof AddToCart>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithChoices: Story = {};
export const PlainDish: Story = { args: { item: dish("margherita") } };
export const SoldOut: Story = {
  args: { item: { ...dish("margherita"), soldOut: true } },
};

/** What a customer sees after tapping "Add". */
export const TheSheet: Story = {
  parameters: page(700),
  render: function Demo({ item }) {
    const [open, setOpen] = useState(true);
    return (
      <div className="p-4">
        <button
          type="button"
          className="btn-outline"
          onClick={() => setOpen(true)}
        >
          Open it again
        </button>
        <ChoiceSheet
          item={item}
          open={open}
          onClose={() => setOpen(false)}
          onAdd={() => setOpen(false)}
        />
      </div>
    );
  },
};
