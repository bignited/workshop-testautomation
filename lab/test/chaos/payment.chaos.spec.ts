import { test, expect } from "@playwright/test";
import { chaos, paymentStub } from "./toxiproxy";
import { openCart, loginAs, chooseDelivery, payWith, expectOrderConfirmed } from "../e2e/checkout-helpers";

// Lab 11. Prerequisite: npm run chaos:up   then run with: npm run test:chaos
//
// This is the normal happy-path test, but the app now talks to the payment provider THROUGH Toxiproxy.

test.beforeEach(async () => {
  await chaos.reset();
  await paymentStub.reset();
});
test.afterEach(() => chaos.reset());

test("registered customer pays by card (through the proxy)", async ({ page }) => {
  // TODO step 2: inject a fault here, for example
  // await chaos.latency("payment", 4_000);

  await openCart(page, "en");
  await loginAs(page, "Registered");
  await chooseDelivery(page, "Home");
  await payWith(page, "Card");
  await expectOrderConfirmed(page, 30_000);

  expect(await paymentStub.chargeCount()).toBe(1);

  // TODO step 4: what SHOULD the user see while payment is slow? What must never happen?
});
