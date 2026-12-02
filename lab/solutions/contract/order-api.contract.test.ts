import { describe, it, expect, afterAll } from "vitest";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { PactV3, MatchersV3, Verifier } from "@pact-foundation/pact";
import { OrderClient } from "../../src/clients/order-client";
import { createApp } from "../../src/app/create-app";
import { OrderStore } from "../../src/orders/order-store";

const { integer, string, decimal } = MatchersV3;
const PACT_DIR = path.resolve("pacts");

// Both halves of the story in one file: tests in a file run in order, so the pact exists before verification.
describe("WebShop -> OrderAPI contract", () => {
  // ---------------------------------------------------------------------------------------
  // 1. CONSUMER side (WebShop). PASSES: the client works against the Pact mock.
  // ---------------------------------------------------------------------------------------
  it("consumer: OrderAPI returns an existing order", async () => {
    const provider = new PactV3({ consumer: "WebShop", provider: "OrderAPI", dir: PACT_DIR });

    provider
      .given("order 42 exists")
      .uponReceiving("a request for order 42")
      .withRequest({ method: "GET", path: "/orders/42" })
      .willRespondWith({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: { id: integer(42), status: string("PAID"), total: decimal(104.5) },
      });

    await provider.executeTest(async (mockServer) => {
      const order = await new OrderClient(mockServer.url).getOrder(42);
      expect(order).toEqual({ id: 42, status: "PAID", total: 104.5 });
    });
  });

  // ---------------------------------------------------------------------------------------
  // 2. PROVIDER side (OrderAPI). Expected to FAIL: the real API returns `totalCents`,
  //    not `total`. The consumer's mock was lying, and the contract proves it.
  // ---------------------------------------------------------------------------------------
  const orders = new OrderStore();
  const server = createApp({ orders }).listen(0);
  afterAll(() => void server.close());

  it("provider: OrderAPI honours the WebShop contract", async () => {
    const { port } = server.address() as AddressInfo;

    await new Verifier({
      provider: "OrderAPI",
      providerBaseUrl: `http://localhost:${port}`,
      pactUrls: [path.join(PACT_DIR, "WebShop-OrderAPI.json")],
      stateHandlers: {
        "order 42 exists": async () => {
          orders.clear();
          orders.insert({ id: 42, status: "PAID", totalCents: 10450, currency: "EUR", createdAt: "2026-11-15T10:00:00Z" });
        },
      },
      logLevel: "warn",
    }).verifyProvider();
  }, 60_000);
});
