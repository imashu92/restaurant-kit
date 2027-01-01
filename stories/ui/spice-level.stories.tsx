import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Spice } from "../../src/ui/spice";

/**
 * Chillies next to a dish. Set `spice` on a dish in `menu.ts` and the menu shows them for you.
 *
 * ```tsx
 * import { Spice } from "restaurant-kit/ui/spice";
 *
 * <Spice level={2} />;
 * ```
 */
const meta = {
  title: "UI/Spice level",
  component: Spice,
  args: { level: 2 },
} satisfies Meta<typeof Spice>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Medium: Story = { args: { level: 1 } };
export const Hot: Story = {};
export const ExtraHot: Story = { args: { level: 3 } };
