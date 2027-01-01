import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SiteFooter } from "../../src/shop/site-footer";
import { SiteHeader } from "../../src/shop/site-header";
import { page, WithCart } from "../helpers";

/**
 * Both fill themselves in from `RESTAURANT` in your config, so they have no options. Want something else? Write your own: they
 * are ordinary components, and `useCart()` gives you the cart button.
 *
 * ```tsx
 * import { SiteFooter } from "restaurant-kit/shop/site-footer";
 * import { SiteHeader } from "restaurant-kit/shop/site-header";
 * ```
 */
const meta = {
  title: "Shop/Header and footer",
  component: SiteHeader,
} satisfies Meta<typeof SiteHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

/** After scanning the QR code on table 5, with two dishes in the cart. */
export const Header: Story = {
  parameters: page(120),
  render: () => (
    <WithCart items={{ margherita: 2 }} table="5">
      <SiteHeader />
    </WithCart>
  ),
};

export const Footer: Story = {
  parameters: page(420),
  render: () => <SiteFooter />,
};
