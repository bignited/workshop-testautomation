import { test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openCart, loginAs, chooseDelivery, payWith, expectOrderConfirmed } from "../e2e/checkout-helpers";

// Lab 5 - Pairwise testing.
//
// 1. Read checkout.pict: the parameters, their values and the two constraints.
//    How many combinations would "test everything" be?
// 2. Regenerate the rows:  npm run pict   (no PICT installed? npm run pairs)
//    How many rows are in checkout.tsv now?
// 3. Turn the happy-path test below into ONE TEST PER ROW of checkout.tsv. The rows are parsed for you.
//    Put the four values in the test name - when a row fails, the name is the bug report.
// 4. Run it:  npx playwright test --project=ui pairwise

const tsv = readFileSync(new URL("./checkout.tsv", import.meta.url), "utf8");
const [header, ...rows] = tsv.trim().split("\n").map((line) => line.split("\t"));
export const cases = rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
// cases[0] looks like { Language: "NL", Customer: "Guest", Payment: "Card", Delivery: "Home" }

// TODO step 3: loop over `cases` instead of this one hard-coded combination.
//   Tip: openCart wants the language in lower case - c.Language.toLowerCase().
test("checkout EN Registered Card Home", async ({ page }) => {
  await openCart(page, "en");
  await loginAs(page, "Registered");
  await chooseDelivery(page, "Home");
  await payWith(page, "Card");
  await expectOrderConfirmed(page);
});
