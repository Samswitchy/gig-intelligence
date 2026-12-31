import { scores } from "./display.ts";
import { useState, useEffect, useRef, useMemo } from "react";
import { session, type Snapshot, type Session } from "./model";
import { marketplace } from "./page";
import { analyzeMarket } from "./engine";
import { inspectVisible } from "./reader";
import { previewBatch, enrichCards, compareRows, sorts } from "./search";
import { flag } from "./flags";

export function SearchBatch({
  visits,
  annotations,
  sessions,
  enrich,
  save,
}: {
  visits: Snapshot[];
  annotations: boolean;
  sessions: Session[];
  enrich: boolean;
  save: (s: Session) => void;
}) {
  const [preview, set] = useState<Session>(),
    [busy, load] = useState(false),
    [message, say] = useState("");
  const [country, filter] = useState(""),
    [query, search] = useState(""),
    [sort, order] = useState<keyof typeof sorts>("Search order");
  const version = useRef(0),
    active = useRef<number>(undefined);
  function clear() {
    version.current++;
    set(undefined);
    load(false);
    filter("");
    search("");
    say("");
  }
  useEffect(() => clear(), [annotations]);
  useEffect(() => {
    const tabs = globalThis.chrome?.tabs;
    if (!tabs) return;
    function changed(id: number, info: chrome.tabs.OnUpdatedInfo) {
      if (active.current === id && (info.url || info.status === "loading"))
        clear();
    }
    tabs.onActivated.addListener(clear);
    tabs.onUpdated.addListener(changed);
    return () => {
      version.current++;
      tabs.onActivated.removeListener(clear);
      tabs.onUpdated.removeListener(changed);
    };
  }, []);
  async function scan() {
    const token = ++version.current;
    load(true);
    say("");
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (token !== version.current) return;
      if (!tab?.id || !tab.url || marketplace(tab.url)?.kind !== "Search")
        throw Error();
      active.current = tab.id;
      const [response] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: inspectVisible,
        args: [tab.url, false, "batch", annotations],
      });
      if (token !== version.current) return;
      try {
        const next = previewBatch(
          response?.result ?? null,
          tab.url,
          new Date().toISOString(),
          preview,
        );
        if (next.observations.length > 500)
          return say("Save this batch before adding more than 500 gigs.");
        set(next);
        filter("");
        search("");
      } catch {
        say("No supported gigs in view. Scroll to the cards and retry.");
      }
    } catch {
      if (token === version.current)
        say(
          "Open a Fiverr search and click the extension icon to grant access.",
        );
    } finally {
      if (token === version.current) load(false);
    }
  }
  const cards = useMemo(
    () =>
      preview
        ? enrichCards(preview.observations, [
            { market: "Fiverr", observations: visits },
            ...(enrich ? sessions : []),
          ])
        : [],
    [preview, enrich, sessions, visits],
  );
  const rows = compareRows(cards, sort, country, query);
  const stats =
    preview && analyzeMarket({ ...preview, observations: rows }, "Basic");
  return (
    <section className="market space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
      <b>Search research</b>
      <p>
        Review permitted cards in view. Scroll and add more before saving. Only
        matching rows will be saved.
      </p>
      <button className="primary" disabled={busy} onClick={scan}>
        {busy
          ? "Reading…"
          : preview
            ? "Add visible listings"
            : "Review visible listings"}
      </button>
      {message && <p role="status">{message}</p>}
      {preview && stats && (
        <>
          <p>
            {preview.keyword} · {rows.length} of {preview.observations.length}{" "}
            unique gigs · {preview.context?.observedAt}
          </p>
          <label>
            Sort gigs
            <select
              value={sort}
              onChange={(e) => order(e.target.value as keyof typeof sorts)}
            >
              {Object.keys(sorts).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Seller country
            <select value={country} onChange={(e) => filter(e.target.value)}>
              <option value="">All countries</option>
              {[...new Set(cards.flatMap((o) => o.gig.seller.country ?? []))]
                .sort()
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </select>
          </label>
          <input
            aria-label="Filter visible gigs"
            placeholder="Seller, title or tag"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {!rows.length && (
            <p role="status">
              No matching gigs. Clear the filters to see all listings.
            </p>
          )}
          <b>Top focus keywords</b>
          <p>
            {stats.coverage.Tags} gigs with tags · Counts are listings per tag,
            not searches.
          </p>
          <div className="flex flex-wrap gap-1">
            {stats.tags.slice(0, 10).map(([tag, n]) => (
              <button
                className="rounded bg-white p-1"
                key={tag}
                onClick={() => search(tag)}
              >
                {tag} · {n}
              </button>
            ))}
          </div>
          <p>
            Visible page · Low confidence · — means unknown. Saved details can
            be stale.
          </p>
          <div className="max-h-72 overflow-auto">
            {rows.map(({ gig: g, id, inherited, source }) => (
              <div key={id} className="space-y-1 border-t py-2 break-words">
                <a href={g.url ?? undefined} target="_blank" rel="noreferrer">
                  {g.title}
                </a>
                <p>
                  {g.seller.name ?? g.seller.id} ·{" "}
                  {g.seller.country
                    ? flag(g.seller.country) + " " + g.seller.country
                    : "—"}{" "}
                  · {g.startingPrice?.label ?? "—"}
                </p>
                {scores(g) && <p>{scores(g)}</p>}
                <p>
                  Gig queue {g.queue ?? "—"} · Seller queue{" "}
                  {g.seller.queue ?? "—"} · Favorites {g.favorites ?? "—"}
                </p>
                <p>{g.tags?.join(" · ")}</p>
                <small>{source.observedAt}</small>
                {source.annotationFields?.length && (
                  <p>
                    Visible annotations · {source.annotationFields.join(", ")}
                  </p>
                )}
                {Object.entries(inherited ?? {}).map(([k, v]) => (
                  <p key={k}>
                    Prior {k} · {v.provider} ·{" "}
                    {v.source.observedAt ?? "undated"} · {v.source.confidence}
                  </p>
                ))}
              </div>
            ))}
          </div>
          <button
            className="primary"
            disabled={busy || !rows.length}
            onClick={() => {
              save(session.parse({ ...preview, observations: rows }));
              clear();
            }}
          >
            Save {rows.length} {rows.length === 1 ? "listing" : "listings"}
          </button>
          <button onClick={clear}>Discard preview</button>
        </>
      )}
    </section>
  );
}
