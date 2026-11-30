# Beyond the Happy Path — lab repository

Exercise code for the *Beyond the Happy Path* test automation workshop.

This repository contains a small webshop (search, quotes, login, orders and a checkout page) **with bugs hidden in it**. The bugs are hard to find with ordinary example-based tests. Every technique in the workshop is followed straight away by a short lab (11 in total) that uses it to find some of them.

> Everything in `test/` is your starting point and **passes**. Your job is to write tests that turn it red.
> `solutions/` contains one possible answer per lab. Try not to look before the debrief.

---

## Setup (do this before the workshop)

You need **Node.js 20+**, **Docker** (for Lab 11) and **Python** or Docker for Schemathesis (Lab 4).

```bash
npm install
npx playwright install chromium
npm test                      # unit + property tests: should be green
npm run test:e2e              # API + browser tests: should be green
```

Optional tools:

| Tool         | Used in | Install                                                                      |
| ------------ | ------- | ---------------------------------------------------------------------------- |
| PICT         | Lab 5   | `brew install pict` (or use `npm run pairs`, a built-in fallback)            |
| Schemathesis | Lab 4   | `pip install schemathesis` or `docker pull schemathesis/schemathesis:stable` |

---

## What's in the box

```text
src/
  checkout/       checkout with injected dependencies (test doubles at unit level)
  pricing/        voting, discount rules, password policy             -> Lab 2 (mutation testing)
  parsing/        money formatting, CSV, dates                        -> Lab 3 (property-based testing)
  mapping/        customer <-> CRM DTO mapper                         -> Lab 3
  search/         product search                                      -> Lab 6 (metamorphic testing)
  quote/          legacy and new quote engine                         -> Lab 7 (differential testing)
  invoice/        legacy invoice renderer                             -> Lab 8 (approval testing)
  orders/, clients/  Order API (provider) and its client (consumer)  -> Lab 9 (contract testing)
  auth/           login with lockout                                  -> Lab 10 (model-based testing)
  app/            the HTTP app, cart page, payment, OpenAPI spec      -> Lab 1 (test doubles), Lab 4 (fuzzing),
                                                                         Lab 5 (pairwise), Lab 11 (chaos)
  legacy/         the legacy quote server (port 3001)
test/             starting point for every lab (green)
solutions/        worked answers (red where they find bugs)
tools/allpairs.mjs  fallback pairwise generator if you don't have PICT
```

Run the app yourself with `npm start` and open <http://localhost:3000/en/cart>.

---

## The labs

Each lab comes straight after the theory of its technique. They're short on purpose: 10 to 20 minutes, then a 5-minute debrief.

| Lab | Technique        | Time   | Where                             |
| --- | ---------------- | ------ | --------------------------------- |
| 1   | Test doubles     | 10 min | `test/e2e/payment-errors.spec.ts` |
| 2   | Mutation testing | 20 min | `test/unit/`                      |
| 3   | Property-based   | 20 min | `test/prop/`                      |
| 4   | API fuzzing      | 10 min | no code - Schemathesis            |
| 5   | Pairwise         | 15 min | `test/combinatorial/`             |
| 6   | Metamorphic      | 20 min | `test/metamorphic/`               |
| 7   | Differential     | 15 min | `test/differential/`              |
| 8   | Approval         | 15 min | `test/approval/`                  |
| 9   | Contract         | 20 min | `test/contract/`                  |
| 10  | Model-based      | 20 min | `test/model/`                     |
| 11  | Chaos            | 20 min | `test/chaos/` (needs Docker)      |

---

## Part I — Would my tests notice a bug?

### Lab 1 — Stub it (10 min)

**Goal:** use a test double to reach screens that are hard to get to for real.

`test/e2e/payment-errors.spec.ts` already has a **stub** for a declined card.

1. **Stub:** make the payment API unreachable with `route.abort()` instead of `route.fulfill()`. Decide first what the customer should see, then assert it.
2. **Spy:** count the calls to `/api/pay` inside the route handler. Double-click **Pay** (`page.locator("#pay").dblclick()`). How many payments did the page send? How many should it?
3. Run it:
   ```bash
   npx playwright test --project=ui payment-errors
   ```
4. **Bonus:** a slow API. Wait 5 seconds in the route handler before fulfilling. What does the customer see meanwhile?

**Bring back:** one test that fails for a reason a customer would notice.

### Lab 2 — Kill the mutants (20 min)

**Goal:** find out how good the existing tests in `test/unit/` really are.

1. **Baseline coverage**
   ```bash
   npx vitest run --coverage --coverage.include='src/pricing/**'
   ```
   Write down line and branch coverage.
2. **Baseline mutation score**. `stryker.config.json` already mutates `src/pricing/**`.
   ```bash
   npm run test:mutation
   open reports/mutation/mutation.html
   ```
   Write down the mutation score. Compare it with the coverage number.
3. **Triage three survivors**. For each one, ask in this order:
   - *Missing input?* No test uses a value where the mutant behaves differently.
   - *Missing assertion?* A test runs the line but doesn't check the result.
   - *Equivalent?* The mutant cannot change behaviour.
4. **Kill them**: one new test or one stronger assertion each. Re-run Stryker. It's incremental, so the second run is fast.
5. **Bonus:** mark an equivalent mutant with
   `// Stryker disable next-line <MutatorName>: <reason>`

**Bring back:** coverage % vs mutation score before, mutation score after, and your most surprising survivor.

---

## Part II — Which input should I try?

### Lab 3 — Let the machine find it (20 min)

**Goal:** write property-based tests with [fast-check](https://fast-check.dev) and let it find inputs you would never have tried.

Targets (pick one):

| Target                           | Property idea                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| `src/parsing/money.ts`           | round-trip: `parseEuro(formatEuro(x)) === x`                                             |
| `src/parsing/csv.ts`             | round-trip: `splitCsvLine(joinCsvLine(f))` equals `f`                                    |
| `src/mapping/customer-mapper.ts` | round-trip: `fromDto(toDto(c))` equals `c`                                               |
| `src/parsing/date.ts`            | never throws anything but `ValidationError`; accepted dates format back to the same text |
| `src/pricing/discount.ts`        | invariants: discount between 0 and the cap; buying more never lowers the discount        |

1. Look at `test/prop/example.prop.test.ts` for the syntax.
2. Build the arbitrary (generator) you need in `test/prop/arbitraries.ts`.
3. Write **one** `test.prop(...)` in a new `test/prop/<name>.prop.test.ts` and run it:
   ```bash
   npx vitest run prop
   ```
4. If it passes, make the generator nastier: negative numbers, empty strings, quotes, unicode, the full range of values. You can also let it try harder: `NUM_RUNS=1000 npx vitest run prop`.
5. When it fails: read the **shrunk counterexample**, replay it with the printed `seed` and `path`, and pin it as an ordinary example test.

**Bring back:** the smallest shrunk counterexample you found.

### Lab 4 — Fuzz the API (10 min)

**Goal:** let Schemathesis generate requests from the OpenAPI spec. No test code.

```bash
npm start   # in another terminal

schemathesis run http://localhost:3000/openapi.json --checks all --max-examples 100

# or with Docker (macOS/Windows):
docker run --rm schemathesis/schemathesis:stable run \
  http://host.docker.internal:3000/openapi.json --url http://host.docker.internal:3000 \
  --checks all --max-examples 100
```

1. Run it. How many requests were generated? How many **unique** failures?
2. For each failure: is the **code** wrong, or the **spec**?
3. Reproduce one failure with the `curl` command Schemathesis prints.

**Bring back:** one failure, and your verdict: code or spec?

### Lab 5 — Test all pairs (15 min)

**Goal:** cover every pair of checkout settings with a fraction of the UI runs.

1. Read `test/combinatorial/checkout.pict`: the parameters, values and constraints. How many combinations would "test everything" be?
2. Generate the rows: `npm run pict` (no PICT installed? `npm run pairs`). How many rows are in `checkout.tsv`?
3. In `test/combinatorial/checkout.pairwise.spec.ts`, turn the one happy-path test into **one test per row**. The rows are already parsed for you. Put the four values in the test name.
4. Run it:
   ```bash
   npx playwright test --project=ui pairwise
   ```
5. **Bonus:** remove a constraint and see what happens, or generate 3-way rows with `pict test/combinatorial/checkout.pict /o:3`.

**Bring back:** the name of the failing test, and which pair of settings it points at.

---

## Part III — What *is* the right answer?

### Lab 6 — Test without knowing the answer (20 min)

**Goal:** test the search API (`GET /api/search`) with metamorphic relations.

1. On paper, write **three** relations as *transformation → expected relation*:

   | Transformation     | Expected relation                  |
   | ------------------ | ---------------------------------- |
   | add a brand filter | follow-up results ⊆ source results |
   | ...                | ...                                |

2. Open `test/metamorphic/search.metamorphic.spec.ts`. One relation is implemented as an example. Add yours to the `relations` array. Helpers live in `test/metamorphic/relations.ts`: `sameSet`, `isSubset`, `isReversed`.
3. Run them:
   ```bash
   npx playwright test --project=api metamorphic
   ```
4. When a relation fails, look at **both** result lists in the error. Which one is wrong? Is it a bug or a missing requirement?

**Bring back:** your best relation.

### Lab 7 — Old vs new (15 min)

**Goal:** compare the legacy quote engine (port 3001) with the rewrite, using 25 recorded requests.

1. `test/differential/quote.differential.spec.ts` only compares status codes, so it's green. Uncomment the body comparison and run:
   ```bash
   npx playwright test --project=api differential
   ```
   Why is (almost) everything red?
2. Fill `IGNORED_KEYS` in `test/differential/normalise.ts` with what may **legitimately** differ, and nothing else. Run again. What is left?
3. Add one input nobody recorded: an empty quote `{ customerType: "Guest", lines: [] }`. Do both engines agree?

**Bring back:** every key you ignored, and who should approve it.

### Lab 8 — Approve the invoice (15 min)

**Goal:** put a golden master around the legacy invoice renderer (`src/invoice/render-invoice.ts`).

1. In `test/approval/invoice.approval.test.ts`, replace the `test.todo` with the test in the comments. Run it **twice**:
   ```bash
   npx vitest run approval
   ```
   The first run writes the approved file. Why does the second run fail?
2. Write `scrub()`: replace the timestamp, the UUID and the invoice number. Keep each replacement specific: never replace all numbers. Delete the approved file and run twice again.
3. Open `test/approval/approved/invoice-standard.txt` and **read** it. Would you approve this invoice?
4. Change a label in `render-invoice.ts`, run, read the diff, and revert.

**Bring back:** two green runs in a row, and a readable diff for a real change.

---

## Part IV — What happens between systems?

### Lab 9 — Contract it (20 min)

The web shop calls the Order API through `src/clients/order-client.ts`.

1. List the fields `OrderClient` actually reads.
2. Write one Pact consumer test in `test/contract/order-api.pact.test.ts` (the file explains the steps).
3. Run it: `npx vitest run contract`. The contract appears in `pacts/WebShop-OrderAPI.json`.
4. Compare the contract with what the real provider returns: `npm start`, then `curl localhost:3000/orders/42`. Would the provider pass? Bonus: write the provider verification with Pact's `Verifier`.

**Bring back:** would the real provider pass your contract, and why not?

### Lab 10 — Model it (20 min)

The login rules are in `src/auth/login-service.ts`. The state machine and one command are in `test/model/login.model.ts`.

1. Read the requirements at the top of `src/auth/login-service.ts`.
2. Look at the `WrongPassword` command: `check` = when is it allowed, `run` = do it and compare with the model.
3. Write `CorrectLogin`, `Logout` and `AdminUnlock` the same way.
4. Add them to `test/model/login.model.spec.ts` and run:
   ```bash
   npx playwright test --project=api model
   ```
   Tip: if nothing fails, raise `numRuns` and add `size: "max"` to `fc.commands(...)`.

**Bring back:** the shrunk sequence, and what it tells you.

### Lab 11 — Break it (20 min)

```text
app (port 3100) ---> Toxiproxy :21212 ---> WireMock (fake payment provider)
```

1. Start the infrastructure: `npm run chaos:up`
2. Run the starting point: `npm run test:chaos` (green).
3. In `test/chaos/payment.chaos.spec.ts`, inject a fault before paying: `await chaos.latency("payment", 4_000);` Run it again. What breaks?
4. Write the assertions the business would want: what should the user **see** while payment is slow? What must **never** happen to their money?
5. Other faults to try: `chaos.timeout("payment")`, `chaos.down("payment")`, `chaos.latency("payment", 8_000)`.
6. Afterwards: `npm run chaos:down`

**Bring back:** the scariest thing you found.

---

## Useful commands

| Command                 | What it does                                                 |
| ----------------------- | ------------------------------------------------------------ |
| `npm start`             | Run the webshop on <http://localhost:3000>                   |
| `npm test`              | Unit + property tests (Vitest)                               |
| `npm run test:coverage` | Same, with coverage report in `coverage/`                    |
| `npm run test:mutation` | Mutation testing with Stryker, report in `reports/mutation/` |
| `npm run test:e2e`      | API and browser tests (Playwright)                           |
| `npm run test:chaos`    | Chaos tests (needs `npm run chaos:up` first)                 |
| `npm run pict`          | Regenerate pairwise cases with PICT                          |
| `npm run pairs`         | Same, with the built-in fallback generator (no PICT needed)  |
| `npm run solutions`     | Run the worked solutions (Vitest part); expect red           |
| `npm run solutions:e2e` | Run the worked solutions (Playwright part); expect red       |
