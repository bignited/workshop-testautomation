import { test, expect } from "@playwright/test";
import { chaos, paymentStub } from "../../test/chaos/toxiproxy";
import { openCart, loginAs, chooseDelivery, payWith, expectOrderConfirmed } from "../../test/e2e/checkout-helpers";

test.beforeEach(async () => {
  await chaos.reset();
  await paymentStub.reset();
});
test.afterEach(() => chaos.reset());

async function payByCard(page: import("@playwright/test").Page) {
  await openCart(page, "en");
  await loginAs(page, "Registered");
  await chooseDelivery(page, "Home");
  await payWith(page, "Card");
}

// PASSES: the baseline still works through the proxy.
test("steady state: payment works through the proxy", async ({ page }) => {
  await payByCard(page);
  await expectOrderConfirmed(page);
  expect(await paymentStub.chargeCount()).toBe(1);
});

// Expected to FAIL: the page only says "Processing..." forever, there is no "slow" message.
test("slow payment shows a clear message instead of a frozen page", async ({ page }) => {
  await chaos.latency("payment", 8_000);
  await payByCard(page);
  await expect(page.getByText(/taking longer than usual/i)).toBeVisible({ timeout: 6_000 });
});

// Expected to FAIL: the app times out after 3s and retries, but the first charge already went through.
test("timeout and retry never charge the customer twice", async ({ page }) => {
  test.setTimeout(60_000);
  await chaos.latency("payment", 4_000);
  await payByCard(page);
  await expectOrderConfirmed(page, 30_000);
  expect(await paymentStub.chargeCount()).toBe(1);
});

// PASSES (and shows good behaviour): a hard outage gives the user a clear error.
test("payment provider down gives a clear error", async ({ page }) => {
  await chaos.down("payment");
  await payByCard(page);
  await expect(page.getByRole("alert")).toContainText(/payment failed/i);
});
