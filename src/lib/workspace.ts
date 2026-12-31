import { session } from "../features/market/model.ts";
import { z } from "zod";
import { draft, origin, profile } from "./evidence.ts";
import { keyword, metric, rival, partialKeyword } from "./research.ts";
import { blank } from "../features/seo-analyzer/checks.ts";

const unique = (ids: string[]) => new Set(ids).size === ids.length;
const collection = z.strictObject({
  name: z.string(),
  items: z.array(z.string()),
});
const gig = draft.extend({
  id: z.string().min(1),
  history: z
    .array(metric)
    .refine((days) => unique(days.map((day) => day.date))),
});
const common = {
  saved: z.array(z.string()),
  compact: z.boolean(),
  month: z.boolean(),
  custom: z.boolean(),
  collections: z.array(collection),
  imports: z.array(partialKeyword).max(500),
};
const legacy = z.strictObject({
  ...common,
  custom: z.boolean().default(false),
  collections: z.array(collection).default([]),
  imports: z.array(keyword).default([]),
  rivals: z.array(rival.strict()).default([]),
  gigs: z.array(
    z.union([z.string(), gig.extend({ history: z.array(metric).default([]) })]),
  ),
});
const fields = z
  .strictObject({
    ...common,

    epoch: z.string().min(1),
    gigs: z.array(gig),
    rivals: z.array(profile),
    buffer: z.strictObject({ draft, editing: z.string().nullable() }),
  })
  .refine(
    (w) =>
      w.imports.every((k) => ["mock", "imported"].includes(k.source.kind)) &&
      w.gigs.every((g) =>
        g.history.every((day) => day.source?.kind === "observed"),
      ) &&
      w.rivals.every((r) => r.source.kind === "observed") &&
      unique(w.gigs.map((g) => g.id)) &&
      unique(w.rivals.map((r) => r.id)) &&
      unique(w.imports.map((k) => k.name.toLowerCase())) &&
      unique(w.collections.map((c) => c.name)) &&
      (!w.custom || w.imports.length > 0) &&
      (w.buffer.editing === null ||
        w.gigs.some((g) => g.id === w.buffer.editing)),
  );
const v3 = fields.safeExtend({ version: z.literal(3) });
export const schema = fields
  .safeExtend({
    version: z.literal(4),
    sessions: z.array(session),
  })
  .refine((w) => unique(w.sessions.map((s) => s.id)));
export type Workspace = z.infer<typeof schema>;
export type Patch = Partial<Omit<Workspace, "version" | "epoch">>;
export const emptyBuffer = { draft: blank, editing: null };
export function migrate(raw: unknown): Workspace {
  if (raw && typeof raw === "object" && "version" in raw)
    return raw.version === 3
      ? schema.parse({ ...v3.parse(raw), version: 4, sessions: [] })
      : schema.parse(raw);
  const old = legacy.parse(
    raw === undefined
      ? { saved: [], compact: false, month: false, gigs: [] }
      : raw,
  );
  return schema.parse({
    ...old,
    version: 4,
    sessions: [],
    epoch: crypto.randomUUID(),
    buffer: emptyBuffer,
    imports: old.imports.map((k) => ({
      ...k,
      source: k.source ?? origin("imported", "Legacy CSV"),
    })),
    gigs: old.gigs.map((g) =>
      typeof g === "string"
        ? { ...blank, title: g, id: crypto.randomUUID(), history: [] }
        : {
            ...g,
            history: g.history.map((day) => ({
              ...day,
              source: day.source ?? origin("observed", "Legacy manual entry"),
            })),
          },
    ),
    rivals: old.rivals.map(({ name, service, price }) => ({
      name,
      service,
      id: crypto.randomUUID(),
      packages: [
        {
          tier: "Starting price",
          price,
          deliveryDays: null,
          revisions: null,
          scope: null,
        },
      ],
      rating: null,
      reviews: null,
      level: null,
      queue: null,
      url: null,
      source: origin("observed", "Legacy manual entry"),
    })),
  });
}
export function backup(data: Workspace) {
  return JSON.stringify({
    format: "gig-intelligence",
    workspace: schema.parse(data),
  });
}
export function restore(text: string) {
  const file = z
    .strictObject({
      format: z.literal("gig-intelligence"),
      workspace: z.union([schema, v3]),
    })
    .parse(JSON.parse(text));
  return { ...migrate(file.workspace), epoch: crypto.randomUUID() };
}
const equal = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export class Conflict extends Error {}
function reconcile<T>(
  base: T[],
  changed: T[],
  current: T[],
  key: (v: T) => string,
) {
  const before = new Map(base.map((x) => [key(x), x]));
  const after = new Map(changed.map((x) => [key(x), x]));
  const live = new Map(current.map((x) => [key(x), x]));
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(id),
      next = after.get(id),
      now = live.get(id);
    if (equal(old, next)) continue;
    if (!equal(now, old) && !equal(now, next)) throw new Conflict();
    if (next === undefined) live.delete(id);
    else live.set(id, next);
  }
  return Array.from(live.values());
}
// Merge only explicit edits against the locked current snapshot. A restore invalidates every stale editor.
export function merge(base: Workspace, patch: Patch, current: Workspace) {
  if (base.epoch !== current.epoch) throw new Conflict();
  const result = { ...current };
  for (const field of Object.keys(patch) as (keyof Patch)[]) {
    if (
      equal(base[field], current[field]) ||
      equal(patch[field], current[field])
    ) {
      Object.assign(result, { [field]: patch[field] });
    } else if (field === "sessions")
      result.sessions = reconcile(
        base.sessions,
        patch.sessions!,
        current.sessions,
        (s) => s.id,
      );
    else if (field === "gigs")
      result.gigs = reconcile(
        base.gigs,
        patch.gigs!,
        current.gigs,
        (g) => g.id,
      );
    else if (field === "rivals")
      result.rivals = reconcile(
        base.rivals,
        patch.rivals!,
        current.rivals,
        (r) => r.id,
      );
    else if (field === "collections")
      result.collections = reconcile(
        base.collections,
        patch.collections!,
        current.collections,
        (c) => c.name,
      );
    else if (field === "saved")
      result.saved = reconcile(
        base.saved,
        patch.saved!,
        current.saved,
        (s) => s,
      );
    else throw new Conflict();
  }
  return schema.parse(result);
}
