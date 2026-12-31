import test from "node:test";
import assert from "node:assert/strict";

test("Chrome local adapter migrates schema 3 and limits subscriptions to workspace writes", async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "chrome");
  const locks = Object.getOwnPropertyDescriptor(navigator, "locks");
  const listeners = new Set();
  const values = {
    gigWorkspaceV1: {
      version: 3,
      epoch: "test",
      saved: ["existing"],
      compact: false,
      month: false,
      gigs: [],
      imports: [],
      custom: false,
      collections: [],
      rivals: [],
      buffer: {
        draft: { title: "unfinished", keyword: "", description: "" },
        editing: null,
      },
    },
  };
  const local = {
    onChanged: {
      addListener: (fn) => listeners.add(fn),
      removeListener: (fn) => listeners.delete(fn),
    },
    async get(key) {
      return { [key]: structuredClone(values[key]) };
    },
    async set(entries) {
      Object.assign(values, structuredClone(entries));
      for (const fn of listeners) fn(entries);
    },
  };
  try {
    Object.defineProperty(globalThis, "chrome", {
      configurable: true,
      value: { storage: { local } },
    });
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: { request: (key, fn) => fn() },
    });
    const { store, subscribe } = await import("../src/lib/storage.ts");
    let events = 0;
    const stop = subscribe(() => events++);
    const data = await store.load();
    assert.equal(values.gigWorkspaceV1.version, 4);
    assert.equal(data.buffer.draft.title, "unfinished");
    assert.equal(events, 1);
    await local.set({ unrelated: true });
    assert.equal(events, 1);
    await store.commit(data, { compact: true });
    assert.equal(events, 2);
    stop();
    assert.equal(listeners.size, 0);
    assert.equal((await store.load()).compact, true);
  } finally {
    if (previous) Object.defineProperty(globalThis, "chrome", previous);
    else delete globalThis.chrome;
    if (locks) Object.defineProperty(navigator, "locks", locks);
    else delete navigator.locks;
  }
});
