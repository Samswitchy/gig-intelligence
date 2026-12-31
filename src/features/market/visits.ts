import { marketplace } from "./page.ts";
import { parseVisible } from "./visible.ts";
import type { inspectVisible } from "./reader.ts";
import type { Snapshot } from "./model.ts";

export const lifetime = 30 * 60 * 1000;
export function visitedGig(
  input: ReturnType<typeof inspectVisible>,
  raw: string,
  now: number,
) {
  const page = marketplace(raw);
  if (
    page?.kind !== "Gig candidate" ||
    !input ||
    marketplace(input.url)?.url !== page.url ||
    "annotation" in input
  )
    return null;
  const { item } = parseVisible(input, new Date(now).toISOString(), page.url);
  if (!item) return null;
  const { gig: g } = item;
  if (
    !g.tags?.length &&
    g.queue == null &&
    g.favorites == null &&
    !g.seller.country
  )
    return null;
  // Keep only public identity and the four fields offered for reuse.
  const gig = {
    id: g.id,
    url: g.url,
    title: null,
    seller: { id: g.seller.id, level: null, country: g.seller.country },
    tags: g.tags,
    queue: g.queue,
    favorites: g.favorites,
    rating: null,
    ratingScope: "unknown" as const,
    reviews: null,
    reviewScope: "unknown" as const,
    position: null,
    packages: null,
  };
  return { ...item, gig };
}
export function recentVisits(items: Snapshot[], now: number) {
  return items
    .filter((o) => {
      const age = now - Date.parse(o.source.observedAt ?? o.source.recordedAt);
      return age >= 0 && age < lifetime;
    })
    .slice(0, 100);
}
export function projectVisits(items: Snapshot[], now: number) {
  const map = new Map<
    string,
    Record<
      string,
      {
        value: string | string[] | number;
        time: number;
        date: string;
        provider: string;
        confidence: string;
      }
    >
  >();
  for (const { gig, source } of recentVisits(items, now)) {
    const fields = map.get(gig.id) ?? {};
    for (const [key, value] of Object.entries({
      tags: gig.tags,
      country: gig.seller.country,
      queue: gig.queue,
      favorites: gig.favorites,
    })) {
      const time = Date.parse(source.observedAt ?? source.recordedAt);
      if (value != null && (!fields[key] || fields[key].time < time))
        fields[key] = {
          value,
          time,
          date:
            (source.observedAt ?? source.recordedAt)
              .slice(0, 16)
              .replace("T", " ") + " UTC",
          provider: "gig page",
          confidence: source.confidence,
        };
    }
    map.set(gig.id, fields);
  }
  return [...map];
}
