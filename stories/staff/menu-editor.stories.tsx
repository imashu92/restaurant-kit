import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MenuManager } from "../../src/staff/menu-manager";
import { EDITOR_MENU } from "../fake-server";

/**
 * Staff run the menu themselves: add and change dishes, sizes, choices, photos and categories, and switch off what has run out.
 * Customers see it the next time they open the menu, with no code and no new release. Your `menu.ts` stays the starting point:
 * "Restore original" goes back to it.
 *
 * ```tsx
 * // src/app/(staff)/owner/menu/page.tsx
 * export { default, metadata } from "restaurant-kit/pages/owner-menu";
 * export const dynamic = "force-dynamic";
 *
 * // src/app/api/owner/menu/route.ts
 * export { PATCH } from "restaurant-kit/api/owner-menu";
 *
 * // src/app/menu-photos/[id]/route.ts
 * export { GET } from "restaurant-kit/api/menu-photo";
 * ```
 *
 * Everyone with the owner passcode can change the menu. If two people change the same dish at once, the last one wins.
 */
const meta = {
  title: "Staff/Menu editor",
  component: MenuManager,
  args: { menu: EDITOR_MENU },
} satisfies Meta<typeof MenuManager>;
export default meta;

/** Everything works here. Add a dish with a photo from your phone. */
export const MenuAndPrices: StoryObj<typeof meta> = {};
