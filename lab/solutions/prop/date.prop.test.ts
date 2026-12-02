import { test, fc } from "@fast-check/vitest";
import { expect } from "vitest";
import { parseDate, formatDate, ValidationError } from "../../src/parsing/date";
import { isoDateTextArb } from "./arbitraries";

// "Never crashes" (fuzz-style): passes, the parser only ever throws ValidationError.
test.prop([fc.oneof(fc.string(), isoDateTextArb)], { numRuns: 2_000 })("parseDate only throws ValidationError", (text) => {
  try {
    parseDate(text);
  } catch (e) {
    expect(e).toBeInstanceOf(ValidationError);
  }
});

// Expected to FAIL: "2026-02-30" is accepted and silently becomes 2026-03-02,
// and years below 100 are shifted to 19xx by Date.UTC.
test.prop([isoDateTextArb])("if a date is accepted, it formats back to the same text", (text) => {
  let date: Date;
  try {
    date = parseDate(text);
  } catch {
    return; // rejecting is fine
  }
  expect(formatDate(date)).toBe(text);
});
