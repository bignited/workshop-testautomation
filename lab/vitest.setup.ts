import fc from "fast-check";

// 100 generated cases per property by default. Want more? NUM_RUNS=1000 npx vitest run prop
fc.configureGlobal({ numRuns: Number(process.env.NUM_RUNS ?? 100) });
