import { useState } from "react";
import { Bookmark } from "lucide-react";
import type { Controls } from "../../lib/storage";
import { readCSV, exportCSV, estimate } from "../../lib/research";
import { keywords } from "./mock";
import { Trend } from "../../components/Trend";

export function Research({
  data,
  update,
  finder,
  initialSaved,
  optimize,
}: Controls & {
  finder: boolean;
  initialSaved: boolean;
  optimize: (phrase: string) => void;
}) {
  const { saved, collections, imports, custom } = data;
  const [query, search] = useState("");
  const [competition, filter] = useState("");
  const [minimum, setMinimum] = useState(finder ? 60 : 0);
  const [onlySaved, setSaved] = useState(initialSaved);
  const [group, select] = useState("");
  const [status, message] = useState("");
  const active = collections.find((c) => c.name === group);
  const rows = (custom ? imports : keywords)
    .map((k) => ({
      ...k,
      ...(estimate(k) ?? { opportunity: null, difficulty: null }),
    }))
    .filter(
      (k) =>
        k.name.toLowerCase().includes(query.toLowerCase().trim()) &&
        (!competition || k.competition === competition) &&
        (!onlySaved || saved.includes(k.name)) &&
        (!active || active.items.includes(k.name)) &&
        (k.opportunity === null ? minimum === 0 : k.opportunity >= minimum),
    )
    .sort((a, b) =>
      finder
        ? (b.opportunity ?? -1) - (a.opportunity ?? -1)
        : (b.volume ?? -1) - (a.volume ?? -1),
    );
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([exportCSV(rows)], { type: "text/csv;charset=utf-8" }),
    );
    a.download = (custom ? "imported" : "mock") + "-keywords.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function upload(file: File) {
    try {
      if (file.size > 500000) throw Error("Choose a CSV under 500 KB.");
      const parsed = readCSV(await file.text());
      if (imports.length && !confirm("Replace the previous keyword import?"))
        return;
      update({ imports: parsed, custom: true });
      message("Loaded " + parsed.length + " keywords.");
      select("");
      search("");
      filter("");
      setSaved(false);
      setMinimum(0);
    } catch (e) {
      message(e instanceof Error ? e.message : "Unable to read CSV");
    }
  }
  return (
    <>
      <section className="card row space-y-3">
        <div className="flex gap-2 items-center justify-between">
          <select
            aria-label="Keyword source"
            value={custom ? "file" : "mock"}
            onChange={(e) => update({ custom: e.target.value === "file" })}
          >
            <option value="mock">Mock data</option>
            <option value="file" disabled={!imports.length}>
              Imported CSV
            </option>
          </select>
          <button className="link" disabled={!rows.length} onClick={download}>
            Export {rows.length} rows
          </button>
        </div>
        <details>
          <summary>Import authorized CSV</summary>
          <p className="my-2">
            Use only data you have permission to process. Export mock rows for a
            template. Use ? for unknowns. Import replaces the previous file.
          </p>
          <input
            type="file"
            accept=".csv"
            aria-label="Import CSV"
            className="w-full"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
          {imports.length > 0 && (
            <button
              className="link mt-2"
              onClick={() => {
                if (
                  confirm(
                    "Clear imported rows? Bookmarks and collections retain keyword names.",
                  )
                ) {
                  update({ imports: [], custom: false });
                  message("Import cleared.");
                }
              }}
            >
              Clear imported rows
            </button>
          )}
        </details>
        {status && <p role="status">{status}</p>}
        <input
          type="search"
          aria-label="Search keywords"
          placeholder="Search keywords"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          className="w-full"
          aria-label="Competition"
          value={competition}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All competition levels</option>
          {["Low", "Medium", "High"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <label>
          Minimum opportunity · {minimum}
          <input
            className="w-full"
            type="range"
            value={minimum}
            onChange={(e) => setMinimum(+e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={onlySaved}
            onChange={(e) => setSaved(e.target.checked)}
          />{" "}
          Saved only
        </label>
        <select
          aria-label="Collection"
          className="w-full"
          value={group}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All collections</option>
          {collections.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <div className="flex gap-4">
          <button
            className="link"
            onClick={() => {
              const name = prompt("Collection name")?.trim();
              if (name && !collections.some((c) => c.name === name))
                update({ collections: [...collections, { name, items: [] }] });
            }}
          >
            New collection
          </button>
          {active && (
            <button
              className="link"
              onClick={() => {
                if (confirm("Delete this collection?")) {
                  update({
                    collections: collections.filter((c) => c !== active),
                  });
                  select("");
                }
              }}
            >
              Delete collection
            </button>
          )}
        </div>
      </section>
      <details>
        <summary>How scores work</summary>
        <p>
          Difficulty uses low (20), medium (50) or high (80) competition.
          Opportunity combines 40% demand (30-day searches ÷ 100), 40% ease (100
          − difficulty) and 20% momentum (50 + growth percentage). Inputs are
          limited to 0–100. Zero searches score zero. These estimates do not
          predict ranking.
        </p>
      </details>
      <h2>
        {rows.length} results ·{" "}
        {finder ? "Best opportunity first" : "Highest volume first"}
      </h2>
      {!rows.length && <p>Try another source or widen your filters.</p>}
      {rows.map((k) => (
        <article key={k.name} className="card row space-y-3">
          <div className="flex justify-between items-center gap-3">
            <h2>{k.name}</h2>
            <button
              aria-label={"Bookmark " + k.name}
              aria-pressed={saved.includes(k.name)}
              onClick={() =>
                update({
                  saved: saved.includes(k.name)
                    ? saved.filter((n) => n !== k.name)
                    : [...saved, k.name],
                })
              }
            >
              <Bookmark
                size={20}
                fill={saved.includes(k.name) ? "currentColor" : "none"}
              />
            </button>
          </div>
          <p>
            {k.volume?.toLocaleString() ?? "Unknown"} searches ·{" "}
            {k.growth === null ? "Unknown" : k.growth + "%"} growth ·{" "}
            {k.competition ?? "Unknown"} competition
          </p>
          <small>
            {k.source.kind} · {k.source.reference} · Scores are estimates
          </small>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <b className="bg-slate-100 rounded-lg p-2">
              Difficulty {k.difficulty ?? "—"}
            </b>
            <b className="bg-emerald-50 text-emerald-800 p-2 rounded-lg">
              Opportunity {k.opportunity ?? "—"}
            </b>
          </div>
          {k.trend ? (
            <Trend values={k.trend} label="Trend, oldest first" />
          ) : (
            <p>Unknown trend</p>
          )}
          <button className="primary" onClick={() => optimize(k.name)}>
            Use in Optimizer
          </button>
          <details>
            <summary>Long-tail ideas</summary>
            <p>Generated phrases · no measured volume</p>
            {["for startups", "for small businesses", "for online stores"].map(
              (end) => (
                <button
                  key={end}
                  className="link mt-2 text-left"
                  onClick={() => optimize(k.name + " " + end)}
                >
                  {k.name} {end}
                </button>
              ),
            )}
          </details>
          {collections.map((c) => (
            <label key={c.name}>
              <input
                type="checkbox"
                checked={c.items.includes(k.name)}
                onChange={(e) =>
                  update({
                    collections: collections.map((x) =>
                      x !== c
                        ? x
                        : {
                            ...c,
                            items: e.target.checked
                              ? [...c.items, k.name]
                              : c.items.filter((n) => n !== k.name),
                          },
                    ),
                  })
                }
              />{" "}
              {c.name}
            </label>
          ))}
        </article>
      ))}
    </>
  );
}
