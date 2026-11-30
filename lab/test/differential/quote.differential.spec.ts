import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
// import { normalise } from "./normalise";

// Lab 7 - Differential testing. The legacy quote engine runs on :3001, the rewrite on the main app.
// Same request to both. If they disagree, at least one of them is wrong.
// Run with: npx playwright test --project=api differential

const LEGACY = process.env.LEGACY_URL ?? "http://localhost:3001";

type Recorded = { caseId: string; body: unknown };
const inputs: Recorded[] = JSON.parse(readFileSync(new URL("./data/recorded-quote-requests.json", import.meta.url), "utf8"));

for (const input of inputs) {
  test(`quote ${input.caseId} matches legacy`, async ({ request }) => {
    const [legacy, next] = await Promise.all([
      request.post(`${LEGACY}/quote`, { data: input.body }),
      request.post("/quote", { data: input.body }),
    ]);

    expect(next.status()).toBe(legacy.status());

    // TODO step 1: compare the bodies too, and run it. Why is (almost) everything red?
    //   expect(normalise(await next.json())).toEqual(normalise(await legacy.json()));
    //
    // TODO step 2: fill IGNORED_KEYS in normalise.ts with what may legitimately differ. Run again.
    //   What is left? Look at the numbers in the diff.
  });
}

// TODO step 3: recorded traffic only has what customers sent. Add one generated input nobody recorded:
//   an empty quote  { customerType: "Guest", lines: [] }  - do both engines agree?
