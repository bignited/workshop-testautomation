import { test } from "@fast-check/vitest";
import { expect } from "vitest";
import { joinCsvLine, splitCsvLine } from "../../src/parsing/csv";
import { csvRowArb } from "./arbitraries";

// Expected to FAIL: joinCsvLine does not quote/escape fields that contain a double quote.
test.prop([csvRowArb])("a CSV row survives join -> split", (fields) => {
  expect(splitCsvLine(joinCsvLine(fields))).toEqual(fields);
});
