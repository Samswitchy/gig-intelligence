import {
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  Lightbulb,
  ArrowRight,
} from "lucide-react";
import { keywords } from "../features/keywords/mock";

export function KeywordRows({
  rows,
  saved,
  toggle,
}: {
  rows: typeof keywords;
  saved: string[];
  toggle: (name: string) => void;
}) {
  return (
    <div className="card divide-y divide-slate-100">
      {rows.map((k) => (
        <div key={k.name} className="row flex items-center gap-3">
          <div className="flex-1">
            <b>{k.name}</b> · {k.source.kind}
            <small>
              {k.volume?.toLocaleString("en-US") ?? "Unknown"} searches ·{" "}
              {k.competition ?? "Unknown"} competition
            </small>
          </div>
          {k.trend && (
            <svg className="spark" width="56" height="24" aria-hidden>
              <polyline
                points={k.trend
                  .map((v, i) =>
                    [
                      (i * 54) / (k.trend!.length - 1),
                      23 - (v * 21) / Math.max(1, ...k.trend!),
                    ].join(","),
                  )
                  .join(" ")}
                stroke="#009b72"
                strokeWidth="2"
                fill="none"
              />
            </svg>
          )}
          <b className="text-emerald-700 text-xs">
            {k.growth === null
              ? "—"
              : (k.growth > 0 ? "+" : "") + k.growth + "%"}
          </b>
          <button
            aria-label={"Bookmark " + k.name}
            aria-pressed={saved.includes(k.name)}
            onClick={() => toggle(k.name)}
          >
            <Bookmark
              size={18}
              fill={saved.includes(k.name) ? "currentColor" : "none"}
            />
          </button>
        </div>
      ))}
      {!rows.length && <p className="row">No matching keywords.</p>}
    </div>
  );
}

const week = [420, 660, 540, 890, 740, 960, 1240];
const monthData = [
  390,
  480,
  420,
  650,
  540,
  520,
  690,
  770,
  620,
  820,
  720,
  630,
  760,
  940,
  810,
  730,
  880,
  830,
  1050,
  990,
  860,
  920,
  1150,
  ...week,
];
export function Dashboard({
  month,
  setMonth,
  count,
  opportunityCount,
  imported,
  open,
}: {
  month: boolean;
  setMonth: (m: boolean) => void;
  count: number;
  opportunityCount: number;
  imported: number;
  open: (page: "Keywords" | "Opportunities", onlySaved?: boolean) => void;
}) {
  const values = month ? monthData : week;
  const points = values.map((n, i) => [
    (i * 320) / (values.length - 1),
    94 - n / 15,
  ]);
  const path = "M" + points.map((p) => p.join(" ")).join(" L");
  return (
    <>
      {imported ? (
        <section className="chart">
          <h2>{imported} imported keywords</h2>
          <span>30-day search data from your CSV</span>
        </section>
      ) : (
        <section className="chart">
          <div className="flex items-center justify-between gap-1">
            <span>Search volume</span>
            <label className="relative">
              <select
                aria-label="Search period"
                value={month ? 30 : 7}
                onChange={(e) => setMonth(e.target.value === "30")}
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
              </select>
              <ChevronDown
                size={14}
                className="absolute top-2 right-2 pointer-events-none"
              />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <strong className="text-3xl tracking-tight">
              {values.reduce((a, b) => a + b).toLocaleString("en-US")}
            </strong>
            <span className="flex items-center rounded-full bg-emerald-300/15 text-emerald-200 px-2 py-1 text-xs font-bold">
              <ArrowUpRight size={14} />
              {month ? "18.2" : "12.4"}%
            </span>
          </div>
          <svg
            viewBox="0 0 320 96"
            className="w-full overflow-visible"
            role="img"
            aria-label={
              "Daily mock searches, oldest first: " + values.join(", ")
            }
          >
            <defs>
              <linearGradient id="fill" x2="0" y2="1">
                <stop stopColor="#48efb6" stopOpacity=".46" />
                <stop offset="1" stopColor="#48efb6" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[16, 48, 80].map((y) => (
              <path
                key={y}
                d={"M0 " + y + "h320"}
                stroke="#ffffff30"
                strokeDasharray="4 4"
              />
            ))}
            <path d={path + " L320 96 H0 Z"} fill="url(#fill)" />
            <path
              d={path}
              stroke="#59f6bd"
              strokeWidth="3"
              strokeLinejoin="round"
              fill="none"
            />
            <circle
              cx="320"
              cy={points.at(-1)![1]}
              r="4"
              fill="white"
              stroke="#59f6bd"
              strokeWidth="3"
            />
          </svg>
          <div className="flex justify-between text-xs text-emerald-50/75">
            {(month
              ? ["29d ago", "20d", "10d", "Today"]
              : ["6d ago", "4d", "2d", "Today"]
            ).map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
        </section>
      )}
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["Saved keywords", Bookmark, count, "Keywords"],
            ["Opportunities", Lightbulb, opportunityCount, "Opportunities"],
          ] as const
        ).map(([name, Icon, n, page]) => (
          <button
            key={name}
            className="card p-4 text-left"
            onClick={() => open(page, page === "Keywords")}
          >
            <div className="flex items-center justify-between">
              <Icon
                size={31}
                className={
                  page === "Keywords"
                    ? "bg-violet-100 text-violet-700 rounded-lg p-1.5"
                    : "bg-amber-100 text-amber-700 rounded-lg p-1.5"
                }
              />
              <b className="text-2xl">{n}</b>
            </div>
            <div className="mt-2 text-xs font-medium">{name}</div>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between pt-2">
        <h2>Trending keywords</h2>
        <button className="link" onClick={() => open("Keywords")}>
          View all <ArrowRight size={15} />
        </button>
      </div>
    </>
  );
}
