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
  Check,
  Minus,
} from "lucide-react";
import { load, save, type Workspace } from "../lib/storage";
import { Dashboard, KeywordRows } from "../components/Dashboard";
import { keywords, opportunities } from "../features/keywords/mock";
import { competitors } from "../features/competitors/mock";
import { checks } from "../features/seo-analyzer/checks";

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
  const [query, setQuery] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);
  const [title, setTitle] = useState("");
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
    setQuery("");
    setOnlySaved(false);
    window.scrollTo(0, 0);
  }
  const clean = title.trim();
  const rows =
    page === "Dashboard"
      ? keywords.slice(0, 4)
      : page === "Opportunities"
        ? opportunities
        : keywords.filter(
            (k) =>
              k.name.toLowerCase().includes(query.trim().toLowerCase()) &&
              (!onlySaved || saved.includes(k.name)),
          );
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
          <span className="badge">Mock data</span>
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
              count={saved.length}
              open={(p) => {
                go(p);
                setOnlySaved(p === "Keywords");
              }}
            />
          )}
          {page === "Keywords" && (
            <>
              <input
                type="search"
                aria-label="Search keywords"
                placeholder="Search keywords"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <label>
                <input
                  type="checkbox"
                  checked={onlySaved}
                  onChange={(e) => setOnlySaved(e.target.checked)}
                />{" "}
                Saved only ({saved.length})
              </label>
            </>
          )}
          {page === "Opportunities" && (
            <p>Sample keywords with low competition.</p>
          )}
          {["Dashboard", "Keywords", "Opportunities"].includes(page) && (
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
          {page === "Competitors" &&
            competitors.map((c) => (
              <article className="card row" key={c.name}>
                <b>{c.name}</b>
                <p>
                  {c.service} · From ${c.price}
                </p>
              </article>
            ))}
          {page === "Gig Optimizer" && (
            <>
              <label>
                Gig title
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="I will create a custom logo design"
                />
              </label>
              <section className="card row space-y-3">
                <h2>Title checklist</h2>
                {checks(clean).map(([text, pass]) => (
                  <div key={text} className="flex gap-2 items-center">
                    {pass ? (
                      <Check className="text-emerald-700" aria-label="Passed" />
                    ) : (
                      <Minus aria-label="Pending" />
                    )}
                    {text}
                  </div>
                ))}
                <p>These are local suggestions. They don’t predict ranking.</p>
              </section>
              <button
                className="primary"
                disabled={!clean || gigs.includes(clean)}
                onClick={() => {
                  update({ gigs: [clean, ...gigs] });
                  setTitle("");
                  go("My Gigs");
                }}
              >
                {gigs.includes(clean) ? "Already saved" : "Save to My Gigs"}
              </button>
            </>
          )}
          {page === "My Gigs" && (
            <>
              <p>
                {gigs.length
                  ? "Saved locally on this device."
                  : "No saved titles yet."}
              </p>
              {gigs.map((g) => (
                <div
                  key={g}
                  className="card row flex items-center justify-between gap-3"
                >
                  <button
                    className="text-left break-all"
                    onClick={() => {
                      setTitle(g);
                      go("Gig Optimizer");
                    }}
                  >
                    {g}
                  </button>
                  <button
                    aria-label={"Remove " + g}
                    onClick={() =>
                      update({ gigs: gigs.filter((x) => x !== g) })
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              <button
                className="primary"
                onClick={() => {
                  setTitle("");
                  go("Gig Optimizer");
                }}
              >
                New gig title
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
                Market figures and competitors are fictional. Bookmarks, titles
                and preferences stay in this browser. No Fiverr account is
                connected.
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
