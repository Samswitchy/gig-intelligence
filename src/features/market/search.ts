import { session, type Session, type Snapshot } from "./model.ts";
import { marketplace } from "./page.ts";
import { gigIdentity, latest } from "./engine.ts";
import { parseVisible } from "./visible.ts";
import type { inspectVisible } from "./reader.ts";

export function sellerReviews(g: Snapshot["gig"]) {
  return g.seller.reviews ?? (g.reviewScope === "seller" ? g.reviews : null);
}
export function enrichCards(
  rows: Snapshot[],
  sessions: Pick<Session, "market" | "observations">[],
) {
  const index = new Map(
    rows.map((row) => [gigIdentity(row.gig), structuredClone(row)]),
  );
  for (const s of sessions) {
    if (s.market.trim().toLowerCase() !== "fiverr") continue;
    for (const o of s.observations) {
      if (!o.gig.url || marketplace(o.gig.url)?.kind !== "Gig candidate")
        continue;
      const match = index.get(gigIdentity(o.gig));
      if (!match) continue;
      const g = match.gig,
        old = o.gig;
      function fill<T>(
        key: keyof NonNullable<Snapshot["inherited"]>,
        current: T | null | undefined,
        value: T | null | undefined,
        apply: (v: NonNullable<T>) => void,
      ) {
        if (!match || value == null) return;
        const previous = match.inherited?.[key];
        if (current != null && !previous) return;
        const evidence = o.inherited?.[key] ?? {
          provider: o.provider,
          source: o.source,
        };
        const time = (s: Snapshot["source"]) =>
          Date.parse(s.observedAt ?? s.recordedAt);
        if (previous && time(previous.source) >= time(evidence.source)) return;
        apply(value);
        (match.inherited ??= {})[key] = evidence;
      }
      fill(
        "sellerRatings",
        g.seller.ratingCount,
        old.seller.ratingCount,
        (v) => (g.seller.ratingCount = v),
      );
      fill("tags", g.tags, old.tags, (v) => (g.tags = v));
      fill(
        "country",
        g.seller.country,
        old.seller.country,
        (v) => (g.seller.country = v),
      );
      fill("favorites", g.favorites, old.favorites, (v) => (g.favorites = v));
      fill("queue", g.queue, old.queue, (v) => (g.queue = v));
      fill(
        "sellerQueue",
        g.seller.queue,
        old.seller.queue,
        (v) => (g.seller.queue = v),
      );
      fill(
        "sellerReviews",
        sellerReviews(g),
        sellerReviews(old),
        (v) => (g.seller.reviews = v),
      );
      if (g.reviewScope !== "seller" && old.reviewScope === "listing")
        fill("listingReviews", g.reviews, old.reviews, (v) => {
          g.reviews = v;
          g.reviewScope = "listing";
        });
    }
  }
  return [...index.values()];
}
export function previewBatch(
  raw: ReturnType<typeof inspectVisible>,
  url: string,
  at: string,
  prior?: Session,
) {
  const page = marketplace(url);
  if (
    !page ||
    page.kind !== "Search" ||
    !raw ||
    !("cards" in raw) ||
    !raw.cards?.length
  )
    throw Error(
      "No supported visible gigs. Scroll to the results and try again.",
    );
  const observations = raw.cards.flatMap(
    (card) => parseVisible(card, at, page.url).item ?? [],
  );
  if (!observations.length) throw Error("No valid gig links in view.");
  const previous = prior?.context?.url === page.url ? prior : undefined;
  const summary = parseVisible(raw, at, page.url);
  return session.parse({
    id: previous?.id ?? crypto.randomUUID(),
    version: 1,
    market: "Fiverr",
    keyword: page.keyword ?? "Fiverr search",
    scope: "Unspecified",
    method: "Visible search batch",
    createdAt: previous?.createdAt ?? at,
    importedAt: null,
    context: {
      url: page.url,
      source: "reviewed",
      observedAt: at,
      count: summary.count,
      unit: summary.unit,
      displayedLabel: summary.label,
    },
    observations: latest([...(previous?.observations ?? []), ...observations]),
  });
}
export const sorts = {
  "Search order": () => null,
  "Highest gig queue": (g: Snapshot["gig"]) => g.queue,
  "Most favorites": (g: Snapshot["gig"]) => g.favorites,
  "Most seller reviews": sellerReviews,
  "Most listing reviews": (g: Snapshot["gig"]) =>
    g.reviewScope === "listing" ? g.reviews : null,
  "Highest rating": (g: Snapshot["gig"]) => g.rating,
  "Lowest USD price": (g: Snapshot["gig"]) =>
    g.startingUSD == null ? null : -g.startingUSD,
};
export function compareRows(
  rows: Snapshot[],
  sort: keyof typeof sorts,
  country: string,
  query: string,
) {
  const value = sorts[sort];
  return rows
    .filter(
      ({ gig: g }) =>
        (!country || g.seller.country === country) &&
        [g.title, g.seller.name, g.seller.id, ...(g.tags ?? [])].some((v) =>
          v?.toLowerCase().includes(query.trim().toLowerCase()),
        ),
    )
    .sort((a, b) => {
      const x = value(a.gig),
        y = value(b.gig);
      return x == null ? Number(y != null) : y == null ? -1 : y - x;
    });
}
