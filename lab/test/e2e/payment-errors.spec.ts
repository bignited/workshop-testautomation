import { test, expect } from "@playwright/test";
import { openCart, payWith } from "./checkout-helpers";

// Lab 1 - Test doubles. Reach the screens that are hard to get to for real,
// by putting a double in front of the API the page calls (page.route).
// Run with: npx playwright test --project=ui payment-errors

// Worked example - a STUB: a declined card, reproducible in one second.
test("cart explains a declined card", async ({ page }) => {
  await page.route("**/api/pay", (route) => route.fulfill({ status: 402, json: { error: "card declined" } }));

  await openCart(page, "en");
  await payWith(page, "Card");

  await expect(page.getByRole("alert")).toHaveText("Payment failed: card declined");
});

// TODO 1 (stub) - the payment API can't be reached at all: route.abort() instead of route.fulfill().
//   What should the customer see? Write that assertion first, then run it.
//
// TODO 2 (spy) - a stub that also COUNTS the calls:
//     let calls = 0;
//     await page.route("**/api/pay", (route) => { calls++; return route.fulfill({ json: { ok: true } }); });
//   Click Pay twice quickly: await page.locator("#pay").dblclick();
//   How many payments did the page send? How many should it send?
//
// Bonus (stub) - a slow API: wait 5 seconds inside the route handler before route.fulfill().
//   What does the customer see in the meantime?
