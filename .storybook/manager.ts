import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: "restaurant-kit",
    brandUrl: "https://github.com/imashu92/restaurant-kit",
  }),
});
