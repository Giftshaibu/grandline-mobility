import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Separate browser-test artifact: production output and runtime flags stay intact.
export default defineConfig({
  tanstackStart: { server: { entry: "server" } },
  nitro: {
    preset: "node-server",
    output: { dir: "node_modules/.cache/grandline-e2e-applications/.output" },
  },
});
