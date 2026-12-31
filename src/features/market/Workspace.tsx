import { useState, useMemo, useEffect } from "react";
import type { Controls } from "../../lib/storage";
import { authorized, tiers } from "./provider";
import { session, serialize, type Session, type Snapshot } from "./model";
import {
  duplicateObservation,
  normalize,
  analyzeMarket,
  gaps,
  equivalent,
} from "./engine";
import { Indicators, value } from "./Indicators";
import { Capture } from "./Capture";

function download(s: Session) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([serialize(s)], { type: "application/json" }),
  );
  link.download = "gig-session.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
function Observation({
  item,
  scope,
  tier,
  mine,
}: {
  item: Snapshot;
  scope: string;
  tier: string;
  mine: string[];
}) {
  const { gig: g, source: s } = item;
  const match = equivalent(g, scope, tier);
  const comparison = gaps(mine, g.tags);
  return (
    <article className="card row space-y-2">
      <h2>{g.title ?? g.id}</h2>
      <p>
        {g.id} · Position {g.position ?? "unknown"} ·{" "}
        {g.seller.name ?? g.seller.id ?? "Unknown seller"} ·{" "}
        {g.seller.country ?? "Unknown country"} ·{" "}
        {g.seller.level ?? "Unknown level"}
      </p>
      <b className="text-emerald-800">
        {match ? value(match.price, " USD") : "No matching terms"} · {tier}
      </b>
      <p>
        {g.startingPrice?.label ??
          "Starting USD " + (g.startingUSD ?? "unknown")}{" "}
        · Seller queue {g.seller.queue ?? "unknown"}{" "}
        {g.seller.status && " · Observed " + g.seller.status} · Favorites{" "}
        {g.favorites ?? "unknown"} · Queue {g.queue ?? "unknown"}
      </p>
      <p>
        Rating ({g.ratingScope}) {g.rating ?? "unknown"} · Reviews (
        {g.reviewScope}) {g.reviews ?? "unknown"}
      </p>
      {g.reviewScope !== "seller" && g.seller.reviews != null && (
        <p>Seller reviews {g.seller.reviews}</p>
      )}
      {Object.entries(item.inherited ?? {}).map(([k, v]) => (
        <p key={k}>
          Saved {k} · {v.provider} · {v.source.observedAt ?? "undated"} ·{" "}
          {v.source.confidence}
        </p>
      ))}
      <p>Tags · {g.tags === null ? "Unknown" : g.tags.join(", ") || "None"}</p>
      {comparison && (
        <p>
          Overlap · {comparison.overlap.join(", ") || "None"}
          <br />
          Missing from baseline · {comparison.missing.join(", ") || "None"}
        </p>
      )}
      <small>
        {s.kind} via {item.provider} · {s.confidence} confidence ·{" "}
        {s.reference ?? "No reference"}
        {s.pageUrl && <> · Reviewed on {s.pageUrl}</>}
        <br />
        Observed {s.observedAt ?? "unknown"} · Recorded {s.recordedAt}
      </small>
      <details>
        <summary>Package terms and URL</summary>
        <p>{g.url ?? "Unknown URL"}</p>
        {!g.packages?.length && <p>Unknown terms</p>}
        {g.packages?.map((p, i) => (
          <p key={i}>
            {p.tier} · {p.scope ?? "Unknown scope"} · {value(p.price, " USD")} ·
            Days {p.deliveryDays ?? "unknown"} · Revisions{" "}
            {p.revisions ?? "unknown"}
          </p>
        ))}
      </details>
    </article>
  );
}

function Sample({ current, data, update }: Controls & { current: Session }) {
  const [tier, choose] = useState("Basic");
  const [filter, setFilter] = useState("");
  const [order, sort] = useState("Position");
  const [only, setOnly] = useState(false);
  const [baseline, setBaseline] = useState("");
  const [limit, show] = useState(20);
  const [historyLimit, showHistory] = useState(20);
  const [tagLimit, showTags] = useState(30);
  const summary = useMemo(() => analyzeMarket(current, tier), [current, tier]);
  const mine = baseline.split(",").map(normalize).filter(Boolean);
  const price = (s: Snapshot) =>
    equivalent(s.gig, current.scope, tier)?.price ?? null;
  const metrics: Record<string, (s: Snapshot) => number | null> = {
    Position: (s) => s.gig.position,
    Price: price,
    Favorites: (s) => s.gig.favorites,
    Queue: (s) => s.gig.queue,
    "Listing reviews": (s) =>
      s.gig.reviewScope === "listing" ? s.gig.reviews : null,
    "Listing rating": (s) =>
      s.gig.ratingScope === "listing" ? s.gig.rating : null,
  };
  const rows = summary.rows
    .filter((o) => {
      const g = o.gig;
      return (
        (!only || price(o) !== null) &&
        [
          g.id,
          g.title,
          g.seller.id,
          g.seller.name ?? null,
          g.seller.country,
          g.seller.level,
          ...(g.tags ?? []),
        ].some((v) => v && normalize(v).includes(normalize(filter)))
      );
    })
    .sort((a, b) => {
      const x = metrics[order](a),
        y = metrics[order](b);
      return x === null
        ? Number(y !== null)
        : y === null
          ? -1
          : ["Price", "Position"].includes(order)
            ? x - y
            : y - x;
    });
  const append = (entry: Snapshot) => {
    if (duplicateObservation(current.observations, entry)) return false;
    const next = session.parse({
      ...current,
      observations: [...current.observations, entry],
    });
    update({
      sessions: data.sessions.map((s) => (s.id === next.id ? next : s)),
    });
    return true;
  };
  return (
    <>
      <section className="card row space-y-1">
        <h2>{current.keyword}</h2>
        <p>
          {current.market} · {current.scope} · {current.method}
        </p>
        <small>
          Created {current.createdAt}{" "}
          {current.importedAt && " · Imported " + current.importedAt}
        </small>
        <div className="flex justify-between pt-3">
          <button className="link" onClick={() => download(current)}>
            Export session
          </button>
          <button
            className="text-red-700"
            onClick={() => {
              if (confirm("Delete this entire research session and history?"))
                update({
                  sessions: data.sessions.filter((s) => s.id !== current.id),
                });
            }}
          >
            Delete session
          </button>
        </div>
      </section>
      <Capture
        profiles={data.rivals.filter((r) => r.source.kind !== "mock")}
        append={append}
      />
      {!summary.n ? (
        <p>No observations yet. Save one listing to begin.</p>
      ) : (
        <>
          <label>
            Package tier
            <select value={tier} onChange={(e) => choose(e.target.value)}>
              {tiers.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <p>
            USD comparisons require the same tier and scope “{current.scope}”.
            Check delivery and revisions individually.
          </p>
          <Indicators
            data={summary}
            current={current}
            all={data.sessions}
            tier={tier}
          />
          <section className="card row space-y-3">
            <h2>Observed seller tags</h2>
            <p>
              Counts are distinct listings with each tag among{" "}
              {summary.coverage.Tags} listings with known tags. Buyer demand is
              unknown.
            </p>
            {!summary.tags.length && <p>No tags recorded.</p>}
            <div className="flex flex-wrap gap-2">
              {summary.tags.slice(0, tagLimit).map(([tag, n]) => (
                <button
                  key={tag}
                  className="rounded-lg bg-emerald-50 p-2 text-emerald-900"
                  onClick={() => setFilter(tag)}
                >
                  {tag} · {n}
                </button>
              ))}
            </div>
            {summary.tags.length > tagLimit && (
              <button className="link" onClick={() => showTags(tagLimit + 30)}>
                More tags
              </button>
            )}
            <details>
              <summary>Related tags and clusters</summary>
              <p>
                Seen with “{current.keyword}” ·{" "}
                {summary.related
                  .map(([t, n]) => t + " (" + n + ")")
                  .join(", ") || "No co-occurrences"}
              </p>
              {summary.clusters.map(([token, terms]) => (
                <p key={token}>
                  <b>{token}</b> · {terms.join(", ")}
                </p>
              ))}
              {!summary.clusters.length && <p>No shared words.</p>}
            </details>
          </section>
          <h2>Competitor comparison</h2>
          <label>
            Use listing as tag baseline
            <select
              value=""
              onChange={(e) =>
                setBaseline(
                  summary.rows
                    .find((r) => r.id === e.target.value)
                    ?.gig.tags?.join(", ") ?? "",
                )
              }
            >
              <option value="">Choose a listing or type below</option>
              {summary.rows
                .filter((r) => r.gig.tags?.length)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.gig.id} · {r.gig.seller.id ?? "unknown"}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Baseline tags for gap analysis
            <input
              type="text"
              value={baseline}
              placeholder="Separate with commas"
              onChange={(e) => setBaseline(e.target.value)}
            />
          </label>
          {mine.length > 0 && (
            <div className="card row">
              <b>Gaps to investigate</b>
              <p>
                {summary.tags
                  .filter(([tag]) => !mine.includes(tag))
                  .slice(0, 5)
                  .map(([tag, n]) => tag + " (" + n + " listings)")
                  .join(" · ") || "No observed gaps"}
              </p>
              <small>
                Based on known seller tags only. Verify relevance and buyer
                demand separately.
              </small>
            </div>
          )}
          <input
            type="search"
            placeholder="Seller, listing, country, level or tag"
            aria-label="Filter competitors"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <label>
            Sort listings
            <select value={order} onChange={(e) => sort(e.target.value)}>
              {Object.keys(metrics).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={only}
              onChange={(e) => setOnly(e.target.checked)}
            />{" "}
            Comparable prices only
          </label>
          <p>
            Matched {rows.length} of {summary.n} latest listings. Filters affect
            this list only.
          </p>
          {rows.slice(0, limit).map((item) => (
            <Observation
              key={item.id}
              {...{ item, tier, mine }}
              scope={current.scope}
            />
          ))}
          {rows.length > limit && (
            <button className="link" onClick={() => show(limit + 20)}>
              More listings
            </button>
          )}
          <details className="space-y-3">
            <summary>All observations ({current.observations.length})</summary>
            {current.observations
              .slice(-historyLimit)
              .reverse()
              .map((item) => (
                <Observation
                  key={item.id}
                  {...{ item, tier, mine }}
                  scope={current.scope}
                />
              ))}
            {current.observations.length > historyLimit && (
              <button
                className="link"
                onClick={() => showHistory(historyLimit + 20)}
              >
                Older observations
              </button>
            )}
          </details>
        </>
      )}
    </>
  );
}

export function MarketWorkspace({
  data,
  update,
  id,
  select,
}: Controls & { id: string; select: (id: string) => void }) {
  const [message, report] = useState("");
  const [loading, busy] = useState(false);
  const current = data.sessions.find((s) => s.id === id) ?? data.sessions[0];
  useEffect(() => {
    if (current && id !== current.id) select(current.id);
  }, [current, id]);
  function add(next: Session) {
    if (data.sessions.some((s) => s.id === next.id))
      return report("Session ID already saved. No changes made.");
    update({ sessions: [next, ...data.sessions] });
    select(next.id);
    report("");
  }
  async function upload(file: File) {
    busy(true);
    try {
      if (file.size > 12_000_000) throw Error();
      const next = authorized.read(await file.text());
      if (
        confirm(
          "Import this authorized session with " +
            next.observations.length +
            " observations?",
        )
      )
        add(next);
    } catch {
      report(
        "Invalid session. Use gig-research-v1 JSON up to 12 MB. No records replaced.",
      );
    } finally {
      busy(false);
    }
  }
  return (
    <div className="market space-y-4">
      <details className="card row space-y-3" open={!current}>
        <summary>New research session</summary>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            const parsed = session.safeParse({
              ...Object.fromEntries(fields),
              version: 1,
              id: crypto.randomUUID(),
              createdAt: new Date().toISOString(),
              importedAt: null,
              observations: [],
            });
            if (!parsed.success)
              return report(
                "Enter a keyword, marketplace, scope and sampling method.",
              );
            add(parsed.data);
            e.currentTarget.reset();
            e.currentTarget.closest("details")!.open = false;
          }}
        >
          {Object.entries({
            keyword: "Research keyword",
            market: "Marketplace",
            scope: "Comparable service scope",
            method: "Sampling method",
          }).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                type="text"
                name={k}
                required
                maxLength={200}
                defaultValue={
                  current?.[k as "keyword" | "market" | "scope" | "method"]
                }
              />
            </label>
          ))}
          <button className="primary">Save session</button>
        </form>
      </details>
      <details>
        <summary>Import authorized session</summary>
        <p>
          Import only your own or licensed records. Exported JSON contains all
          source data. Mock observations are excluded.
        </p>
        <input
          aria-label="Session JSON"
          type="file"
          accept=".json"
          disabled={loading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = "";
          }}
        />
      </details>
      {loading && <p role="status">Validating session…</p>}
      {message && <p role="alert">{message}</p>}
      {current ? (
        <>
          <label>
            Saved sessions
            <select value={current.id} onChange={(e) => select(e.target.value)}>
              {data.sessions.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.keyword} · {s.createdAt}
                </option>
              ))}
            </select>
          </label>
          <Sample
            key={current.id}
            current={current}
            data={data}
            update={update}
          />
        </>
      ) : (
        <p>No sessions yet. Create one or import an authorized file.</p>
      )}
    </div>
  );
}
