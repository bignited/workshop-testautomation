import express, { type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { search, type SearchQuery } from "../search/search";
import { nextQuote } from "../quote/next-quote";
import { LoginService } from "../auth/login-service";
import { OrderStore } from "../orders/order-store";
import { processPayment, PaymentError, type PayRequest } from "./payment";
import openapi from "./openapi.json" with { type: "json" };

const here = path.dirname(fileURLToPath(import.meta.url));

export type AppDeps = {
  orders?: OrderStore;
  logins?: LoginService;
  paymentUrl?: string;
};

export function createApp(deps: AppDeps = {}) {
  const orders = deps.orders ?? seededOrders();
  const logins = deps.logins ?? new LoginService();
  const app = express();
  app.use(express.json());

  // ---- OpenAPI spec (Lab 4: Schemathesis) --------------------------------------------
  app.get("/openapi.json", (_req, res) => res.json(openapi));

  // ---- Search (Lab 6: metamorphic testing) -------------------------------------------------
  app.get("/api/search", (req: Request, res: Response) => {
    const q = req.query;
    const query: SearchQuery = {
      term: String(q.term ?? ""),
      brand: q.brand ? String(q.brand) : undefined,
      sort: q.sort ? (String(q.sort) as SearchQuery["sort"]) : undefined,
      inStockOnly: q.inStockOnly === "true",
      page: q.page ? Number(q.page) : undefined,
      pageSize: q.pageSize ? Number(q.pageSize) : undefined,
    };
    res.json(search(query));
  });

  // ---- Quotes (differential testing: this is the NEW engine) -------------------------------
  const quoteHandler = (req: Request, res: Response) => res.json(nextQuote(req.body));
  app.post("/quote", quoteHandler);
  app.post("/api/quote", quoteHandler);

  // ---- Order API (Lab 9: contract testing, this is the PROVIDER) ------------------
  app.get("/orders/:id", (req: Request, res: Response) => {
    const order = orders.find(Number(req.params.id));
    if (!order) return void res.status(404).json({ error: "not found" });
    res.json(order);
  });

  // ---- Login (Lab 10: model-based testing) ------------------------------------------
  app.post("/api/test-users", (_req, res) => {
    const username = `user-${randomUUID().slice(0, 8)}`;
    const password = "Correct-Horse-42";
    logins.createUser(username, password);
    res.status(201).json({ username, password });
  });
  app.post("/api/login", (req, res) => res.json({ state: logins.login(req.body.username, req.body.password) }));
  app.post("/api/logout", (req, res) => res.json({ state: logins.logout(req.body.username) }));
  app.post("/api/admin/unlock", (req, res) => res.json({ state: logins.adminUnlock(req.body.username) }));
  app.get("/api/users/:username/state", (req, res) => res.json({ state: logins.state(req.params.username) }));

  // ---- Checkout (Lab 1: test doubles, Lab 5: pairwise, Lab 11: chaos) -----------------------------
  app.get("/:lang/cart", (req, res) => {
    if (!["nl", "fr", "en"].includes(req.params.lang)) return void res.status(404).send("Unknown language");
    res.sendFile(path.join(here, "public", "cart.html"));
  });
  app.post("/api/pay", async (req: Request, res: Response) => {
    try {
      const result = await processPayment(req.body as PayRequest, deps.paymentUrl);
      res.status(201).json(result);
    } catch (e) {
      if (e instanceof PaymentError) return void res.status(e.status).json({ error: e.message });
      throw e;
    }
  });

  app.use((err: Error, _req: Request, res: Response, _next: unknown) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

function seededOrders(): OrderStore {
  const store = new OrderStore();
  store.insert({ id: 42, status: "PAID", totalCents: 10450, currency: "EUR", createdAt: "2026-11-15T10:00:00Z" });
  store.insert({ id: 43, status: "NEW", totalCents: 1999, currency: "EUR", createdAt: "2026-11-15T11:00:00Z" });
  return store;
}
