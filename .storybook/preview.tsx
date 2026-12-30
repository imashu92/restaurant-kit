import type { Preview } from "@storybook/nextjs-vite";
import "@fontsource-variable/anek-latin/wdth.css";
import "@fontsource/rozha-one";
import { CartProvider } from "../src/shop/cart-context";
import { TAX_RATE } from "../example/src/brand/config";
import { MENU } from "../example/src/brand/menu";
import { startFakeServer } from "../stories/fake-server";
import "./preview.css";

const THEMES = ["chilli", "forest"];

const preview: Preview = {
  tags: ["autodocs"],
  parameters: {
    // No extra margin: the decorator pads small components, and full pages must get the whole phone width.
    layout: "fullscreen",
    nextjs: { appDirectory: true },
    controls: { expanded: true },
    a11y: { test: "error" },
    options: {
      storySort: {
        order: ["Start here", "Foundations", "UI", "Shop", "Staff"],
      },
    },
  },
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: { icon: "paintbrush", items: THEMES, dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "chilli" },
  beforeEach: () => {
    localStorage.clear();
    return startFakeServer();
  },
  decorators: [
    (Story, { globals, parameters }) => {
      document.documentElement.dataset.theme = globals.theme;
      return (
        <CartProvider taxRate={TAX_RATE} menu={MENU}>
          <div className={parameters.wide ? "" : "mx-auto max-w-3xl p-4"}>
            <Story />
          </div>
        </CartProvider>
      );
    },
  ],
};
export default preview;
