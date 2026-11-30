import { test, expect } from "@playwright/test";
import { search, ids, isSubset, type Query } from "./relations";

// Lab 6: test the search API without knowing the "right" results.
//
// Each relation says: how to derive a follow-up query from a source query,
// and what must hold between the source results and the follow-up results.

type Relation = {
  name: string;
  followUp: (q: Query) => Query;
  holds: (source: string[], followUp: string[]) => boolean;
};

const relations: Relation[] = [
  // A worked example:
  { name: "brand filter narrows", followUp: (q) => ({ ...q, brand: "Lenovo" }), holds: (src, fu) => isSubset(fu, src) },

  // TODO step 3: add your own relations, for example
  //   - searching in UPPERCASE gives the same set of results            (sameSet)
  //   - sorting price-desc is the reverse of sorting price-asc          (isReversed)
  //   - "in stock only" never adds results                              (isSubset)
];

// Source inputs. In real life: the top queries from your production search logs.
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
