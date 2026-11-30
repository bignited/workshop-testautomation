import { it, expect } from "vitest";
import { checkPassword } from "../../src/pricing/password-policy";

it("accepts a strong password", () => {
  expect(checkPassword("koen", "Tr0ub4dor&Horse").ok).toBe(true);
});

it("rejects a short password", () => {
  expect(checkPassword("koen", "Sh0rt").ok).toBe(false);
});

it("rejects a password without digits", () => {
  expect(checkPassword("koen", "NoDigitsInHere!").ok).toBe(false);
});
