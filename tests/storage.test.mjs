import test from "node:test";
import assert from "node:assert/strict";
import { repository } from "../src/lib/storage.ts";
import { backup, restore, migrate, Conflict } from "../src/lib/workspace.ts";
import {
  estimate,
  metric,
  rates,
  readCSV,
  exportCSV,
} from "../src/lib/research.ts";
import { startingPrice } from "../src/lib/evidence.ts";

const day = {
  date: "2026-04-03",
  clicks: 2,
  orders: 1,
  impressions: 20,
  revenue: 10,
};
const legacy = {
  saved: ["Art"],
  compact: true,
  month: false,
  custom: true,
  collections: [{ name: "Test", items: ["Art"] }],
  imports: [
    { name: "Art", volume: 10, growth: 1, competition: "Low", trend: [1, 3] },
  ],
  rivals: [{ name: "Sample", service: "Art", price: 15 }],
  gigs: [
    {
      id: "1",
      title: "Painting",
      description: "Details",
      keyword: "Art",
      history: [day],
    },
    "Older title",
  ],
};
function fixture(initial = legacy) {
  let raw = structuredClone(initial),
    tail = Promise.resolve();
  const io = {
    read: async () => structuredClone(raw),
    write: async (value) => {
      raw = structuredClone(value);
    },
    lock: (task) => {
      const next = tail.then(task);
      tail = next.catch(() => {});
      return next;
    },
  };
  return { io, store: repository(io) };
}
test("legacy migration preserves all domains and is idempotent", async () => {
  const { store } = fixture();
  const w = await store.load();
  assert.deepEqual(await store.load(), w);
  for (const k of ["saved", "compact", "month", "custom", "collections"])
    assert.deepEqual(w[k], legacy[k]);
  assert.equal(w.gigs[1].title, "Older title");
  assert.equal(w.gigs[0].history[0].revenue, 10);
  assert.equal(w.gigs[0].description, "Details");
  assert.equal(w.imports[0].source.kind, "imported");
  assert.equal(w.imports[0].source.observedAt, null);
  assert.equal(w.rivals[0].queue, null);
  assert.equal(startingPrice(w.rivals[0]), 15);
});
test("concurrent independent edits merge under the same lock", async () => {
  const { store } = fixture();
  const w = await store.load();
  const edit = (i) =>
    store.commit(w, {
      gigs: w.gigs.map((g, j) => (i === j ? { ...g, title: "edited" + i } : g)),
    });
  await Promise.all([
    edit(0),
    edit(1),
    store.commit(w, { compact: false }),
    store.commit(w, { saved: ["Art", "New"] }),
  ]);
  const current = await store.load();
  assert.deepEqual(
    current.gigs.map((g) => g.title),
    ["edited0", "edited1"],
  );
  assert.equal(current.compact, false);
  assert.equal(current.saved.length, 2);
});
test("draft persists and a stale editor cannot clobber it", async () => {
  const { store } = fixture();
  const w = await store.load();
  const buffer = {
    editing: "1",
    draft: { title: "Draft", description: "Unfinished", keyword: "Art" },
  };
  await store.commit(w, { buffer });
  await assert.rejects(
    store.commit(w, { buffer: { ...buffer, editing: null } }),
    Conflict,
  );
  assert.deepEqual((await store.load()).buffer, buffer);
});
test("corruption and future versions remain available for raw rescue", async () => {
  for (const bad of [
    "{",
    null,
    { ...legacy, version: 5 },
    { ...legacy, gigs: [{}] },
  ]) {
    const { store } = fixture(bad);
    await assert.rejects(store.load());
    assert.deepEqual(await store.raw(), bad);
    await store.replace(bad, migrate(undefined));
    assert.equal((await store.load()).version, 4);
  }
});
test("restore validates before replacement and fences pending writers", async () => {
  const { store } = fixture();
  const w = await store.load();
  const text = backup(w);
  const restored = restore(text);
  assert.deepEqual({ ...restored, epoch: w.epoch }, w);
  for (const bad of [
    "null",
    "{",
    text.replace('"version":4', '"version":9'),
    text.replace('"saved"', '"missing"'),
  ])
    assert.throws(() => restore(bad));
  assert.deepEqual(await store.raw(), w);
  await store.replace(w, restored);
  await assert.rejects(store.commit(w, { month: true }), Conflict);
  await assert.rejects(store.replace(w, restored), Conflict);
});
test("a failed migration write keeps the original snapshot", async () => {
  const { io, store } = fixture();
  io.write = async () => {
    throw Error("quota");
  };
  await assert.rejects(store.load(), /quota/);
  assert.deepEqual(await store.raw(), legacy);
});
test("unknown values and mock provenance survive CSV round trips", () => {
  const [row] = readCSV(
    "name,volume,growth,competition,trend,source\nArt,?,0,Low,?,mock",
  );
  assert.equal(row.volume, null);
  assert.equal(row.growth, 0);
  assert.equal(estimate(row), null);
  assert.equal(readCSV(exportCSV([row]))[0].source.kind, "mock");
  assert.equal(startingPrice({ packages: [{ price: null }] }), null);
});
test("daily attribution allows delayed orders and unknown counts", () => {
  const delayed = metric.parse({ ...day, orders: 4, impressions: null });
  assert.deepEqual(rates(delayed), { ctr: "—", conversion: "200.0%" });
  assert.equal(
    rates(metric.parse({ ...day, clicks: 0, orders: 4 })).conversion,
    "—",
  );
  assert.equal(rates({ ...day, orders: null }).conversion, "—");
});
test("incompatible edits to a single gig are rejected without changing its history", async () => {
  const { store } = fixture();
  const w = await store.load();
  const change = (title) =>
    store.commit(w, {
      gigs: w.gigs.map((g, i) => (i === 0 ? { ...g, title } : g)),
    });
  await change("First");
  await assert.rejects(change("Second"), Conflict);
  const first = (await store.load()).gigs[0];
  assert.equal(first.title, "First");
  assert.equal(first.history[0].orders, 1);
});
test("restore rejects missing evidence, duplicate IDs and stale editor targets", () => {
  const w = migrate(legacy);
  for (const patch of [
    { gigs: [w.gigs[0], w.gigs[0]] },
    { rivals: [{ ...w.rivals[0], source: null }] },
    { buffer: { ...w.buffer, editing: "missing" } },
  ]) {
    assert.throws(() =>
      restore(
        JSON.stringify({
          format: "gig-intelligence",
          workspace: { ...w, ...patch },
        }),
      ),
    );
  }
});
