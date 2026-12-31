import test from "node:test";
import assert from "node:assert/strict";
import {
  previewBatch,
  compareRows,
  enrichCards,
} from "../src/features/market/search.ts";
import { analyzeMarket } from "../src/features/market/engine.ts";
import {
  readMetrics,
  extendedColumns,
} from "../src/features/market/metrics.ts";
import { sessionFile, serialize } from "../src/features/market/model.ts";
import { flag } from "../src/features/market/flags.ts";
const url = "https://www.fiverr.com/search/gigs?query=design",
  at = "2025-02-01T00:00:00Z";
const a = {
  labels: [],
  url: "https://www.fiverr.com/studio/create-art",
  title: "Design",
  lines: ["0 orders in queue", "5 listing reviews"],
};
const b = {
  labels: [],
  url: "https://www.fiverr.com/agency/create-icon",
  title: "Icon",
  lines: ["Gig tags: Art, Art, Design", "Seller country: India"],
};
const batch = (...cards) => ({ labels: ["50 results"], cards });
test("Repeated viewports deduplicate and isolate searches", () => {
  const s = previewBatch(batch(a, a, b), url, at);
  assert.equal(s.observations.length, 2);
  assert.equal(s.context.count, 50);
  const t = previewBatch(batch(a), url, at, s);
  assert.equal(t.observations.length, 2);
  assert.equal(
    previewBatch(batch(a), url + "er", at, t).observations.length,
    1,
  );
  assert.throws(() => previewBatch(batch(), url, at));
  assert.equal(
    compareRows(t.observations.reverse(), "Highest gig queue", "", "")[0].gig
      .queue,
    0,
  );
  assert.equal(
    compareRows(t.observations, "Search order", "India", "art").length,
    1,
  );
});
test("Authorized tag and scoped review fallback preserves dates and visible zero", () => {
  const s = previewBatch(batch(a, b), url, at);
  const old = readMetrics(
    extendedColumns +
      "\n" +
      a.url +
      ",2024-01-01T00:00:00Z,Pakistan,22,15,42,Art|Logo,929,8",
  );
  s.observations = enrichCards(s.observations, [old]);
  const restored = sessionFile.parse(JSON.parse(serialize(s))).session;
  const [x] = restored.observations;
  assert.equal(x.gig.queue, 0);
  assert.equal(x.gig.reviews, 5);
  assert.equal(x.gig.seller.reviews, 929);
  assert.equal(x.inherited.tags.source.observedAt, "2024-01-01T00:00:00Z");
  assert.equal(x.inherited.listingReviews, undefined);
  assert.equal(x.source.pageUrl, url);
  assert.deepEqual(analyzeMarket(restored, "Basic").tags[0], ["art", 2]);
  assert.equal(flag("Pakistan"), "🇵🇰");
  assert.equal(flag("unknown"), "");
});
test("Visible annotations preserve provenance, independent rating counts and page precedence", () => {
  const sample = previewBatch(
    batch({
      ...a,
      annotation: {
        queue: 5,
        tags: ["mobile app"],
        favorites: 624,
        sellerRatings: 312,
        country: "India",
      },
    }),
    url,
    at,
  );
  const [entry] = sessionFile.parse(JSON.parse(serialize(sample))).session
    .observations;
  assert.equal(entry.gig.queue, 0);
  assert.equal(entry.gig.reviews, 5);
  assert.equal(entry.gig.seller.ratingCount, 312);
  assert.equal(entry.gig.seller.reviews, null);
  assert.equal(entry.gig.favorites, 624);
  assert.deepEqual(entry.source.annotationFields, [
    "tags",
    "favorites",
    "country",
    "sellerRatings",
  ]);
  const next = enrichCards(previewBatch(batch(a), url, at).observations, [
    sample,
  ])[0];
  assert.equal(next.gig.seller.ratingCount, 312);
  assert.ok(
    next.inherited.sellerRatings.source.annotationFields.includes(
      "sellerRatings",
    ),
  );
});
