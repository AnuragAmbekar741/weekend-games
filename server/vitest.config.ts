import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    /** Integration tests must not call xAI; env.ts defaults to mock, this locks it for CI. */
    env: {
      USE_MOCK_RIDDLEMASTER: "true",
    },
  },
});
