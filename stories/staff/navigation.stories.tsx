import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StaffNav } from "../../src/staff/staff-nav";

/**
 * The bar above every staff page. The ready-made staff layout already includes it:
 *
 * ```tsx
 * // src/app/(staff)/layout.tsx
 * export { default, metadata } from "restaurant-kit/pages/staff-layout";
 * ```
 */
const meta = {
  title: "Staff/Navigation",
  component: StaffNav,
  args: { role: "admin", name: "Corner Kitchen" },
  parameters: { nextjs: { navigation: { pathname: "/owner" } } },
} satisfies Meta<typeof StaffNav>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Admin: Story = {};
export const Owner: Story = { args: { role: "owner" } };
