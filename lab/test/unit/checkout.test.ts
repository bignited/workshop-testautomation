import { it, expect, vi } from "vitest";
import { Checkout } from "../../src/checkout/checkout";
import type { Mail, RateProvider } from "../../src/checkout/ports";
import { InMemoryOrderRepository } from "../support/in-memory-order-repository";

// Test doubles at unit level (Part I): a stub, a spy and a fake in one test. Lab 1 does the same in the UI.
it("pays in EUR and sends exactly one receipt", async () => {
  const rates: RateProvider = { eurRate: async () => 1.1 };          // stub: feeds data in
  const mailer = { send: vi.fn(async (_m: Mail) => {}) };             // spy: records calls
  const orders = new InMemoryOrderRepository();                       // fake: real but simplified

  const checkout = new Checkout(rates, mailer, orders);
  const total = await checkout.pay({ id: "42", total: 100, customerEmail: "koen@example.com" });

  expect(total).toBeCloseTo(110);                                     // state
  expect(await orders.findById("42")).toMatchObject({ status: "PAID" });
  expect(mailer.send).toHaveBeenCalledTimes(1);                       // interaction
  expect(mailer.send.mock.calls[0][0].to).toBe("koen@example.com");
});
