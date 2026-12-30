import { defineConfig, devices } from "@playwright/test";

/** Opens every story of the built Storybook on a phone-sized screen, in every theme. */
export default defineConfig({
  testDir: "./test",
  testMatch: "stories.spec.ts",
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    ...devices["Pixel 7"],
    baseURL: "http://127.0.0.1:6007",
    trace: "off",
    contextOptions: { reducedMotion: "reduce" },
  },
  webServer: {
    command:
      "npx vite preview --outDir storybook-static --host 127.0.0.1 --port 6007 --strictPort",
    url: "http://127.0.0.1:6007",
    reuseExistingServer: false,
  },
});
