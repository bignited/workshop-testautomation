import { it, expect } from "vitest";
import { canVote } from "../../src/pricing/voting";

// Killed the survivor `age >= 18` -> `age > 18` with boundary values.
it.each([
  [17, false],
  [18, true],
  [19, true],
])("canVote(%i) = %s", (age, expected) => {
  expect(canVote(age)).toBe(expected);
});
