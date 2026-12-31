import type { Snapshot } from "./model.ts";
import { marketplace } from "./page.ts";
export const options = {
  tags: "Gig tags",
  ratings: "Ratings and reviews",
  queue: "Visible orders in queue",
  favorites: "Favorites",
  country: "Seller country",
  price: "Starting price",
};
export type Field = keyof typeof options;
export function badges({ gig: g, source }: Snapshot, hidden: Field[] = []) {
  const page = g.url && marketplace(g.url);
  if (!page || page.kind !== "Gig candidate") return null;
  const fields = [
    !hidden.includes("tags") && g.tags?.length ? g.tags.join(", ") : null,
    hidden.includes("queue") || g.queue === null ? null : "Queue " + g.queue,
    hidden.includes("favorites") || g.favorites === null
      ? null
      : "Favorites " + g.favorites,
    hidden.includes("ratings") || g.reviews === null
      ? null
      : g.reviewScope + " reviews " + g.reviews,
    !hidden.includes("ratings") && g.rating != null
      ? g.ratingScope + " rating " + g.rating
      : null,
    !hidden.includes("price") && g.startingUSD != null
      ? "From US$" + g.startingUSD
      : null,
    !hidden.includes("country") && g.seller.country,
  ].filter(Boolean);
  if (!fields.length) return null;
  return {
    path: new URL(page.url).pathname,
    text:
      "GI · " +
      source.kind +
      " · " +
      (source.observedAt?.slice(0, 10) ?? "undated") +
      " · " +
      fields.join(" · "),
  };
}
// Chrome serializes this function. Keep it independent of the module scope.
export function renderQuick(
  expected: string,
  entries: { path: string; text: string }[],
) {
  const world = globalThis as typeof globalThis & {
    clearGigBadges?: () => void;
  };
  world.clearGigBadges?.();
  if (!entries.length || location.href !== expected) return 0;
  const nodes: HTMLElement[] = [];
  const targets = new Map(entries.map((e) => [e.path, e.text]));
  const used = new Set<string>();
  function display(anchor: Element, path: string) {
    const text = targets.get(path);
    if (
      !text ||
      used.has(path) ||
      anchor.closest("a,button,form,[role=button]")
    )
      return;
    const host = document.createElement("div");
    host.style.cssText = "pointer-events:none;display:block;min-width:0";
    const badge = document.createElement("span");
    badge.style.cssText =
      "display:block;font:12px/1.5 system-ui;color:#064e3b;background:#ecfdf5;padding:4px 8px;border-radius:6px;overflow-wrap:anywhere;max-height:4.5em;overflow:hidden";
    badge.textContent = text;
    host.attachShadow({ mode: "closed" }).append(badge);
    anchor.after(host);
    nodes.push(host);
    used.add(path);
  }
  const path = location.pathname.replace(/\/$/, "");
  const title = document.querySelector("h1");
  if (title) display(title, path);
  if (path === "/search/gigs" || !path) {
    for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
      const card = a.closest(
        'article,[data-testid="gig-card"],.gig-card-layout,.gig-card',
      );
      if (!card || a.origin !== location.origin) continue;
      display(card, a.pathname.replace(/\/$/, ""));
    }
  }
  if (nodes.length) {
    const cleanup = () => {
      nodes.forEach((n) => n.remove());
      clearInterval(timer);
      removeEventListener("pagehide", cleanup);
      delete world.clearGigBadges;
    };
    const expiry = Date.now() + 300000;
    const timer = setInterval(() => {
      if (location.href !== expected || Date.now() > expiry) cleanup();
    }, 500);
    world.clearGigBadges = cleanup;
    addEventListener("pagehide", cleanup);
  }
  return nodes.length;
}
