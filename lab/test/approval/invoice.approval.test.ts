import { test } from "vitest";
// import { expect } from "vitest";
// import { renderInvoiceText } from "../../src/invoice/render-invoice";

// Lab 8 - Approval testing. src/invoice/render-invoice.ts is the legacy renderer nobody dares to touch.
// Put a golden master around it, so the next person CAN touch it.
// Run with: npx vitest run approval
//
// Step 1: replace the todo with this test and run it TWICE. The first run writes the approved file,
//         the second run compares against it. Why does the second run fail?
//
//   test("invoice text for a standard order", async () => {
//     const text = renderInvoiceText({
//       customerName: "Ada Lovelace",
//       lines: [
//         { description: "ThinkPad T14", qty: 1, unitPriceCents: 129900 },
//         { description: "USB-C Charger 65W", qty: 2, unitPriceCents: 4999 },
//       ],
//     });
//     await expect(scrub(text)).toMatchFileSnapshot("./approved/invoice-standard.txt");
//   });
//
// Step 2: make scrub() replace what changes on every run - the timestamp, the UUID and the invoice number.
//         Keep each replacement SPECIFIC. A scrubber that replaces every number hides every pricing bug.
//         Delete the approved file, run twice again - green both times?
//
// Step 3: open approved/invoice-standard.txt and READ it. Would you approve this invoice?
//
// Step 4: change a label in render-invoice.ts (e.g. "Subtotal" -> "Sub-total") and run. Read the diff. Revert.

export const scrub = (text: string) => text; // TODO step 2

test.todo("invoice text for a standard order");
