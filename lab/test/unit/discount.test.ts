import { describe, it, expect } from "vitest";
import { discountPercent, lineTotal, price } from "../../src/pricing/discount";

// Lab 2: these tests give decent coverage... but how good are they really?

describe("discountPercent", () => {
  it("guest buying one item pays full price", () => {
    expect(discountPercent("Guest", 1)).toBe(0);
  });

  it("business customers buying in bulk get a discount", () => {
    expect(discountPercent("Business", 500)).toBeGreaterThan(0);
  });

  it("members get a discount", () => {
    expect(discountPercent("Member", 1)).toBeGreaterThan(0);
  });

  it("promo codes are applied", () => {
    discountPercent("Member", 1, "SUMMER10");
  });

  it("stacked discounts are capped", () => {
    expect(discountPercent("Business", 500, "STAFF50")).toBeLessThanOrEqual(100);
  });
});

describe("lineTotal", () => {
  it("multiplies unit price by quantity", () => {
    expect(lineTotal(1000, 2, 0)).toBe(2000);
  });

  it("applies the discount", () => {
    expect(lineTotal(1000, 2, 10)).toBeLessThan(2000);
  });
});

describe("price", () => {
  it("returns a price", () => {
    expect(price({ customer: "Member", qty: 3 })).toBeTruthy();
  });
});
