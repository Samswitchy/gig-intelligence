import Papa from "papaparse";
import { z } from "zod";

import { source, origin } from "./evidence.ts";
const count = z.number().int().min(0).max(1e9);
const name = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine((v) => !/^[-=+@＝＋－＠]|[\u0000-\u001f]/u.test(v));
export const keyword = z.strictObject({
  name,
  source: source.optional(),
  volume: count,
  growth: z.number().min(-100).max(100000),
  competition: z.enum(["Low", "Medium", "High"]),
  trend: z.array(count).min(2).max(60),
});
export type Keyword = z.infer<typeof keyword>;
export const rival = z.object({
  name,
  service: name,
  price: z.number().positive().max(1e7),
});
export const metric = z
  .strictObject({
    date: z.iso.date(),
    source: source.optional(),
    impressions: count.nullable(),
    clicks: count.nullable(),
    orders: count.nullable(),
    revenue: z.number().nonnegative().max(1e9).nullable(),
  })
  .refine((x) =>
    [x.impressions, x.clicks, x.orders, x.revenue].some((v) => v !== null),
  );
export type Metric = z.infer<typeof metric>;
export function rates(m: Metric) {
  const percent = (n: number | null, d: number | null) =>
    n !== null && d !== null && d > 0 ? ((100 * n) / d).toFixed(1) + "%" : "—";
  return {
    ctr: percent(m.clicks, m.impressions),
    conversion: percent(m.orders, m.clicks),
  };
}
export const partialKeyword = keyword.extend({
  volume: keyword.shape.volume.nullable(),
  growth: keyword.shape.growth.nullable(),
  competition: keyword.shape.competition.nullable(),
  trend: keyword.shape.trend.nullable(),
  source,
});
export type ResearchKeyword = z.infer<typeof partialKeyword>;
export function estimate(k: ResearchKeyword) {
  if (k.source.kind === "mock") return null;
  const { volume, growth, competition, trend } = k;
  if (volume === null || growth === null || competition === null) return null;
  return score({ ...k, volume, growth, competition, trend: trend ?? [] });
}
export function score(k: Keyword) {
  const difficulty = { Low: 20, Medium: 50, High: 80 }[k.competition];
  const demand = Math.min(100, k.volume / 100);
  const momentum = Math.min(100, Math.max(0, 50 + k.growth));
  const opportunity = k.volume
    ? Math.round(0.4 * demand + 0.4 * (100 - difficulty) + 0.2 * momentum)
    : 0;
  return { difficulty, opportunity };
}
const header = "name,volume,growth,competition,trend";
export function readCSV(text: string) {
  const { data, errors } = Papa.parse<string[]>(text, {
    delimiter: ",",
    skipEmptyLines: "greedy",
  });
  const columns = data.shift()?.map((x) => x.trim()) ?? [];
  if (
    errors.length ||
    ![header, header + ",source"].some(
      (h) => JSON.stringify(h.split(",")) === JSON.stringify(columns),
    ) ||
    !data.length ||
    data.length > 500
  )
    throw Error(
      "Use the five template columns, optional source, and 1–500 rows.",
    );
  const seen = new Set<string>();
  const evidence = origin("imported", "CSV", new Date().toISOString());
  return data.map((row, i) => {
    const [name, volume, growth, competition, trend, kind] = row.map((x) =>
      x.trim(),
    );
    const number = (s: string) => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN);
    const parsed = partialKeyword.safeParse({
      source:
        kind === "mock" ? origin("mock", "CSV", evidence.recordedAt) : evidence,
      name,
      volume: volume === "?" ? null : number(volume),
      growth: growth === "?" ? null : number(growth),
      competition: competition === "?" ? null : competition,
      trend: trend === "?" ? null : trend?.split("|").map(number),
    });
    const id = name.toLowerCase();
    if (
      row.length !== columns.length ||
      (kind !== undefined && kind !== "mock" && kind !== "imported") ||
      !parsed.success ||
      seen.has(id)
    )
      throw Error("Invalid or duplicate keyword at record " + (i + 1));
    seen.add(id);
    return parsed.data;
  });
}
export function exportCSV(rows: ResearchKeyword[]) {
  return Papa.unparse([
    [...header.split(","), "source"],
    ...rows.map((k) => [
      k.name,
      k.volume ?? "?",
      k.growth ?? "?",
      k.competition ?? "?",
      k.trend?.join("|") ?? "?",
      k.source.kind === "mock" ? "mock" : "imported",
    ]),
  ]);
}
