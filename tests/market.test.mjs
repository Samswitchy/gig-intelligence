import test from "node:test";
import assert from "node:assert/strict";
import {
  manual,
  selection,
  authorized,
} from "../src/features/market/provider.ts";
import { session, serialize } from "../src/features/market/model.ts";
import {
  latest,
  percentile,
  analyzeMarket,
  changes,
  comparable,
  normalize,
  gaps,
} from "../src/features/market/engine.ts";
import { migrate, restore, backup } from "../src/lib/workspace.ts";
import { repository } from "../src/lib/storage.ts";

function record(listing, extra = {}) {
  const form = new FormData();
  for (const [key, v] of Object.entries({
    listing,
    confidence: "medium",
    reviewScope: "unknown",
    ratingScope: "unknown",
    ...extra,
  }))
    form.set(key, String(v));
  return manual.read(form);
}
const first = record("a", {
  seller: "One",
  tags: "Art, ART, Digital Art",
  queue: 0,
  reviews: 6,
  reviewScope: "listing",
  BasicScope: "portrait",
  BasicPrice: 10,
});
const second = record("B", {
  seller: "one",
  tags: "art, Vector Art",
  queue: 2,
  reviews: 2,
  reviewScope: "listing",
  BasicPrice: 30,
  BasicScope: "Portrait",
});
const third = record("C", {
  seller: "two",
  reviews: 900,
  reviewScope: "seller",
  BasicScope: "video",
  BasicPrice: 400,
});
const sample = session.parse({
  id: "s1",
  version: 1,
  keyword: "Art",
  market: "Demo",
  scope: "Portrait",
  method: "First page",
  createdAt: "2026-01-02T00:00:00Z",
  importedAt: null,
  observations: [first, second, third],
});
test("normalized tags count a listing once and cluster shared tokens", () => {
  const a = analyzeMarket(sample, "Basic");
  assert.equal(normalize("  ＡRT  Studio "), "art studio");
  assert.deepEqual(a.tags[0], ["art", 2]);
  assert.equal(a.saturation, 1);
  assert.equal(a.coverage.Tags, 2);
  assert.deepEqual(a.related, [
    ["digital art", 1],
    ["vector art", 1],
  ]);
  assert.deepEqual(a.clusters[0], [
    "art",
    ["art", "digital art", "vector art"],
  ]);
  assert.deepEqual(gaps([" Art "], first.gig.tags), {
    overlap: ["art"],
    missing: ["digital art"],
  });
  assert.equal(gaps(["art"], null), null);
});
test("distinct sellers, scoped pricing, queue coverage and listing-only review concentration", () => {
  const a = analyzeMarket(sample, "Basic");
  assert.equal(a.sellerCount, 2);
  assert.equal(a.perSeller, 1.5);
  assert.equal(a.positiveQueue, 0.5);
  assert.equal(a.coverage["Visible queue"], 2);
  assert.equal(a.concentration, 0.75);
  assert.deepEqual([a.p25, a.median, a.p75], [15, 20, 25]);
  assert.equal(analyzeMarket(sample, "Premium").median, null);
  assert.equal(percentile([], 0.5), null);
});
test("old observations stay in history but never inflate the current sample", () => {
  const old = record("A", { when: "2020-01-01T00:00", queue: 99 });
  const newer = record("a", { when: "2021-01-01T00:00", queue: 0 });
  assert.deepEqual(latest([newer, old]), [newer]);
  assert.equal(
    analyzeMarket({ ...sample, observations: [newer, old] }, "Basic")
      .positiveQueue,
    0,
  );
});
test("partial metrics, no known seller, zero and empty tag list stay distinct", () => {
  const r = record("id", { favorites: 0, emptyTags: true });
  assert.equal(r.gig.favorites, 0);
  assert.equal(r.gig.tags.length, 0);
  const a = analyzeMarket({ ...sample, observations: [r] }, "Basic");
  assert.equal(a.saturation, 0);
  for (const k of [
    "sellerCount",
    "perSeller",
    "concentration",
    "positiveQueue",
    "median",
  ])
    assert.equal(a[k], null);
  assert.equal(
    analyzeMarket({ ...sample, observations: [] }, "Basic").saturation,
    null,
  );
});
test("historical comparison requires matching research dimensions", () => {
  const previous = {
    ...sample,
    id: "s0",
    createdAt: "2026-01-01T00:00:00Z",
    observations: [first],
  };
  assert.equal(changes(sample, previous, "Basic").median, 10);
  for (const k of ["scope", "market", "keyword", "method"])
    assert.equal(comparable(sample, { ...previous, [k]: "other" }), false);
});
test("parser rejects unsupported or multiple cards and leaves abbreviated counts unknown", () => {
  assert.throws(() => selection.read("new design: 5"));
  assert.throws(() => selection.read("Listing ID: A\nListing ID: B"));
  assert.deepEqual(
    selection.read("Seller: A\nFavorites: 1k\nVisible queue: 0"),
    { seller: "A", queue: "0" },
  );
});
test("authorized imports preserve references and reject mock, duplicates and invalid metrics", () => {
  const text = serialize(sample);
  const imported = authorized.read(text);
  assert.deepEqual(imported.observations, sample.observations);
  assert.ok(imported.importedAt);
  for (const bad of [
    text.replace('"observed"', '"mock"'),
    text.replace('"queue":0', '"queue":-1'),
    "{",
  ])
    assert.throws(() => authorized.read(bad));
  assert.throws(() => serialize({ ...sample, observations: [first, first] }));
});
test("v3 loads and rewrites once, restores old backups, and round-trips session provenance", async () => {
  const { sessions, ...prior } = migrate({
    saved: ["art"],
    gigs: ["Legacy title"],
    compact: true,
    month: true,
  });
  const v3 = { ...prior, version: 3 };
  let raw = v3,
    writes = 0;
  const store = repository({
    read: async () => raw,
    write: async (v) => {
      writes++;
      raw = v;
    },
    lock: (fn) => fn(),
  });
  const next = await store.load();
  assert.deepEqual(next, { ...prior, sessions: [] });
  await store.load();
  assert.equal(writes, 1);
  assert.deepEqual(
    restore(JSON.stringify({ format: "gig-intelligence", workspace: v3 })).gigs,
    next.gigs,
  );
  const saved = await store.commit(next, { sessions: [sample] });
  assert.deepEqual(restore(backup(saved)).sessions, [sample]);
  await assert.rejects(store.commit(saved, { sessions: [sample, sample] }));
  assert.deepEqual(raw, saved);
});
test("two session edits merge independently but conflicting writes preserve the stored history", async () => {
  let state = migrate(undefined);
  const base = { ...state, sessions: [sample, { ...sample, id: "second" }] };
  state = base;
  const store = repository({
    read: async () => state,
    write: async (w) => {
      state = w;
    },
    lock: (fn) => fn(),
  });
  function add(index, listing) {
    return store.commit(base, {
      sessions: base.sessions.map((s, i) =>
        i === index
          ? { ...s, observations: [...s.observations, record(listing)] }
          : s,
      ),
    });
  }
  await add(0, "new");
  await add(1, "other");
  await assert.rejects(add(0, "conflicting"));
  assert.deepEqual(
    state.sessions.map((s) => s.observations.at(-1).gig.id),
    ["new", "other"],
  );
});
test("ambiguous price tiers, unknown scope and aggregate seller ratings stay outside the comparison", () => {
  const row = structuredClone(first);
  row.gig.packages.push(row.gig.packages[0]);
  row.gig.rating = 5;
  row.gig.ratingScope = "seller";
  const a = analyzeMarket(
    { ...sample, observations: [row, record("b", { BasicPrice: 80 })] },
    "Basic",
  );
  assert.equal(a.median, null);
  assert.equal(a.coverage["Listing rating"], 0);
});

import { marketplace } from "../src/features/market/page.ts";
import { badges } from "../src/features/market/quick.ts";
import { evidence } from "../src/features/market/engine.ts";
import { estimate } from "../src/lib/research.ts";
test("canonical public URL previews discard unrelated parameters and reject private routes", () => {
  const url = "https://www.fiverr.com/search/gigs?query=art%20work";
  assert.equal(marketplace(url + "&token=secret#ignored").url, url);
  for (const u of [
    "http://fiverr.com",
    "https://fiverr.com.example",
    "https://x@fiverr.com",
    "https://www.fiverr.com/inbox/private-thread",
  ])
    assert.equal(marketplace(u), null);
  const context = {
    url,
    unit: "freelancers",
    count: 0,
    observedAt: sample.createdAt,
    source: "reviewed",
  };
  assert.deepEqual(
    authorized.read(serialize({ ...sample, context })).context,
    context,
  );
  assert.throws(() =>
    serialize({ ...sample, context: { ...context, url: url + "&token=x" } }),
  );
});
test("badge fields preserve known zero, scope and absence", () => {
  const b = badges(
    record("a", {
      url: "https://www.fiverr.com/studio/design-art?tracking=x",
      queue: 0,
      reviews: 3,
      reviewScope: "seller",
    }),
  );
  assert.equal(b.path, "/studio/design-art");
  assert.match(b.text, /Queue 0 · 3 reviews \(seller\)/);
  assert.doesNotMatch(b.text, /Favorites/);
  assert.equal(badges(first), null);
});
test("starting prices are explicit and confidence uses distinct listings", () => {
  const rows = Array.from({ length: 10 }, (_, i) =>
    record(i, {
      seller: "studio",
      tags: "art",
      when: sample.createdAt,
      startingUSD: i,
    }),
  );
  const stats = (observations) =>
    evidence(analyzeMarket({ ...sample, observations }, "Basic"));
  assert.deepEqual(stats([first]).quartiles, [null, null, null]);
  assert.deepEqual(stats(rows).quartiles, [2.25, 4.5, 6.75]);
  assert.equal(stats(rows).confidence, "Moderate");
  assert.equal(stats(Array(10).fill(rows[0])).confidence, "Limited");
  assert.equal(stats([]).confidence, "Unknown");
});
test("mock keyword evidence cannot generate opportunity scores", () => {
  assert.equal(
    estimate({
      source: { kind: "mock" },
      volume: 99999,
      growth: 90,
      competition: "Low",
    }),
    null,
  );
});

import { parseVisible } from "../src/features/market/visible.ts";
test("single visible listing retains known zero and explicit units", () => {
  const raw = {
    title: "Mobile app",
    url: "https://www.fiverr.com/studio/build-mobile-app",
    labels: ["1,250 freelancers available"],
    lines: [
      "0 orders in queue",
      "Starting at US$25",
      "Gig tags: app, mobile",
      "12 listing reviews",
    ],
  };
  const { item, count, unit } = parseVisible(raw, sample.createdAt);
  assert.equal(count, 1250);
  assert.equal(unit, "freelancers");
  assert.equal(item.gig.queue, 0);
  assert.equal(item.gig.startingUSD, 25);
  assert.equal(item.gig.favorites, null);
  assert.equal(item.gig.seller.id, "studio");
  assert.doesNotMatch(badges(item, ["queue", "tags"]).text, /Queue|mobile/);
  assert.equal(
    parseVisible({ ...raw, labels: ["1,000+ results"] }, sample.createdAt)
      .count,
    null,
  );
  assert.equal(
    parseVisible(
      { ...raw, labels: ["2 results", "3 results"] },
      sample.createdAt,
    ).count,
    null,
  );
  assert.equal(
    parseVisible({ ...raw, url: "https://example.org" }, sample.createdAt).item,
    null,
  );
});

test("page source preserves seller name, level and metric scopes without guessing", () => {
  const input = {
    title: "Design",
    url: "https://www.fiverr.com/studio/design-art",
    labels: ["45 services available"],
    lines: [
      "Seller: Studio A",
      "Level 2",
      "Rating: 4.7",
      "1,230 seller reviews",
      "From $25",
      "Gig tags: illustration, art",
    ],
  };
  const { item, unit } = parseVisible(input, sample.createdAt);
  assert.equal(item.provider, "page");
  assert.equal(unit, "listings");
  assert.equal(item.gig.seller.name, "Studio A");
  assert.equal(item.gig.seller.level, "Level 2");
  assert.equal(item.gig.rating, 4.7);
  assert.equal(item.gig.ratingScope, "unknown");
  assert.equal(item.gig.reviews, 1230);
  assert.equal(item.gig.reviewScope, "seller");
  assert.equal(item.gig.startingUSD, null);
  assert.deepEqual(badges(item).tags, ["illustration", "art"]);
  assert.match(badges(item).label, /page.*2026-01-02/);
  const old = record("old-id", { url: input.url + "?ref=something" });
  assert.equal(latest([old, item]).length, 1);
  assert.equal(
    authorized.read(serialize({ ...sample, observations: [item] }))
      .observations[0].gig.seller.name,
    "Studio A",
  );
});

import { normalizeCard, parsePrice } from "../src/features/market/reader.ts";
import { duplicateObservation } from "../src/features/market/engine.ts";
const card = {
  url: "https://www.fiverr.com/studio/create-art",
  title: "Artwork",
  labels: ["120,000+ results"],
  lines: [
    "From $30",
    "Rating: 4.9 (31)",
    "1,002 favorites",
    "0 orders in queue",
    "Gig tags: Art, art",
  ],
};
test("one normalized model powers badges and saved card evidence", () => {
  const { item, count } = parseVisible(card, sample.createdAt);
  assert.deepEqual(item.gig, normalizeCard(card));
  assert.equal(item.gig.favorites, 1002);
  assert.equal(item.gig.reviews, 31);
  assert.equal(item.gig.reviewScope, "unknown");
  assert.equal(item.gig.startingPrice.currency, null);
  assert.equal(item.gig.startingUSD, null);
  assert.equal(count, null);
  assert.match(badges(item).text, /From \$30/);
  assert.equal(
    analyzeMarket({ ...sample, observations: [item] }, "Basic").tags[0][1],
    1,
  );
  assert.equal(duplicateObservation([item], { ...item, id: "other" }), true);
});
test("currency labels round trip and only confirmed USD enters dollar distributions", () => {
  const entries = ["CA$12.50", "€15", "USD 1,200", "AU$9", "£20", "$99"].map(
    (label, i) =>
      parseVisible(
        { ...card, url: card.url + i, lines: ["From " + label] },
        sample.createdAt,
      ).item,
  );
  assert.deepEqual(
    entries.map((o) => o.gig.startingPrice.currency),
    ["CAD", "EUR", "USD", "AUD", null, null],
  );
  const sessionData = { ...sample, observations: entries };
  assert.deepEqual(
    authorized.read(serialize(sessionData)).observations,
    entries,
  );
  assert.deepEqual(
    evidence(analyzeMarket(sessionData, "Basic")).prices,
    [1200],
  );
  assert.equal(parsePrice("From $12,50"), null);
  entries[0].gig.startingUSD = 12.5;
  assert.throws(() => serialize(sessionData));
});
test("coverage and freshness exclude repeats, future dates and missing timestamps", () => {
  const now = Date.parse(sample.createdAt);
  const observations = [
    first,
    first,
    ...[-31, -30, 1].map((i) =>
      record("age" + i, { when: new Date(now + i * 86400000).toISOString() }),
    ),
  ];
  const d = analyzeMarket({ ...sample, observations }, "Basic", now);
  assert.deepEqual(d.freshness, { recent: 1, older: 1, unknown: 2 });
  assert.equal(d.coverage["Listing reviews"], 1);
});
test("separate review scopes, abbreviations and ambiguous prices remain unknown", () => {
  const g = normalizeCard({
    ...card,
    lines: [
      "3 seller reviews",
      "5 listing reviews",
      "1K favorites",
      "From CA$30",
      "From USD 40",
    ],
  });
  assert.equal(g.reviews, 5);
  assert.equal(g.reviewScope, "listing");
  assert.equal(g.seller.reviews, 3);
  assert.equal(g.favorites, null);
  assert.equal(g.startingPrice, null);
});
test("review provenance survives session export and rejects noncanonical page URLs", () => {
  const url = "https://www.fiverr.com/search/gigs?query=art";
  const { item } = parseVisible(card, sample.createdAt, url);
  assert.equal(
    authorized.read(serialize({ ...sample, observations: [item] }))
      .observations[0].source.pageUrl,
    url,
  );
  assert.equal(
    parseVisible(card, sample.createdAt, url + "&private=bad").item,
    null,
  );
});
