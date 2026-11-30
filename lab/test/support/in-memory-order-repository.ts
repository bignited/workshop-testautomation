import type { Order, OrderRepository } from "../../src/checkout/ports";

/** A fake: a real, working, in-memory implementation. Write it once, reuse it in every test. */
export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();

  async save(order: Order): Promise<void> {
    this.orders.set(order.id, { ...order });
  }

  async findById(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }
}
