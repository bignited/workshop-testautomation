import { it } from "vitest";
// import { PactV3, MatchersV3 } from "@pact-foundation/pact";
// import { OrderClient } from "../../src/clients/order-client";

/*
 * Lab 9. WebShop (consumer) calls the Order API (provider) through src/clients/order-client.ts.
 *
 * Step 3: write ONE consumer test with PactV3:
 *   - given("order 42 exists")
 *   - uponReceiving("a request for order 42")
 *   - withRequest({ method: "GET", path: "/orders/42" })
 *   - willRespondWith({ status: 200, body: { ...use MatchersV3 integer(), string(), decimal() } })
 *   - executeTest(async (mockServer) => { use the REAL OrderClient against mockServer.url })
 *
 * Only put fields in the body that OrderClient actually reads.
 * Run it with: npx vitest run contract     -> the contract appears in pacts/WebShop-OrderAPI.json
 *
 * Step 4: read the pact JSON together with the provider team (or: compare it with GET /orders/42
 *         on the running app). Would the real provider pass this contract?
 */
it.todo("OrderAPI returns an existing order");
