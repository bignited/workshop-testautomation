---
title: "Beyond the **Happy Path**"
sub_title: Test techniques for web applications - through the UI and the API
author: Koen Van Belle
date: 2026-11-16
options:
  h1_slide_titles: true
  implicit_slide_ends: true
theme:
  path: ../theme-brand.yaml
  override:
    default:
      center_slides: true
---



# Welcome

Most automated web suites test the same thing: **one user, one click path, one expected result**.

<!-- pause -->

That's a fine start. But it only finds the bugs **we were already imagining**.

<!-- pause -->

Today: techniques that find the bugs **nobody imagined** - in the **UI** and in the **API**.

<!--
speaker_note: |
  Opening, about 3 min. Keep it light.
  Icebreaker - "Hands up if the last production bug you saw was in a screen or endpoint that had a test." Usually a few hands go up. The test existed, but it tested the click path someone thought of.
  Core message for the day - example-based tests are written by people, so they share our blind spots. Every technique today takes some of that choice away from us.
  Set the tone early. Nobody needs to remember every tool. The goal is to recognise a problem, name the technique, and know where to look it up.
-->



# Meet the webshop

All day we test **one** application. It's in the lab repository.

```text
   BROWSER                 WEBSHOP API                  OTHER SYSTEMS
   ───────                 ───────────                  ─────────────
   /en/cart  ───────────>  /api/search
   checkout page           /api/quote  ─── compare ───> legacy quote engine
                           /api/login
                           /orders/42  <── called by ── OrderClient
                           /api/pay    ───────────────> payment provider
```

<!-- pause -->

Its happy-path suite is **green**. It has **18 bugs** hidden in it.

<!--
speaker_note: |
  This is the anchor for the whole day. Every technique gets demonstrated on a part of this picture, so people never have to translate an abstract example back to their own work.
  Left is what a user sees (UI tests with Playwright). Middle is the API (API tests with Playwright's request fixture). Right is everything the webshop depends on or is depended upon by.
  The 18 bugs are real and documented in TRAINER.md. Don't reveal them. The labs are about finding them.
  Ask the room - "Does this look like your project?" For most web testers the answer is yes, give or take a message queue.
-->



# Four questions, four parts

| Part    | The question                          | Techniques                              | Where in the webshop        |
| ------- | ------------------------------------- | --------------------------------------- | --------------------------- |
| **I**   | Would my tests notice a bug?          | Test doubles · Mutation testing         | stubbed API · pricing rules |
| **II**  | Which input should I try?             | Property-based · API fuzzing · Pairwise | prices · OpenAPI · checkout |
| **III** | What *is* the right answer?           | Metamorphic · Differential · Approval   | search · quotes · invoice   |
| **IV**  | What happens between systems?         | Contract · Model-based · Chaos          | orders · login · payment    |

<!-- pause -->

Every technique: **first the theory, then straight away a short lab** on the webshop.

<!--
speaker_note: |
  This slide is the map and the agenda in one. Come back to it at each part divider.
  The rule for the day - no technique without hands-on practice, and no lab about something people heard an hour ago. Every explanation is followed immediately by its own lab of 10 to 20 minutes, then a 5-minute debrief.
  Timing for a full day. Intro 20 min. Part I about 70 min, Part II about 90, Part III about 90, Part IV about 105 (theory, labs and debriefs together). Wrap-up 20 min. Plus breaks and lunch.
  Running short on time? Lab 4 (fuzzing) and Lab 7 (differential) are the easiest to turn into a 5-minute live demo, because they need the least typing.
  The parts move outward. Part I looks at the tests we already have. Part II at the inputs. Part III at the expected outputs. Part IV at the space between systems.
  Put the four questions on a flip chart and keep it visible all day. For each technique, ask the room which question it answers.
-->



# The rhythm for every technique

<!-- incremental_lists: true -->

1. **Theory** - what it is, and how it works.
2. **When to use** - the problems it solves, and when it's *not* worth it.
3. **Example** - one short example on the webshop, in the UI or the API.
4. **Lab** - try it yourself, **right away** - then we look at the solution together.

<!-- incremental_lists: false -->

<!-- pause -->

> [!note]
> Installation and configuration are **not** on the slides. They're in `lab/README.md` and the **appendix deck**.

<!--
speaker_note: |
  Every technique follows these four steps, in this order, so people always know where they are.
  Tell people explicitly they don't need to photograph code today. Everything copy-paste ready is in the appendix and the lab repository.
  Stress "when to use". Every technique has a cost. Someone who proposes fuzzing without knowing it needs a test environment they're allowed to hammer loses credibility the moment a dev asks.
  Invite "we tried that and..." stories. Those are worth more than the slides.
-->



# Before we start

```bash
cd lab && npm install && npx playwright install chromium
npm test && npm run test:e2e        # everything should be green
npm start                           # the webshop on http://localhost:3000/en/cart
```

<!--
speaker_note: |
  Ask people to run this during the intro so nobody waits in the first lab.
  The reference stack is TypeScript with Vitest and Playwright, because most of our web and API automation already is.
  Outside npm, Lab 4 uses Schemathesis (pip or Docker) and Lab 11 uses Docker. Mention it now so people can start the docker pulls in the background.
-->



<!-- jump_to_middle -->

# Part I
### Would my tests notice a bug?

Test doubles · Mutation testing

<!--
speaker_note: |
  Transition. Before adding new techniques, check whether the tests we have actually work. Many suites are green theatre.
-->



# Test doubles

**"Anything that stands in for a real dependency during a test."**

| Double    | What it does                                    | In web testing                      |
| --------- | ----------------------------------------------- | ----------------------------------- |
| **Stub**  | Returns a canned answer                         | `page.route()` returns fixed JSON   |
| **Spy**   | A stub that also **records** the calls          | count the requests the page made    |
| **Mock**  | Fails the test if the expected call didn't happen | "payment API was called once"     |
| **Fake**  | A working, simplified version                   | WireMock payment provider, test DB  |

<!-- pause -->

Rule of thumb: **stubs feed the test, mocks judge the test.**

<!--
speaker_note: |
  "Mock" is what everyone says, but there are distinct kinds, and the right word tells a colleague what the test actually checks. The term comes from Gerard Meszaros, xUnit Test Patterns (2007), after the stunt double in a film.
  There's a fifth kind, the dummy - passed around but never used, just to fill a parameter. Not interesting for web testing, so it's not on the slide.
  Analogies that land. Stub = an answering machine with one message. Spy = the answering machine that also logs who called. Mock = a strict examiner with a checklist. Fake = a flight simulator.
  Why this matters for web testers specifically. Every UI test that intercepts network calls, and every API test that runs against WireMock, uses doubles. Knowing which one you're using tells you what the test can and cannot prove.
  Quick check for the room - "A WireMock container replacing the real payment provider, which double is that?" A fake, if it behaves realistically. A stub, if it only returns one canned answer.
-->



# Test doubles - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* the real situation is **rare** - errors, timeouts, empty states
* the dependency is **slow, costly or shared** - payment, mail, a partner API
* you need to check an **interaction** - "paid exactly once"

<!-- column: 1 -->

### Skip it when

* everything is stubbed - then you only prove the **stubs agree with each other**
* nobody checks the stub is still true - **mocks can lie**

<!-- reset_layout -->

<!-- pause -->

**Discussion:** In your UI suite, how many network calls are stubbed - and who checks they're still true?

<!--
speaker_note: |
  Left column is where doubles shine. Every one of those is something you can't or don't want to reproduce against the real system on demand.
  Mocks can lie - your stub says the API returns total, the real one now returns totalCents. Green suite, broken shop. That's a real bug in the lab (bug 13). Plant the seed now, pay it off with contract testing in Part IV.
  Over-mocking - when every call is stubbed, the test only proves the stubs agree with each other.
  Background for the curious - Martin Fowler's "Mocks Aren't Stubs" and the classicist vs mockist schools. Not needed for today.
  Discussion, 3 to 5 min. Typical answer - "lots, and nobody". Ask how stubs get updated when the API changes. Usually only when the test breaks in a way someone notices.
-->



# Test doubles - Example

**UI test with the API stubbed:** test the error screen without breaking a real payment.

```typescript
test("cart explains a declined card", async ({ page }) => {
  await page.route("**/api/pay", (route) =>                       // stub
    route.fulfill({ status: 402, json: { error: "card declined" } }));

  await openCart(page, "en");
  await payWith(page, "Card");

  await expect(page.getByRole("alert")).toHaveText("Payment failed: card declined");
});
```

<!-- pause -->

The stub makes a **rare situation** reproducible in a second. No test card numbers, no sandbox, no flakiness.

<!--
speaker_note: |
  This is the most common use of doubles in web testing, and it's great for screens that are hard to reach for real - errors, empty states, slow responses, odd data.
  Point out what the test does NOT prove. It proves the page handles a 402 correctly. It does not prove the real API ever returns a 402 in that shape. That gap is the "mocks can lie" point from the previous slide.
  Spy variant in Playwright - page.on("request", r => calls.push(r.url())) records every request, and you assert on the list afterwards.
  The deeper "design for doubles" material (constructor injection, in-memory repositories, Vitest examples) is in the appendix for the developers in the room.
-->



# Lab 1 - Stub it

**10 min · `test/e2e/payment-errors.spec.ts`** - the declined-card stub is already there.

<!-- incremental_lists: true -->

1. **Stub:** the payment API can't be reached - `route.abort()`. What should the customer **see**? Assert it.
2. **Spy:** count the calls to `/api/pay`. Double-click **Pay**. How many payments went out?

<!-- incremental_lists: false -->

```typescript
let calls = 0;
await page.route("**/api/pay", (route) => { calls++; return route.fulfill({ json: { ok: true } }); });
```

```bash
npx playwright test --project=ui payment-errors
```

<!-- pause -->

> [!note]
> **Done when:** you have one test that fails for a reason a customer would notice.

<!--
speaker_note: |
  Timebox 10 min, debrief 5 min. The first lab is deliberately small - it gets everyone's setup tested and the first red test on the board quickly.
  Both exercises find real bugs (17 and 18 in TRAINER.md). With route.abort() the fetch throws, the page never catches it and says "Processing your payment..." forever. With the spy, the Pay button is never disabled, so a double click sends two payments.
  Insist on writing the expected behaviour first. "What should the customer see when the network is down?" is a requirement question, and nobody wrote it down.
  Point out the spy is just a stub with a counter. Make the link to the table - stubs feed the test, a spy lets you judge the interaction afterwards.
  Fast finishers - the slow-API bonus in the file. Wait 5 seconds in the route handler and check what the customer sees meanwhile.
  Debrief. Ask "which of these two would you ever have reproduced against a real payment provider?" Neither - that's what the double bought you.
-->



# Lab 1 - Solution

```typescript
test("cart explains an unreachable payment API", async ({ page }) => {
  await page.route("**/api/pay", (r) => r.abort("connectionrefused"));                           // stub
  await openCart(page, "en");
  await payWith(page, "Card");
  await expect(page.getByRole("alert")).toContainText("Payment failed");
});

test("a double click on Pay sends one payment", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/pay", (r) => { calls++; return r.fulfill({ json: { ok: true } }); });   // spy
  await openCart(page, "en");
  await page.locator("#pay").dblclick();
  await expect(page.getByTestId("order-confirmed")).toBeVisible();
  expect(calls).toBe(1);
});
```

<!-- pause -->

```text
✘  unreachable payment API    no alert - "Processing your payment..." forever
✘  double click on Pay        Expected: 1   Received: 2
```

<!--
speaker_note: |
  Full file - lab/solutions/e2e/payment-errors.spec.ts. Run it with npm run solutions:e2e -- payment-errors.
  Both are real bugs (17 and 18 in TRAINER.md). The page never catches a failed fetch, and the Pay button is never disabled while a payment is in flight.
  The wait for order-confirmed in the spy test matters. Without it, the assertion can run before the second request reaches the route handler.
  Debrief question - which of these would you ever have reproduced against a real payment provider? Neither. That's what the double bought you.
-->



# Coverage: executed is not checked

```typescript
test("discount", () => {
  checkout({ isMember: true, total: 150 });
  // no assertion at all
});
```

<!-- pause -->

**100% line coverage. Zero bugs detectable.**

<!-- pause -->

Coverage tells you what is **definitely not tested**. It can't tell you what **is** tested.

<!--
speaker_note: |
  This assertion-free test is real. It shows up wherever there's a hard coverage gate.
  The useful way to read coverage is from the red side. Uncovered code is definitely untested. Covered code is only "maybe tested".
  Turn on branch coverage, not just line coverage. The coverage ladder (statement, branch, condition, MC/DC, path) and a Vitest config with a ratchet gate are in the appendix.
  Goodhart's Law callback if people know it - when a measure becomes a target, it stops being a good measure.
  Bridge - "So if coverage can't tell us whether tests check anything, what can?"
-->



# Mutation testing

**"Deliberately put small bugs in the code, and check whether your tests notice."**

<!-- pause -->

<!-- incremental_lists: true -->

1. A tool changes one tiny thing - `>=` becomes `>`, `+` becomes `-`.
2. It runs your tests against that **mutant**.
3. A test fails? The mutant is **killed**. Good.
4. Everything green? The mutant **survived**. Your tests have a gap.

<!-- incremental_lists: false -->

<!-- pause -->

**In the webshop:** the pricing tests have **92%** line coverage - but a mutation score of only **56%**.

<!--
speaker_note: |
  Analogy - a fire drill for your test suite. Start a small, controlled fire and check whether the alarms go off. For testers, it's automated bug seeding.
  Make sure everyone gets the inversion. A failing test is good news here, a green run is bad news. People get confused by this in the lab.
  The numbers are from the lab (TRAINER.md) - 92% line coverage, 56% mutation score on src/pricing. That gap is the lesson of Part I.
  Why should web testers care about a unit-level technique? The pricing rules behind /api/quote and checkout are tested at unit level. If those tests are weak, your API and UI suites are the only safety net, and they're slow and coarse. Mutation testing tells you where.
  History, if asked - proposed by Richard Lipton in 1971, practical only since cheap CPU. Google runs it on changed code in code review. Today we use Stryker.
-->



# Mutation testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* coverage looks great, but **bugs still get through**
* the code is **business-critical** - prices, discounts, permissions
* you just changed a module - run it on the **files you touched**

<!-- column: 1 -->

### Skip it when

* the suite is **slow** - hundreds of mutants × a 2-hour UI suite
* you're chasing **100%** - some mutants can't be killed
* nobody will ever **change** that code again

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Which module are you most *scared* to run this on? Start there.

<!--
speaker_note: |
  Unit level only. Mutation testing runs your suite once per mutant, so it only works with fast tests. Your API and UI suites benefit indirectly - they're the safety net when the unit tests are weak.
  Equivalent mutants - a change that can't alter behaviour. Triage them, don't chase 100%.
  The Stryker config and a "only the files I changed" command are in the appendix.
  Practical advice for a first run. Scope it to one folder, let it run during lunch, and look at the surviving mutants, not the score.
  Typical first result - a suite with 80% line coverage often lands between 40 and 60% mutation score.
  Discussion. The "scared" module is usually the oldest or most business-critical one. That's where weak tests hurt most.
-->



# Mutation testing - Example

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Original

```typescript
function canVote(age: number) {
  return age >= 18;
}

test("adult", () =>
  expect(canVote(30)).toBe(true));
test("child", () =>
  expect(canVote(10)).toBe(false));
```

<!-- column: 1 -->

### Mutant

```typescript
function canVote(age: number) {
  return age > 18;    // mutated
}

// adult  -> still passes
// child  -> still passes
// SURVIVED
```

<!-- reset_layout -->

<!-- pause -->

Nobody tested **age 18**. Mutation testing found the missing **boundary value**.

<!--
speaker_note: |
  Let the room find the problem before the last line. Ask "what test would kill this mutant?" The answer is canVote(18) should be true. Bonus for canVote(17).
  Message for testers - boundary value analysis, which every ISTQB-trained tester knows, is exactly what mutation testing enforces.
  For every survivor, ask three questions in this order. Missing input? Missing assertion? Equivalent mutant (a change that can't alter behaviour)? That's the core skill of the lab - the lab slide's speaker notes have one real survivor of each kind.
-->



# Lab 2 - Kill the mutants

**20 min · `test/unit/`** - the pricing rules in `src/pricing`

<!-- incremental_lists: true -->

1. Measure **coverage** and **mutation score**. Write both down.
2. In the report, pick three **red** survivors. For each, ask in this order:
   **missing input?** → **missing assertion?** → **equivalent?**
3. Kill each one with one new test or one stronger assertion. Re-run.

<!-- incremental_lists: false -->

```bash
npx vitest run --coverage --coverage.include='src/pricing/**'
npm run test:mutation && open reports/mutation/mutation.html
```

<!-- pause -->

> [!note]
> **Done when:** three survivors are **killed** and you can say *why* each one survived.

<!--
speaker_note: |
  Timebox 20 min, debrief 5 min. Leave this slide up while people work.
  The three triage questions are the whole skill. Walk through one of each with the room before they start, using real survivors in discount.ts.
  Missing input - qty >= 10 becomes qty > 10 and survives, because no test buys exactly 10 items. Fix with discountPercent("Guest", 10) toBe 5 and ("Guest", 9) toBe 0. Test both sides of the boundary.
  Missing assertion - pct += PROMOS[promo] becomes pct -= ... and survives, because the promo test has no expect at all. And += 10 becomes += 5 for Business, because toBeGreaterThan(0) is happy with any discount. Fix with an exact toBe(10).
  Equivalent - qty <= 0 becomes qty < 0 in lineTotal. With 0 items the total is 0 anyway, so no test can kill it. Mark it with a Stryker disable comment and a reason.
  Why this order? Missing input and missing assertion are by far the most common. People like to call hard mutants "equivalent" to make them go away.
  The fix is always a better test, never a change to the code.
  Expected numbers from TRAINER.md - starter tests 92% coverage, 56% mutation score (28 survivors). The solution gets 99%, with the one equivalent mutant left.
  The mutation run takes about a minute the first time, then it's incremental. If numbers look stuck, delete reports/stryker-incremental.json. Stryker needs a green suite to start.
  In the HTML report, red is survived, green is killed, orange is NoCoverage - the easy ones, no test runs that line at all.
  Walk around and look for people who "kill" a mutant by asserting on implementation details. Steer them to asserting on behaviour.
  Fast finishers - mark the equivalent mutant with a Stryker disable comment, then try the password policy file.
  Debrief. Put coverage and mutation score side by side on the flip chart. The gap is the lesson.
-->



# Lab 2 - Solution

```typescript
it.each([[9, 0], [10, 5], [99, 5], [100, 15]])(          // missing input: the boundaries
  "guest buying %i items: %i%%", (qty, expected) => {
    expect(discountPercent("Guest", qty)).toBe(expected);
  });

it("adds a known promo code on top", () => {               // missing assertion
  expect(discountPercent("Member", 1, "SUMMER10")).toBe(15);
});

expect(discountPercent("Business", 1)).toBe(10);           // was: toBeGreaterThan(0)
```

<!-- pause -->

```text
              line coverage   mutation score
starter            92%             56%      28 survivors
solution          100%             99%       1 survivor - the equivalent qty <= 0
```

<!--
speaker_note: |
  Full files - lab/solutions/unit/. Show the score live with SOLUTIONS=1 npm run test:mutation (delete reports/stryker-incremental.json first, because incremental mode caches results).
  One fix per triage question. The boundaries test both sides - 9 and 10, 99 and 100. The promo test finally has an expect. The Business test asserts the exact 10 instead of "more than zero".
  The one survivor left is qty <= 0 vs qty < 0 in lineTotal. With 0 items the total is 0 either way, so no test can kill it. Mark it with a Stryker disable comment and a reason.
  The headline for the debrief - coverage went up 8 points, the mutation score 43 points. Coverage said "fine" the whole time.
-->



<!-- jump_to_middle -->

# Break



<!-- jump_to_middle -->

# Part II
### Which input should I try?

Property-based testing · API fuzzing · Pairwise testing

<!--
speaker_note: |
  Transition. Back to the map. Part I asked how strong our tests are. Now the input question. Instead of us choosing inputs, we let the computer choose many more - and stranger ones - than we ever would.
-->



# Property-based testing

**"Describe what must always be true, and let the computer try to prove you wrong."**

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Example-based

```text
price 1000   -> "€ 10,00"
price 0      -> "€ 0,00"
price 123456 -> "€ 1.234,56"
```

You pick **3 inputs**, you know **3 answers**.

<!-- column: 1 -->

### Property-based

```text
for ANY price p:
  parse(format(p)) == p
```

The machine picks **hundreds** of inputs. You describe a **rule**.

<!-- reset_layout -->

<!--
speaker_note: |
  The shift is from "for this input I expect that output" to "for every input, this rule holds".
  The right side never says what any specific price looks like. It only says formatting and parsing must undo each other. That's why it scales.
  Ask - "Which prices did the left column forget?" Someone will say negative ones, for refunds. Hold that thought, it comes back in the example.
  Don't throw away example tests. Examples document intent. Generated tests explore. Use both.
  Popularised by QuickCheck for Haskell (2000). Today we use fast-check.
-->



# Property-based testing - How it works

```text
1. GENERATE   7, -3, 0, 2147483647, -812, ...       100 inputs, edge cases first
2. CHECK      run the property on each one          until one fails
3. SHRINK     -812 fails -> try -406, ..., -2, -1   keep the smallest that still fails
```

<!-- pause -->

Three properties that work almost everywhere:

<!-- incremental_lists: true -->

* **Round-trip** - `parse(format(x)) == x`, `GET` after `POST` returns what you sent.
* **Invariant** - the cart total always equals the sum of its lines.
* **Never crashes** - any input gives a clear error, never a `500`.

<!-- incremental_lists: false -->

<!--
speaker_note: |
  This is the slide that makes the rest of Part II click. Take the time.
  Generate - fast-check doesn't pick values uniformly. It deliberately favours edge cases - 0, -1, the min and max, empty strings and arrays. That's why it finds bugs in a hundred runs, not a million.
  Check - the property is just a test body that runs once per generated value. The first failure stops the run.
  Shrink - the first failing value is usually big and ugly. fast-check tries smaller variants and keeps any that still fail. -812 becomes -1. A 40-item array becomes a 1-item array. That turns a random failure into a readable bug report.
  Round-trip in web terms - save a customer via the API, GET it back, it should be identical. Also export then import.
  Invariant - a cart total, a bank balance after a transfer, the number of items after a sort.
  Never crashes - the weakest property, and still surprisingly effective on API input validation.
  More property patterns (idempotence, test oracle, hard-to-compute-easy-to-verify) are in the appendix.
-->



# Property-based testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* something has a **round-trip** - format/parse, export/import, save/load
* a rule holds for **every** input - totals, sorting, limits
* input **validation** must never give a `500`

<!-- column: 1 -->

### Skip it when

* the property would **re-implement** the code
* valid input is **hard to generate** - an IBAN, a VAT number - and you have no generator yet
* each run is slow - a full **UI** flow

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Name one thing in your app with a round-trip.

<!--
speaker_note: |
  On re-implementing. If your property for VAT is "result equals price times 0.21", you copied the implementation, bugs included. Prefer "VAT is never negative" or "VAT on the total equals the sum of the VAT per line, within a cent".
  Random strings are almost never a valid IBAN. Build generators for your domain once and reuse them - examples in the appendix.
  Writing good properties is a skill. Your first ones will be weak, and that's fine.
  Flakiness worry. Failures are reproducible from the printed seed, and they're real bugs, not flakiness.
  Discussion. Every web app has a DTO mapper or a form that saves and reloads. That's the easy first target.
-->



# Property-based testing - Example

**The webshop formats prices on the invoice. Does every price survive the round-trip?**

```typescript
import { test, fc } from "@fast-check/vitest";

test.prop([fc.integer({ min: -1_000_000, max: 1_000_000 })])(
  "a price survives format → parse",
  (cents) => {
    expect(parseEuro(formatEuro(cents))).toBe(cents);
  });
```

<!-- pause -->

```text
Property failed
Counterexample: [-1]                       <- shrunk to the smallest failing input
Error: Not a euro amount: € -1,-1
```

**Refunds** print as `€ -1,-1` and can't be read back. Nobody wrote that example test.

<!--
speaker_note: |
  This is bug 2 in the lab. Every negative amount breaks, and fast-check shrinks the random large negative number it found first to -1.
  Read the property aloud as a business rule - "whatever the amount, the invoice text can be read back to the same amount". A PO can read that.
  Notice the generator. The original example tests only used positive numbers. Widening the generator is half the skill.
  When a property fails, fast-check prints a seed so you can replay the exact run, and you should pin the shrunk case as a normal example test. That workflow and a set of domain generators (customers, orders) are in the appendix.
-->



# Lab 3 - Let the machine find it

**20 min · `test/prop/`** - targets and property ideas are in the README

<!-- incremental_lists: true -->

1. Pick a target: prices, CSV export, the customer mapper, dates or discounts.
2. Write **one** property in `test/prop/<name>.prop.test.ts`.
3. Green? Make the generator **nastier** - `fc.integer({ min: 0 })` → `fc.integer()`.
4. Red? Read the **shrunk** counterexample, and pin it as an example test.

<!-- incremental_lists: false -->

```bash
npx vitest run prop
```

<!-- pause -->

> [!note]
> Bring back: the smallest counterexample you found.

<!--
speaker_note: |
  Timebox 20 min, debrief 5 min. Leave this slide up while people work.
  The pattern to copy is in test/prop/example.prop.test.ts - it uses the built-in sort, so it doesn't give away any lab answer.
  The polite generator is the most common reason a property finds nothing. The starter centsArb in arbitraries.ts has min 0, so refunds never get tried. Widening it is exactly how bug 2 is found. Other nasty ones - fc.string({ unit: "grapheme" }) for emoji and accents, and every country your system claims to support instead of just BE and NL.
  Customer mapper people need to build customerArb first with fc.record. Point them at the Customer type and the building blocks at the top of arbitraries.ts.
  When a property fails, fast-check prints a seed and a path. Passing both to test.prop replays exactly that run. After fixing, pin the shrunk value as an ordinary it(...) test and remove the seed.
  Typical shrunk counterexamples from TRAINER.md - money [-1], CSV [["\"", ""]], customer name " " or country "LU", date "0000-01-01". The discount one ("toString" as promo code) was found by fast-check while building the lab, not planted, and shows up in about 1 of 3 runs - run it with NUM_RUNS=1000 to see it reliably.
  Common struggle - "I can't think of a property". Point at the table in the README, round-trip is the easy start.
  Fast finishers - the date target, or a second property on the same target.
  Debrief. Collect counterexamples on the flip chart. Empty strings, zero, negatives and odd characters dominate. Machines try the boring edge cases we skip.
-->



# Lab 3 - Solution

```typescript
// the starter centsArb had min: 0 - so a refund was never tried
test.prop([fc.integer({ min: -10_000_000, max: 10_000_000 })])(
  "any amount, including refunds, survives format → parse",
  (cents) => expect(parseEuro(formatEuro(cents))).toBe(cents));
```

<!-- pause -->

| Target       | Shrunk counterexample        | The bug                              |
| ------------ | ---------------------------- | ------------------------------------ |
| money        | `[-1]`                       | refunds print as `€ -1,-1`           |
| CSV          | `[["\"", ""]]`               | quotes are never escaped             |
| customer     | `name: " "` · `country: "LU"`| name trimmed · LU missing            |
| date         | `["0000-01-01"]`             | years 0000-0099 shift to 19xx        |
| discount     | promo `"toString"`           | discount becomes `NaN`               |

<!--
speaker_note: |
  Full files - lab/solutions/prop/. Run them with npm run solutions -- prop.
  The money property is the one from the Example slide. The only change from the starter is the generator - which is the whole lesson. Most first properties are fine, most first generators are too polite.
  The discount one was not planted - fast-check found it while the lab was being built. "toString" hits an inherited property of the PROMOS object. It shows up in about 1 of 3 runs, so use NUM_RUNS=1000 to show it reliably.
  Also point out the properties that pass - positive money amounts, the line-total invariant, "dates only throw ValidationError". A passing property is information too.
-->



# API fuzzing

**"Throw huge amounts of unexpected input at your API and watch what breaks."**

<!-- pause -->

* You already have the input description: your **OpenAPI spec**.
* A tool like **Schemathesis** reads it and generates hundreds of valid, nasty and broken requests.
* It reports **500s**, responses that **don't match the spec**, and bad input that was **accepted**.

```text
openapi.json ──> Schemathesis ──> hundreds of requests ──> webshop API
                                                                │
                      500?  matches the spec?  junk accepted?  <┘
```

<!-- pause -->

**Key words:** fuzzer · seed · corpus · *"no code needed"*

<!--
speaker_note: |
  Fuzzing was coined by Barton Miller in 1988. Line noise during a thunderstorm garbled his commands and crashed Unix tools, so he turned it into a class project - a third of the utilities crashed on random input. Google's OSS-Fuzz has since found tens of thousands of bugs.
  For web testers, spec-based API fuzzing is by far the easiest entry point. No harness, no code, just a URL. It's the property-based testing idea, applied to a whole API at once, with "never crashes" and "matches the spec" as the properties.
  Fuzzing at code level (in-process fuzzing with fast-check) is in the appendix. It matters for parsers and file imports, less for most web teams.
  RESTler (Microsoft) is the stateful alternative, it learns that POST /orders returns an id that GET /orders/{id} needs.
-->



# API fuzzing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* the API has an **OpenAPI** or GraphQL schema
* it's **public** or partner-facing - strangers send strange input
* the API has **no tests** yet - this needs zero code

<!-- column: 1 -->

### Skip it when

* the only environment is **production** or a shared demo
* there's no spec, or it's **outdated** - fix that first
* you need to check **results** - "doesn't crash" is not "right price"

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Which of your APIs has an OpenAPI spec - and when was it last checked against reality?

<!--
speaker_note: |
  Never against production or a shared demo environment - it creates a lot of data. Get permission before fuzzing any shared environment. Hammering a staging API during someone's demo is a quick way to lose goodwill.
  The spec is the weak point and the strength. If the spec says every field is optional and every response is "200 object", the tool can't check much. No spec, or an outdated one? That's your first finding. Tightening the spec is itself a quality improvement.
  "Doesn't crash" is a weak check. It finds robustness bugs, not wrong prices.
  Discussion. Usual answer - "we have a Swagger page, nobody knows if it's right". Schemathesis answers that question in five minutes.
-->



# API fuzzing - Example

```bash
npm start                                              # the webshop on :3000
schemathesis run http://localhost:3000/openapi.json --checks all
```

<!-- pause -->

```text
GET  /api/search   Response violates schema    pageSize=0  ->  "totalPages": null
POST /api/quote    Server error                { "lines": [] }  ->  500
POST /api/quote    Undocumented status code    500 is not in the spec

93 generated requests · 4 unique failures · 0 lines of test code
```

<!-- pause -->

Each failure comes with a **`curl` command** to reproduce it.

<!--
speaker_note: |
  These are the verified results from TRAINER.md (Schemathesis 4.x) - bugs 9 and 10 in the lab.
  Triage order. 500s first, they're always real bugs. Then schema violations. Then "accepted invalid input", which are often validation gaps and potential security issues.
  Many first-run findings will be "the spec is wrong" rather than "the code is wrong". Both are worth fixing, because consumers generate clients from the spec.
  It also works on GraphQL schemas.
-->



# Lab 4 - Fuzz the API

**10 min · no test code** - the OpenAPI spec is the test.

```bash
npm start                                                    # terminal 1
schemathesis run http://localhost:3000/openapi.json --checks all --max-examples 100

# no Python? Docker works too - the full command is in lab/README.md
```

<!-- incremental_lists: true -->

1. Run it. How many requests did it generate? How many **unique** failures?
2. For each failure decide: is the **code** wrong, or the **spec**?
3. Reproduce one with the `curl` command it prints.

<!-- incremental_lists: false -->

<!-- pause -->

> [!note]
> Bring back: one failure, and your verdict - code or spec?

<!--
speaker_note: |
  Timebox 10 min, debrief 5 min. Short on purpose - the point is that it needs zero code, so most of the time goes to reading results.
  Expected results (Schemathesis 4.x, TRAINER.md) - about 93 requests, 4 unique failures. GET /api/search violates the schema with pageSize=0 (totalPages null) and with a huge pageSize. POST /api/quote gives a 500 and an undocumented status code on an empty lines array. Bugs 9 and 10.
  The verdict question is the real exercise. pageSize=0 - should the API reject it with a 400 (code is wrong) or should the spec say minimum 1 (spec is wrong)? Usually both.
  Docker on macOS - use host.docker.internal for the schema URL and --url, because the spec's servers entry says localhost. The exact command is in the README.
  Nobody has Schemathesis or Docker working? Pair them up, or run it once on the projector. Don't spend the 10 minutes on installs.
  Debrief. Point out that the empty-quote 500 comes back in Lab 7 - two very different techniques, one bug.
-->



# Lab 4 - Solution

**93 generated requests · 4 unique failures · 0 lines of test code**

| Failure                                   | Code or spec?                                      |
| ----------------------------------------- | -------------------------------------------------- |
| `pageSize=0` → `"totalPages": null`       | **Both** - reject it with a 400, add `minimum: 1`  |
| huge `pageSize` → response breaks schema  | **Both** - cap it in code, document the maximum    |
| `{ "lines": [] }` → `500`                 | **Code** - a `reduce` without a starting value      |
| `500` is not in the spec                  | Goes away when the code is fixed                   |

<!-- pause -->

```bash
curl -X POST localhost:3000/api/quote -H 'Content-Type: application/json' \
     -d '{"customerType":"Guest","lines":[]}'
```

<!--
speaker_note: |
  Bugs 9 and 10 in TRAINER.md. Numbers verified with Schemathesis 4.x - other versions can report slightly different counts.
  The verdict column is the real answer. Most pageSize findings are "both" - the code accepts nonsense, and the spec never said it was nonsense.
  The undocumented 500 is a symptom, not a separate bug. Fix the crash and it disappears. Triage like this keeps a first fuzzing report from looking like 40 problems.
  Reminder - the empty quote comes back in Lab 7, found by a completely different technique.
-->



# Pairwise testing

**"Most bugs need just two settings to meet - so test all pairs, not all combinations."**

<!-- pause -->

The webshop checkout:

```text
Language:  NL, FR, EN                         (3)
Customer:  Guest, Registered, Business        (3)
Payment:   Card, Bancontact, PayPal, Invoice  (4)
Delivery:  Home, PickupPoint, Store           (3)
```

<!-- pause -->

* **All combinations:** 3 × 3 × 4 × 3 = **108** UI runs
* **All pairs:** **12** UI runs - every value meets every other value at least once

<!--
speaker_note: |
  Also called combinatorial or all-pairs testing. Most familiar to testers with an ISTQB background. The automation angle is that a tool generates the table for you.
  NIST research (Kuhn et al.) on real failure reports found most failures needed one or two parameters to trigger, and almost none needed more than six.
  Why 12? The two biggest parameters are Payment (4) and one of the 3-value ones, so 4 × 3 = 12 pairs, and each test can cover only one of those. A good tool lands on that minimum.
  Constraints like "guests can't pay by invoice" go in the model too. With the two constraints in the lab model the full set is smaller than 108, but pairwise still lands at 12.
  For UI tests this matters a lot. 108 checkout runs through a browser take ages. 12 is a coffee.
-->



# Pairwise testing - How it works

Three settings, two values each. **8** combinations - but **4** rows cover every pair:

```text
     Language  Payment  Delivery        pairs this row covers
 1   NL        Card     Home            NL+Card    NL+Home    Card+Home
 2   NL        Invoice  Store           NL+Invoice NL+Store   Invoice+Store
 3   FR        Card     Store           FR+Card    FR+Store   Card+Store
 4   FR        Invoice  Home            FR+Invoice FR+Home    Invoice+Home
```

Each row tests **three** pairs at once. That's where the savings come from.

<!-- pause -->

You write the **model** - including what's impossible. A tool like **PICT** finds the rows.

<!--
speaker_note: |
  Let the room check it. Pick any two columns and any two values - e.g. FR and Home - and find the row. Every pair appears exactly once here.
  The savings grow fast with more parameters. With 4 parameters, each row covers 6 pairs. With 10 parameters, 45 pairs per row. That's why 108 combinations shrink to 12, and thousands shrink to a few dozen.
  Constraints are the part people forget - for example IF [Customer] = "Guest" THEN [Payment] <> "Invoice". Without them the tool happily generates "guest pays by invoice", the test fails for a boring reason, and people stop trusting the suite. The lab model has two constraints, guests can't use invoice and store pickup can't use PayPal.
  Covering array is the formal name for the generated table, if someone wants to look it up.
-->



# Pairwise testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* many **independent settings** - checkout, forms, config, feature flags
* every run is **expensive** - a browser, a device, a long flow
* you need a **defensible** subset, not "we picked a few"

<!-- column: 1 -->

### Skip it when

* **three** settings must meet - use 3-way on the risky core
* the values aren't chosen yet - **equivalence classes** first
* it's about **browsers** - use Playwright projects instead

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Where are you running a full matrix today - or quietly testing only Chrome?

<!--
speaker_note: |
  Pairwise only guarantees pairs. A strategy that works - pairwise on everything, 3-way (pict /o:3) on the risky core like payment × country × currency.
  Equivalence classes. "Age" isn't a parameter with 120 values. It's minor, adult, senior, plus boundaries. Pairwise assumes you did that step - choosing parameters and values is classic test design, and it's the hard part.
  Browsers and devices are better handled by Playwright projects than by the same model.
  Discussion. The honest answer in many teams is "only Chrome and hope". Pairwise is a cheap, defensible way to widen coverage without multiplying the run time.
-->



# Pairwise testing - Example

PICT writes the 12 rows to `checkout.tsv`. One ordinary test runs **once per row**:

```typescript
for (const c of readTsv("checkout.tsv")) {
  test(`checkout ${c.Language} ${c.Customer} ${c.Payment} ${c.Delivery}`, async ({ page }) => {
    await openCart(page, c.Language);
    await loginAs(page, c.Customer);
    await chooseDelivery(page, c.Delivery);
    await payWith(page, c.Payment);
    await expectOrderConfirmed(page);
  });
}
```

<!-- pause -->

```text
✘  checkout EN Registered Invoice PickupPoint      -> 500
```

The test name **is** the bug report: *Invoice + PickupPoint* breaks.

<!--
speaker_note: |
  Point out that the test body is one ordinary happy-path test. The combinatorial part is only in the data. A team with an existing checkout test can add this in an hour.
  This is bug 14 in the lab, a two-way interaction. No single value is wrong on its own.
  Commit the generated .tsv. The test cases become reviewable like any other code change.
  No PICT installed? The lab has npm run pairs as a fallback generator.
  For API-level tests use the same loop with Playwright's request fixture, which is much faster than the UI.
-->



# Lab 5 - Test all pairs

**15 min · `test/combinatorial/`**

<!-- incremental_lists: true -->

1. Read `checkout.pict`. How many combinations would "test everything" be?
2. Generate the rows: `npm run pict` *(no PICT? `npm run pairs`)*. How many now?
3. In `checkout.pairwise.spec.ts`, turn the one happy-path test into **one test per row**.

<!-- incremental_lists: false -->

```bash
npx playwright test --project=ui pairwise
```

<!-- pause -->

> [!note]
> **Done when:** a red test's **name** tells you which pair of settings breaks the checkout.

<!--
speaker_note: |
  Timebox 15 min, debrief 5 min.
  The TSV parsing is already done in the starter file - the lab is about the model and the loop, not about parsing.
  Expected - 12 rows instead of 108 combinations (fewer with the two constraints, but pairwise still lands at 12). Exactly one row fails, the one with Invoice + PickupPoint (bug 14). With the real PICT the row order can differ, so the failing row's other values can differ too. Every Invoice + PickupPoint row fails.
  Common mistake - forgetting c.Language.toLowerCase(), which opens a 404 page and every test fails for a boring reason. Same lesson as the constraints - a suite that fails for boring reasons loses trust.
  Fast finishers - remove a constraint and see the impossible combinations fail, or try 3-way with pict checkout.pict /o:3 and count the rows.
  Debrief. Ask how long 108 checkout runs through a browser would take on their machine, versus 12.
-->



# Lab 5 - Solution

**108** combinations (3 × 3 × 4 × 3) → **12** rows in `checkout.tsv`. One test per row:

```typescript
for (const c of cases) {
  test(`checkout ${c.Language} ${c.Customer} ${c.Payment} ${c.Delivery}`, async ({ page }) => {
    await openCart(page, c.Language.toLowerCase() as "nl" | "fr" | "en");
    await loginAs(page, c.Customer as Customer);
    await chooseDelivery(page, c.Delivery as Delivery);
    await payWith(page, c.Payment as Payment);
    await expectOrderConfirmed(page);
  });
}
```

<!-- pause -->

```text
11 passed · 1 failed
✘  checkout EN Registered Invoice PickupPoint        -> 500
```

<!--
speaker_note: |
  Full file - lab/solutions/combinatorial/checkout.pairwise.spec.ts. Run it with npm run solutions:e2e -- pairwise.
  Bug 14. A two-way interaction - Invoice works, PickupPoint works, the combination crashes. No single value is wrong.
  With the real PICT the rows can come out in a different order, so the other two values in the failing row can differ. Every row with Invoice and PickupPoint fails.
  The two constraints remove the impossible combinations, so the full valid set is smaller than 108 - but pairwise still needs 12 rows, because Payment (4) times a 3-value parameter is 12 pairs.
  Debrief - 12 browser runs take well under a minute. 108 would not.
-->



<!-- jump_to_middle -->

# Break



<!-- jump_to_middle -->

# Part III
### What *is* the right answer?

Metamorphic testing · Differential testing · Approval testing

<!--
speaker_note: |
  Transition. Part II generated lots of inputs, but we were lucky - we could still state a rule for the output. What if you can't even do that?
-->



# The oracle problem

**"An oracle is whatever tells you the output is correct. Often, there isn't one."**

<!-- pause -->

What's the expected value for...

<!-- incremental_lists: true -->

* the **search results** page for `laptop`?
* the **"recommended for you"** carousel?
* a **chatbot's** answer?
* the **invoice** a 15-year-old engine has always produced?

<!-- incremental_lists: false -->

<!-- pause -->

The next three techniques test **without knowing the right answer**.

<!--
speaker_note: |
  The word comes from the Oracle of Delphi - the source of truth you consult. The term "test oracle" goes back to William Howden in 1978.
  Ask the room which feature in their product is mostly tested by "it looks about right". Search, recommendations, reports and AI features always come up.
  Each technique in this part gets the expected answer from somewhere else. Metamorphic from a second run of the same system. Differential from a second system. Approval from the system's own past.
-->



# Metamorphic testing

**"I don't know the right answer - but I know how it should change when I change the input."**

<!-- pause -->

For `GET /api/search?term=laptop`:

<!-- incremental_lists: true -->

* **Narrow it** - `+ brand=Lenovo` → results are a **subset**.
* **Say it differently** - `term=LAPTOP` → the **same** results.
* **Flip it** - `sort=price-desc` → the **reverse** of `price-asc`.
* **Filter it** - `inStock=true` → never **more** results.

<!-- incremental_lists: false -->

<!-- pause -->

**Key words:** metamorphic relation · source · follow-up

<!--
speaker_note: |
  Before revealing the bullets, ask the room for one rule about the search box. They usually find a few themselves.
  Introduced by T.Y. Chen and colleagues in 1998. Very popular for search, ML models, compilers and AI features.
  Each bullet is a pattern - restriction (subset), equivalence (same), inversion (reverse), and an irrelevant change.
  Why it suits testers. Finding relations is domain thinking, not coding. A tester who knows the business is better at this than a developer who knows the code.
  LLM features - "rephrasing the question politely must not change the facts in the answer" is a metamorphic relation.
-->



# Metamorphic testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* there's **no expected value** - search, recommendations, AI answers
* you can change the input in a **predictable** way
* someone knows the **domain** well - that's you

<!-- column: 1 -->

### Skip it when

* the right answer is **easy to compute** - just assert it
* you only have **one** relation - it can hold while both outputs are wrong

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Pick the hardest-to-assert screen in your app. What's one rule that must always hold?

<!--
speaker_note: |
  Finding good relations takes domain knowledge, not coding skill. A tester who knows the business is better at this than a developer who knows the code.
  On "both wrong". If search ignores the brand filter completely, the subset relation still holds, since every list is a subset of itself. Several relations together plus a few classic example tests catch that.
  LLM features - "rephrasing the question politely must not change the facts in the answer" is a metamorphic relation.
  Pairs perfectly with property-based testing - generate the source query, derive the follow-up.
  Discussion. Spend real time here, 5 to 10 min. It's the most transferable skill of the day, and the lab builds on it.
-->



# Metamorphic testing - Example

Relations are **data**. Every relation runs against every source query.

```typescript
const relations = [
  { name: "case does not matter", followUp: upperCaseTerm, holds: sameSet },
  { name: "desc reverses asc",    followUp: sortDescending, holds: isReversed },
];

for (const src of topQueries) for (const mr of relations) {
  test(`${mr.name}: "${src.term}"`, async ({ request }) => {
    const source   = await search(request, src);
    const followUp = await search(request, mr.followUp(src));
    expect(mr.holds(ids(source), ids(followUp))).toBe(true);
  });
}
```

<!-- pause -->

```text
✘  case does not matter: "laptop"      descriptions are matched case-sensitively
✘  desc reverses asc: "usb-c"          equal prices keep the same order both ways
```

<!--
speaker_note: |
  The structure is the takeaway. Sources times relations gives a grid of API tests. Adding one relation multiplies coverage across every source query.
  These are bugs 7 and 8 in the lab. Don't explain too much - people will hit them themselves in Lab 6.
  The sort failure is a great discussion point. Is it a bug or a missing requirement? Nobody specified a tiebreaker. Both answers are fine, as long as someone decides.
  Source queries in real life - the top 50 queries from production search logs.
  Watch out for pagination. A subset check needs all results, not just page one, or you get false failures.
-->



# Lab 6 - Test without knowing the answer

**20 min · `test/metamorphic/search.metamorphic.spec.ts`**

<!-- incremental_lists: true -->

1. On paper: write **three relations** for the search API - *change → expected relation*.
2. Add them to the `relations` array. Helpers: `sameSet`, `isSubset`, `isReversed`.
3. When one fails, look at **both** result lists. Bug, or missing requirement?

<!-- incremental_lists: false -->

Stuck? **Narrow it** · **Say it differently** · **Flip it** · **Add noise**

```bash
npx playwright test --project=api metamorphic
```

<!-- pause -->

> [!note]
> Bring back: your best relation - we'll vote on the most creative one.

<!--
speaker_note: |
  Timebox 20 min, debrief 5 min. Leave this slide up while people work.
  The paper step works without code, so people can also pair up on a public webshop or train planner.
  The four patterns as questions. Narrow it - which parameter can only remove results? Say it differently - which change should make no difference? Flip it - which parameter has an opposite? Add noise - what could I add that's irrelevant? Ideas for noise - an extra space in the term, an unknown query parameter.
  Insist on writing the relation precisely (subset, equal, reversed) before coding. Vague relations give vague tests.
  search() already asks for one big page, so subset checks aren't fooled by pagination.
  Careful with argument order in isSubset - it's (sub, of). Swapping them gives a relation that fails for the wrong reason. A good habit is to make the relation fail on purpose once, to see it can fail.
  Expected results from TRAINER.md. Pass - brand filter, in-stock-only. Fail - case does not matter (laptop, usb-c, monitor) and desc reverses asc (laptop, usb-c).
  Debrief. Vote with dot stickers. Ask whether anyone found a relation violated on a public site - it happens surprisingly often.
-->



# Lab 6 - Solution

| Change              | Expected relation        | Result                         |
| ------------------- | ------------------------ | ------------------------------ |
| add `brand=Lenovo`  | follow-up ⊆ source       | ✔                              |
| `inStockOnly=true`  | follow-up ⊆ source       | ✔                              |
| term in UPPERCASE   | same set                 | ✘ laptop · usb-c · monitor     |
| `sort=price-desc`   | reverse of `price-asc`   | ✘ laptop · usb-c               |

```typescript
{ name: "case does not matter", followUp: (q) => ({ ...q, term: q.term.toUpperCase() }), holds: sameSet },
```

<!-- pause -->

* **Case** - a bug. Descriptions are matched case-sensitively.
* **Sort** - a missing requirement. Equal prices have **no tiebreaker**.

<!--
speaker_note: |
  Full file - lab/solutions/metamorphic/search.metamorphic.spec.ts. Run it with npm run solutions:e2e -- metamorphic.
  Bugs 7 and 8. The sort failure has ties at 129900, 109900, 79900, 24900 and 4999 cents. Nobody specified what happens with equal prices, so both lists keep catalogue order.
  The solution file has a bonus - the brand relation with fast-check generating the search term. Same relation, generated sources. That's metamorphic and property-based testing combined.
  Before showing this slide, run the vote on the most creative relation. Relations the room found that aren't in this table are the best part of the debrief.
-->



# Differential testing

**"Send the same request to two systems. If they disagree, at least one is wrong."**

<!-- pause -->

```text
request ──┬──> legacy quote engine ──> 104.50 ─┐
          │                                    ├──> DIFF!
          └──> new /api/quote      ──> 104.51 ─┘
```

<!-- pause -->

Made for **migrations and rewrites**: old vs new, same input, no hand-written expected values.

<!--
speaker_note: |
  Formalised by William McKeeman (1998) for testing C compilers. Csmith used it to find hundreds of bugs in GCC and LLVM.
  Industry story - GitHub's Scientist library. During a rewrite, every production request ran both old and new code. Users got the old result, mismatches were logged and fixed until there were none, then they switched.
  Consultancy angle. Many clients are mid-migration - mainframe to cloud, monolith to microservices, vendor package to custom code. This is the most convincing way to show the new system behaves like the old one.
  Running production traffic through both is called shadow testing or dark launching.
-->



# Differential testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* you're **migrating** - mainframe to cloud, monolith to services
* you're **replacing** a vendor package or a library
* you **refactor** and the old build is still around

<!-- column: 1 -->

### Skip it when

* there's **no second system** to compare with
* both share the **same bug** - then they agree, and both are wrong
* you can't agree on what **"the same"** means

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Is anyone on a migration right now? Could you run old and new side by side?

<!--
speaker_note: |
  Consultancy angle. Many clients are mid-migration. This is the most convincing way to show the new system behaves like the old one.
  Most of the work is deciding what "the same" means - ids, timestamps, ordering, rounding. Expect a long tail of intended differences. Keep an explicit, reviewed allowlist, not a growing pile of ignore rules.
  Related idea - N-version programming in safety-critical systems. Research showed independent teams make correlated mistakes more often than you'd hope. That's the "same bug" catch in practice.
-->



# Differential testing - Example

```typescript
for (const input of recordedQuoteRequests) {
  test(`quote ${input.caseId} matches legacy`, async ({ request }) => {
    const [legacy, next] = await Promise.all([
      request.post(`${LEGACY_URL}/quote`, { data: input.body }),
      request.post(`${NEXT_URL}/quote`,   { data: input.body }),
    ]);
    expect(next.status()).toBe(legacy.status());
    expect(normalise(await next.json())).toEqual(normalise(await legacy.json()));
  });
}
```

<!-- pause -->

```text
6 of 25 recorded quotes differ by one cent of VAT     (new engine rounds on the total)
empty quote: legacy 200, new 500
```

<!--
speaker_note: |
  These are bugs 10 and 11 in the lab. People find both themselves in Lab 7, so show the output but don't explain the cause yet.
  normalise() strips what may legitimately differ - ids, timestamps, key order. Every rule in it is a decision to discuss with the PO. The full normaliser is in the appendix.
  Inputs come from two places. Recorded, anonymised production requests for realism, and generated ones for the edge cases nobody sends.
  The one-cent VAT difference is the classic migration bug - rounding per line vs on the total.
  Accepted differences go in a known-diffs list with a reason and a ticket. The goal is for that list to shrink.
-->



# Lab 7 - Old vs new

**15 min · `test/differential/`** - 25 recorded quote requests, sent to legacy **and** the rewrite.

<!-- incremental_lists: true -->

1. The starter only compares **status codes** - green. Compare the **bodies** too. Why is it all red?
2. Fill `IGNORED_KEYS` in `normalise.ts` with what may **legitimately** differ. What's left?
3. Add one input nobody recorded: an **empty quote**. Do the engines agree?

<!-- incremental_lists: false -->

```bash
npx playwright test --project=api differential
```

<!-- pause -->

> [!note]
> Bring back: every key you ignored - and **who** should approve it.

<!--
speaker_note: |
  Timebox 15 min, debrief 5 min. The legacy engine runs on port 3001 and Playwright starts it automatically.
  Step 1 - everything fails on quoteId and createdAt. That's the "most of the work is deciding what the same means" catch, live.
  Step 2 - the right answer is exactly quoteId and createdAt, nothing else. Then 6 of 25 quotes still differ by one cent of VAT (Q-006, 007, 013, 014, 016, 020) - legacy rounds per line, the rewrite on the total. Bug 11.
  Watch for people who "fix" the cent by ignoring vatCents or rounding in normalise. That hides a real difference. The right move is a ticket and a reviewed entry in a known-diffs list (solutions/differential/known-diffs.ts shows the pattern).
  Step 3 - legacy answers 200, the rewrite 500. Bug 10, the same one Schemathesis found in Lab 4.
  Debrief. Ask who in their project would decide whether a one-cent difference is acceptable. It's never the tester alone.
-->



# Lab 7 - Solution

```typescript
// normalise.ts - these differ on every call, nothing else may be ignored
const IGNORED_KEYS = new Set(["quoteId", "createdAt"]);

// quote.differential.spec.ts
expect(normalise(await next.json())).toEqual(normalise(await legacy.json()));

test("empty quote matches legacy", async ({ request }) => {
  const body = { customerType: "Guest", lines: [] };
  const [legacy, next] = await Promise.all([
    request.post(`${LEGACY}/quote`, { data: body }), request.post("/quote", { data: body })]);
  expect(next.status()).toBe(legacy.status());
});
```

<!-- pause -->

```text
step 1   25 of 25 red    quoteId and createdAt differ on every call
step 2    6 of 25 red    VAT off by one cent - legacy rounds per line, new on the total
step 3   empty quote     legacy 200, new 500
```

<!--
speaker_note: |
  Full files - lab/solutions/differential/. Run them with npm run solutions:e2e -- differential.
  Bugs 10 and 11. The cent differences are Q-006, 007, 013, 014, 016 and 020 - all multi-line quotes.
  Never "fix" the cent in normalise. If the PO accepts the new rounding, record it in known-diffs.ts with a reason and a ticket (the pattern is in the solution folder). The test then skips that case visibly instead of hiding it.
  Debrief question - who decides whether a one-cent difference is acceptable? Never the tester alone.
-->



# Approval testing

**"Capture what the system does today, approve it once, and fail when it changes."**

<!-- pause -->

* Also called **golden master** or **snapshot** testing.
* You don't assert the output is **correct** - you assert it is **unchanged**.
* Works on text (invoices, API responses) **and** pixels (screenshots).

```text
run the code ──> received.txt ──compare──> approved.txt
                               same?       ✔ green
                               different?  a human decides: bug, or the new truth
```

<!-- pause -->

**Key words:** golden master · received / approved · scrubbing

<!--
speaker_note: |
  This is differential testing against your own past. Yesterday's version is the reference system.
  "Golden master" comes from audio and video production - the approved master copy.
  Michael Feathers (Working Effectively with Legacy Code) calls these characterisation tests. Record what the code does today without judging it, so you can change it safely.
  Visual regression testing (Playwright toHaveScreenshot, Percy, Applitools) is the same idea for pixels.
-->



# Approval testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* it's **legacy** code nobody dares to touch
* the output is **big** - invoices, reports, API responses, pages
* you're about to **refactor** and need a safety net first

<!-- column: 1 -->

### Skip it when

* you need proof it's **correct** - it approves today's bugs too
* the team will **"update all"** without reading the diff
* the snapshot is too **big** to review

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Which page or report does nobody dare touch? A golden master could be there by Friday.

<!--
speaker_note: |
  It's a safety net for change, not proof of correctness.
  Rubber-stamping is the big one. 300 snapshots fail, someone presses "update all", now they're worthless. Treat a snapshot update as a real code change, ideally in its own commit, and review the diff.
  A 5000-line snapshot of a whole page's HTML is unreviewable. Snapshot the meaningful part.
  Discussion. Every team has a scary legacy screen or report. Approval testing is the fastest way to make it safe to change.
-->



# Approval testing - Example

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Text - the invoice

```typescript
const text = renderInvoice(order);
await expect(scrub(text))
  .toMatchFileSnapshot("approved/invoice.txt");
```

```diff
  Subtotal:      100,00 EUR
- VAT (21%):      21,00 EUR
+ VAT (21%):      21,01 EUR
  Total:         121,00 EUR
```

<!-- column: 1 -->

### Pixels - the cart page

```typescript
await openCart(page, "en");
await expect(page).toHaveScreenshot(
  "cart.png", {
    mask: [page.getByTestId("date")],
  });
```

<!-- reset_layout -->

<!-- pause -->

A **human** decides: is the change a **bug** or the **new truth**?

<!--
speaker_note: |
  One assertion covers the whole invoice - every label, number and line. Writing that by hand would be dozens of assertions nobody maintains.
  Look at the diff. VAT went up a cent but the total didn't. Ask the room whether they'd approve this.
  scrub() replaces things that change on every run - dates, UUIDs, invoice numbers - before comparing. Keep scrubbers specific. One that replaces every number would hide every pricing bug.
  Screenshots - mask anything dynamic, and generate and compare them on the same kind of machine (or in the same Docker image), or fonts will differ between Mac, Windows and Linux.
  Combination approvals (a whole price matrix in one approved file) are in the appendix. Very effective for legacy pricing rules.
-->



# Lab 8 - Approve the invoice

**15 min · `test/approval/invoice.approval.test.ts`** - around the legacy invoice renderer.

<!-- incremental_lists: true -->

1. Paste in the test from the comments. Run it **twice**. Why does run two fail?
2. Write `scrub()`: replace the timestamp, the UUID and the invoice number - **nothing else**.
3. **Read** the approved file. Would you sign this invoice?
4. Rename a label in `render-invoice.ts`. Read the diff. Revert.

<!-- incremental_lists: false -->

```bash
npx vitest run approval
```

<!-- pause -->

> [!note]
> **Done when:** two runs in a row are green, and a real change gives a readable diff.

<!--
speaker_note: |
  Timebox 15 min, debrief 5 min.
  Run one writes approved/invoice-standard.txt and passes. Run two fails on the timestamp, the UUID and the invoice number, which change on every call. That's why scrubbing exists - people feel it instead of hearing it.
  The scrubbers in solutions/approval are three specific regexes - an ISO timestamp, a UUID, and INV- followed by digits. Walk around and look for /\d+/g. A scrubber that replaces every number makes the test pass forever and catches no pricing bug.
  Step 3 matters. Approving without reading is rubber-stamping on day one.
  Fast finishers - the price-matrix combination approval in solutions/approval, one approved file for every customer x quantity x promo combination.
  Debrief. Ask what the team would do when 40 of these fail after a legitimate redesign. Review each diff, in its own commit.
-->



# Lab 8 - Solution

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

```typescript
const scrub = (text: string) =>
  text
    .replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g,
             "<timestamp>")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi,
             "<uuid>")
    .replace(/INV-\d+/g, "INV-<n>");
```

Three **specific** scrubbers. Every price stays checked.

<!-- column: 1 -->

```text
INVOICE INV-<n>
Issued:   <timestamp>
Ref:      <uuid>
Customer: Ada Lovelace

ThinkPad T14       1 x € 1.299,00
USB-C Charger 65W  2 x    € 49,99

Subtotal              € 1.398,98
VAT (21%)               € 293,79
Total                 € 1.692,77
```

<!-- reset_layout -->

<!--
speaker_note: |
  Full file - lab/solutions/approval/invoice.approval.test.ts. Run it with npm run solutions -- approval.
  The right column is the approved file, slightly shortened to fit the slide. That file is the test. Anyone can read it and say "yes, that's a correct invoice" - that's step 3.
  The wrong answer to look for is a scrubber like /\d+/g. It makes both runs green forever and checks no number at all.
  Step 4 - renaming "Subtotal" gives a one-line diff. That's what a reviewer should see for every snapshot update.
  Bonus in the solution file - the price matrix, one approved file for every customer × quantity × promo combination.
-->



<!-- jump_to_middle -->

# Break



<!-- jump_to_middle -->

# Part IV
### What happens between systems?

Contract testing · Model-based testing · Chaos engineering

<!--
speaker_note: |
  Transition. So far we tested the webshop on its own. Most production incidents happen between systems, or when something the webshop depends on misbehaves.
  Energy is usually lower after the third break. Keep this part interactive and lean on war stories.
-->



# Contract testing

**"Test the agreement between two services, without deploying both."**

<!-- pause -->

```text
  CONSUMER (webshop)                          PROVIDER (order API)
  1. test against a Pact mock:
     "GET /orders/42 returns { id, status, total }"
                │
                ▼
  2. contract file  ──────────────────────>  3. replay it against the real API
```

<!-- pause -->

The provider learns **before releasing** that renaming `total` breaks the webshop.

**Key words:** consumer · provider · pact · provider state

<!--
speaker_note: |
  This is the fix for the lying mock from Part I. Every stub is an unverified claim about another system. Contract testing turns it into a verified, versioned agreement.
  Walk the three steps. The consumer test runs against a Pact mock, which records every interaction. Those become a JSON contract. The provider team replays that contract against their real API.
  The key idea - the mock in step 1 and the real API in step 3 are checked against the same file, so the mock can no longer lie.
  Pain it removes. Integration issues are usually caught in a slow, flaky shared environment that's "broken by someone else". Contract tests move that into each team's own test run, in seconds.
  Tool is Pact. Alternatives are Spring Cloud Contract and schema-based checks against OpenAPI.
-->



# Contract testing - Who does what

The **same contract file** is checked on both sides:

| Who      | Runs the contract against | Writes                      | Proves                                     |
| -------- | ------------------------- | --------------------------- | ------------------------------------------ |
| Consumer | a **Pact mock**           | what it **sends and reads** | my code works if the API answers like this |
| Provider | its **real** API          | the **"given"** test data   | my API really answers like this            |

<!-- pause -->

Neither side ever starts the other's application. Each team runs its own half, on its own machine, in seconds.

<!--
speaker_note: |
  This is the half people never see, and without it the consumer test is just another mock.
  On the provider side, Pact's Verifier reads every interaction from the contract, sends the request to the real provider, and compares the real response with the same matchers. Extra fields in the response are fine. Missing or wrongly typed fields fail.
  "given" strings like "order 42 exists" are provider states. The provider implements a state handler that sets up that data, for example by inserting it in a local database.
  The table is also the answer to "why not just an E2E test?" - no shared environment, no waiting for the other team.
  In real life the file travels via a Pact Broker (or PactFlow) instead of a file path. The full Verifier config with broker, version selectors and publishing is in the appendix.
-->



# Contract testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* services are owned by **different teams**
* the shared **E2E environment** is always broken
* your stubs might be **lying** about another service

<!-- column: 1 -->

### Skip it when

* it's a **third-party** API - use its schema and sandbox
* one team owns both sides and **deploys them together**
* you want to test **business logic** - contracts test the shape

<!-- reset_layout -->

<!-- pause -->

**Discussion:** How many of your E2E tests exist only to check that frontend and backend still talk?

<!--
speaker_note: |
  It needs both teams - it's a process change as much as a tool. Conway's Law callback - contract testing works best where team boundaries match service boundaries.
  Third-party APIs (payment, government) won't run your contracts.
  Don't over-specify. "10% discount gives total 90" is provider business logic. That belongs in the provider's own tests.
  Discussion. Expect a lot of E2E tests that really just check "the frontend can reach the backend". Prime candidates to replace with contracts, keeping a few E2E smoke tests.
-->



# Contract testing - Example

```typescript
const provider = new PactV3({ consumer: "WebShop", provider: "OrderAPI" });

it("gets an existing order", async () => {
  provider
    .given("order 42 exists")
    .uponReceiving("a request for order 42")
    .withRequest({ method: "GET", path: "/orders/42" })
    .willRespondWith({ status: 200, body: { id: integer(42), total: decimal(104.5) } });

  await provider.executeTest(async (mock) => {
    const order = await new OrderClient(mock.url).getOrder(42);    // the real client code
    expect(order.total).toBe(104.5);
  });
});
```

<!-- pause -->

```text
Consumer test:          ✔ passes
Provider verification:  ✘ Actual map is missing the following keys: total
```

<!--
speaker_note: |
  This is bug 13 in the lab. The webshop's OrderClient reads total, the real Order API returns totalCents. Every consumer test was green because they all used a stub that said total.
  The test exercises the real OrderClient class, not a hand-made fetch call. That's what ties the contract to reality on the consumer side.
  Matchers (integer, decimal) mean "a value of this type, like this example". Only put fields in the contract that the consumer actually reads.
  given("order 42 exists") is a provider state. The provider team implements a hook that creates that data before the replay.
  The provider side was the "who does what" slide. The full Verifier code is in the appendix.
-->



# Lab 9 - Contract it

**20 min · `src/clients/order-client.ts` · `test/contract/order-api.pact.test.ts`**

<!-- incremental_lists: true -->

1. Read `OrderClient`. List the fields it **actually reads** - only those go in the contract.
2. Write one consumer test: `given` → `uponReceiving` → `withRequest` → `willRespondWith`.
3. Run `npx vitest run contract` and open `pacts/WebShop-OrderAPI.json`.
4. Compare with reality:

<!-- incremental_lists: false -->

```bash
npm start
curl localhost:3000/orders/42
```

<!-- pause -->

> [!note]
> **Done when:** you can say whether the real provider would pass your contract - and why not.

<!--
speaker_note: |
  Timebox 20 min, debrief 5 min. Suits everyone, but it lands hardest with people in microservice landscapes.
  The step-by-step comments are in the test file. The contract testing Example slide is basically the answer, so it's fine to leave that slide up for people who get stuck.
  The consumer test will pass - that's the point. The contract only fails when it meets the real provider. Step 4 is a manual provider verification - reading the JSON next to the curl output. They'll see total in the contract and totalCents in the real response.
  Bonus for fast finishers - write the real provider verification with Pact's Verifier, as on the provider-side slide.
  Good discussion for the debrief - who in your organisation would own the provider side of this? It often turns out nobody knows the full list of consumers, which is itself a finding.
-->



# Lab 9 - Solution

`OrderClient` reads **three** fields: `id` · `status` · `total`

```text
pacts/WebShop-OrderAPI.json          curl localhost:3000/orders/42
"body": {                            {
  "id": 42,                            "id": 42,
  "status": "PAID",                    "status": "PAID",
  "total": 104.5                       "totalCents": 10450,
}                                      "currency": "EUR", "createdAt": "..."
                                     }
```

<!-- pause -->

```text
Consumer test:          ✔ passes
Provider verification:  ✘ Actual map is missing the following keys: total
```

The webshop gets `undefined` for **every** order total - and every stubbed test was green.

<!--
speaker_note: |
  Full file - lab/solutions/contract/order-api.contract.test.ts. It has both halves - the consumer test and the Verifier against the real app. Run it with npm run solutions -- contract.
  Bug 13 - the lying mock from Part I. The client reads total, the provider has been sending totalCents. Extra fields like currency and createdAt are fine, because the consumer doesn't read them. A missing field fails.
  The consumer test is almost exactly the Example slide. The Verifier is the bonus - stateHandlers insert order 42 before the replay.
  Debrief - who should fix this, the consumer or the provider? It's a conversation, and the contract is what starts it.
-->



# Model-based testing

**"Describe the behaviour as a state machine, and let a tool generate the click paths."**

```text
                  wrong password (< 3 times)
                     ┌──────────┐
                     ▼          │
   ┌────────────┐  login ok  ┌──┴─────────┐
   │ LoggedOut  │──────────> │  LoggedIn  │
   └────────────┘ <───────── └────────────┘
         │           logout
         │ 3rd wrong password
         ▼
   ┌────────────┐
   │   Locked   │──── admin unlock ───> LoggedOut
   └────────────┘
```

<!-- pause -->

The tool tries paths you'd never script: *wrong → wrong → login → logout → wrong → ...*

<!--
speaker_note: |
  Testers know this as state transition testing from ISTQB. Model-based testing adds automation - the tool generates and runs the paths.
  Ask the room before revealing the last line - "What bug might a long path find that a short test wouldn't?" Does the wrong-password counter reset after a successful login? If not, two wrong attempts today plus one next week locks the user out.
  Tools. GraphWalker (draw the graph, map vertices and edges to test code) or a property-based framework in stateful mode, like fast-check commands, which is what the lab uses.
  The model is also documentation. POs can read it, and requirement problems often surface just from drawing it.
-->



# Model-based testing - How it works

Each **arrow** becomes a command: *when* is it allowed, what does it *do*, what should happen.

```typescript
class WrongPassword implements fc.AsyncCommand<Model, LoginApp> {
  check = (m: Model) => m.state === "LoggedOut";                  // when allowed
  async run(m: Model, app: LoginApp) {
    await app.loginWithWrongPassword();                           // do it (via the API)
    m.failures += 1;
    if (m.failures >= 3) m.state = "Locked";                      // what the model expects
    expect(await app.currentState()).toBe(m.state);
  }
}
```

<!-- pause -->

Two copies of the truth run side by side: the **model** and the **real app**. After every step they must agree.

<!--
speaker_note: |
  check is the guard on the arrow, run performs the action against the real system and updates the model, and the expect compares real and model.
  The model is deliberately dumb - a state name and a counter. It's the requirements written as code, nothing more.
  LoginApp is a thin adapter. In the lab it calls the API, which is fast enough for 300 runs in seconds. It could drive the UI with Playwright too, but then keep the number of runs low, because every walk drives a browser.
  Ask the room which other commands we need. Answer - one per remaining arrow - CorrectLogin, Logout, AdminUnlock. That's Lab 10.
-->



# Model-based testing - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* a workflow has **statuses** - orders, claims, approvals, wizards
* bugs need a **long sequence** of steps to show up
* there's a **state diagram** on a whiteboard already

<!-- column: 1 -->

### Skip it when

* it's a **simple form** - overkill
* you'd build the model by **reading the code** - it agrees with every bug
* nobody will **maintain** the model - it's code too

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Which workflow in your app has a state diagram on a whiteboard - but no tests that walk all of it?

<!--
speaker_note: |
  Rule of thumb. If people talk about "statuses" (order status, claim status, file status), model-based testing is probably worth it.
  Build the model from the requirements. A model copied from the code agrees with every bug in it - the same trap as re-implementing logic in a property.
  Discussion. Typical answers are order lifecycles, approval flows, insurance claims, onboarding wizards.
-->



# Model-based testing - Example

Let the tool walk the diagram - **300 random walks**, long ones first:

```typescript
const commands = fc.commands(
  [new WrongPassword(), new CorrectLogin(), new Logout(), new AdminUnlock()].map(fc.constant),
  { maxCommands: 15, size: "max" });

await fc.assert(fc.asyncProperty(commands, (cmds) =>
  fc.asyncModelRun(setup, cmds)), { numRuns: 300 });
```

<!-- pause -->

```text
Counterexample: [WrongPassword, WrongPassword, CorrectLogin, Logout, WrongPassword]
Expected "LoggedOut", received "Locked"         <- the counter never resets
```

**Shrunk** to the shortest walk that still fails - a bug report with exact steps.

<!--
speaker_note: |
  This is bug 12 in the lab, and the failing path is exactly the one from the state diagram slide.
  fc.commands builds random sequences from the command list. At each step only commands whose check() passes are used, so every walk is a valid path through the diagram.
  asyncModelRun starts from setup - a fresh model and a fresh user in the real app - and runs the commands one by one.
  Shrinking works on sequences too. A 15-step failure is cut down to the 5 steps that matter.
  Measured in the lab - with default settings the bug was found in about 2 of 5 runs. With size max and 300 runs, 8 of 8. Bugs live in long sequences, so tell the tool to favour them.
-->



# Lab 10 - Model it

**20 min · `test/model/login.model.ts`** · rules at the top of `src/auth/login-service.ts`

<!-- incremental_lists: true -->

1. Read the rules. Check them against the state diagram - anything missing?
2. Copy `WrongPassword`. Write `CorrectLogin`, `Logout` and `AdminUnlock` - one per arrow.
3. Add them to `fc.commands(...)` in `login.model.spec.ts` and run:

<!-- incremental_lists: false -->

```bash
npx playwright test --project=api model
```

<!-- pause -->

> [!note]
> All green? Raise `numRuns` to 300 and add `size: "max"`. **Done when:** you can explain the shrunk sequence.

<!--
speaker_note: |
  Timebox 20 min, debrief 5 min. Tip if nothing fails - raise numRuns and add size max.
  Every command has the same three parts. check is the guard (CorrectLogin only when LoggedOut, Logout only when LoggedIn, AdminUnlock only when Locked). run does the action on the real app, updates the model the way the requirements say, and compares.
  The bug only appears if CorrectLogin resets m.failures to 0 in the model - because that's what the requirements say. People who copy the code's behaviour into the model won't find it. That's the "build the model from the requirements" catch, live.
  Expected shrunk sequence - WrongPassword, WrongPassword, CorrectLogin, Logout, WrongPassword.
-->



# Lab 10 - Solution

```typescript
class CorrectLogin implements fc.AsyncCommand<Model, LoginApp> {
  check = (m: Model) => m.state === "LoggedOut";
  async run(m: Model, app: LoginApp) {
    await app.loginWithCorrectPassword();
    m.state = "LoggedIn";
    m.failures = 0;                         // the requirement - not what the code does
    expect(await app.currentState()).toBe(m.state);
  }
}
// Logout:       allowed when LoggedIn   ->  LoggedOut
// AdminUnlock:  allowed when Locked     ->  LoggedOut, failures = 0
```

<!-- pause -->

```text
[WrongPassword, WrongPassword, CorrectLogin, Logout, WrongPassword]
Expected "LoggedOut", received "Locked"
```

<!--
speaker_note: |
  Full files - lab/solutions/model/. Run them with npm run solutions:e2e -- model.
  Bug 12. The one line that finds it is m.failures = 0 in CorrectLogin. People who model what the code does instead of what the requirements say leave it out - and their model agrees with the bug.
  Logout and AdminUnlock follow the same pattern - check is the arrow's start state, run performs it and updates the model.
  The solution adds a fifth command - CorrectLoginWhileLocked. A locked account must stay locked even with the right password. It passes, which is good news.
  With size max and 300 runs it was found 8 of 8 times. With the defaults, only about 2 of 5.
-->



# Chaos engineering

**"Break things on purpose, in a controlled way, and see how the system really behaves."**

<!-- pause -->

<!-- incremental_lists: true -->

1. **Steady state** - what does "working" look like? *Orders get confirmed.*
2. **Hypothesis** - *"If payment is slow, the customer still sees what's going on."*
3. **Inject a fault** - add 4 seconds of latency to the payment provider.
4. **Compare** with the steady state. Learn. Fix. Repeat.

<!-- incremental_lists: false -->

<!-- pause -->

**Key words:** steady state · hypothesis · blast radius · game day

<!--
speaker_note: |
  Started at Netflix in 2011 with Chaos Monkey, which killed production servers at random during office hours - when engineers were around to learn from it, not at 3 AM. Principles at principlesofchaos.org.
  This is the scientific method, which is also a test case structure. Steady state is the precondition, hypothesis the expected result, fault injection the test step, comparison the verdict.
  Latency is usually more dangerous than a hard failure. A dead service fails fast. A slow one ties up threads and connections, and retries make it worse.
  Blast radius - keep it small. One service, a test environment, an abort button.
  A game day is a planned session where the whole team watches faults being injected one by one.
-->



# Chaos engineering - Which faults?

A proxy sits between the webshop and the dependency. You tell it **how to misbehave**:

```text
webshop  ──>  Toxiproxy  ──>  payment provider (WireMock)
```

| Fault        | What it simulates                    | What to check                                  |
| ------------ | ------------------------------------ | ---------------------------------------------- |
| **latency**  | a slow provider on a busy day        | the user sees progress · no double action      |
| **timeout**  | the call hangs, nothing ever returns | the app gives up in time · a clear message     |
| **down**     | the provider is gone                 | fails fast · the order isn't lost              |

<!-- pause -->

Start with **latency**. A dead service fails fast - a **slow** one triggers timeouts, retries and duplicates.

<!--
speaker_note: |
  Toxiproxy (from Shopify) is a TCP proxy with an HTTP control API. The test calls that API to add a "toxic" to a proxy, and reset() removes everything after the test.
  The three faults map one-to-one to the chaos helper in the lab - chaos.latency, chaos.timeout and chaos.down.
  The right column is the hard part, and it's a business question, not a technical one. What should a customer see after 5 seconds of waiting? After 30? Is it OK to fail the order, or must it be retried later? Usually nobody has written that down.
  Toxiproxy has more toxics (limited bandwidth, connection resets, slicing data into tiny packets). Latency, timeout and down cover most of what web teams need.
  In the lab, provider-down actually passes - the webshop shows a clear error. That's a nice reminder that experiments can confirm resilience too.
-->



# Chaos engineering - When to use

<!-- column_layout: [1, 1] -->

<!-- column: 0 -->

### Use it when

* you depend on what you **don't control** - payment, SSO, DNS
* your code has **timeouts and retries**
* you have **monitoring** to see what happened

<!-- column: 1 -->

### Skip it when

* there's **no monitoring** - you'll break things and learn nothing
* it would be your **first** experiment, in **production**
* the culture **blames** whoever finds the weakness

<!-- reset_layout -->

<!-- pause -->

**Discussion:** Which dependency would take your whole app down? Have you ever tested that?

<!--
speaker_note: |
  Often the first finding of a chaos experiment is "we have no metric for that".
  Never start in production. Test first, then staging, then a tiny slice of production.
  If the team gets blamed when an experiment finds a weakness, nobody runs experiments. Frame findings as "the experiment worked".
  War stories for the discussion. The AWS S3 outage in 2017 (a mistyped command during maintenance). The Facebook outage in October 2021, where even the badge readers depended on the network that was down. Ask for the room's own stories.
  Typical answers - the identity provider or SSO, the payment provider, the database, DNS.
-->



# Chaos engineering - Example

**Hypothesis:** if payment is slow, the customer still pays **exactly once**.

```typescript
test("slow payment never charges the customer twice", async ({ page, request }) => {
  await chaos.latency("payment", 4_000);

  await openCart(page, "en");
  await payWith(page, "Card");
  await expectOrderConfirmed(page, 30_000);

  expect(await countCharges(request)).toBe(1);                       // ask WireMock
});
```

<!-- pause -->

```text
Expected: 1    Received: 2        <- 3 s timeout + retry on a payment that already went through
```

<!--
speaker_note: |
  The only change to the webshop is one URL - PAYMENT_URL points at the proxy instead of the provider.
  This is bug 15 in the lab and the most expensive one. With 4 seconds of latency and a 3-second client timeout, the webshop retries. The charge isn't idempotent, so the customer pays twice.
  The other chaos bug (16) is a UI one. With 8 seconds of latency the page says "Processing..." for 11+ seconds with no "taking longer than usual" message. Ask "what should the user see?" - usually nobody has specified it.
  This is the most practical idea of Part IV. You already have UI tests and a test environment. Adding a proxy turns them into resilience tests.
  The docker-compose file and the ten-line chaos helper are in the appendix and the lab.
-->



# Lab 11 - Break it

**20 min · `test/chaos/payment.chaos.spec.ts`** · needs Docker

```bash
npm run chaos:up            # Toxiproxy + WireMock payment provider
npm run test:chaos          # the starting point is green
```

<!-- incremental_lists: true -->

1. Inject a fault before paying: `await chaos.latency("payment", 4_000);` - run again.
2. Write what the **business** wants: what does the user **see**? What must never happen to their **money**?
3. Try the others: `chaos.timeout(...)`, `chaos.down(...)`, `chaos.latency(..., 8_000)`.

<!-- incremental_lists: false -->

<!-- pause -->

> [!note]
> **Done when:** you have one test that fails for a reason a customer would care about. Then `npm run chaos:down`.

<!--
speaker_note: |
  Timebox 20 min, debrief 5 min. Docker images must be pulled before the session (TRAINER.md checklist) - this is the one lab where everyone needs Docker.
  The test already counts charges at the payment provider via WireMock - paymentStub.chargeCount(). With 4 seconds of latency it goes from 1 to 2. That's bug 15.
  Step 2 is the real exercise. For the "see" part, push people to write an assertion like "within 5 seconds a 'taking longer than usual' message is visible". That fails, and it's bug 16.
  Chaos tests run serially because toxics are global. The beforeEach and afterEach already call chaos.reset(), so don't remove those.
  If Docker isn't working for someone, pair them with someone whose setup works rather than debugging Docker during the lab.
  Debrief - "what's the scariest thing you found?" The double charge makes a strong end to the hands-on part of the day.
-->



# Lab 11 - Solution

```typescript
test("slow payment shows a clear message", async ({ page }) => {
  await chaos.latency("payment", 8_000);
  await payByCard(page);
  await expect(page.getByText(/taking longer than usual/i)).toBeVisible({ timeout: 6_000 });
});
```

<!-- pause -->

| Experiment            | Result                                                |
| --------------------- | ----------------------------------------------------- |
| steady state          | ✔ one charge                                          |
| provider **down**     | ✔ a clear "Payment failed" message                    |
| **8 s** latency       | ✘ no message - "Processing..." for 11+ seconds        |
| **4 s** latency       | ✘ charged **twice** - 3 s timeout + retry             |

<!--
speaker_note: |
  Full file - lab/solutions/chaos/payment.resilience.spec.ts. Run it with npm run solutions:chaos (needs npm run chaos:up).
  Bugs 15 and 16. The double charge is the expensive one - the webshop gives up after 3 seconds and retries, but the first charge already went through, and charges aren't idempotent.
  The "provider down" experiment passes. A dead service fails fast and the page handles it. That's the lesson from the theory - latency is more dangerous than an outage.
  The 6-second timeout in the assertion is a business decision written as code. Ask the room what number they'd pick - and who in their company should decide it.
  This is the last lab. "Scariest thing you found" stories make a good end to the hands-on part of the day.
-->



<!-- jump_to_middle -->

# Wrap-up



# Which technique for which problem?

<!-- incremental_lists: true -->

* "Our tests pass, but bugs still get through" → **Mutation testing**
* "We only test the inputs we thought of" → **Property-based testing**
* "Our API accepts anything from anyone" → **API fuzzing**
* "The checkout has too many options to test" → **Pairwise testing**
* "We don't know what the right search result is" → **Metamorphic testing**
* "We're migrating to a new backend" → **Differential testing**
* "Nobody dares touch that report" → **Approval testing**
* "Our stubs lie, the E2E environment is always broken" → **Contract testing**
* "The workflow has too many paths to script" → **Model-based testing**
* "We don't know what happens when payment is slow" → **Chaos engineering**

<!-- incremental_lists: false -->

<!--
speaker_note: |
  This is the slide people actually use afterwards. The left side is phrased as complaints you hear in retros and standups. When someone says one of these sentences, you now have a named technique to propose.
  For consultants, these complaints come up in intake conversations with new clients. Proposing a named technique with known tools is far more convincing than "we'll improve your test automation".
  Ask the room which of these sentences they've heard in the last month.
-->



# The cheat sheet

| Technique       | Words to use                          | Layer    | Start with                          |
| --------------- | ------------------------------------- | -------- | ----------------------------------- |
| Test doubles    | stub, spy, mock, fake                 | UI · API | `page.route()`                      |
| Mutation        | mutant, killed, survived              | unit     | `npx stryker run`                   |
| Property-based  | property, generator, shrinking        | unit · API | `test.prop([...])`                |
| API fuzzing     | fuzzer, corpus                        | API      | `schemathesis run <spec>`           |
| Pairwise        | all-pairs, covering array             | UI · API | `pict model.pict`                   |
| Metamorphic     | relation, source, follow-up           | API      | relations as data                   |
| Differential    | reference, normaliser, shadow testing | API      | two base URLs + `toEqual`           |
| Approval        | golden master, approved / received    | UI · API | `toMatchFileSnapshot`, screenshots  |
| Contract        | consumer, provider, pact              | API      | one Pact consumer test              |
| Model-based     | model, state, transition              | UI · API | `fc.commands`                       |
| Chaos           | steady state, blast radius            | UI · API | Toxiproxy + your E2E suite          |

<!--
speaker_note: |
  This is the slide to photograph. Vocabulary to talk about it, a first step to start doing it.
  Setup for every row, and further reading, are in the appendix.
  Quick quiz if energy allows - cover the middle column and have the room shout the words per technique.
-->



# Your next sprint

Pick **one** technique. Not three.

<!-- incremental_lists: true -->

* The **smallest** place to try it - one endpoint, one screen, one workflow.
* Timebox it - **one day**.
* Measure something before and after.
* **Demo it** to your team, using today's words.

<!-- incremental_lists: false -->

<!-- pause -->

**Discussion:** Which technique are you picking, and where?

<!--
speaker_note: |
  Go around the room. Everyone says one technique and one target out loud. Saying it publicly increases the chance it happens.
  Suggestions for the undecided. Schemathesis, since it needs zero code. Mutation testing, since it needs zero new tests. A golden master around the scariest legacy report, since it pays off immediately.
  Write the commitments down or have people post them in the team channel, and plan a 30-minute follow-up in two weeks.
-->



<!-- jump_to_middle -->

# Thank you
### Questions, experiments, and war stories welcome

<!--
speaker_note: |
  Open the floor. Good prompts if it's quiet.
  "Which technique sounded most useless to you, and why?" Disagreement makes good discussion.
  "Has anyone used one of these before under a different name?"
  Share the main deck, the appendix deck and the lab repository afterwards.
-->
