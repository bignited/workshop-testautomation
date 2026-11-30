import { test, fc } from "@fast-check/vitest";
import { expect } from "vitest";

// A worked example on a function that is NOT one of the lab targets: the built-in sort.
// Copy this pattern for your own property in Lab 3.

const sortNumbers = (xs: number[]) => [...xs].sort((a, b) => a - b);

test.prop([fc.array(fc.integer())])("sorting keeps the same length", (xs) => {
  expect(sortNumbers(xs)).toHaveLength(xs.length);
});

test.prop([fc.array(fc.integer())])("sorting gives an ascending list", (xs) => {
  const sorted = sortNumbers(xs);
  for (let i = 1; i < sorted.length; i++) expect(sorted[i - 1]).toBeLessThanOrEqual(sorted[i]);
});

test.prop([fc.array(fc.integer())])("sorting twice is the same as sorting once (idempotence)", (xs) => {
  expect(sortNumbers(sortNumbers(xs))).toEqual(sortNumbers(xs));
});
