import { test, fc } from "@fast-check/vitest";
import { expect } from "vitest";
import { discountPercent, lineTotal, PROMOS, MAX_DISCOUNT_PERCENT } from "../../src/pricing/discount";

const customerArb = fc.constantFrom("Guest", "Member", "Business" as const);
const promoArb = fc.option(fc.oneof(fc.constantFrom(...Object.keys(PROMOS)), fc.string()), { nil: null });

// Invariants on the discount rules.
//
// NOT a planted bug, found by fast-check while building this repo: fast-check deliberately generates
// strings like "toString", "__proto__" and "constructor". PROMOS["toString"] is an inherited function,
// not undefined, so `pct += PROMOS[promo]` turns the discount into NaN (or a string).
// Fix: Object.hasOwn(PROMOS, promo). Depending on the seed, one or more of these properties fail on it.
test.prop([customerArb, fc.integer({ min: 0, max: 10_000 }), promoArb])("discount is between 0 and the cap", (c, qty, promo) => {
  const pct = discountPercent(c, qty, promo);
  expect(pct).toBeGreaterThanOrEqual(0);
  expect(pct).toBeLessThanOrEqual(MAX_DISCOUNT_PERCENT);
});

test.prop([fc.integer({ min: 0, max: 1_000_000 }), fc.integer({ min: 1, max: 1_000 }), fc.integer({ min: 0, max: 100 })])(
  "line total is never negative and never more than the gross amount",
  (unit, qty, pct) => {
    const total = lineTotal(unit, qty, pct);
    expect(total).toBeGreaterThanOrEqual(0);
    expect(total).toBeLessThanOrEqual(unit * qty);
  },
);

test.prop([customerArb, fc.integer({ min: 1, max: 999 }), promoArb])("buying more never gives a smaller discount", (c, qty, promo) => {
  expect(discountPercent(c, qty + 1, promo)).toBeGreaterThanOrEqual(discountPercent(c, qty, promo));
});
