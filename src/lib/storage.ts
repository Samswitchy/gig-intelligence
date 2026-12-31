import {
  migrate,
  merge,
  schema,
  Conflict,
  type Workspace,
  type Patch,
} from "./workspace.ts";
export type { Workspace, Patch };
export type Controls = { data: Workspace; update: (patch: Patch) => void };
export const key = "gigWorkspaceV1";
export interface Backend {
  read: () => Promise<unknown>;
  write: (value: Workspace) => Promise<void>;
  lock: <T>(task: () => Promise<T>) => Promise<T>;
}
const local = globalThis.chrome?.storage?.local;
const browser: Backend = {
  async read() {
    return local
      ? (await local.get(key))[key]
      : (localStorage.getItem(key) ?? undefined);
  },
  async write(value) {
    if (local) await local.set({ [key]: value });
    else localStorage.setItem(key, JSON.stringify(value));
  },
  lock: (task) => navigator.locks.request(key, task),
};
function decode(value: unknown) {
  return typeof value === "string" && !local ? JSON.parse(value) : value;
}
export function repository(io: Backend) {
  return {
    raw: io.read,
    load: () =>
      io.lock(async () => {
        const raw = decode(await io.read());
        const data = migrate(raw);
        if (!(
          raw &&
          typeof raw === "object" &&
          "version" in raw &&
          raw.version === 4
        ))
          await io.write(data);
        return data;
      }),
    commit: (base: Workspace, patch: Patch) =>
      io.lock(async () => {
        const current = schema.parse(decode(await io.read()));
        const next = merge(base, patch, current);
        await io.write(next);
        return next;
      }),
    replace: (expected: unknown, replacement: Workspace) =>
      io.lock(async () => {
        if (JSON.stringify(await io.read()) !== JSON.stringify(expected))
          throw new Conflict();
        await io.write(schema.parse(replacement));
      }),
  };
}
export const store = repository(browser);

// Subscribe to the same origin only. The UI refreshes under the read lock.
export function subscribe(notify: () => void) {
  if (local) {
    const onChange = (changes: Record<string, unknown>) => {
      if (key in changes) notify();
    };
    local.onChanged.addListener(onChange);
    return () => local.onChanged.removeListener(onChange);
  }
  const onChange = (event: StorageEvent) => {
    if (event.key === key || event.key === null) notify();
  };
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

// Display options are device preferences, independent of research backups.
const badgeKey = "hiddenBadgeFields";
export async function loadBadgeFields(): Promise<string[]> {
  const raw = local
    ? (await local.get(badgeKey))[badgeKey]
    : JSON.parse(localStorage.getItem(badgeKey) ?? "[]");
  return Array.isArray(raw) ? raw.filter((k) => typeof k === "string") : [];
}
export async function saveBadgeFields(hidden: string[]) {
  if (local) await local.set({ [badgeKey]: hidden });
  else localStorage.setItem(badgeKey, JSON.stringify(hidden));
}

export async function setAutoBadges(enabled: boolean) {
  if (!local) throw Error("Extension required");
  await local.set({ autoBadges: enabled });
}
export function watchAutoBadges(change: (enabled: boolean) => void) {
  if (!local) return;
  let alive = true;
  const listener = (updates: Record<string, chrome.storage.StorageChange>) => {
    if (updates.autoBadges) change(updates.autoBadges.newValue === true);
  };
  local.onChanged.addListener(listener);
  void local.get("autoBadges").then((v) => {
    if (alive) change(v.autoBadges === true);
  });
  return () => {
    alive = false;
    local.onChanged.removeListener(listener);
  };
}

export async function setSavedOverlay(enabled: boolean) {
  if (!local) throw Error("Extension required");
  await local.set({ savedOverlay: enabled });
}
export function watchSavedOverlay(change: (enabled: boolean) => void) {
  if (!local) return;
  let alive = true;
  const listener = (updates: Record<string, chrome.storage.StorageChange>) => {
    if (updates.savedOverlay) change(updates.savedOverlay.newValue === true);
  };
  local.onChanged.addListener(listener);
  void local.get("savedOverlay").then((v) => {
    if (alive) change(v.savedOverlay === true);
  });
  return () => {
    alive = false;
    local.onChanged.removeListener(listener);
  };
}

type DisplaySwitch = "readAnnotations" | "repeatBasics";
export async function setDisplaySwitch(key: DisplaySwitch, value: boolean) {
  if (!local) throw Error("Extension required");
  await local.set({ [key]: value });
}
export function watchDisplaySwitch(
  key: DisplaySwitch,
  change: (value: boolean) => void,
) {
  if (!local) return;
  let pending = true;
  const listener = (updates: Record<string, chrome.storage.StorageChange>) => {
    if (updates[key]) {
      pending = false;
      change(updates[key].newValue === true);
    }
  };
  local.onChanged.addListener(listener);
  void local.get(key).then((v) => {
    if (pending) change(v[key] === true);
  });
  return () => {
    pending = false;
    local.onChanged.removeListener(listener);
  };
}
