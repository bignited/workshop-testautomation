import express from "express";
import { legacyQuote } from "../quote/legacy-quote";

/** The legacy quote engine, still running in production. Used for differential testing. */
const port = Number(process.env.PORT ?? 3001);
const app = express();
app.use(express.json());
app.post("/quote", (req, res) => res.json(legacyQuote(req.body)));
app.listen(port, () => console.log(`Legacy quote engine on http://localhost:${port}`));
