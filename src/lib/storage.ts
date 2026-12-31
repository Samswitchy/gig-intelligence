import { z } from "zod";
import { keyword, rival, metric } from "./research";
import { blank } from "../features/seo-analyzer/checks";
const gig = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  keyword: z.string(),
  history: z.array(metric).default([]),
});
const schema = z.object({
  saved: z.array(z.string()),
  compact: z.boolean(),
  month: z.boolean(),
  gigs: z.array(
    z.union([
      z
        .string()
        .transform((title) => ({
          ...blank,
          title,
          id: crypto.randomUUID(),
          history: [],
        })),
      gig,
    ]),
  ),
  imports: z.array(keyword).default([]),
  custom: z.boolean().default(false),
  collections: z
    .array(z.object({ name: z.string(), items: z.array(z.string()) }))
    .default([]),
  rivals: z.array(rival).default([]),
});
export type Workspace = z.output<typeof schema>;
const key = "gigWorkspaceV1";
const local = globalThis.chrome?.storage?.local;
export async function load(): Promise<Workspace> {
  const data = local
    ? (await local.get(key))[key]
    : JSON.parse(localStorage.getItem(key) ?? "null");
  return schema.parse(
    data ?? { saved: [], compact: false, month: false, gigs: [] },
  );
}
export async function save(data: Workspace) {
  if (local) await local.set({ [key]: data });
  else localStorage.setItem(key, JSON.stringify(data));
}
export type Controls = {
  data: Workspace;
  update: (patch: Partial<Workspace>) => void;
};
