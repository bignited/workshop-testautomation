#!/usr/bin/env node
// Release the solution of one lab: un-ignore it in .gitignore, commit it, and push.
//
//   npm run release-solution -- 3              commit + push the Lab 3 solution
//   npm run release-solution -- 3 --no-push    commit only

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const LABS = {
  1: "e2e",
  2: "unit",
  3: "prop",
  5: "combinatorial",
  6: "metamorphic",
  7: "differential",
  8: "approval",
  9: "contract",
  10: "model",
  11: "chaos",
};

const labDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const lab = Number(args.find((a) => /^\d+$/.test(a)));
const push = !args.includes("--no-push");

if (lab === 4) {
  console.log("Lab 4 (API fuzzing) has no solution files - Schemathesis needs no code. Nothing to release.");
  process.exit(0);
}
const folder = LABS[lab];
if (!folder) {
  console.error("Usage: npm run release-solution -- <lab number 1-11> [--no-push]");
  process.exit(1);
}

const git = (...a) => execFileSync("git", a, { cwd: labDir, stdio: "inherit" });

// 1. Uncomment the exception in .gitignore.
const ignorePath = path.join(labDir, ".gitignore");
const exception = `!solutions/${folder}/`;
const ignore = readFileSync(ignorePath, "utf8");
if (ignore.split("\n").includes(exception)) {
  console.log(`Lab ${lab}: ${exception} is already released in .gitignore.`);
} else if (ignore.split("\n").includes(`# ${exception}`)) {
  writeFileSync(ignorePath, ignore.replace(`# ${exception}`, exception));
  console.log(`Lab ${lab}: released ${exception} in .gitignore.`);
} else {
  console.error(`Couldn't find "# ${exception}" in .gitignore. Add the line "${exception}" by hand.`);
  process.exit(1);
}

if (!existsSync(path.join(labDir, "solutions", folder))) {
  console.error(`solutions/${folder}/ doesn't exist.`);
  process.exit(1);
}

// 2. Commit only the .gitignore change and this lab's solution.
git("add", ".gitignore", `solutions/${folder}`);
git("commit", "-m", `Lab ${lab} solution`, "--", ".gitignore", `solutions/${folder}`);

// 3. Push.
if (push) {
  try {
    git("push");
  } catch {
    console.error("\nCommitted, but the push failed. Is a remote/upstream set? Try: git push -u origin <branch>");
    process.exit(1);
  }
}
console.log(`\nLab ${lab} solution is ${push ? "pushed" : "committed (not pushed)"}. Participants: git pull`);
