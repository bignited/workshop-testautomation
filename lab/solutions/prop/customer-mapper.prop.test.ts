import { test } from "@fast-check/vitest";
import { expect } from "vitest";
import { toDto, fromDto } from "../../src/mapping/customer-mapper";
import { customerArb } from "./arbitraries";

// Round-trip property. Expected to FAIL on the seeded bugs:
//   - names with leading/trailing whitespace are trimmed on the way out
//   - country "LU" is missing from the ISO lookup table
test.prop([customerArb])("customer survives the DTO round-trip", (customer) => {
  expect(fromDto(toDto(customer))).toEqual(customer);
});
