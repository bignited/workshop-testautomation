import { randomUUID } from "node:crypto";
import { formatEuro } from "../parsing/money";

export type InvoiceOrder = {
  customerName: string;
  lines: Array<{ description: string; qty: number; unitPriceCents: number }>;
};

let invoiceNumber = 20260001;

/**
 * "Legacy" invoice renderer. Nobody dares to touch it. Perfect for a golden master.
 */
export function renderInvoiceText(order: InvoiceOrder, now = new Date()): string {
  const out: string[] = [];
  out.push(`INVOICE INV-${invoiceNumber++}`);
  out.push(`Issued:   ${now.toISOString()}`);
  out.push(`Ref:      ${randomUUID()}`);
  out.push(`Customer: ${order.customerName}`);
  out.push("");

  let subtotal = 0;
  for (const line of order.lines) {
    const amount = line.qty * line.unitPriceCents;
    subtotal += amount;
    out.push(`${line.description.padEnd(30)} ${String(line.qty).padStart(3)} x ${formatEuro(line.unitPriceCents).padStart(12)} = ${formatEuro(amount).padStart(12)}`);
  }

  const vat = Math.round(subtotal * 0.21);
  out.push("");
  out.push(`${"Subtotal".padEnd(52)} ${formatEuro(subtotal).padStart(12)}`);
  out.push(`${"VAT (21%)".padEnd(52)} ${formatEuro(vat).padStart(12)}`);
  out.push(`${"Total".padEnd(52)} ${formatEuro(subtotal + vat).padStart(12)}`);
  return out.join("\n");
}
