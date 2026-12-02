// Everything that may LEGITIMATELY differ between legacy and next goes here, and nothing else.
const IGNORED_KEYS = new Set(["quoteId", "createdAt"]);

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
