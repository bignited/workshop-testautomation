import { test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openCart, loginAs, chooseDelivery, payWith, expectOrderConfirmed } from "../../test/e2e/checkout-helpers";

// 12 pairwise rows instead of 108 combinations (see test/combinatorial/checkout.tsv).
// Expected to FAIL on the rows with Payment=Invoice and Delivery=PickupPoint (a 2-way interaction bug).

const tsv = readFileSync(new URL("../../test/combinatorial/checkout.tsv", import.meta.url), "utf8");
const [header, ...rows] = tsv.trim().split("\n").map((line) => line.split("\t"));
const cases = rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));

for (const c of cases) {
  test(`checkout ${c.Language} ${c.Customer} ${c.Payment} ${c.Delivery}`, async ({ page }) => {
    await openCart(page, c.Language.toLowerCase() as "nl" | "fr" | "en");
    await loginAs(page, c.Customer as never);
    await chooseDelivery(page, c.Delivery as never);
    await payWith(page, c.Payment as never);
    await expectOrderConfirmed(page);
  });
}
