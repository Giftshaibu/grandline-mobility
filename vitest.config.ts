import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    // Real router/DOM integration can exceed Vitest's 5s budget on Windows.
    // Individual assertion deadlines and conditions remain unchanged.
    testTimeout: 15000,
    maxWorkers: 1,
    pool: "forks",
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
  },
});
