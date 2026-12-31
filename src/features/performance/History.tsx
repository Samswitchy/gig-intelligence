import { useState } from "react";
import type { Controls, Workspace } from "../../lib/storage";
import { metric, rates, type Metric } from "../../lib/research";
import { Trend } from "../../components/Trend";
const labels = {
  impressions: "Impressions",
  clicks: "Clicks",
  orders: "Orders",
  revenue: "Revenue (USD)",
};
const fields = Object.keys(labels) as (keyof typeof labels)[];
export function History({
  gig,
  data,
  update,
}: Controls & { gig: Workspace["gigs"][number] }) {
  const [error, report] = useState("");
  const [field, select] = useState<keyof typeof labels>("clicks");
  const rows = gig.history;
  function replace(history: Metric[]) {
    update({
      gigs: data.gigs.map((g) => (g.id === gig.id ? { ...g, history } : g)),
    });
  }
  return (
    <details className="space-y-3">
      <summary>Performance · {rows.length} days</summary>
      <p>
        Enter daily totals from your own analytics. Missing days are skipped.
      </p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const result = metric.safeParse({
            date: form.get("date"),
            ...Object.fromEntries(fields.map((k) => [k, Number(form.get(k))])),
          });
          if (!result.success)
            return report(
              "Check the date and totals. Orders cannot exceed clicks, and clicks cannot exceed impressions.",
            );
          const entry = result.data;
          if (
            rows.some((r) => r.date === entry.date) &&
            !confirm("Replace this day’s totals?")
          )
            return;
          replace(
            [...rows.filter((r) => r.date !== entry.date), entry].sort((a, b) =>
              a.date.localeCompare(b.date),
            ),
          );
          report("");
          e.currentTarget.reset();
        }}
      >
        <label>
          Date
          <input name="date" required type="date" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          {fields.map((k) => (
            <label key={k}>
              {labels[k]}
              <input
                type="number"
                required
                name={k}
                min="0"
                step={k === "revenue" ? ".01" : "1"}
              />
            </label>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary">Save day</button>
      </form>
      {rows.length > 0 && (
        <>
          <select
            aria-label="Chart metric"
            value={field}
            onChange={(e) => select(e.target.value as typeof field)}
          >
            {fields.map((k) => (
              <option key={k} value={k}>
                {labels[k]}
              </option>
            ))}
          </select>
          <Trend
            values={rows.map((r) => r[field])}
            label={labels[field] + " by recorded day"}
          />
          {rows
            .slice()
            .reverse()
            .map((r) => (
              <div key={r.date} className="border-t border-slate-200 pt-2">
                <b>
                  {r.date} · ${r.revenue.toFixed(2)}
                </b>
                <p>
                  {r.impressions} views · {r.clicks} clicks · {r.orders} orders
                </p>
                <p>
                  CTR {rates(r).ctr} · Conversion {rates(r).conversion}
                </p>
                <button
                  className="link"
                  onClick={() => {
                    if (confirm("Remove this day?"))
                      replace(rows.filter((x) => x !== r));
                  }}
                >
                  Remove day
                </button>
              </div>
            ))}
        </>
      )}
    </details>
  );
}
