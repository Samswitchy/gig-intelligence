import type { Gig } from "./model.ts";
export function stars(g: Gig) {
  if (g.rating == null) return null;
  const value = Number.isInteger(g.rating)
    ? g.rating.toFixed(1)
    : String(g.rating);
  return (
    (g.ratingScope === "unknown" ? "" : g.ratingScope + " ") + "★ " + value
  );
}
export function reviews(g: Gig) {
  if (g.reviews == null) return null;
  return (
    g.reviews +
    (g.reviews === 1 ? " review" : " reviews") +
    (g.reviewScope === "unknown" ? "" : " (" + g.reviewScope + ")")
  );
}
export function scores(g: Gig) {
  return [
    stars(g),
    g.seller.ratingCount != null
      ? g.seller.ratingCount + " seller ratings"
      : null,
    reviews(g),
    g.reviewScope !== "seller" && g.seller.reviews != null
      ? g.seller.reviews + " seller reviews"
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
