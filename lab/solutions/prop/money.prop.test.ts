import { test, fc } from "@fast-check/vitest";
import { expect } from "vitest";
import { formatEuro, parseEuro } from "../../src/parsing/money";
import { centsArb } from "./arbitraries";

// Passes: positive amounts round-trip fine.
test.prop([centsArb])("positive amounts survive format -> parse", (cents) => {
  expect(parseEuro(formatEuro(cents))).toBe(cents);
});

// Expected to FAIL: refunds (negative amounts) are formatted as "€ -1,-5".
test.prop([fc.integer({ min: -10_000_000, max: 10_000_000 })])("any amount, including refunds, survives format -> parse", (cents) => {
  expect(parseEuro(formatEuro(cents))).toBe(cents);
});
