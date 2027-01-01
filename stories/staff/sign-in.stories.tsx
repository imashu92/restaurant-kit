import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LoginForm } from "../../src/staff/login-form";

/**
 * Staff share a passcode instead of having accounts: one for the owner's team, one for the tech admin. You set both as
 * environment variables. Until you do, nobody can sign in to a live site.
 *
 * ```tsx
 * // src/app/login/page.tsx
 * export { default, metadata } from "restaurant-kit/pages/login";
 * ```
 */
const meta = {
  title: "Staff/Sign in",
  component: LoginForm,
  args: { next: "/owner" },
  decorators: (Story) => (
    <div className="mx-auto max-w-sm">
      <Story />
    </div>
  ),
} satisfies Meta<typeof LoginForm>;
export default meta;

export const Passcode: StoryObj<typeof meta> = {};
