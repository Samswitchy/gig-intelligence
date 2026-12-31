import { parsePrice } from "./reader.ts";
import { marketplace } from "./page.ts";
import { z } from "zod";
import { source, offer, profile } from "../../lib/evidence.ts";
const label = z.string().trim().min(1).max(200);
const count = z.number().int().nonnegative().max(1e9).nullable();
const scope = z.enum(["listing", "seller", "unknown"]);
export const seller = z.strictObject({
  name: label.nullable().optional(),
  id: label.nullable(),
  country: label.nullable(),
  reviews: count.optional(),
  ratingCount: count.optional(),
  queue: count.optional(),
  status: z.enum(["Online", "Offline"]).nullable().optional(),
  level: label.nullable(),
});
export const listing = z
  .strictObject({
    id: label,
    title: label.nullable(),
    url: profile.shape.url,
    seller,
    tags: z.array(label).max(50).nullable(),
    favorites: count,
    startingPrice: z
      .strictObject({
        amount: z.number().min(0).max(1e9),
        currency: z.string().nullable(),
        label,
      })
      .nullable()
      .optional(),
    startingUSD: z.number().nonnegative().max(1e9).nullable().optional(),
    rating: profile.shape.rating,
    ratingScope: scope,
    reviews: count,
    reviewScope: scope,
    queue: count,
    position: z.number().int().positive().nullable(),
    packages: z
      .array(offer.extend({ tier: label, scope: label.nullable() }))
      .max(10)
      .nullable(),
  })
  .refine((g) => {
    if (!g.startingPrice) return true;
    const parsed = parsePrice(g.startingPrice.label);
    return (
      parsed?.currency === g.startingPrice.currency &&
      parsed.amount === g.startingPrice.amount &&
      (g.startingUSD ?? null) ===
        (parsed.currency === "USD" ? parsed.amount : null)
    );
  });
const evidenceSource = source.extend({
  annotationFields: z
    .array(z.enum(["tags", "queue", "favorites", "sellerRatings", "country"]))
    .max(5)
    .optional(),
  kind: z.enum(["observed", "imported"]),
  recordedAt: z.iso.datetime(),
  pageUrl: z
    .string()
    .max(1024)
    .refine((v) => marketplace(v)?.url === v)
    .optional(),
});
export const snapshot = z.strictObject({
  id: label,
  gig: listing,
  source: evidenceSource,
  inherited: z
    .partialRecord(
      z.enum([
        "country",
        "tags",
        "queue",
        "favorites",
        "sellerQueue",
        "sellerReviews",
        "sellerRatings",
        "listingReviews",
      ]),
      z.strictObject({
        source: evidenceSource,
        provider: z.enum(["manual", "selection", "import", "page"]),
      }),
    )
    .optional(),
  provider: z.enum(["manual", "selection", "import", "page"]),
});
export const session = z
  .strictObject({
    version: z.literal(1),
    id: label,
    keyword: label,
    market: label,
    scope: label,
    method: label,
    createdAt: z.iso.datetime(),
    importedAt: z.iso.datetime().nullable(),
    context: z
      .strictObject({
        url: z
          .string()
          .max(1024)
          .refine((v) => marketplace(v)?.url === v),
        unit: z.enum(["freelancers", "listings", "results"]),
        count,
        displayedLabel: label.nullable().optional(),
        observedAt: z.iso.datetime(),
        source: z.literal("reviewed"),
      })
      .optional(),
    observations: z.array(snapshot).max(1000),
  })
  .refine(
    (s) =>
      new Set(s.observations.map((o) => o.id)).size === s.observations.length,
  );
export type Session = z.infer<typeof session>;
export type Snapshot = z.infer<typeof snapshot>;
export type Gig = z.infer<typeof listing>;
export const sessionFile = z.strictObject({
  format: z.literal("gig-research-v1"),
  session,
});
export function serialize(s: Session) {
  return JSON.stringify(
    sessionFile.parse({ format: "gig-research-v1", session: s }),
  );
}
