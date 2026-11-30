import { fc } from "@fast-check/vitest";

// Lab 3, step 2: build your domain arbitraries (generators) here, and reuse them in every property.
//
// Building blocks you will need:
//   fc.integer({ min, max })            fc.string({ minLength, maxLength })     fc.boolean()
//   fc.constantFrom("BE", "NL", ...)    fc.uuid()                               fc.emailAddress()
//   fc.array(arb, { minLength, maxLength })                                     fc.record({ key: arb, ... })
//   arb.map(x => ...)                   fc.oneof(arbA, arbB)
//
// Example: money is ALWAYS integer cents in this code base.
export const centsArb = fc.integer({ min: 0, max: 10_000_000 });

// TODO: customerArb for src/mapping/customer-mapper.ts (look at the Customer type!)
// export const customerArb = fc.record({ ... });
