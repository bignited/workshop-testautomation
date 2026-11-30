import { test } from "@playwright/test";
import { openCart, loginAs, chooseDelivery, payWith, expectOrderConfirmed } from "./checkout-helpers";

// The classic happy path. One input, one expected output.
test("registered customer pays by card with home delivery", async ({ page }) => {
  await openCart(page, "en");
  await loginAs(page, "Registered");
  await chooseDelivery(page, "Home");
  await payWith(page, "Card");
  await expectOrderConfirmed(page);
});
