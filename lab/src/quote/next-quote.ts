import { randomUUID } from "node:crypto";
import { discountPercent, lineTotal } from "../pricing/discount";
import { VAT_RATE, type Quote, type QuoteRequest } from "./quote";

/**
 * The NEW quote engine (the rewrite).
 * VAT is calculated once, on the order total.
 */
export function nextQuote(req: QuoteRequest): Quote {
  const lines = req.lines.map((l) => {
    const netCents = lineTotal(l.unitPriceCents, l.qty, discountPercent(req.customerType, l.qty));
    return { sku: l.sku, qty: l.qty, netCents, vatCents: Math.round(netCents * VAT_RATE) };
  });

  const netCents = lines.map((l) => l.netCents).reduce((a, b) => a + b);
  const vatCents = Math.round(netCents * VAT_RATE);

  return {
    quoteId: randomUUID(),
    createdAt: new Date().toISOString(),
    lines,
    netCents,
    vatCents,
    totalCents: netCents + vatCents,
  };
}
