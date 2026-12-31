import { useEffect, useRef, useState } from "react";
import type { Snapshot } from "./model";
import { marketplace } from "./page";
import { inspectVisible } from "./reader";
import { projectVisits, recentVisits, visitedGig } from "./visits";

export function VisitResearch({
  items,
  change,
}: {
  items: Snapshot[];
  change: (items: Snapshot[]) => void;
}) {
  const [enabled, start] = useState(false),
    [status, say] = useState("");
  const current = useRef(items);
  current.current = items;
  useEffect(() => {
    if (!enabled) return;
    let generation = 0,
      timer: ReturnType<typeof setTimeout>,
      port: chrome.runtime.Port | undefined;
    function cancel() {
      generation++;
      clearTimeout(timer);
      port?.disconnect();
      port = undefined;
    }
    function refresh() {
      cancel();
      if (document.hidden) return;
      const token = generation;
      async function read(attempt: number) {
        if (token !== generation || document.hidden) return;
        try {
          const [tab] = await chrome.tabs.query({
            active: true,
            currentWindow: true,
          });
          if (token !== generation || document.hidden) return;
          const page = tab?.url && marketplace(tab.url);
          if (!page || !tab?.id || !tab.url || page.kind === "Marketplace") {
            say("Waiting for a public Fiverr gig or search.");
            return;
          }
          if (page.kind === "Search") {
            const connection = chrome.tabs.connect(tab.id, {
              name: "gi-visible-gigs",
              frameId: 0,
            });
            port = connection;
            connection.onDisconnect.addListener(() => {
              void chrome.runtime.lastError;
              if (token !== generation) return;
              if (attempt < 3)
                timer = setTimeout(() => void read(attempt + 1), 800);
              else say("Reload the search tab to reconnect.");
            });
            connection.postMessage(projectVisits(current.current, Date.now()));
            say("Showing matching details on search cards.");
            return;
          }
          if (tab.status === "loading") return;
          say("Checking this open gig for visible details…");
          const [result] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: inspectVisible,
            args: [tab.url, true, null, false, true],
          });
          if (token !== generation || document.hidden) return;
          const now = Date.now();
          const entry = visitedGig(result?.result ?? null, tab.url, now);
          if (entry) {
            const next = recentVisits(
              [
                entry,
                ...current.current.filter(
                  (o) => JSON.stringify(o.gig) !== JSON.stringify(entry.gig),
                ),
              ],
              now,
            );
            current.current = next;
            change(next);
            const g = entry.gig;
            say(
              [
                g.tags?.join(" · "),
                g.queue != null ? "Queue " + g.queue : "",
                g.favorites != null ? g.favorites + " favorites" : "",
                g.seller.country,
              ]
                .filter(Boolean)
                .join(" · "),
            );
          } else say("No supported details visible on this gig.");
          if (attempt < 2)
            timer = setTimeout(
              () => void read(attempt + 1),
              attempt ? 3000 : 1200,
            );
        } catch {
          if (token === generation)
            say("Unable to access this tab. Check Fiverr site access.");
        }
      }
      timer = setTimeout(() => void read(0), 500);
    }
    function updated(
      _: number,
      info: chrome.tabs.OnUpdatedInfo,
      tab: chrome.tabs.Tab,
    ) {
      if (tab.active && (info.status || info.url)) refresh();
    }
    chrome.tabs.onUpdated.addListener(updated);
    chrome.tabs.onActivated.addListener(refresh);
    document.addEventListener("visibilitychange", refresh);
    const interval = setInterval(() => {
      const next = recentVisits(current.current, Date.now());
      if (next.length !== current.current.length) {
        current.current = next;
        change(next);
        refresh();
      }
    }, 15000);
    refresh();
    return () => {
      cancel();
      clearInterval(interval);
      chrome.tabs.onUpdated.removeListener(updated);
      chrome.tabs.onActivated.removeListener(refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled, change]);
  return (
    <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
      <label className="flex justify-between gap-2">
        <b>Use gig pages I open</b>
        <input
          role="switch"
          type="checkbox"
          checked={enabled}
          onChange={() => {
            start(!enabled);
            change([]);
            say("");
          }}
        />
      </label>
      <p>
        Only where permitted, keep this Dashboard open and visit a public gig.
        Return to search to see its visible tags, queue, favorites and country.
        No other extension needed.
      </p>
      <small>
        Temporary for 30 minutes. Switching off or leaving Dashboard clears
        these details. Review and save to keep them.
      </small>
      {enabled && (
        <p role="status">
          {new Set(items.map((o) => o.gig.id)).size} gigs in memory · {status}
        </p>
      )}
    </div>
  );
}
