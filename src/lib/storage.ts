import { blank, type Draft } from "../features/seo-analyzer/checks";
export type Workspace = {
  saved: string[];
  gigs: (Draft & { id: string })[];
  compact: boolean;
  month: boolean;
};
const initial: Workspace = {
  saved: [],
  gigs: [],
  compact: false,
  month: false,
};
const key = "gigWorkspaceV1";
const local = globalThis.chrome?.storage?.local;

export async function load(): Promise<Workspace> {
  const data = local
    ? (await local.get(key))[key]
    : JSON.parse(localStorage.getItem(key) ?? "null");
  if (data == null) return initial;
  if (
    !Array.isArray(data.gigs) ||
    !data.gigs.every(
      (g: unknown) =>
        typeof g === "string" ||
        (g &&
          typeof g === "object" &&
          ["id", "title", "description", "keyword"].every(
            (k) => typeof (g as Record<string, unknown>)[k] === "string",
          )),
    ) ||
    ![data.saved].every(
      (a) => Array.isArray(a) && a.every((x) => typeof x === "string"),
    ) ||
    typeof data.month !== "boolean" ||
    typeof data.compact !== "boolean"
  )
    throw Error("Invalid workspace");
  return {
    ...data,
    gigs: data.gigs.map((g: string | Workspace["gigs"][number]) =>
      typeof g === "string"
        ? { ...blank, title: g, id: crypto.randomUUID() }
        : g,
    ),
  };
}

export async function save(data: Workspace) {
  if (local) await local.set({ [key]: data });
  else localStorage.setItem(key, JSON.stringify(data));
}
