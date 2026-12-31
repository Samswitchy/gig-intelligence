import test from "node:test";
import assert from "node:assert/strict";
import {
  visitedGig,
  lifetime,
  projectVisits,
  recentVisits,
} from "../src/features/market/visits.ts";
import { previewBatch, enrichCards } from "../src/features/market/search.ts";
const url = "https://www.fiverr.com/studio/create-app",
  now = Date.now();
const card = {
  labels: [],
  url,
  title: "Build an app",
  lines: [
    "Gig tags: mobile, ios",
    "0 orders in queue",
    "0 favorites",
    "Seller country: India",
  ],
};
test("Independent visit reader rejects unrelated, unsafe and empty observations", () => {
  for (const raw of [
    "https://example.com/studio/create-app",
    url + "-other",
    "https://www.fiverr.com/inbox/some-chat",
  ])
    assert.equal(visitedGig(card, raw, now), null);
  for (const input of [
    null,
    { ...card, annotation: {} },
    { ...card, lines: ["5.0 (855)", "From $15"] },
  ])
    assert.equal(visitedGig(input, url, now), null);
});
test("Temporary evidence preserves zero, expires and keeps independent field dates", () => {
  const a = visitedGig(card, url + "?tracking=ignored", now);
  const b = visitedGig({ ...card, lines: ["3 favorites"] }, url, now + 1);
  const [[path, values]] = projectVisits([a, b], now + 2);
  assert.equal(path, "/studio/create-app");
  assert.equal(values.queue.value, 0);
  assert.equal(values.favorites.value, 3);
  assert.equal(values.tags.time, now);
  assert.equal(recentVisits([a, b], now + lifetime).length, 1);
  assert.equal(projectVisits([a, b], now + lifetime + 1).length, 0);
  assert.equal(recentVisits(Array(105).fill(a), now).length, 100);
  const session = previewBatch(
    { labels: [], cards: [{ ...card, lines: ["2 orders in queue"] }] },
    "https://www.fiverr.com/search/gigs?query=app",
    new Date().toISOString(),
  );
  const [entry] = enrichCards(session.observations, [
    { market: "Fiverr", observations: [a, b] },
  ]);
  assert.equal(entry.gig.queue, 2);
  assert.equal(entry.gig.favorites, 3);
  assert.equal(entry.inherited.tags.source.pageUrl, url);
});
