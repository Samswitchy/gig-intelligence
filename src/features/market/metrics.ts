import Papa from "papaparse";
import { z } from "zod";
import { marketplace } from "./page.ts";
import { session } from "./model.ts";

export const columns = "url,observedAt,country,queue,favorites,sellerQueue";
export const extendedColumns = columns + ",tags,sellerReviews,listingReviews";
export function readMetrics(csv: string) {
  const parsed = Papa.parse<string[]>(csv, {
    delimiter: ",",
    skipEmptyLines: "greedy",
  });
  const [header, ...rows] = parsed.data;
  if (
    parsed.errors.length ||
    ![columns, extendedColumns].includes(header?.join(",")) ||
    !rows.length ||
    rows.length > 500
  )
    throw Error("Use the template header and 1–500 rows.");
  const seen = new Set<string>();
  const now = new Date().toISOString();
  const observations = rows.map((row, index) => {
    const [raw, at, country, q, f, s, rawTags = "", sr = "", lr = ""] = row.map(
      (x) => x.trim(),
    );
    const page = marketplace(raw);
    const error = Error(
      "Check URL, UTC date, country and counts on row " + (index + 2) + ".",
    );
    if (
      row.length !== header.length ||
      page?.kind !== "Gig candidate" ||
      !z.iso.datetime().safeParse(at).success ||
      Date.parse(at) > Date.parse(now) ||
      (!country && !q && !f && !s && !rawTags && !sr && !lr) ||
      (country && !/^[\p{L}][\p{L} .’'-]{1,69}$/u.test(country))
    )
      throw error;
    const path = new URL(page.url).pathname;
    if (seen.has(path))
      throw Error("Duplicate gig on row " + (index + 2) + ".");
    seen.add(path);
    function count(value: string) {
      if (!value) return null;
      if (!/^\d+$/.test(value) || Number(value) > 1e9) throw error;
      return Number(value);
    }
    const tags = rawTags ? rawTags.split("|").map((t) => t.trim()) : null;
    if (
      tags &&
      (tags.length > 50 ||
        tags.some((t) => !t || t.length > 100 || /^[-+=@]/.test(t)))
    )
      throw error;
    return {
      id: crypto.randomUUID(),
      provider: "import",
      source: {
        kind: "imported",
        reference: "User-provided gig details CSV",
        confidence: "low",
        observedAt: at,
        recordedAt: now,
      },
      gig: {
        id: path,
        url: page.url,
        title: null,
        seller: {
          id: path.split("/")[1],
          country: country || null,
          level: null,
          queue: count(s),
          reviews: count(sr),
        },
        queue: count(q),
        favorites: count(f),
        tags,
        rating: null,
        reviews: count(lr),
        ratingScope: "unknown",
        reviewScope: lr ? "listing" : "unknown",
        position: null,
        packages: null,
      },
    };
  });
  return session.parse({
    id: crypto.randomUUID(),
    version: 1,
    keyword: "Imported gig details",
    market: "Fiverr",
    scope: "Unspecified",
    method: "Authorized CSV",
    createdAt: now,
    importedAt: now,
    observations,
  });
}
