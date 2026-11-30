import { defineConfig, devices } from "@playwright/test";

const chaos = !!process.env.CHAOS;
const port = chaos ? 3100 : 3000;          // separate port so a normal dev server is never reused for chaos runs
const testDir = process.env.SOLUTIONS ? "solutions" : "test";

export default defineConfig({
  testDir,
  testMatch: "**/*.spec.ts",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "api", testMatch: /(metamorphic|differential|model)\/.*\.spec\.ts/ },
    { name: "ui", testMatch: /(e2e|combinatorial)\/.*\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "chaos", testMatch: /chaos\/.*\.spec\.ts/, use: { ...devices["Desktop Chrome"] }, fullyParallel: false },
  ],
  workers: chaos ? 1 : undefined,
  webServer: [
    {
      command: "npx tsx src/app/server.ts",
      port,
      env: { PORT: String(port), PAYMENT_URL: chaos ? "http://localhost:21212" : "" },
      reuseExistingServer: true,
    },
    {
      command: "npx tsx src/legacy/server.ts",
      port: 3001,
      env: { PORT: "3001" },
      reuseExistingServer: true,
    },
  ],
});
