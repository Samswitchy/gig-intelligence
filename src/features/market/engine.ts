import { marketplace } from "./page.ts";
import type { Session, Snapshot, Gig } from "./model.ts";

export const normalize = (s: string) =>
  s.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " ");
const unique = (tags: string[]) => [
  ...new Set(tags.map(normalize).filter(Boolean)),
];
export function gigIdentity(g: Gig) {
  const page = g.url && marketplace(g.url);
  return normalize(
    page && page.kind === "Gig candidate" ? new URL(page.url).pathname : g.id,
  );
}
export function latest(entries: Snapshot[]) {
  const map = new Map<string, Snapshot>();
  // Keep stable manual IDs together when only one visit included a URL.
  const paths = new Map<string, string>();
  for (const { gig } of entries)
    if (gig.url && marketplace(gig.url)?.kind === "Gig candidate")
      paths.set(normalize(gig.id), gigIdentity(gig));
  for (const entry of entries) {
    const key = paths.get(normalize(entry.gig.id)) ?? gigIdentity(entry.gig);
    const prev = map.get(key);
    const time = (o: Snapshot) =>
      Date.parse(o.source.observedAt ?? o.source.recordedAt);
    if (!prev || time(entry) >= time(prev)) map.set(key, entry);
  }
  return [...map.values()];
}
export function percentile(values: number[], q: number) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (values.length - 1) * q,
    low = Math.floor(index);
  return sorted[low] + (sorted[Math.ceil(index)] - sorted[low]) * (index - low);
}
export function equivalent(gig: Gig, scope: string, tier: string) {
  if (normalize(scope) === "unspecified") return null;
  const matches =
    gig.packages?.filter(
      (p) =>
        p.scope &&
        normalize(p.scope) === normalize(scope) &&
        normalize(p.tier) === normalize(tier),
    ) ?? [];
  return matches.length === 1 ? matches[0] : null;
}
const fraction = (n: number, d: number) => (d ? n / d : null);
export function analyzeMarket(s: Session, tier: string, now = Date.now()) {
  const rows = latest(s.observations);
  const gigs = rows.map((o) => o.gig);
  const sellers = gigs.flatMap((g) =>
    g.seller.id ? [normalize(g.seller.id)] : [],
  );
  const sellerCount = new Set(sellers).size;
  const queues = gigs.flatMap((g) => (g.queue === null ? [] : [g.queue]));
  const reviews = gigs.flatMap((g) =>
    g.reviewScope === "listing" && g.reviews !== null ? [g.reviews] : [],
  );
  const prices = gigs.flatMap((g) => {
    const price = equivalent(g, s.scope, tier)?.price;
    return price == null ? [] : [price];
  });
  const known = gigs.filter((g) => g.tags !== null);
  const frequencies = new Map<string, number>();
  for (const g of known)
    for (const tag of unique(g.tags!))
      frequencies.set(tag, (frequencies.get(tag) ?? 0) + 1);
  const tags = [...frequencies].sort(
    ([a, n], [b, m]) => m - n || a.localeCompare(b),
  );
  const query = normalize(s.keyword);
  const related = new Map<string, number>();
  for (const g of known) {
    const terms = unique(g.tags!);
    if (terms.includes(query))
      for (const t of terms)
        if (t !== query) related.set(t, (related.get(t) ?? 0) + 1);
  }
  const clusters = new Map<string, string[]>();
  for (const [tag] of tags) {
    for (const token of unique(tag.split(/[^\p{L}\p{N}+#]+/u)).filter(
      (t) => t.length > 1,
    )) {
      const group = clusters.get(token) ?? [];
      group.push(tag);
      clusters.set(token, group);
    }
  }
  const dates = rows
    .flatMap((o) => (o.source.observedAt ? [o.source.observedAt] : []))
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  const ages = dates.map((date) => now - Date.parse(date));
  const recent = ages.filter((age) => age >= 0 && age <= 30 * 86400000).length;
  return {
    freshness: {
      recent,
      older: ages.filter((age) => age > 30 * 86400000).length,
      unknown: gigs.length - ages.filter((age) => age >= 0).length,
    },
    rows,
    n: gigs.length,
    sellerCount: sellers.length ? sellerCount : null,
    perSeller: fraction(sellers.length, sellerCount),
    coverage: {
      "Seller ID": sellers.length,
      Tags: known.length,
      "Displayed starting price": gigs.filter(
        (g) => g.startingPrice || g.startingUSD != null,
      ).length,
      "Confirmed USD start": gigs.filter((g) => g.startingUSD != null).length,
      "Seller queue": gigs.filter((g) => g.seller.queue != null).length,
      "Seller country": gigs.filter((g) => g.seller.country).length,
      "Seller reviews": gigs.filter(
        (g) =>
          g.seller.reviews != null ||
          (g.reviews !== null && g.reviewScope === "seller"),
      ).length,
      "Unscoped reviews": gigs.filter(
        (g) => g.reviews !== null && g.reviewScope === "unknown",
      ).length,
      "Scoped price": prices.length,
      "Visible queue": queues.length,
      "Listing reviews": reviews.length,
      "Listing rating": gigs.filter(
        (g) => g.rating !== null && g.ratingScope === "listing",
      ).length,
      Favorites: gigs.filter((g) => g.favorites !== null).length,
      Position: gigs.filter((g) => g.position !== null).length,
      "Observation time": dates.length,
    },
    dates,
    positiveQueue: fraction(queues.filter((q) => q > 0).length, queues.length),
    concentration: fraction(
      Math.max(0, ...reviews),
      reviews.reduce((sum, r) => sum + r, 0),
    ),
    p25: percentile(prices, 0.25),
    median: percentile(prices, 0.5),
    p75: percentile(prices, 0.75),
    saturation: fraction(frequencies.get(query) ?? 0, known.length),
    tags,
    related: [...related].sort((a, b) => b[1] - a[1]),
    clusters: [...clusters].filter(([, terms]) => terms.length > 1),
  };
}
export function gaps(mine: string[], other: string[] | null) {
  if (!mine.length || other === null) return null;
  const terms = new Set(unique(mine)),
    target = unique(other);
  return {
    overlap: target.filter((t) => terms.has(t)),
    missing: target.filter((t) => !terms.has(t)),
  };
}
export function comparable(a: Session, b: Session) {
  return (
    a.id !== b.id &&
    (["market", "keyword", "scope", "method"] as const).every(
      (k) => normalize(a[k]) === normalize(b[k]),
    )
  );
}
export function changes(current: Session, previous: Session, tier: string) {
  if (!comparable(current, previous)) return null;
  const a = analyzeMarket(current, tier),
    b = analyzeMarket(previous, tier);
  const diff = (x: number | null, y: number | null) =>
    x === null || y === null ? null : x - y;
  return {
    previous: b,
    median: diff(a.median, b.median),
    saturation: diff(a.saturation, b.saturation),
    queue: diff(a.positiveQueue, b.positiveQueue),
    sellers: diff(a.sellerCount, b.sellerCount),
  };
}

export function evidence(data: ReturnType<typeof analyzeMarket>) {
  const prices = data.rows.flatMap(({ gig }) =>
    gig.startingUSD == null ? [] : [gig.startingUSD],
  );
  const complete = data.rows.filter(
    ({ gig, source }) =>
      gig.tags !== null &&
      gig.seller.id &&
      source.observedAt &&
      ["medium", "high"].includes(source.confidence),
  ).length;
  return {
    confidence: !data.n
      ? "Unknown"
      : data.n >= 10 && complete / data.n >= 0.8
        ? "Moderate"
        : "Limited",
    complete,
    prices,
    quartiles: [0.25, 0.5, 0.75].map((q) => percentile(prices, q)),
  };
}

export function duplicateObservation(entries: Snapshot[], item: Snapshot) {
  return entries.some(
    (old) =>
      gigIdentity(old.gig) === gigIdentity(item.gig) &&
      JSON.stringify(old.gig) === JSON.stringify(item.gig) &&
      old.source.observedAt === item.source.observedAt &&
      old.source.reference === item.source.reference &&
      old.source.pageUrl === item.source.pageUrl &&
      old.source.kind === item.source.kind &&
      old.source.confidence === item.source.confidence &&
      old.provider === item.provider,
  );
}
