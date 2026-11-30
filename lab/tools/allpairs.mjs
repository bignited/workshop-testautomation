#!/usr/bin/env node
// Fallback all-pairs generator for people without PICT installed.
// Reads the same model format as PICT (parameters + simple IF/THEN constraints using = and <>)
// and prints a tab-separated covering array to stdout, like `pict model.pict`.
//
//   node tools/allpairs.mjs test/combinatorial/checkout.pict > test/combinatorial/checkout.tsv
//
// Supported constraint form:  IF [A] = "x" THEN [B] <> "y";   (= or <> on both sides)
// For anything fancier, use the real thing: https://github.com/microsoft/pict
import { readFileSync } from "node:fs";

const text = readFileSync(process.argv[2], "utf8");
const params = [];
const constraints = [];

for (const raw of text.split("\n")) {
  const line = raw.trim();
  if (!line || line.startsWith("#")) continue;
  const c = /^IF \[(\w+)\] (=|<>) "([^"]+)" THEN \[(\w+)\] (=|<>) "([^"]+)";$/.exec(line);
  if (c) {
    const [, a, opA, va, b, opB, vb] = c;
    const test = (row, p, op, v) => (op === "=" ? row[p] === v : row[p] !== v);
    constraints.push((row) => (row[a] === undefined || row[b] === undefined) || !test(row, a, opA, va) || test(row, b, opB, vb));
    continue;
  }
  const p = /^(\w+):\s*(.+)$/.exec(line);
  if (p) { params.push({ name: p[1], values: p[2].split(",").map((v) => v.trim()) }); continue; }
  throw new Error(`Unsupported line: ${line}`);
}

const valid = (row) => constraints.every((ok) => ok(row));

// Every valid pair of values of two different parameters must appear in some row.
const uncovered = new Set();
for (let i = 0; i < params.length; i++)
  for (let j = i + 1; j < params.length; j++)
    for (const vi of params[i].values)
      for (const vj of params[j].values)
        if (valid({ [params[i].name]: vi, [params[j].name]: vj })) uncovered.add(`${i}=${vi}|${j}=${vj}`);

const pairsOf = (row) => {
  const keys = [];
  for (let i = 0; i < params.length; i++)
    for (let j = i + 1; j < params.length; j++)
      keys.push(`${i}=${row[params[i].name]}|${j}=${row[params[j].name]}`);
  return keys;
};

// Enumerate all valid full combinations once (fine for workshop-sized models).
let all = [{}];
for (const p of params) all = all.flatMap((r) => p.values.map((v) => ({ ...r, [p.name]: v })));
all = all.filter(valid);

const rows = [];
while (uncovered.size > 0) {
  let best = null, bestGain = -1;
  for (const row of all) {
    const gain = pairsOf(row).filter((k) => uncovered.has(k)).length;
    if (gain > bestGain) { best = row; bestGain = gain; }
  }
  if (bestGain <= 0) throw new Error("Some pairs cannot be covered under the constraints");
  pairsOf(best).forEach((k) => uncovered.delete(k));
  rows.push(best);
}

console.log(params.map((p) => p.name).join("\t"));
for (const r of rows) console.log(params.map((p) => r[p.name]).join("\t"));
