import { useEffect, useState, useRef } from "react";
import {
  Menu,
  NotebookTabs,
  Settings,
  LayoutDashboard,
  Search,
  Lightbulb,
  Users,
  WandSparkles,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  X,
  Trash2,
} from "lucide-react";
import { Backup } from "../components/Backup";
import { emptyBuffer, Conflict } from "../lib/workspace";
import { MarketWorkspace } from "../features/market/Workspace";
import { subscribe, store, type Patch, type Workspace } from "../lib/storage";
import { Dashboard, KeywordRows } from "../components/Dashboard";
import { keywords } from "../features/keywords/mock";
import { Compare } from "../features/competitors/Compare";
import { Research } from "../features/keywords/Research";
import { History } from "../features/performance/History";
import { estimate } from "../lib/research";
import { Optimizer } from "../features/seo-analyzer/Optimizer";
import { type Draft, analyze } from "../features/seo-analyzer/checks";

const pages = {
  Dashboard: LayoutDashboard,
  "Research Workspace": NotebookTabs,
  Keywords: Search,
  Opportunities: Lightbulb,
  Competitors: Users,
  "Gig Optimizer": WandSparkles,
  "My Gigs": BriefcaseBusiness,
  Settings,
};
type Page = keyof typeof pages;
export function App() {
  const [data, setData] = useState<Workspace>();
  const [error, setError] = useState("");
  const [page, setPage] = useState<Page>("Dashboard");
  const [menu, setMenu] = useState(false);

  const [onlySaved, setOnlySaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(Promise.resolve());
  const failed = useRef(false);
  const sequence = useRef(0);
  useEffect(() => {
    let alive = true,
      refresh = 0;
    async function read() {
      const ticket = ++refresh;
      await pending.current;
      if (!alive || failed.current || ticket !== refresh) return;
      const start = sequence.current;
      try {
        const fresh = await store.load();
        if (
          alive &&
          !failed.current &&
          start === sequence.current &&
          ticket === refresh
        )
          setData(fresh);
      } catch {
        if (alive && ticket === refresh) {
          failed.current = true;
          setError(
            "Cannot read workspace. Export any pending changes before retrying.",
          );
        }
      }
    }
    const stop = subscribe(() => void read());
    void read();
    return () => {
      alive = false;
      stop();
    };
  }, []);
  if (!data)
    return (
      <main className="shell py-6">
        <p role="status">{error || "Loading workspace…"}</p>
        {error && (
          <>
            <button onClick={() => location.reload()}>Retry</button>
            <Backup recovery />
          </>
        )}
      </main>
    );
  const {
    saved,
    gigs,
    compact,
    month,
    buffer: { draft, editing },
  } = data;
  function update(patch: Patch) {
    const base = data!;
    if (failed.current) return;
    const seq = ++sequence.current;
    setSaving(true);
    setData({ ...base, ...patch });
    pending.current = pending.current
      .then(async () => {
        if (failed.current) return;
        const next = await store.commit(base, patch);
        if (sequence.current === seq) {
          setData(next);
          setSaving(false);
        }
      })
      .catch((reason) => {
        failed.current = true;
        setSaving(false);
        setError(
          (reason instanceof Conflict
            ? "Another panel changed the same data."
            : "Storage write failed.") +
            " Saving paused. Export this local copy and reload before continuing.",
        );
      });
  }
  function setDraft(next: Draft) {
    update({ buffer: { draft: next, editing } });
  }
  function switchDraft(id: string | null, next: Draft) {
    const original = gigs.find((g) => g.id === editing)?.title;
    const dirty = editing
      ? gigs.some(
          (g) =>
            g.id === editing &&
            (original !== draft.title ||
              g.keyword !== draft.keyword ||
              g.description !== draft.description),
        )
      : !!(draft.title || draft.keyword || draft.description);
    if (dirty && !confirm("Discard current optimizer edits?")) return;
    update({
      buffer: {
        editing: id,
        draft: {
          title: next.title,
          keyword: next.keyword,
          description: next.description,
        },
      },
    });
    go("Gig Optimizer");
  }
  function go(next: Page) {
    setPage(next);
    setMenu(false);

    setOnlySaved(false);
    window.scrollTo(0, 0);
  }

  const source = data.custom ? data.imports : keywords;
  const rows = [...source]
    .sort((a, b) => (b.growth ?? -Infinity) - (a.growth ?? -Infinity))
    .slice(0, 4);
  return (
    <div
      className={compact ? "compact" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") setMenu(false);
      }}
    >
      <header>
        <div className="shell flex items-center gap-3 py-4">
          <button
            className="lg:hidden"
            aria-label="Navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <span className="logo">
            <ChartNoAxesCombined size={21} />
          </span>
          <b className="brand">Gig Intelligence</b>
          {["Keywords", "Opportunities", "Dashboard"].includes(page) && (
            <span className="badge">
              {data.custom
                ? source.some((k) => k.source.kind === "mock")
                  ? "CSV · mock"
                  : "Imported"
                : "Mock data"}
            </span>
          )}
          <button aria-label="Open settings" onClick={() => go("Settings")}>
            <Settings size={20} />
          </button>
        </div>
      </header>
      <div className="shell lg:grid lg:grid-cols-[210px_1fr] lg:gap-10">
        <nav aria-label="Main" className={menu ? "block" : "hidden lg:block"}>
          {(Object.keys(pages) as Page[]).map((name) => {
            const Icon = pages[name];
            return (
              <button
                key={name}
                aria-current={page === name ? "page" : undefined}
                onClick={() => go(name)}
              >
                <Icon size={19} />
                {name}
              </button>
            );
          })}
        </nav>
        <main className="space-y-4 py-6">
          <h1>{page}</h1>

          {page === "Competitors" && (
            <button className="link" onClick={() => go("Research Workspace")}>
              Compare scoped listings and history →
            </button>
          )}
          {saving && <p role="status">Saving…</p>}
          {error && (
            <>
              <Backup pendingCopy data={data} />
              <button className="link" onClick={() => location.reload()}>
                Reload stored workspace
              </button>
            </>
          )}
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          {page === "Research Workspace" && (
            <MarketWorkspace data={data} update={update} />
          )}
          {page === "Dashboard" && (
            <Dashboard
              month={month}
              setMonth={(month) => update({ month })}
              count={source.filter((k) => saved.includes(k.name)).length}
              imported={data.custom ? source.length : 0}
              opportunityCount={
                source.filter((k) => (estimate(k)?.opportunity ?? -1) >= 60)
                  .length
              }
              open={(p, only) => {
                go(p);
                setOnlySaved(!!only);
              }}
            />
          )}
          {(page === "Keywords" || page === "Opportunities") && (
            <Research
              key={page}
              data={data}
              update={update}
              initialSaved={onlySaved}
              finder={page === "Opportunities"}
              optimize={(phrase) => {
                if (
                  draft.keyword &&
                  draft.keyword !== phrase &&
                  !confirm("Replace the optimizer keyword?")
                )
                  return;
                setDraft({ ...draft, keyword: phrase });
                go("Gig Optimizer");
              }}
            />
          )}
          {page === "Dashboard" && (
            <>
              <KeywordRows
                rows={rows}
                saved={saved}
                toggle={(name) =>
                  update({
                    saved: saved.includes(name)
                      ? saved.filter((s) => s !== name)
                      : [...saved, name],
                  })
                }
              />
              <p className="text-xs">
                Keyword searches and growth compare the last 30 days with the
                previous 30 days.
              </p>
            </>
          )}
          {page === "Competitors" && <Compare data={data} update={update} />}
          {page === "Gig Optimizer" && !saving && !error && (
            <small>Draft saved locally</small>
          )}
          {page === "Gig Optimizer" && (
            <Optimizer
              draft={draft}
              saved={saved}
              change={setDraft}
              editing={!!editing}
              save={() => {
                const gig = {
                  ...draft,
                  title: draft.title.trim(),
                  history: gigs.find((g) => g.id === editing)?.history ?? [],
                  id: editing ?? crypto.randomUUID(),
                };
                update({
                  buffer: emptyBuffer,
                  gigs: editing
                    ? gigs.map((g) => (g.id === editing ? gig : g))
                    : [gig, ...gigs],
                });
                go("My Gigs");
              }}
            />
          )}
          {page === "My Gigs" && (
            <>
              <p>
                {gigs.length
                  ? "Saved locally on this device."
                  : "No saved gigs yet."}
              </p>
              {gigs.map((g) => (
                <div key={g.id} className="card row space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      className="text-left break-all"
                      onClick={() => {
                        switchDraft(g.id, g);
                      }}
                    >
                      {g.title}
                      <small>{analyze(g).score}/100</small>
                    </button>
                    <button
                      aria-label={"Remove " + g.title}
                      onClick={() => {
                        if (
                          !confirm(
                            "Remove this draft and all recorded performance?",
                          )
                        )
                          return;
                        update({
                          ...(editing === g.id ? { buffer: emptyBuffer } : {}),
                          gigs: gigs.filter((x) => x !== g),
                        });
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <History data={data} update={update} gig={g} />
                </div>
              ))}
              <button
                className="primary"
                onClick={() => {
                  switchDraft(null, emptyBuffer.draft);
                }}
              >
                New gig
              </button>
            </>
          )}
          {page === "Settings" && (
            <section className="card row space-y-4">
              {!saving && !error && <Backup data={data} />}
              <h2>Display</h2>
              <label>
                <input
                  type="checkbox"
                  checked={compact}
                  onChange={(e) => update({ compact: e.target.checked })}
                />{" "}
                Compact rows
              </label>
              <h2>Data & privacy</h2>
              <p>
                Mock examples are fictional. Imports, observations, history,
                bookmarks, drafts and preferences stay in this browser. No
                Fiverr account is connected.
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
