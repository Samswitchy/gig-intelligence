import Papa from "papaparse";
import { z } from "zod";

const count = z.number().int().min(0).max(1e9);
const name = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine((v) => !/^[-=+@＝＋－＠]|[\u0000-\u001f]/u.test(v));
export const keyword = z.object({
  name,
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
  .object({
    date: z.iso.date(),
    impressions: count,
    clicks: count,
    orders: count,
    revenue: z.number().nonnegative().max(1e9),
  })
  .refine((x) => x.clicks <= x.impressions && x.orders <= x.clicks);
export type Metric = z.infer<typeof metric>;
export function rates(m: Metric) {
  const percent = (n: number, d: number) =>
    d ? ((100 * n) / d).toFixed(1) + "%" : "—";
  return {
    ctr: percent(m.clicks, m.impressions),
    conversion: percent(m.orders, m.clicks),
  };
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
  if (
    errors.length ||
    data
      .shift()
      ?.map((x) => x.trim())
      .join(",") !== header ||
    !data.length ||
    data.length > 500
  )
    throw Error("Use the five template columns and 1–500 rows.");
  const seen = new Set<string>();
  return data.map((row, i) => {
    const [name, volume, growth, competition, trend] = row.map((x) => x.trim());
    const number = (s: string) => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN);
    const parsed = keyword.safeParse({
      name,
      volume: number(volume),
      growth: number(growth),
      competition,
      trend: trend?.split("|").map(number),
    });
    const id = name.toLowerCase();
    if (row.length !== 5 || !parsed.success || seen.has(id))
      throw Error("Invalid or duplicate keyword at record " + (i + 1));
    seen.add(id);
    return parsed.data;
  });
}
export function exportCSV(rows: Keyword[]) {
  return Papa.unparse([
    header.split(","),
    ...rows.map((k) => [
      k.name,
      k.volume,
      k.growth,
      k.competition,
      k.trend.join("|"),
    ]),
  ]);
}
