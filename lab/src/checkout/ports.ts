export type Order = { id: string; total: number; customerEmail?: string; status?: "NEW" | "PAID" };
export type Mail = { to: string; subject: string; body: string };

export interface RateProvider {
  /** How many EUR you get for 1 unit of the order currency. */
  eurRate(): Promise<number>;
}

export interface Mailer {
  send(mail: Mail): Promise<void>;
}

export interface OrderRepository {
  save(order: Order): Promise<void>;
  findById(id: string): Promise<Order | undefined>;
}
