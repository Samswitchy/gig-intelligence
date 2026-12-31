import { stars, reviews } from "./display.ts";
import type { Snapshot } from "./model.ts";
import { marketplace } from "./page.ts";
export const options = {
  tags: "Gig tags",
  ratings: "Ratings and reviews",
  queue: "Visible orders in queue",
  favorites: "Favorites",
  sellerQueue: "Seller-wide queue",
  status: "Seller online status",
  country: "Seller country",
  price: "Starting price",
  level: "Seller level",
  name: "Seller name",
};
export type Field = keyof typeof options;
export function badges(
  { gig: g, source, provider, inherited }: Snapshot,
  hidden: Field[] = [],
) {
  const page = g.url && marketplace(g.url);
  if (!page || page.kind !== "Gig candidate") return null;
  const fields = [
    !hidden.includes("name") && g.seller.name,
    !hidden.includes("level") && g.seller.level,
    hidden.includes("queue") || g.queue === null ? null : "Queue " + g.queue,
    hidden.includes("favorites") || g.favorites === null
      ? null
      : "Favorites " + g.favorites,
    !hidden.includes("ratings") && stars(g),
    !hidden.includes("ratings") && g.seller.ratingCount != null
      ? g.seller.ratingCount + " seller ratings"
      : null,
    !hidden.includes("ratings") && reviews(g),
    !hidden.includes("price") && g.startingPrice
      ? g.startingPrice.label
      : !hidden.includes("price") && g.startingUSD != null
        ? "From US$" + g.startingUSD
        : null,
    !hidden.includes("sellerQueue") && g.seller.queue != null
      ? "Seller queue " + g.seller.queue
      : null,
    !hidden.includes("status") && g.seller.status
      ? "Observed " + g.seller.status
      : null,
    !hidden.includes("ratings") &&
    g.reviewScope !== "seller" &&
    g.seller.reviews != null
      ? "seller reviews " + g.seller.reviews
      : null,
    !hidden.includes("country") && g.seller.country,
  ].filter((v): v is string => typeof v === "string" && !!v);
  const tags = hidden.includes("tags") ? [] : [...new Set(g.tags ?? [])];
  if (!fields.length && !tags.length) return null;
  const label = [
    "GI",
    source.kind,
    ...(source.annotationFields?.length
      ? ["Visible annotations · " + source.annotationFields.join(", ")]
      : []),
    provider,
    source.observedAt ?? "Observation time unknown",
    ...Object.entries(inherited ?? {})
      .filter(
        ([k]) =>
          !hidden.includes(k.endsWith("Reviews") ? "ratings" : (k as Field)),
      )
      .map(
        ([key, v]) =>
          "Saved " +
          key +
          " · " +
          v.provider +
          " · " +
          (v.source.observedAt ?? "undated"),
      ),
  ].join(" · ");
  return {
    path: new URL(page.url).pathname,
    fields,
    tags,
    label,
    text: [label, ...tags, ...fields].join(" · "),
  };
}
// Chrome serializes this function. Keep it independent of the module scope.
export function renderQuick(
  expected: string,
  entries: NonNullable<ReturnType<typeof badges>>[],
) {
  const world = globalThis as typeof globalThis & {
    clearGigBadges?: () => void;
  };
  world.clearGigBadges?.();
  if (!entries.length || location.href !== expected) return 0;
  const targets = new Map(entries.map((e) => [e.path, e]));
  const nodes = new Map<string, HTMLElement>();
  function display(anchor: Element, path: string, seen: Set<string>) {
    const entry = targets.get(path);
    if (
      !entry ||
      seen.has(path) ||
      anchor.closest("a,button,form,[role=button]")
    )
      return;
    seen.add(path);
    const prev = nodes.get(path);
    if (prev && anchor.nextElementSibling === prev) return;
    prev?.remove();
    const host = document.createElement("div");
    host.style.cssText = "pointer-events:none;display:block;min-width:0";
    const shadow = host.attachShadow({ mode: "closed" });
    const row = document.createElement("div");
    row.style.cssText =
      "display:flex;flex-wrap:wrap;gap:4px;padding:6px 0;font:12px/1.4 system-ui;overflow-wrap:anywhere";
    const add = (text: string, style: string) => {
      const chip = document.createElement("span");
      chip.textContent = text;
      chip.style.cssText = "border-radius:8px;padding:3px 6px;" + style;
      row.append(chip);
    };
    add(
      entry.label,
      "width:100%;font-size:11px;color:#334155;background:#f8fafc",
    );
    entry.tags.forEach((t) => add(t, "color:#065f46;background:#d1fae5"));
    entry.fields.forEach((f) => add(f, "color:#1e3a8a;background:#eff6ff"));
    shadow.append(row);
    anchor.after(host);
    nodes.set(path, host);
  }
  function reconcile() {
    const seen = new Set<string>();
    const path = location.pathname.replace(/\/$/, "");
    const title = document.querySelector("h1");
    if (title) display(title, path, seen);
    if (path === "/search/gigs" || !path) {
      for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
        const card = a.closest(
          'article,[data-testid="gig-card"],.gig-card-layout,.gig-card',
        );
        if (
          card &&
          !card.querySelector(
            'article,[data-testid="gig-card"],.gig-card-layout,.gig-card',
          ) &&
          new Set(
            Array.from(card.querySelectorAll<HTMLAnchorElement>("a[href]"))
              .filter(
                (link) =>
                  link.origin === location.origin &&
                  /^\/[\w]+\/[\w]+(?:-[\w]+)+\/?$/.test(link.pathname),
              )
              .map((link) => link.pathname.replace(/\/$/, "")),
          ).size === 1 &&
          a.origin === location.origin
        )
          display(card, a.pathname.replace(/\/$/, ""), seen);
      }
    }
    for (const [key, host] of nodes)
      if (!seen.has(key)) {
        host.remove();
        nodes.delete(key);
      }
  }
  reconcile();
  if (!nodes.size) return 0;
  let pending = false;
  const observer = new MutationObserver(() => {
    pending = true;
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href"],
  });
  const cleanup = () => {
    observer.disconnect();
    nodes.forEach((n) => n.remove());
    clearInterval(timer);
    removeEventListener("pagehide", cleanup);
    delete world.clearGigBadges;
  };
  const expiry = Date.now() + 300000;
  const timer = setInterval(() => {
    if (location.href !== expected || Date.now() > expiry) return cleanup();
    if (pending) {
      pending = false;
      reconcile();
    }
  }, 350);
  world.clearGigBadges = cleanup;
  addEventListener("pagehide", cleanup);
  return nodes.size;
}
