import { keywords } from "../features/keywords/mock";
import { competitors } from "../features/competitors/mock";
import { analyzeMarket, evidence, equivalent } from "../features/market/engine";
import { Indicators, value } from "../features/market/Indicators";
import type { Session } from "../features/market/model";

export function Dashboard({
  demo,
  page,
  current,
  sessions,
  select,
  open,
  optimize,
}: {
  demo: boolean;
  page: string;
  current?: Session;
  sessions: Session[];
  select: (id: string) => void;
  open: () => void;
  optimize: (term: string) => void;
}) {
  if (demo)
    return (
      <section className="card row space-y-3">
        <h2>Fictional demo · read only</h2>
        {keywords.map((k) => (
          <p key={k.name}>
            {k.name} · {k.volume} example searches
          </p>
        ))}
        {competitors.map((c) => (
          <p key={c.name}>
            {c.name} · {c.service} · ${c.price}
          </p>
        ))}
      </section>
    );
  if (!current)
    return (
      <section className="card row space-y-3">
        <h2>No saved research yet</h2>
        <p>
          Create a session to review public listings or import authorized
          observations.
        </p>
        <button className="primary" onClick={open}>
          Open Research Workspace
        </button>
      </section>
    );
  const d = analyzeMarket(current, "Basic"),
    e = evidence(d),
    c = current.context;
  const ideas = page === "Opportunities";
  const terms = ideas ? d.related : d.tags;
  return (
    <div className="market space-y-4 break-words">
      <section className="card row space-y-2">
        <label>
          Saved sessions ({sessions.length})
          <select value={current.id} onChange={(ev) => select(ev.target.value)}>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.keyword} · {s.createdAt}
              </option>
            ))}
          </select>
        </label>
        <h2>
          {current.keyword} · {current.market}
        </h2>
        <p>
          {current.scope} · {current.method}
        </p>
        <p>
          Displayed freelancers ·{" "}
          {c?.unit === "freelancers" ? (c.count ?? "Unknown") : "Unknown"}
        </p>
        {c && (
          <p className="break-all">
            {c.displayedLabel && (
              <>
                Page label · {c.displayedLabel}
                <br />
              </>
            )}
            Reviewed {c.observedAt} · {c.url} · {c.count ?? "Unknown"} {c.unit}
          </p>
        )}
        <p>
          {current.importedAt &&
            "Session imported " + current.importedAt + " · "}
          {[
            ...new Set(d.rows.map((r) => r.source.kind + " via " + r.provider)),
          ].join(", ") || "No listing evidence"}{" "}
          · Latest known observation {d.dates.at(-1) ?? "Unknown"}
        </p>
        <p>
          Evidence confidence · {e.confidence} ({e.complete}/{d.n} dated
          listings with seller ID, known tags and medium or high confidence).
          Sample only.
        </p>
        <button className="link" onClick={open}>
          Review listings and history →
        </button>
      </section>
      {page === "Dashboard" && (
        <>
          <section className="card row">
            <h2>Starting prices · USD</h2>
            <p>
              P25 / median / P75 ·{" "}
              {e.quartiles.map((n) => value(n)).join(" / ")}
            </p>
            <small>
              {e.prices.length}/{d.n} displayed prices. Basic comparisons below
              require matching scope.
            </small>
          </section>
          <Indicators current={current} data={d} all={sessions} tier="Basic" />
        </>
      )}
      {page === "Competitors" ? (
        <section className="card row space-y-2">
          <h2>Basic · {current.scope}</h2>
          <p>
            {d.n} listings · {d.sellerCount ?? "Unknown"} identified sellers ·
            median {value(d.median, " USD")}
          </p>
          {d.rows.slice(0, 10).map(({ gig: g }) => (
            <p key={g.id}>
              {g.title ?? g.id} ·{" "}
              {g.seller.name ?? g.seller.id ?? "Unknown seller"} ·{" "}
              {g.seller.level ?? "Level unknown"} · Starting{" "}
              {g.startingPrice?.label ?? value(g.startingUSD ?? null, " USD")} ·
              Rating ({g.ratingScope}) {g.rating ?? "Unknown"} · Reviews (
              {g.reviewScope}) {g.reviews ?? "Unknown"} · Favorites{" "}
              {g.favorites ?? "Unknown"} · Queue {g.queue ?? "Unknown"} ·{" "}
              {value(
                equivalent(g, current.scope, "Basic")?.price ?? null,
                " USD",
              )}
            </p>
          ))}
        </section>
      ) : (
        <section className="card row space-y-3">
          <h2>{ideas ? "Ideas from co-occurring tags" : "Observed tags"}</h2>
          <p>
            Listing frequency across {d.coverage.Tags} tagged or explicitly
            untagged listings
            {ideas ? " · counted only alongside the session keyword" : ""}.
            Buyer demand is unknown.
          </p>
          {!terms.length && <p>No matching tags recorded.</p>}
          {terms.slice(0, 10).map(([t, n]) => (
            <div key={t} className="flex justify-between gap-2">
              <b className="break-all">
                {t} · {n}
              </b>
              <button className="link" onClick={() => optimize(t)}>
                Optimize
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
