export type CustomerType = "Guest" | "Member" | "Business";

/** Promo codes and the extra discount percentage they give. */
export const PROMOS: Readonly<Record<string, number>> = {
  SUMMER10: 10,
  VIP25: 25,
  STAFF50: 50,
};

/** Discounts never stack beyond this percentage. */
export const MAX_DISCOUNT_PERCENT = 60;

/**
 * Business rules:
 *  - Members get 5%, Business customers get 10%.
 *  - 10 or more items: +5%. 100 or more items: +15% (instead of 5%).
 *  - A valid promo code adds its percentage. Unknown codes are ignored.
 *  - The total discount is capped at MAX_DISCOUNT_PERCENT.
 */
export function discountPercent(customer: CustomerType, qty: number, promo?: string | null): number {
  let pct = 0;

  if (customer === "Member") pct += 5;
  if (customer === "Business") pct += 10;

  if (qty >= 100) pct += 15;
  else if (qty >= 10) pct += 5;

  if (promo && PROMOS[promo] !== undefined) pct += PROMOS[promo];

  return Math.min(pct, MAX_DISCOUNT_PERCENT);
}

/** Line total in cents, after discount. The discount is rounded to the nearest cent. */
export function lineTotal(unitPriceCents: number, qty: number, pct: number): number {
  if (qty <= 0) return 0;
  const gross = unitPriceCents * qty;
  const discount = Math.round((gross * pct) / 100);
  return gross - discount;
}

/** Convenience used by the approval-testing demo. */
export function price(args: { customer: CustomerType; qty: number; promo?: string | null; unitPriceCents?: number }): number {
  const unit = args.unitPriceCents ?? 1999;
  return lineTotal(unit, args.qty, discountPercent(args.customer, args.qty, args.promo));
}
