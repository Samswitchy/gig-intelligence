import { marketplace } from "./page.ts";
import { snapshot } from "./model.ts";
import { manual, type MarketplaceProvider } from "./provider.ts";

// Serialized by Chrome. Only inspect one rendered card or a public gig header.
export function inspectVisible(expected: string, detail: boolean) {
  if (location.href !== expected) return null;
  const visible = (e: HTMLElement) =>
    e.getClientRects().length > 0 &&
    !e.closest(
      '[hidden],[aria-hidden="true"],[inert],form,[contenteditable]',
    ) &&
    getComputedStyle(e).visibility === "visible" &&
    (!e.checkVisibility ||
      e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
  const text = (e: HTMLElement) => (visible(e) ? e.innerText.trim() : "");
  function fields(root: HTMLElement) {
    const lines = Array.from(
      root.querySelectorAll<HTMLElement>("span,p,small,strong,div"),
    )
      .filter(
        (e) =>
          !e.childElementCount &&
          !e.closest("form,[contenteditable],textarea,button,a"),
      )
      .map(text)
      .filter((t) => t && t.length <= 200)
      .slice(0, 60);
    for (const e of root.querySelectorAll<HTMLElement>(
      '[data-testid="seller-name"],.seller-name,[data-testid="seller-level"],[data-testid="gig-rating"],[data-testid="gig-reviews"],[data-testid="starting-price"]',
    )) {
      const t = text(e);
      if (!t || t.length > 120) continue;
      switch (e.dataset.testid) {
        case "gig-rating":
          if (/^\d(?:\.\d+)?$/.test(t)) lines.push("Listing rating: " + t);
          break;
        case "gig-reviews":
          if (/^\d+$/.test(t)) lines.push(t + " listing reviews");
          break;
        case "seller-level":
          lines.push("Seller level: " + t);
          break;
        case "starting-price":
          lines.push(t);
          break;
        default:
          lines.push("Seller: " + t);
      }
    }
    return lines;
  }
  const heading = document.querySelector<HTMLElement>("main h1,h1");
  if (detail) {
    if (!heading || !text(heading)) return null;
    const header =
      heading.closest<HTMLElement>(
        '[data-testid="gig-header"],.gig-header,header',
      ) ?? heading.parentElement;
    return {
      labels: [],
      url: location.origin + location.pathname,
      title: text(heading).slice(0, 200),
      lines: header && !header.matches("body,main") ? fields(header) : [],
    };
  }
  const labels: string[] = [];
  for (const el of document.querySelectorAll<HTMLElement>(
    'main h2,main h3,[data-testid*="result-count"],[class*="results-count"],[class*="services-count"],main span,main p',
  )) {
    if (
      el.children.length > 3 ||
      el.closest('article,.gig-card,.gig-card-layout,[data-testid="gig-card"]')
    )
      continue;
    const value = text(el);
    if (
      value.length < 85 &&
      /\d\s+(?:freelancers?|results?|services?|gigs?)\b/i.test(value)
    )
      labels.push(value);
    if (labels.length >= 10) break;
  }
  const selector =
    'article,[data-testid="gig-card"],.gig-card-layout,.gig-card';
  const selection = window.getSelection();
  const node = selection?.isCollapsed ? null : selection?.anchorNode;
  const selected = node?.parentElement?.closest<HTMLElement>(selector);
  const card =
    selected ??
    Array.from(document.querySelectorAll<HTMLElement>(selector)).find((e) => {
      const rect = e.getBoundingClientRect();
      return (
        visible(e) &&
        rect.top >= 0 &&
        rect.top < innerHeight &&
        rect.left >= 0 &&
        rect.left < innerWidth &&
        e.querySelector("a[href]")
      );
    });
  const empty = { labels, url: "", title: "", lines: [] as string[] };
  if (!card || !visible(card)) return empty;
  const links = Array.from(
    card.querySelectorAll<HTMLAnchorElement>("a[href]"),
  ).filter(
    (a) =>
      a.origin === location.origin &&
      /^\/[\w]+\/[\w]+(?:-[\w]+)+\/?$/.test(a.pathname) &&
      visible(a),
  );
  if (new Set(links.map((a) => a.pathname)).size !== 1) return empty;
  const title = links.map(text).find(Boolean);
  if (!title) return empty;
  const lines = fields(card);
  return {
    labels,
    url: location.origin + links[0].pathname,
    title: title.slice(0, 200),
    lines,
  };
}
export function parseVisible(
  input: ReturnType<typeof inspectVisible>,
  at: string,
) {
  const counts = new Set(input?.labels.map((t) => t.trim().toLowerCase()));
  const match =
    counts.size === 1
      ? [...counts][0].match(
          /^(\d{1,3}(?:,\d{3})+|\d+)\s+(freelancers?|results?|services?|gigs?)(?: available| found)?$/,
        )
      : null;
  const count = match ? Number(match[1].replaceAll(",", "")) : null;
  const unit = match?.[2].startsWith("freelancer")
    ? "freelancers"
    : match && /^(services?|gigs?)$/.test(match[2])
      ? "listings"
      : "results";
  const label =
    input?.labels.length === 1 &&
    /^([0-9,.]+[+kKmM]?)\s+(freelancers?|results?|services?|gigs?)(?: available| found)?$/i.test(
      input.labels[0],
    )
      ? input.labels[0]
      : null;
  const summary = {
    label,
    count: count !== null && count <= 1e9 ? count : null,
    unit,
  };
  const page = input && marketplace(input.url);
  if (!input || !page || page.kind !== "Gig candidate" || !input.title)
    return { ...summary, item: null };
  const path = new URL(page.url).pathname;
  const form = new FormData();
  for (const [k, v] of Object.entries({
    listing: path,
    title: input.title,
    seller: path.split("/")[1],
    url: page.url,
    when: at,
    reference: page.url,
    selection: "yes",
    confidence: "low",
    ratingScope: "unknown",
    reviewScope: "unknown",
  }))
    form.set(k, v);
  const patterns: Record<string, RegExp> = {
    startingUSD: /^(?:from|starting at)\s+US\$\s*(\d+(?:\.\d{1,2})?)$/i,
    name: /^seller:\s+(.+)$/i,
    level:
      /^(?:seller level:\s*)?(level [12]|top rated(?: seller)?|new seller)$/i,
    rating: /^(?:listing |seller )?rating:?\s+([0-4](?:\.\d+)?|5(?:\.0+)?)$/i,
    reviews: /^(\d{1,3}(?:,\d{3})+|\d+) (?:listing |seller )?reviews?$/i,
    queue: /^(\d+) orders? in queue$/i,
    favorites: /^(\d+) favorites?$/i,
    country: /^seller country:\s+(.+)$/i,
    tags: /^gig tags:\s+(.+)$/i,
  };
  for (const [k, pattern] of Object.entries(patterns)) {
    const values = new Set(
      input.lines.flatMap((line) => line.match(pattern)?.slice(1) ?? []),
    );
    if (values.size !== 1) continue;
    const v = [...values][0];
    if (k === "rating" || k === "reviews") {
      const scopes = new Set(
        input.lines
          .filter((line) => pattern.test(line))
          .map((line) =>
            /\blisting\b/i.test(line)
              ? "listing"
              : /\bseller\b/i.test(line)
                ? "seller"
                : "unknown",
          ),
      );
      if (scopes.size !== 1) continue;
      form.set(k === "rating" ? "ratingScope" : "reviewScope", [...scopes][0]);
    }
    if (
      ["reviews", "favorites", "queue", "startingUSD"].includes(k) &&
      Number(v.replaceAll(",", "")) > 1e9
    )
      continue;
    form.set(k, k === "reviews" ? v.replaceAll(",", "") : v);
  }
  try {
    const item = manual.read(form);
    const seller = { ...item.gig.seller, name: form.get("name") ?? null };
    return {
      ...summary,
      item: snapshot.parse({
        ...item,
        provider: "page",
        gig: { ...item.gig, seller },
      }),
    };
  } catch {
    return { ...summary, item: null };
  }
}

export const pageObservation: MarketplaceProvider<
  { input: ReturnType<typeof inspectVisible>; at: string },
  ReturnType<typeof parseVisible>
> = {
  kind: "page",
  read: ({ input, at }) => parseVisible(input, at),
};
