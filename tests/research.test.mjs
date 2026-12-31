import test from "node:test";
import assert from "node:assert/strict";
import {
  score,
  readCSV,
  exportCSV,
  metric,
  rates,
} from "../src/lib/research.ts";
const csv =
  'name,volume,growth,competition,trend\n"Art, prints",8500,-10,Low,1|3|4';
const [k] = readCSV(csv);
test("CSV preserves quoted names and negative growth", () =>
  assert.deepEqual(readCSV(exportCSV([k])), [k]));
test("rejects duplicate, invalid and formula rows", () => {
  for (const input of [
    csv + "\n" + csv.split("\n")[1],
    csv.replace("8500", ""),
    csv.replace("Low", "Easy"),
    csv.replace("Art", "=Art"),
    csv.replace("1|3", "1|"),
  ])
    assert.throws(() => readCSV(input));
});
test("weighted scores respect zero demand and bounds", () => {
  assert.deepEqual(score(k), { difficulty: 20, opportunity: 74 });
  assert.equal(score({ ...k, volume: 0 }).opportunity, 0);
  assert.equal(score({ ...k, growth: 999, volume: 99999 }).opportunity, 92);
  assert.ok(score({ ...k, competition: "High" }).opportunity < 74);
});
const day = {
  date: "2026-01-01",
  impressions: 100,
  clicks: 20,
  orders: 2,
  revenue: 100,
};
test("rates handle empty denominators", () => {
  assert.deepEqual(rates(day), { ctr: "20.0%", conversion: "10.0%" });
  assert.deepEqual(rates({ ...day, impressions: 0, orders: 0, clicks: 0 }), {
    ctr: "—",
    conversion: "—",
  });
});
test("rejects impossible daily records", () => {
  for (const patch of [
    { date: "2026-02-30" },
    { orders: 30 },
    { clicks: 101 },
    { revenue: -2 },
  ])
    assert.equal(metric.safeParse({ ...day, ...patch }).success, false);
});
