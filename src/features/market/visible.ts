import { marketplace } from "./page.ts";
import { manual } from "./provider.ts";

// Serialized by Chrome. Only inspect one rendered card or a public gig header.
export function inspectVisible(expected: string, detail: boolean) {
  if (location.href !== expected) return null;
  const visible = (e: HTMLElement) =>
    e.getClientRects().length > 0 &&
    !e.closest('[hidden],[aria-hidden="true"]') &&
    getComputedStyle(e).visibility === "visible";
  const text = (e: HTMLElement) => (visible(e) ? e.innerText.trim() : "");
  const heading = document.querySelector<HTMLElement>("main h1,h1");
  if (detail) {
    if (!heading || !text(heading)) return null;
    return {
      labels: [],
      url: location.origin + location.pathname,
      title: text(heading).slice(0, 200),
      lines: [text(heading)],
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
  const lines = Array.from(
    card.querySelectorAll<HTMLElement>("span,p,small,strong,div"),
  )
    .filter((e) => !e.childElementCount)
    .map(text)
    .filter((t) => t && t.length <= 200)
    .slice(0, 60);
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
  const summary = {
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
    ratingScope: "listing",
    reviewScope: "listing",
  }))
    form.set(k, v);
  const patterns: Record<string, RegExp> = {
    startingUSD: /^(?:from|starting at)\s+US\$\s*(\d+(?:\.\d{1,2})?)$/i,
    rating: /^listing rating:?\s+([0-5](?:\.\d+)?)$/i,
    reviews: /^(\d+) listing reviews?$/i,
    queue: /^(\d+) orders? in queue$/i,
    favorites: /^(\d+) favorites?$/i,
    country: /^seller country:\s+(.+)$/i,
    tags: /^gig tags:\s+(.+)$/i,
  };
  for (const [k, pattern] of Object.entries(patterns)) {
    const values = new Set(
      input.lines.flatMap((line) => line.match(pattern)?.slice(1) ?? []),
    );
    if (values.size === 1) form.set(k, [...values][0]);
  }
  try {
    return { ...summary, item: manual.read(form) };
  } catch {
    return { ...summary, item: null };
  }
}
