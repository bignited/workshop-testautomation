/**
 * WebShop's client for the Order API. This is the CONSUMER side in the contract-testing lab.
 */
export type Order = { id: number; status: string; total: number };

export class OrderClient {
  constructor(private readonly baseUrl: string) {}

  async getOrder(id: number): Promise<Order> {
    const res = await fetch(`${this.baseUrl}/orders/${id}`, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`Order API returned ${res.status}`);
    const body = await res.json();
    return { id: body.id, status: body.status, total: body.total };
  }
}
