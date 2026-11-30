import { it, expect } from "vitest";
import { canVote } from "../../src/pricing/voting";

it("adult can vote", () => expect(canVote(30)).toBe(true));
it("child cannot vote", () => expect(canVote(10)).toBe(false));
