import { test } from "node:test";
import assert from "node:assert/strict";
import { nextStep, score } from "../lib/adaptive";
test("strong answer goes deeper", () => assert.deepEqual(nextStep("medium", 8), { difficulty: "hard", mode: "deeper" }));
test("weak answer gets simpler", () => assert.deepEqual(nextStep("medium", 3), { difficulty: "easy", mode: "simpler" }));
test("average answer stays", () => assert.equal(nextStep("medium", 6).difficulty, "medium"));
test("levels are clamped", () => { assert.equal(nextStep("hard", 10).difficulty, "hard"); assert.equal(nextStep("easy", 0).difficulty, "easy"); });
test("weighted score", () => assert.equal(score({ correctness: 8, depth: 6, relevance: 10, feedback: "" }), 7.8));
