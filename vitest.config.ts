import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@brand": path.resolve(import.meta.dirname, "test/brand"),
      "server-only": path.resolve(
        import.meta.dirname,
        "test/server-only-stub.ts",
      ),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "test/docs.test.ts"],
  },
});
