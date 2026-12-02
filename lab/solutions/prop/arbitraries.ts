import { fc } from "@fast-check/vitest";
import type { Customer } from "../../src/mapping/customer-mapper";

export const centsArb = fc.integer({ min: 0, max: 10_000_000 });

export const countryArb = fc.constantFrom("BE", "NL", "FR", "DE", "LU") as fc.Arbitrary<Customer["country"]>;

export const customerArb: fc.Arbitrary<Customer> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 60 }),
  email: fc.emailAddress(),
  country: countryArb,
  vip: fc.boolean(),
  birthYear: fc.integer({ min: 1900, max: 2026 }),
});

/** A CSV row: at least one field, fields can contain anything printable. */
export const csvRowArb = fc.array(fc.string({ maxLength: 10 }), { minLength: 1, maxLength: 6 });

/** Calendar-ish dates as text, including impossible ones like 2026-02-30. */
export const isoDateTextArb = fc
  .tuple(fc.integer({ min: 0, max: 9999 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 31 }))
  .map(([y, m, d]) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
