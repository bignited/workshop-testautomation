export type QuoteLine = { sku: string; qty: number; unitPriceCents: number };
export type QuoteRequest = { customerType: "Guest" | "Member" | "Business"; lines: QuoteLine[] };
export type Quote = {
  quoteId: string;
  createdAt: string;
  lines: Array<{ sku: string; qty: number; netCents: number; vatCents: number }>;
  netCents: number;
  vatCents: number;
  totalCents: number;
};

export const VAT_RATE = 0.21;
