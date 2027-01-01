import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MenuManager } from "../../src/staff/menu-manager";
import { MENU } from "../../example/src/brand/menu";

/**
 * Staff change names, descriptions and prices, and mark dishes sold out. Customers see it at once, with no code and no new
 * release. New dishes and photos still go in `menu.ts`.
 *
 * ```tsx
 * // src/app/(staff)/owner/menu/page.tsx
 * export { default, metadata } from "restaurant-kit/pages/owner-menu";
 * export const dynamic = "force-dynamic";
 * ```
 */
const meta = {
  title: "Staff/Menu editor",
  component: MenuManager,
  args: {
    items: MENU,
    defaults: MENU,
    initialSoldOut: ["green-salad"],
    initialEdited: ["margherita"],
  },
} satisfies Meta<typeof MenuManager>;
export default meta;

export const MenuAndPrices: StoryObj<typeof meta> = {};
