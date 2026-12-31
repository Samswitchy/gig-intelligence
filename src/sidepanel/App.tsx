import { useEffect, useState } from "react";
import {
  Menu,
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
import { load, save, type Workspace } from "../lib/storage";
import { Dashboard, KeywordRows } from "../components/Dashboard";
import { keywords } from "../features/keywords/mock";
import { Compare } from "../features/competitors/Compare";
import { Research } from "../features/keywords/Research";
import { History } from "../features/performance/History";
import { score } from "../lib/research";
import { Optimizer } from "../features/seo-analyzer/Optimizer";
import { blank, analyze } from "../features/seo-analyzer/checks";

const pages = {
  Dashboard: LayoutDashboard,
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
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<string>();
  useEffect(() => {
    load()
      .then(setData)
      .catch(() => setError("Cannot read local data. Reload to retry."));
  }, []);
  if (!data) return <p role="status">{error || "Loading workspace…"}</p>;
  const { saved, gigs, compact, month } = data;
  function update(patch: Partial<Workspace>) {
    const next = { ...data!, ...patch };
    setData(next);
    save(next)
      .then(() => setError(""))
      .catch(() => setError("Changes could not be saved locally."));
  }
  function go(next: Page) {
    setPage(next);
    setMenu(false);

    setOnlySaved(false);
    window.scrollTo(0, 0);
  }

  const source = data.custom ? data.imports : keywords;
  const rows = [...source].sort((a, b) => b.growth - a.growth).slice(0, 4);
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
              {data.custom ? "Imported" : "Mock data"}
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
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          {page === "Dashboard" && (
            <Dashboard
              month={month}
              setMonth={(month) => update({ month })}
              count={source.filter((k) => saved.includes(k.name)).length}
              imported={data.custom ? source.length : 0}
              opportunityCount={
                source.filter((k) => score(k).opportunity >= 60).length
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
                  gigs: editing
                    ? gigs.map((g) => (g.id === editing ? gig : g))
                    : [gig, ...gigs],
                });
                setDraft(blank);
                setEditing(undefined);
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
                        setDraft(g);
                        setEditing(g.id);
                        go("Gig Optimizer");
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
                        if (editing === g.id) {
                          setEditing(undefined);
                          setDraft(blank);
                        }
                        update({ gigs: gigs.filter((x) => x !== g) });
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
                  setDraft(blank);
                  setEditing(undefined);
                  go("Gig Optimizer");
                }}
              >
                New gig
              </button>
            </>
          )}
          {page === "Settings" && (
            <section className="card row space-y-4">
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
