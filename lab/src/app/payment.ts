import { randomUUID } from "node:crypto";

export type PayRequest = {
  lang: "nl" | "fr" | "en";
  customer: "Guest" | "Registered" | "Business";
  delivery: "Home" | "PickupPoint" | "Store";
  payment: "Card" | "Bancontact" | "PayPal" | "Invoice";
  amountCents: number;
};

export class PaymentError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

const PICKUP_POINT_BILLING: Record<string, { street: string }> = {};

/**
 * Business rules:
 *  - Guests cannot pay by invoice.
 *  - PayPal is not available for in-store pickup.
 *  - Invoice payments need a billing address.
 */
export async function processPayment(req: PayRequest, paymentUrl?: string) {
  if (req.customer === "Guest" && req.payment === "Invoice") {
    throw new PaymentError(400, "Guests cannot pay by invoice");
  }
  if (req.delivery === "Store" && req.payment === "PayPal") {
    throw new PaymentError(400, "PayPal is not available for store pickup");
  }

  if (req.payment === "Invoice") {
    const billingAddress = req.delivery === "PickupPoint"
      ? PICKUP_POINT_BILLING[req.customer].street
      : "Customer address on file";
    void billingAddress;
  }

  const chargeId = paymentUrl ? await chargeWithRetry(paymentUrl, req) : `fake-${randomUUID().slice(0, 8)}`;
  return { orderId: randomUUID(), chargeId };
}

/** Calls the external payment provider. Retries once when the provider is slow. */
async function chargeWithRetry(paymentUrl: string, req: PayRequest): Promise<string> {
  const attempt = async (timeoutMs: number) => {
    const res = await fetch(`${paymentUrl}/charges`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountCents: req.amountCents, method: req.payment }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new PaymentError(502, `Payment provider returned ${res.status}`);
    return (await res.json()).id as string;
  };

  try {
    return await attempt(3_000);
  } catch (e) {
    if ((e as Error).name === "TimeoutError") return attempt(10_000);
    throw e;
  }
}
