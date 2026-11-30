// Lab 7, step 2: everything that may LEGITIMATELY differ between legacy and the rewrite goes here,
// and nothing else. Every key you add is a decision - be ready to explain it to the PO.
const IGNORED_KEYS = new Set<string>([
  // TODO
]);

export function normalise(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalise);          // line order matters for quotes: no sorting
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !IGNORED_KEYS.has(key))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, v]) => [key, normalise(v)]),
    );
  }
  return value;
}
