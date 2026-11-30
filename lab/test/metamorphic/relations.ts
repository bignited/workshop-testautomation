import type { APIRequestContext } from "@playwright/test";

export type Query = {
  term: string;
  brand?: string;
  sort?: "relevance" | "price-asc" | "price-desc";
  inStockOnly?: boolean;
};

type Item = { id: string; priceCents: number };

/** Calls the search API and returns ALL results (one big page), so subset checks are fair. */
export async function search(request: APIRequestContext, q: Query): Promise<Item[]> {
  const params: Record<string, string> = { pageSize: "100" };
  for (const [k, v] of Object.entries(q)) if (v !== undefined) params[k] = String(v);
  const res = await request.get("/api/search", { params });
  if (!res.ok()) throw new Error(`search ${JSON.stringify(q)} returned ${res.status()}`);
  return (await res.json()).items;
}

export const ids = (items: Item[]) => items.map((i) => i.id);

// ---- Reusable relation checkers ---------------------------------------------------------
export const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

export const isSubset = (sub: string[], of: string[]) => sub.every((x) => of.includes(x));

export const isReversed = (a: string[], b: string[]) => a.join() === [...b].reverse().join();
