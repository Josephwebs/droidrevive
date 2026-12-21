import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: ["desktop/electron/**", "node_modules/**", "dist/**", "release/**"]
  }
});
