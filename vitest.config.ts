import { defineConfig } from "vitest/config";

// Pure-function tests only (surfaces, audit scoring). No Workers AI or KV
// needed, so they run offline and in CI with nothing configured.
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
