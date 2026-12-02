import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { normalise } from "./normalise";
import { KNOWN_DIFFS } from "./known-diffs";

// Legacy runs on :3001 (src/legacy/server.ts), the rewrite on the main app (baseURL).
const LEGACY = process.env.LEGACY_URL ?? "http://localhost:3001";

type Recorded = { caseId: string; body: unknown };
const inputs: Recorded[] = JSON.parse(readFileSync(new URL("./data/recorded-quote-requests.json", import.meta.url), "utf8"));

// Expected: most cases match, multi-line quotes can differ by a cent in VAT
// (legacy rounds VAT per line, the rewrite rounds once on the total).
for (const input of inputs) {
  test(`quote ${input.caseId} matches legacy`, async ({ request }) => {
    test.skip(input.caseId in KNOWN_DIFFS, KNOWN_DIFFS[input.caseId]);

    const [legacy, next] = await Promise.all([
      request.post(`${LEGACY}/quote`, { data: input.body }),
      request.post("/quote", { data: input.body }),
    ]);

    expect(next.status()).toBe(legacy.status());
    expect(normalise(await next.json())).toEqual(normalise(await legacy.json()));
  });
}

// Generated input nobody recorded: an empty quote. Legacy says 0, the rewrite crashes with a 500.
test("empty quote matches legacy", async ({ request }) => {
  const body = { customerType: "Guest", lines: [] };
  const [legacy, next] = await Promise.all([
    request.post(`${LEGACY}/quote`, { data: body }),
    request.post("/quote", { data: body }),
  ]);
  expect(next.status()).toBe(legacy.status());
});
