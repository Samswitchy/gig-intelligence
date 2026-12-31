import test from "node:test";
import assert from "node:assert/strict";
import { analyze, blank } from "../src/features/seo-analyzer/checks.ts";

const full = {
  title: "I will create a custom logo design",
  keyword: "Logo Design",
  description: "logo design " + "sample ".repeat(48),
};
test("blank draft starts at zero", () => assert.equal(analyze(blank).score, 0));
test("complete draft earns all points", () =>
  assert.equal(analyze(full).score, 100));
test("partial words do not match", () =>
  assert.equal(analyze({ ...full, keyword: "logo des" }).score, 45));
test("repeating the title keyword loses points", () =>
  assert.equal(
    analyze({ ...full, title: full.title + " logo design" }).score,
    75,
  ));
test("late keyword loses opening points", () =>
  assert.equal(
    analyze({ ...full, description: "word ".repeat(50) + "logo design" }).score,
    80,
  ));
test("overuse loses points", () =>
  assert.equal(
    analyze({
      ...full,
      description: full.description + "logo design ".repeat(3),
    }).score,
    90,
  ));
