import { discountPercent, lineTotal } from "../pricing/discount";
import { VAT_RATE, type Quote, type QuoteRequest } from "./quote";

let counter = 1000;

/**
 * The LEGACY quote engine (the one in production today).
 * VAT is calculated per line and then summed.
 */
export function legacyQuote(req: QuoteRequest): Quote {
  const lines = req.lines.map((l) => {
    const netCents = lineTotal(l.unitPriceCents, l.qty, discountPercent(req.customerType, l.qty));
    return { sku: l.sku, qty: l.qty, netCents, vatCents: Math.round(netCents * VAT_RATE) };
  });

  const netCents = lines.reduce((sum, l) => sum + l.netCents, 0);
  const vatCents = lines.reduce((sum, l) => sum + l.vatCents, 0);

  return {
    quoteId: `Q-${counter++}`,
    createdAt: new Date().toISOString(),
    lines,
    netCents,
    vatCents,
    totalCents: netCents + vatCents,
  };
}
