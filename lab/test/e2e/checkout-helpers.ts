import { expect, type Page } from "@playwright/test";

export type Customer = "Guest" | "Registered" | "Business";
export type Delivery = "Home" | "PickupPoint" | "Store";
export type Payment = "Card" | "Bancontact" | "PayPal" | "Invoice";

export async function openCart(page: Page, lang: "nl" | "fr" | "en" = "en", fixture = "two-items") {
  await page.goto(`/${lang}/cart?fixture=${fixture}`);
}

export async function loginAs(page: Page, customer: Customer) {
  await page.locator("#customer").selectOption(customer);
}

export async function chooseDelivery(page: Page, delivery: Delivery) {
  await page.locator(`input[name=delivery][value=${delivery}]`).check();
}

export async function payWith(page: Page, payment: Payment) {
  await page.locator(`input[name=payment][value=${payment}]`).check();
  await page.locator("#pay").click();
}

export async function expectOrderConfirmed(page: Page, timeout?: number) {
  await expect(page.getByTestId("order-confirmed")).toBeVisible({ timeout });
}
