import test from "node:test";
import assert from "node:assert/strict";
import { readMetrics, columns } from "../src/features/market/metrics.ts";
import { normalizeCard } from "../src/features/market/reader.ts";
import { sessionFile, serialize } from "../src/features/market/model.ts";
const url = "https://www.fiverr.com/studio/create-art";
const row = url + "?ref=test,2025-01-01T00:00:00Z,Italy,0,7,12";
test("Authorized CSV separates seller and gig counts and survives restore", () => {
  const s = readMetrics(
    columns +
      "\n" +
      row +
      "\n" +
      row.replace("create-art", "draw-art").replace("Italy,0,7,12", ",,0,"),
  );
  const [a, b] = sessionFile.parse(JSON.parse(serialize(s))).session
    .observations;
  assert.equal(a.gig.url, url);
  assert.equal(a.gig.queue, 0);
  assert.equal(a.gig.seller.queue, 12);
  assert.equal(b.gig.queue, null);
  assert.equal(b.gig.favorites, 0);
  assert.equal(b.gig.seller.queue, null);
  for (const bad of [
    row + "\n" + row,
    row.replace("Italy", "=A1"),
    row.replace("2025", "2099"),
    row.replace(",7,", ",-7,"),
    row.replace("fiverr.com", "invalid.example"),
  ])
    assert.throws(() => readMetrics(columns + "\n" + bad));
});
test("Rendered labels keep scope and ambiguous values unknown", () => {
  const read = (...lines) => normalizeCard({ url, title: "Gig", lines });
  const a = read(
    "Orders in queue (3)",
    "Seller orders in queue: 15",
    "1,205 saves",
    "Seller status: Online now",
  );
  assert.equal(a.queue, 3);
  assert.equal(a.seller.queue, 15);
  assert.equal(a.seller.status, "Online");
  assert.equal(a.favorites, 1205);
  assert.equal(read("Save", "31 reviews", "1k+ favorites").favorites, null);
  assert.equal(read("3 orders in queue", "Orders in queue: 0").queue, null);
});
