import { useEffect, useState, useRef } from "react";
import type { Controls } from "../../lib/storage";
import { marketplace } from "./page";
import { session, type Session } from "./model";
import { latest } from "./engine";
import { badges, renderQuick } from "./quick";

type Preview = {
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
  const [preview, set] = useState<Preview>();
  const [message, say] = useState("");
  const [visible, show] = useState(false);
  const generation = useRef(0);
  const active = useRef<number | undefined>(undefined);
  function stop() {
    generation.current++;
    if (active.current !== undefined)
      void inject(active.current).catch(() => {});
    active.current = undefined;
    show(false);
  }
  useEffect(() => {
    if (!globalThis.chrome?.tabs) return;
    function invalidate() {
      stop();
      set(undefined);
      say("Page changed. Review the current tab again.");
    }
    function changed(id: number, change: chrome.tabs.OnUpdatedInfo) {
      if (id === preview?.tab && (change.url || change.status === "loading"))
        invalidate();
    }
    chrome.tabs.onActivated.addListener(invalidate);
    chrome.tabs.onUpdated.addListener(changed);
    return () => {
      chrome.tabs.onActivated.removeListener(invalidate);
      chrome.tabs.onUpdated.removeListener(changed);
    };
  }, [preview]);
  useEffect(() => {
    say("");
    return stop;
  }, [current]);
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
  async function review() {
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
      const page = marketplace(tab.url);
      if (!page)
        return say("Unsupported page. Use manual entry in Research Workspace.");
      set({ tab: tab.id, page, at: new Date().toISOString() });
      say("");
    } catch {
      say(
        "Tab unavailable. Click the extension toolbar icon on a public Fiverr page or use manual entry.",
      );
    }
  }
  async function toggle() {
    if (visible) {
      stop();
      say("");
      return;
    }
    if (!preview || preview.tab === null || !current) return;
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
      const entries = latest(current.observations)
        .map(badges)
        .filter((x) => x !== null);
      if (!entries.length)
        return say("No saved public gig URLs with badge data in this session.");
      active.current = preview.tab;
      const [result] = await inject(preview.tab, tab.url, entries);
      if (token !== generation.current) return;
      show(!!result.result);
      say(
        result.result
          ? "Showing saved evidence for up to five minutes."
          : "No matching listings or unsupported layout.",
      );
    } catch {
      stop();
      say("Cannot show badges. Review the active tab again.");
    }
  }
  return (
    <section className="card row space-y-3 break-words">
      <h2>Marketplace context</h2>
      <p>
        Click the extension icon on a public Fiverr page, then review its URL.
        Enter only permitted information. No automatic listing collection.
      </p>
      <button className="link" onClick={review}>
        Review active tab
      </button>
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
          {current && preview.tab !== null && (
            <button className="link" onClick={toggle}>
              {visible ? "Disable Quick View" : "Show Quick View"} ·{" "}
              {current.keyword}
            </button>
          )}
          <details>
            <summary>Start session from this page</summary>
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
                  scope: form.get("scope"),
                  method: "Reviewed public page",
                  market: "Fiverr",
                  createdAt: new Date().toISOString(),
                  importedAt: null,
                  observations: [],
                  context: {
                    url: preview.page.url,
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
                  defaultValue={preview.page.keyword ?? ""}
                  required
                  maxLength={200}
                />
              </label>
              <label>
                Service scope
                <input type="text" name="scope" required maxLength={200} />
              </label>
              <label>
                Displayed count (blank if unknown)
                <input type="number" name="count" min="0" max="1000000000" />
              </label>
              <label>
                Count unit
                <select name="unit">
                  <option>results</option>
                  <option>freelancers</option>
                  <option>listings</option>
                </select>
              </label>
              <p>
                After saving, use Add observation in Research Workspace to
                review one copied listing or enter it manually. Include its
                public URL for Quick View.
              </p>
              <button className="primary">Confirm and save session</button>
            </form>
          </details>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
