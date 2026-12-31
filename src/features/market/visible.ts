import { marketplace } from "./page.ts";
import { snapshot } from "./model.ts";
import { type MarketplaceProvider } from "./provider.ts";

import { inspectVisible, normalizeCard, applyNotes } from "./reader.ts";
export { inspectVisible };
export function parseVisible(
  input: ReturnType<typeof inspectVisible>,
  at: string,
  pageUrl?: string,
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
    input?.labels.length &&
    counts.size === 1 &&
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
  const gig = normalizeCard(input);
  if (!gig) return { ...summary, item: null };
  const used = applyNotes(gig, input);
  const result = snapshot.safeParse({
    id: crypto.randomUUID(),
    provider: "page",
    gig,
    source: {
      kind: "observed",
      ...(used.length ? { annotationFields: used } : {}),
      confidence: "low",
      reference: page.url,
      ...(pageUrl === undefined ? {} : { pageUrl }),
      observedAt: at,
      recordedAt: new Date().toISOString(),
    },
  });
  return { ...summary, item: result.success ? result.data : null };
}
export const pageObservation: MarketplaceProvider<
  { input: ReturnType<typeof inspectVisible>; at: string; pageUrl?: string },
  ReturnType<typeof parseVisible>
> = {
  kind: "page",
  read: ({ input, at, pageUrl }) => parseVisible(input, at, pageUrl),
};
