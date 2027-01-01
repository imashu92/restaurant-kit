import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect } from "react";
import { InstallButton } from "../../src/ui/install-button";

/** Plays the part of Chrome on Android, which tells a page when it can be installed. */
function PretendInstallable({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    window.dispatchEvent(
      Object.assign(new Event("beforeinstallprompt"), {
        prompt: async () => {},
      }),
    );
  }, []);
  return <div className="min-h-11">{children}</div>;
}

/**
 * Puts your site on the customer's home screen, where it opens like an app. It shows only in browsers that can do this (Chrome and
 * Samsung Internet on Android) and never inside the installed app, so you can place it anywhere.
 *
 * ```tsx
 * import { InstallButton } from "restaurant-kit/ui/install-button";
 *
 * <InstallButton label="Install the app" />;
 * ```
 */
const meta = {
  title: "UI/Install button",
  component: InstallButton,
  decorators: (Story) => (
    <PretendInstallable>
      <Story />
    </PretendInstallable>
  ),
} satisfies Meta<typeof InstallButton>;
export default meta;

export const Install: StoryObj<typeof meta> = {};
