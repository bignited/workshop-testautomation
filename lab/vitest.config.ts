import { defineConfig } from "vitest/config";

// `npm test` runs the starting point in test/ (all green).
// `npm run solutions` runs the finished lab work in solutions/ (red where it finds the seeded bugs).
const root = process.env.SOLUTIONS ? "solutions" : "test";

export default defineConfig({
  test: {
    include: [`${root}/**/*.test.ts`],
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/app/**", "src/legacy/**"],
      reporter: ["text-summary", "html", "lcov"],
      // Lab 2, step 1: after your first run, set these to today's numbers so coverage can only go up.
      // thresholds: { branches: 0, lines: 0 },
    },
  },
});
