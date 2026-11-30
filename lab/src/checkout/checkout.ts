import type { Mailer, Order, OrderRepository, RateProvider } from "./ports";

/** Used in the test doubles demo: every dependency is injected. */
export class Checkout {
  constructor(
    private readonly rates: RateProvider,
    private readonly mailer: Mailer,
    private readonly orders: OrderRepository,
  ) {}

  async pay(order: Order): Promise<number> {
    const rate = await this.rates.eurRate();
    const totalEur = Math.round(order.total * rate * 100) / 100;

    await this.orders.save({ ...order, status: "PAID" });
    await this.mailer.send({
      to: order.customerEmail ?? "koen@example.com",
      subject: `Receipt for order ${order.id}`,
      body: `You paid EUR ${totalEur.toFixed(2)}`,
    });

    return totalEur;
  }
}
