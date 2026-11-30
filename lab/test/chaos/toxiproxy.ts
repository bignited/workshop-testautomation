// Tiny client for the Toxiproxy control API (http://localhost:8474) and the WireMock admin API.
const TOXIPROXY = "http://localhost:8474";
const WIREMOCK = "http://localhost:8081";

const post = async (url: string, body?: object) => {
  const res = await fetch(url, { method: "POST", body: body && JSON.stringify(body) });
  if (!res.ok) throw new Error(`${url} returned ${res.status}: ${await res.text()}`);
};

export const chaos = {
  /** Delay every response from the dependency by `ms` milliseconds. */
  latency: (proxy: string, ms: number) =>
    post(`${TOXIPROXY}/proxies/${proxy}/toxics`, { type: "latency", attributes: { latency: ms } }),

  /** The connection stays open but no data comes back, ever. */
  timeout: (proxy: string) =>
    post(`${TOXIPROXY}/proxies/${proxy}/toxics`, { type: "timeout", attributes: { timeout: 0 } }),

  /** Take the dependency down completely. */
  down: (proxy: string) => post(`${TOXIPROXY}/proxies/${proxy}`, { enabled: false }),

  /** Remove all toxics and re-enable all proxies. Call this after every test. */
  reset: () => post(`${TOXIPROXY}/reset`),
};

export const paymentStub = {
  /** How many POST /charges requests did the payment provider receive? */
  async chargeCount(): Promise<number> {
    const res = await fetch(`${WIREMOCK}/__admin/requests/count`, {
      method: "POST",
      body: JSON.stringify({ method: "POST", url: "/charges" }),
    });
    return (await res.json()).count;
  },
  /** Forget all recorded requests. */
  reset: () => fetch(`${WIREMOCK}/__admin/requests`, { method: "DELETE" }),
};
