export type StoredOrder = {
  id: number;
  status: "NEW" | "PAID" | "SHIPPED" | "CANCELLED";
  totalCents: number;
  currency: "EUR";
  createdAt: string;
};

/** In-memory order storage used by the Order API (the Pact provider). */
export class OrderStore {
  private orders = new Map<number, StoredOrder>();

  insert(order: StoredOrder): void {
    this.orders.set(order.id, order);
  }

  find(id: number): StoredOrder | undefined {
    return this.orders.get(id);
  }

  clear(): void {
    this.orders.clear();
  }
}
