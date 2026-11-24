import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  oxc: {
    jsx: {
      runtime: "automatic",
      importSource: "react",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src")
    }
  },
  test: {
    environment: "jsdom",
    globals: true,
    fileParallelism: false,
    globalSetup: ["./scripts/test-db/vitest.global-setup.ts"],
    setupFiles: ["./tests/setup/vitest.setup.ts"],
    include: ["tests/**/*.spec.ts", "tests/**/*.spec.tsx", "src/**/*.spec.ts", "src/**/*.spec.tsx"],
    exclude: ["tests/e2e/**"]
  }
});
