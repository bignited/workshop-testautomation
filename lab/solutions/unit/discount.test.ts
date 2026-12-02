import { describe, it, expect } from "vitest";
import { discountPercent, lineTotal, price, MAX_DISCOUNT_PERCENT } from "../../src/pricing/discount";

describe("discountPercent", () => {
  it.each([
    ["Guest", 0],
    ["Member", 5],
    ["Business", 10],
  ] as const)("%s customer, single item: %i%%", (customer, expected) => {
    expect(discountPercent(customer, 1)).toBe(expected);
  });

  // Boundary values for the volume discount: 9/10 and 99/100.
  it.each([
    [9, 0],
    [10, 5],
    [99, 5],
    [100, 15],
  ])("guest buying %i items: %i%%", (qty, expected) => {
    expect(discountPercent("Guest", qty)).toBe(expected);
  });

  it("adds a known promo code on top", () => {
    expect(discountPercent("Member", 1, "SUMMER10")).toBe(15);
  });

  it("ignores unknown promo codes", () => {
    expect(discountPercent("Member", 1, "NOT-A-CODE")).toBe(5);
  });

  it("ignores an empty promo code", () => {
    expect(discountPercent("Guest", 1, "")).toBe(0);
    expect(discountPercent("Guest", 1, null)).toBe(0);
  });

  it("caps stacked discounts at the maximum", () => {
    expect(discountPercent("Business", 500, "STAFF50")).toBe(MAX_DISCOUNT_PERCENT); // 10 + 15 + 50 = 75 -> 60
  });

  it("does not cap discounts at or below the maximum", () => {
    expect(discountPercent("Business", 100, "VIP25")).toBe(50); // 10 + 15 + 25
    expect(discountPercent("Member", 10, "STAFF50")).toBe(60);  // exactly at the cap
  });
});

describe("lineTotal", () => {
  it("multiplies unit price by quantity without discount", () => {
    expect(lineTotal(1000, 2, 0)).toBe(2000);
  });

  it("subtracts the discount", () => {
    expect(lineTotal(1000, 2, 10)).toBe(1800);
  });

  it("rounds the discount to the nearest cent", () => {
    expect(lineTotal(999, 1, 5)).toBe(949); // 49.95 discount -> 50
    expect(lineTotal(989, 1, 5)).toBe(940); // 49.45 discount -> 49
  });

  it("returns 0 for zero or negative quantities", () => {
    expect(lineTotal(1000, 0, 0)).toBe(0);
    expect(lineTotal(1000, -1, 0)).toBe(0);
  });

  it("charges a single item", () => {
    expect(lineTotal(1000, 1, 0)).toBe(1000);
  });
});

describe("price", () => {
  it("uses the default unit price and the customer's discount", () => {
    expect(price({ customer: "Member", qty: 3 })).toBe(5697); // 3 x 19.99 = 59.97, minus 5% (3.00)
  });

  it("uses a given unit price and promo", () => {
    expect(price({ customer: "Guest", qty: 10, promo: "SUMMER10", unitPriceCents: 1000 })).toBe(8500);
  });
});
