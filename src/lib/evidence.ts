import { z } from "zod";
const timestamp = z.iso.datetime().nullable();
const url = z
  .url({ protocol: /^https$/ })
  .refine((v) => {
    const u = new URL(v);
    return !u.username && !u.password;
  })
  .nullable();
export const confidence = z.enum(["unknown", "low", "medium", "high"]);
export const source = z.strictObject({
  kind: z.enum(["mock", "observed", "imported", "estimated", "unknown"]),
  reference: z.string().max(250).nullable(),
  observedAt: timestamp,
  recordedAt: timestamp,
  confidence,
});
export type ResearchSource = z.infer<typeof source>;
export function origin(
  kind: ResearchSource["kind"],
  reference: string | null = null,
  recordedAt: string | null = null,
): ResearchSource {
  return {
    kind,
    reference,
    recordedAt,
    observedAt: null,
    confidence: "unknown",
  };
}
export const amount = z.number().nonnegative().max(1e9).nullable();
const integer = z.number().int().nonnegative().nullable();
export const offer = z.strictObject({
  tier: z.string().min(1),
  price: amount,
  deliveryDays: integer,
  revisions: integer,
  scope: z.string().nullable(),
});
export const profile = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  service: z.string().min(1).max(80),
  sellerId: z.string().trim().min(1).max(200).nullable().optional(),
  listingId: z.string().trim().min(1).max(200).nullable().optional(),
  country: z.string().trim().min(1).max(200).nullable().optional(),
  tags: z.array(z.string().min(1).max(200)).max(50).nullable().optional(),
  favorites: integer.optional(),
  ratingScope: z.enum(["listing", "seller", "unknown"]).optional(),
  reviewScope: z.enum(["listing", "seller", "unknown"]).optional(),
  packages: z.array(offer).min(1),
  rating: z.number().min(0).max(5).nullable(),
  reviews: integer,
  level: z.string().nullable(),
  queue: integer,
  url,
  source,
});
export const observation = z.strictObject({
  subject: z.string(),
  measure: z.string(),
  value: z.number().nullable(),
  unit: z.string().nullable(),
  source,
});
export const skill = z.strictObject({
  name: z.string(),
  proficiency: z.string().nullable(),
  source,
});
export const draft = z.strictObject({
  title: z.string(),
  description: z.string(),
  keyword: z.string(),
});
export const revision = z.strictObject({
  gigId: z.string(),
  snapshot: draft,
  createdAt: timestamp,
  source,
});
export type Competitor = z.infer<typeof profile>;
export type Package = z.infer<typeof offer>;
export type MarketObservation = z.infer<typeof observation>;
export type TechnicalSkill = z.infer<typeof skill>;
export type GigRevision = z.infer<typeof revision>;
export type EvidenceConfidence = z.infer<typeof confidence>;
export function startingPrice(r: Competitor) {
  const prices = r.packages.flatMap((p) => (p.price === null ? [] : [p.price]));
  return prices.length ? Math.min(...prices) : null;
}
