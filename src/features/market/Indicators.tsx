import { analyzeMarket, changes, comparable } from "./engine";
import type { Session } from "./model";
export const value = (v: number | null, unit = "") =>
  v === null ? "Unknown" : Number(v.toFixed(2)) + unit;
const percent = (v: number | null) =>
  v === null ? "Unknown" : value(v * 100, "%");
export function Indicators({
  data,
  current,
  all,
  tier,
}: {
  data: ReturnType<typeof analyzeMarket>;
  current: Session;
  all: Session[];
  tier: string;
}) {
  const others = all.filter(
    (s) =>
      comparable(current, s) &&
      Date.parse(s.createdAt) < Date.parse(current.createdAt),
  );
  return (
    <>
      <section className="chart space-y-3">
        <div className="flex justify-between items-center">
          <b>Sample saturation</b>
          <span>{data.n} listings</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries({
            "Known sellers": data.sellerCount ?? "Unknown",
            "Listings per seller": value(data.perSeller),
            "Keyword share": percent(data.saturation),
            "Positive queues": percent(data.positiveQueue),
            "Median USD": value(data.median),
            "Top review share": percent(data.concentration),
          }).map(([label, metric]) => (
            <div key={label}>
              <div className="text-xs text-emerald-100">{label}</div>
              <strong className="text-xl">{metric}</strong>
            </div>
          ))}
        </div>
        <div>
          {tier} prices · P25 {value(data.p25)} / P75 {value(data.p75)} USD
        </div>
        <div className="text-xs">
          Observed{" "}
          {data.dates.length
            ? data.dates[0] +
              (data.dates.length > 1 ? " – " + data.dates.at(-1) : "")
            : "dates unknown"}
        </div>
      </section>
      <section className="card row">
        <h2>Research freshness</h2>
        <p>
          {data.freshness.recent}/{data.n} observed in the past 30 days ·{" "}
          {data.freshness.older} older · {data.freshness.unknown} missing or
          future dates
        </p>
      </section>
      <details className="card row" open>
        <summary>Known metrics · {data.n} listings</summary>
        {Object.entries(data.coverage).map(([label, n]) => (
          <div key={label} className="flex justify-between mt-2">
            <span>{label}</span>
            <b>
              {n}/{data.n}
            </b>
          </div>
        ))}
        <p className="mt-3">
          Only known values enter ratios. Top review share uses listing reviews.
          Visible queues do not measure sales. These observations describe your
          sample only.
        </p>
      </details>
      <details className="card row">
        <summary>Changes since earlier sessions</summary>
        {!others.length && (
          <p>
            No earlier session matches this marketplace, keyword, scope and
            sampling method.
          </p>
        )}
        {others.map((old) => {
          const delta = changes(current, old, tier)!;
          const pct = (v: number | null) =>
            v === null ? "Unknown" : value(v * 100, " pp");
          return (
            <div key={old.id} className="mt-3">
              <b>Compared with {old.createdAt}</b>
              <p>
                {data.n} vs {delta.previous.n} listings ·{" "}
                {delta.previous.dates[0] ?? "Observation date unknown"} to{" "}
                {delta.previous.dates.at(-1) ?? "unknown"}
              </p>
              <p>
                Median change {value(delta.median, " USD")} · Known sellers{" "}
                {value(delta.sellers)} · Tag share {pct(delta.saturation)} ·
                Positive queues {pct(delta.queue)}
              </p>
              <small>
                Differences use session creation order. Coverage and sample
                composition can change.
              </small>
            </div>
          );
        })}
      </details>
    </>
  );
}
