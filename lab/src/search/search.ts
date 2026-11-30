import { CATALOGUE, type Product } from "./catalogue";

export type SearchQuery = {
  term: string;
  brand?: string;
  sort?: "relevance" | "price-asc" | "price-desc";
  inStockOnly?: boolean;
  page?: number;
  pageSize?: number;
};

export type SearchResult = {
  total: number;
  page: number;
  totalPages: number;
  items: Array<Pick<Product, "id" | "name" | "brand" | "priceCents">>;
};

function matches(product: Product, term: string): boolean {
  const needle = term.trim();
  if (needle === "") return true;
  return product.name.toLowerCase().includes(needle.toLowerCase()) || product.description.includes(needle);
}

export function search(query: SearchQuery, catalogue: Product[] = CATALOGUE): SearchResult {
  const pageSize = query.pageSize ?? 20;
  const page = query.page ?? 1;

  let hits = catalogue.filter((p) => matches(p, query.term));
  if (query.brand) hits = hits.filter((p) => p.brand === query.brand);
  if (query.inStockOnly) hits = hits.filter((p) => p.inStock);

  if (query.sort === "price-asc") hits = [...hits].sort((a, b) => a.priceCents - b.priceCents);
  if (query.sort === "price-desc") hits = [...hits].sort((a, b) => b.priceCents - a.priceCents);

  const totalPages = Math.ceil(hits.length / pageSize);
  const items = hits
    .slice((page - 1) * pageSize, page * pageSize)
    .map(({ id, name, brand, priceCents }) => ({ id, name, brand, priceCents }));

  return { total: hits.length, page, totalPages, items };
}
