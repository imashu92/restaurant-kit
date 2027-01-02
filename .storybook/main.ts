import path from "node:path";
import type { StorybookConfig } from "@storybook/nextjs-vite";

const root = path.resolve(import.meta.dirname, "..");

const config: StorybookConfig = {
  framework: "@storybook/nextjs-vite",
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  core: { disableTelemetry: true },
  storySorts: [
    {
      order: [
        "Start here",
        "Guides",
        [
          "Start your site",
          "Build your menu",
          "Make a theme",
          "Add a country",
          "Go live",
        ],
        "Foundations",
        "Shop",
        ["Menu", "Sizes and choices", "Cart", "Checkout", "Order tracker"],
        "Staff",
        ["Order board", "Pause orders", "Menu editor"],
        "UI",
      ],
    },
  ],
  // The stories show the example restaurant.
  viteFinal: (vite) => ({
    ...vite,
    resolve: {
      ...vite.resolve,
      alias: [
        ...(Array.isArray(vite.resolve?.alias)
          ? vite.resolve.alias
          : Object.entries(vite.resolve?.alias ?? {}).map(
              ([find, replacement]) => ({ find, replacement }),
            )),
        { find: "@brand", replacement: path.join(root, "example/src/brand") },
        { find: "restaurant-kit", replacement: path.join(root, "src") },
      ],
    },
  }),
};
export default config;
