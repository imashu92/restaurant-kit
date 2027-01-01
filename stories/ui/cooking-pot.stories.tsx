import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CookingPot } from "../../src/ui/cooking-pot";

/**
 * A pot drawn in your theme's colours. The order tracker uses it to show progress. It stands still for people who have asked their
 * phone for less movement.
 *
 * ```tsx
 * import { CookingPot } from "restaurant-kit/ui/cooking-pot";
 *
 * <CookingPot state="simmering" className="size-32" />;
 * ```
 */
const meta = {
  title: "UI/Cooking pot",
  component: CookingPot,
  args: { state: "simmering", className: "size-32" },
} satisfies Meta<typeof CookingPot>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Lid on, no flame: the order is waiting. */
export const Resting: Story = { args: { state: "resting" } };
/** Flame, steam and a rattling lid: it is being cooked. */
export const Simmering: Story = {};
/** Lid lifted: it is ready. */
export const Open: Story = { args: { state: "open" } };
