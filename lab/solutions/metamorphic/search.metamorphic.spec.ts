import { test, expect } from "@playwright/test";
import fc from "fast-check";
import { search, ids, isSubset, sameSet, isReversed, type Query } from "../../test/metamorphic/relations";

type Relation = {
  name: string;
  followUp: (q: Query) => Query;
  holds: (source: string[], followUp: string[]) => boolean;
};

const relations: Relation[] = [
  // PASSES
  { name: "brand filter narrows", followUp: (q) => ({ ...q, brand: "Lenovo" }), holds: (src, fu) => isSubset(fu, src) },
  // PASSES
  { name: "in-stock-only never adds results", followUp: (q) => ({ ...q, inStockOnly: true }), holds: (src, fu) => isSubset(fu, src) },
  // FAILS: product descriptions are matched case-sensitively
  { name: "case does not matter", followUp: (q) => ({ ...q, term: q.term.toUpperCase() }), holds: sameSet },
  // FAILS for terms with equal prices: no secondary sort key, so ties keep catalogue order both ways
  { name: "desc reverses asc", followUp: (q) => ({ ...q, sort: "price-desc" }), holds: isReversed },
];

const sources: Query[] = [
  { term: "laptop", sort: "price-asc" },
  { term: "usb-c", sort: "price-asc" },
  { term: "thinkpad", sort: "price-asc" },
  { term: "monitor", sort: "price-asc" },
];

for (const src of sources) {
  for (const mr of relations) {
    test(`MR "${mr.name}" for "${src.term}"`, async ({ request }) => {
      const followUp = mr.followUp(src);
      const a = ids(await search(request, src));
      const b = ids(await search(request, followUp));
      expect(mr.holds(a, b), JSON.stringify({ src, followUp, source: a, followUpResult: b }, null, 2)).toBe(true);
    });
  }
}

// The same idea with generated source inputs: fast-check picks the term, the relation stays fixed.
test("brand filter narrows, for any search term", async ({ request }) => {
  const terms = ["laptop", "usb-c", "dock", "mouse", "charger", "pro", "14", "lenovo", ""];
  await fc.assert(
    fc.asyncProperty(fc.oneof(fc.constantFrom(...terms), fc.string({ maxLength: 4 })), async (term) => {
      const all = ids(await search(request, { term }));
      const lenovo = ids(await search(request, { term, brand: "Lenovo" }));
      expect(isSubset(lenovo, all)).toBe(true);
    }),
    { numRuns: 30 },
  );
});
