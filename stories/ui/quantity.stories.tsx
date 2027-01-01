import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { Stepper } from "../../src/shop/cart-drawer";

/**
 * Minus, amount, plus: big enough for a thumb, and it says the dish's name to screen readers.
 *
 * ```tsx
 * import { Stepper } from "restaurant-kit/shop/cart-drawer";
 *
 * <Stepper qty={qty} onChange={setQty} label="Margherita" />;
 * ```
 */
const meta = {
  title: "UI/Quantity",
  component: Stepper,
  args: { qty: 2, label: "Margherita", onChange: () => {} },
  render: function Demo(args) {
    const [qty, setQty] = useState(args.qty);
    return <Stepper {...args} qty={qty} onChange={setQty} />;
  },
} satisfies Meta<typeof Stepper>;
export default meta;

export const Quantity: StoryObj<typeof meta> = {};
