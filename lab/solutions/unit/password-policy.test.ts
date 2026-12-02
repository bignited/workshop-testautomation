import { it, expect } from "vitest";
import { checkPassword } from "../../src/pricing/password-policy";

it("accepts a strong password", () => {
  expect(checkPassword("koen", "Tr0ub4dor&Horse")).toEqual({ ok: true });
});

// Boundary: exactly 11 vs exactly 12 characters.
it("rejects 11 characters", () => {
  expect(checkPassword("koen", "Abcdefghij1")).toEqual({ ok: false, reason: "too-short" });
});
it("accepts exactly 12 characters", () => {
  expect(checkPassword("koen", "Abcdefghijk1")).toEqual({ ok: true });
});

it("rejects a password without digits", () => {
  expect(checkPassword("koen", "NoDigitsInHere!")).toEqual({ ok: false, reason: "no-digit" });
});

it("rejects a password without uppercase letters", () => {
  expect(checkPassword("koen", "no-uppercase-123")).toEqual({ ok: false, reason: "no-uppercase" });
});

it("rejects a password containing the username, case-insensitively", () => {
  expect(checkPassword("koen", "MyNameIsKOEN123")).toEqual({ ok: false, reason: "contains-username" });
  expect(checkPassword("Koen", "mynameiskoen123X")).toEqual({ ok: false, reason: "contains-username" });
});

it("allows any password when the username is empty", () => {
  expect(checkPassword("", "Abcdefghijk1")).toEqual({ ok: true });
});
