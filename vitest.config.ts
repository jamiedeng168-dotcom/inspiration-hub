import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    globalSetup: "./tests/global-setup.ts",
    env: {
      DATABASE_URL: "file:./tests/test.db",
      JWT_SECRET: "test-secret-for-ci",
      NODE_ENV: "test",
    },
  },
});
