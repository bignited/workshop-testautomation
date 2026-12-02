import { test, expect } from "@playwright/test";
import { openCart, payWith } from "../../test/e2e/checkout-helpers";

// Lab 1 - Test doubles. Expected: the declined-card test passes, the other two FAIL.

test("cart explains a declined card", async ({ page }) => {
  await page.route("**/api/pay", (route) => route.fulfill({ status: 402, json: { error: "card declined" } }));

  await openCart(page, "en");
  await payWith(page, "Card");

  await expect(page.getByRole("alert")).toHaveText("Payment failed: card declined");
});

// Stub: the network call fails. The page never catches the error and says "Processing..." forever.
test("cart explains an unreachable payment API", async ({ page }) => {
  await page.route("**/api/pay", (route) => route.abort("connectionrefused"));

  await openCart(page, "en");
  await payWith(page, "Card");

  await expect(page.getByRole("alert")).toContainText("Payment failed", { timeout: 5_000 });
});

// Spy: the Pay button is never disabled, so a double click sends two payments.
test("a double click on Pay sends one payment", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/pay", (route) => {
    calls++;
    return route.fulfill({ json: { ok: true } });
  });

  await openCart(page, "en");
  await page.locator("#pay").dblclick();
  await expect(page.getByTestId("order-confirmed")).toBeVisible();

  expect(calls).toBe(1);
});
