import { useEffect, useState, useRef } from "react";
import {
  loadBadgeFields,
  setDisplaySwitch,
  watchDisplaySwitch,
  setAutoBadges,
  watchAutoBadges,
  setSavedOverlay,
  watchSavedOverlay,
  saveBadgeFields,
  type Controls,
} from "../../lib/storage";
import { VisitResearch } from "./VisitResearch";
import type { Snapshot } from "./model";
import { SearchBatch } from "./SearchBatch";
import { extendedColumns as columns, readMetrics } from "./metrics";
import { marketplace } from "./page";
import { session, type Session } from "./model";
import { latest, gigIdentity } from "./engine";
import { inspectVisible, parseVisible, pageObservation } from "./visible";
import { badges, renderQuick, options, type Field } from "./quick";

const access = {
  origins: ["https://www.fiverr.com/*", "https://fiverr.com/*"],
};
type Preview = {
  info?: ReturnType<typeof parseVisible>;
  page: NonNullable<ReturnType<typeof marketplace>>;
  tab: number | null;
  at: string;
};
function inject(
  tabId: number,
  url = "",
  rows: Parameters<typeof renderQuick>[1] = [],
) {
  return chrome.scripting.executeScript({
    target: { tabId },
    func: renderQuick,
    args: [url, rows],
  });
}
export function Context({
  data,
  update,
  current,
  select,
}: Controls & { current?: Session; select: (id: string) => void }) {
  const [batch, setBatch] = useState<Session>();
  const [issue, setIssue] = useState("");
  const [annotations, readNotes] = useState(false),
    [repeat, showBasics] = useState(false);
  useEffect(() => watchDisplaySwitch("readAnnotations", readNotes), []);
  useEffect(() => watchDisplaySwitch("repeatBasics", showBasics), []);
  const [savedOverlay, showSaved] = useState(false);
  useEffect(() => watchSavedOverlay(showSaved), []);
  const [visits, setVisits] = useState<Snapshot[]>([]);
  const [auto, setAuto] = useState(false);
  useEffect(() => watchAutoBadges(setAuto), []);
  async function switchAuto() {
    try {
      if (!auto && !connected) {
        if (!(await chrome.permissions.request(access)))
          return say("Fiverr access is needed for automatic badges.");
        connect(true);
      }
      stop();
      await setAutoBadges(!auto);
      say(
        auto
          ? "Automatic badges disabled."
          : "Automatic badges enabled. Only recognizable visible fields appear.",
      );
    } catch {
      say("Use the installed extension and allow Fiverr site access.");
    }
  }
  const [connected, connect] = useState(false);
  useEffect(() => {
    if (!auto || !connected) setVisits([]);
  }, [auto, connected]);
  const [hidden, hide] = useState<Field[]>([]);
  const activeTab = useRef<number | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => {
    void loadBadgeFields()
      .then((keys) =>
        hide((Object.keys(options) as Field[]).filter((k) => keys.includes(k))),
      )
      .catch(() => say("Could not read badge preferences."));
  }, []);
  const [preview, set] = useState<Preview>();
  const [message, say] = useState("");
  const [visible, show] = useState(false);
  const generation = useRef(0);
  const active = useRef<number | undefined>(undefined);
  function stop() {
    clearTimeout(refreshTimer.current);
    generation.current++;
    if (active.current !== undefined)
      void inject(active.current).catch(() => {});
    active.current = undefined;
    show(false);
  }
  useEffect(() => {
    if (!globalThis.chrome?.permissions?.contains) return;
    let live = true;
    async function refresh() {
      const granted = await chrome.permissions.contains(access);
      if (!live) return;
      connect(granted);
      if (granted) void review(false);
      else {
        stop();
        set(undefined);
      }
    }
    void refresh();
    chrome.permissions.onRemoved.addListener(refresh);
    return () => {
      live = false;
      chrome.permissions.onRemoved.removeListener(refresh);
    };
  }, []);
  async function permission() {
    try {
      if (connected) {
        stop();
        set(undefined);
        if (auto) await setAutoBadges(false);
        await chrome.permissions.remove(access);
        connect(await chrome.permissions.contains(access));
        say("Fiverr connection disabled.");
      } else if (await chrome.permissions.request(access)) {
        connect(true);
        void review(true);
      } else
        say("Access declined. You can still use the toolbar icon on one tab.");
    } catch {
      say(
        "Chrome could not change access. Check the extension’s Site access settings.",
      );
    }
  }
  useEffect(() => {
    if (!globalThis.chrome?.tabs) return;

    function invalidate() {
      stop();
      set(undefined);
      say("Page changed. Review the current tab again.");
      if (connected)
        refreshTimer.current = setTimeout(() => void review(false), 350);
    }
    function changed(
      id: number,
      change: chrome.tabs.OnUpdatedInfo,
      tab: chrome.tabs.Tab,
    ) {
      if (
        (id === activeTab.current || (tab?.active && connected)) &&
        (change.url ||
          change.status === "loading" ||
          change.status === "complete")
      )
        invalidate();
    }
    chrome.tabs.onActivated.addListener(invalidate);
    chrome.tabs.onUpdated.addListener(changed);
    return () => {
      clearTimeout(refreshTimer.current);
      chrome.tabs.onActivated.removeListener(invalidate);
      chrome.tabs.onUpdated.removeListener(changed);
    };
  }, [connected]);
  useEffect(() => {
    say("");
    return stop;
  }, [current?.id]);
  useEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => window.removeEventListener("pagehide", stop);
  }, []);
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      stop();
      say("Quick View expired.");
    }, 300000);
    return () => clearTimeout(timer);
  }, [visible]);
  async function review(inspect: boolean) {
    stop();
    set(undefined);
    const token = generation.current;
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (token !== generation.current) return;
      if (!tab?.url || tab.id === undefined) throw Error();
      activeTab.current = tab.id;
      const page = marketplace(tab.url);
      if (!page)
        return say("Unsupported page. Use manual entry in Research Workspace.");
      const at = new Date().toISOString();
      const next = { tab: tab.id, page, at };
      if (!inspect || page.kind === "Marketplace") {
        set(next);
        say("");
        return;
      }
      say("Reading visible fields…");
      try {
        const [result] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: inspectVisible,
          args: [tab.url, page.kind === "Gig candidate", null, annotations],
        });
        if (token !== generation.current) return;
        if (!result?.result || !Array.isArray(result.result.labels)) {
          set(next);
          say("No readable listing. You can still save this search.");
          return;
        }
        const info = pageObservation.read({
          input: result.result,
          at,
          pageUrl: page.url,
        });
        set({ ...next, info });
        say(
          info.item
            ? ""
            : "No supported card found. Scroll to a gig or highlight its title and retry.",
        );
      } catch {
        if (token === generation.current) {
          set(next);
          say(
            "Page access is restricted. Check Chrome site access or reload the page.",
          );
        }
      }
    } catch {
      if (token === generation.current)
        say(
          connected
            ? "Open a public Fiverr search or gig. Check Site access in Chrome if it is already open."
            : "Choose Connect Fiverr or click the toolbar icon on a Fiverr tab for temporary access.",
        );
    }
  }
  async function toggle() {
    if (visible) {
      stop();
      say("");
      return;
    }
    if (!preview || preview.tab === null) return;
    const token = ++generation.current;
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (token !== generation.current) return;
      if (
        tab.id !== preview.tab ||
        !tab.url ||
        marketplace(tab.url)?.url !== preview.page.url
      )
        throw Error();
      const entries = latest([
        ...(current?.observations ?? []),
        ...(preview.info?.item ? [preview.info.item] : []),
      ])
        .map((row) => badges(row, hidden))
        .filter((x) => x !== null);
      if (!entries.length)
        return say("No saved public gig URLs with badge data in this session.");
      active.current = preview.tab;
      const [result] = await inject(preview.tab, tab.url, entries);
      if (token !== generation.current) return;
      show(!!result.result);
      say(
        result.result
          ? "Showing reviewed evidence for up to five minutes."
          : "No matching listings or unsupported layout.",
      );
    } catch {
      stop();
      say("Cannot show badges. Review the active tab again.");
    }
  }
  const item = preview?.info?.item;
  const term =
    preview?.page.keyword ||
    item?.gig.title ||
    (preview?.page.kind === "Gig candidate"
      ? new URL(preview.page.url).pathname
          .split("/")
          .pop()
          ?.replaceAll("-", " ")
      : "");
  return (
    <section className="card row space-y-3 break-words">
      <div className="flex justify-between items-center gap-2">
        <h2>Quick View</h2>
        <button className="link" onClick={permission}>
          {connected ? "Disconnect" : "Connect Fiverr"}
        </button>
      </div>
      <p>
        {connected
          ? "Connected · Public URLs update while this view is open."
          : "Optional access keeps this panel connected across Fiverr tabs."}
      </p>
      <label className="flex items-center justify-between gap-2">
        <b>Automatic search badges</b>
        <input
          type="checkbox"
          role="switch"
          checked={auto}
          onChange={() => void switchAuto()}
        />
      </label>
      <p>
        Extra research only by default. Cards without additional data have no GI
        badge.
      </p>
      {auto && connected && <VisitResearch items={visits} change={setVisits} />}
      {auto && (
        <>
          <label className="flex items-center justify-between gap-2">
            <b>Include saved gig details</b>
            <input
              type="checkbox"
              role="switch"
              checked={savedOverlay}
              onChange={() =>
                void setSavedOverlay(!savedOverlay).catch(() =>
                  say("Unable to update saved badges."),
                )
              }
            />
          </label>
          <small>
            Automatically fill missing tags, queue, favorites and country on
            unopened gigs from your latest matching research or authorized
            import. Only enable for public information you can display on
            Fiverr. Saved values may be outdated.
          </small>
          {savedOverlay && (
            <details>
              <summary>Import authorized gig details</summary>
              <p>
                A heart button alone gives no count. Match public gig URLs from
                a file you have permission to use. Enter UTC dates like
                2026-01-01T12:00:00Z. Leave unknowns blank. Queue is per gig.
                Supply sellerQueue only for an explicit seller total. Favorites
                are saves. Separate tags with | and keep seller and listing
                reviews separate.
              </p>
              <a
                download="gig-details.csv"
                href={
                  "data:text/csv;charset=utf-8," +
                  encodeURIComponent(columns + "\r\n")
                }
              >
                Download CSV template
              </a>
              <input
                type="file"
                accept=".csv"
                aria-label="Gig details CSV"
                onChange={async (e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  setBatch(undefined);
                  setIssue("");
                  if (!file) return;
                  try {
                    if (file.size > 500000)
                      throw Error("Maximum file size is 500 KB.");
                    setBatch(readMetrics(await file.text()));
                  } catch (err) {
                    setIssue(
                      err instanceof Error && err.name === "Error"
                        ? err.message
                        : "Invalid gig details file.",
                    );
                  }
                }}
              />
              {issue && <p role="alert">{issue}</p>}
              {batch && (
                <>
                  <div className="max-h-48 overflow-auto">
                    {batch.observations.map(({ gig: g, source }) => (
                      <p key={g.id}>
                        {g.id} · {source.observedAt} ·{" "}
                        {g.seller.country ?? "Unknown country"} · Gig queue{" "}
                        {g.queue ?? "—"} · Favorites {g.favorites ?? "—"} ·
                        Seller queue {g.seller.queue ?? "—"} · Seller reviews{" "}
                        {g.seller.reviews ?? "—"} · Listing reviews{" "}
                        {g.reviews ?? "—"} · Tags {g.tags?.join(", ") ?? "—"}
                      </p>
                    ))}
                  </div>
                  <button
                    className="primary"
                    onClick={() => {
                      update({ sessions: [batch, ...data.sessions] });
                      select(batch.id);
                      setBatch(undefined);
                    }}
                  >
                    Save {batch.observations.length} gig details
                  </button>
                  <button onClick={() => setBatch(undefined)}>Cancel</button>
                </>
              )}
            </details>
          )}
        </>
      )}
      <SearchBatch
        visits={visits}
        annotations={annotations}
        sessions={data.sessions}
        enrich={savedOverlay && auto}
        save={(s) => {
          update({ sessions: [s, ...data.sessions] });
          select(s.id);
        }}
      />
      <button className="primary" onClick={() => void review(true)}>
        Review active tab
      </button>
      <p>
        Review one permitted listing. Highlight a gig title first or use the
        first visible card. Nothing is saved until you confirm.
      </p>
      <details>
        <summary>Badge settings</summary>{" "}
        <label className="flex items-center justify-between gap-2">
          <b>Read visible Quick View annotations</b>
          <input
            type="checkbox"
            role="switch"
            checked={annotations}
            onChange={() =>
              void setDisplaySwitch("readAnnotations", !annotations).catch(() =>
                say("Unable to change annotation access."),
              )
            }
          />
        </label>
        <small>
          Use only where permitted. Requires visible tags and metric badges from
          Quick View on the same card. GI reads displayed values and exact hover
          labels, without opening other pages. Review listings to save.
        </small>
        <label className="flex justify-between items-center py-2">
          Repeat standard Fiverr details
          <input
            type="checkbox"
            role="switch"
            checked={repeat}
            onChange={() =>
              void setDisplaySwitch("repeatBasics", !repeat).catch(() =>
                say("Unable to update badge settings."),
              )
            }
          />
        </label>
        {(Object.keys(options) as Field[])
          .filter(
            (k) => !auto || repeat || !["name", "level", "price"].includes(k),
          )
          .map((k) => (
            <label className="flex justify-between items-center py-2" key={k}>
              {options[k]}
              <input
                type="checkbox"
                role="switch"
                checked={!hidden.includes(k)}
                onChange={() => {
                  stop();
                  say("");
                  const next = hidden.includes(k)
                    ? hidden.filter((v) => v !== k)
                    : [...hidden, k];
                  hide(next);
                  void saveBadgeFields(next).catch(() =>
                    say("Unable to save display preferences."),
                  );
                }}
              />
            </label>
          ))}
        <small>Automatic badges update as you change these settings.</small>
      </details>
      <details>
        <summary>Review a public URL manually</summary>
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            stop();
            const page = marketplace(
              String(new FormData(event.currentTarget).get("url")),
            );
            set(
              page
                ? { page, tab: null, at: new Date().toISOString() }
                : undefined,
            );
            say(
              page
                ? ""
                : "Unsupported page. Use manual entry in Research Workspace.",
            );
            if (page) {
              event.currentTarget.reset();
              event.currentTarget.closest("details")!.open = false;
            }
          }}
        >
          <label>
            Public Fiverr URL
            <input type="url" name="url" required />
          </label>
          <button className="link">Preview URL</button>
        </form>
      </details>
      {preview && (
        <>
          <p className="break-all">
            {preview.page.kind} · {preview.page.url} · {preview.at}
          </p>
          {preview.info?.label && (
            <p>Displayed on page · {preview.info.label}</p>
          )}
          {item && (
            <div className="chart space-y-2">
              <b>{item.gig.title}</b>
              <p>
                {[
                  item.gig.seller.name,
                  "@" + item.gig.seller.id,
                  item.gig.seller.level,
                  item.gig.url,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p>{badges(item)?.text ?? "No additional metrics visible"}</p>
              <small>
                Visible page preview · Low confidence · Only displayed values
                are included
              </small>
            </div>
          )}
          {(!auto || preview.page.kind !== "Search") &&
            (current || item) &&
            preview.tab !== null && (
              <button className="link" onClick={toggle}>
                {visible ? "Disable Quick View" : "Show Quick View"} ·{" "}
                {item ? "Preview" : current?.keyword}
              </button>
            )}
          {item && current?.context?.url === preview.page.url && (
            <button
              className="link"
              onClick={() => {
                const prior = latest(current.observations).find(
                  (o) => gigIdentity(o.gig) === gigIdentity(item.gig),
                );
                if (
                  prior &&
                  JSON.stringify(prior.gig) === JSON.stringify(item.gig)
                )
                  return say(
                    "This listing is already saved with the same details.",
                  );
                if (
                  prior &&
                  !confirm(
                    "Save a new snapshot of this listing? The latest observation will replace it in statistics. History stays available.",
                  )
                )
                  return;
                const parsed = session.safeParse({
                  ...current,
                  observations: [...current.observations, item],
                });
                if (!parsed.success)
                  return say(
                    "Session full or duplicate record. Save a new session instead.",
                  );
                stop();
                update({
                  sessions: data.sessions.map((s) =>
                    s.id === current.id ? parsed.data : s,
                  ),
                });
                set(undefined);
                say("Added to " + current.keyword);
              }}
            >
              Add listing to {current.keyword}
            </button>
          )}
          <div>
            <form
              key={preview.at}
              className="market space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const next = session.safeParse({
                  version: 1,
                  id: crypto.randomUUID(),
                  keyword: form.get("term"),
                  scope:
                    String(form.get("scope") ?? "").trim() || "Unspecified",
                  method: "Reviewed public page",
                  market: "Fiverr",
                  createdAt: new Date().toISOString(),
                  importedAt: null,
                  observations: item ? [item] : [],
                  context: {
                    url: preview.page.url,
                    displayedLabel: preview.info?.label ?? null,
                    unit: form.get("unit"),
                    count: form.get("count") ? Number(form.get("count")) : null,
                    observedAt: preview.at,
                    source: "reviewed",
                  },
                });
                if (!next.success)
                  return say("Check the keyword, scope and displayed count.");
                update({ sessions: [next.data, ...data.sessions] });
                select(next.data.id);
                set(undefined);
              }}
            >
              <label>
                Keyword
                <input
                  type="text"
                  name="term"
                  defaultValue={term}
                  required
                  maxLength={200}
                />
              </label>
              <details>
                <summary>
                  Optional details · {preview.info?.count ?? "Unknown"}{" "}
                  {preview.info?.unit ?? "results"}
                </summary>
                <label>
                  Service scope
                  <input
                    type="text"
                    name="scope"
                    placeholder="Optional"
                    maxLength={200}
                  />
                </label>
                <label>
                  Displayed count (blank if unknown)
                  <input
                    type="number"
                    name="count"
                    defaultValue={preview.info?.count ?? ""}
                    min="0"
                    max="1000000000"
                  />
                </label>
                <label>
                  Count unit
                  <select
                    name="unit"
                    defaultValue={preview.info?.unit ?? "results"}
                  >
                    <option>results</option>
                    <option>freelancers</option>
                    <option>listings</option>
                  </select>
                </label>
              </details>
              <button className="primary">Confirm and save session</button>
            </form>
          </div>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
