import { test, expect } from "vitest";
import { renderInvoiceText } from "../../src/invoice/render-invoice";
import { price } from "../../src/pricing/discount";

// Scrub what legitimately changes on every run. Keep scrubbers specific: never scrub all numbers.
const scrub = (text: string) =>
  text
    .replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, "<timestamp>")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, "<uuid>")
    .replace(/INV-\d+/g, "INV-<n>");

test("invoice text for a standard order", async () => {
  const text = renderInvoiceText({
    customerName: "Ada Lovelace",
    lines: [
      { description: "ThinkPad T14", qty: 1, unitPriceCents: 129900 },
      { description: "USB-C Charger 65W", qty: 2, unitPriceCents: 4999 },
      { description: "Laptop sleeve 14 inch", qty: 1, unitPriceCents: 2999 },
    ],
  });
  await expect(scrub(text)).toMatchFileSnapshot("./approved/invoice-standard.txt");
});

test("price matrix (combination approval)", async () => {
  const rows: string[] = [];
  for (const customer of ["Guest", "Member", "Business"] as const)
    for (const qty of [0, 1, 9, 10, 99, 100])
      for (const promo of [null, "SUMMER10", "STAFF50"])
        rows.push(`${customer.padEnd(9)} qty=${String(qty).padEnd(4)} promo=${(promo ?? "-").padEnd(9)} => ${price({ customer, qty, promo })}`);
  await expect(rows.join("\n")).toMatchFileSnapshot("./approved/price-matrix.txt");
});
