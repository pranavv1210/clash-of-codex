import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": `${process.cwd()}/src` } },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts", "tests/security/**/*.test.ts"],
  },
});
