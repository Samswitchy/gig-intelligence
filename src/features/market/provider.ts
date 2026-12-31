import { origin } from "../../lib/evidence.ts";
import { sessionFile, snapshot, type Session, type Snapshot } from "./model.ts";

export interface MarketplaceProvider<Input, Result> {
  readonly kind: "manual" | "selection" | "import" | "page";
  read(input: Input): Result;
}
export const authorized: MarketplaceProvider<string, Session> = {
  kind: "import",
  read(text) {
    if (text.length > 12_000_000)
      throw Error("Session exceeds the import limit.");
    const parsed = sessionFile.parse(JSON.parse(text)).session;
    return { ...parsed, importedAt: new Date().toISOString() };
  },
};
export const tiers = ["Basic", "Standard", "Premium"];
export const manual: MarketplaceProvider<FormData, Snapshot> = {
  kind: "manual",
  read(form) {
    const text = (k: string) => form.get(k)?.toString().trim() || null;
    const number = (k: string) => (text(k) === null ? null : Number(text(k)));
    const when = text("when");
    const rawTags = text("tags");
    const tags = rawTags
      ? rawTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : form.has("emptyTags")
        ? []
        : null;
    if (rawTags && !tags?.length) throw Error("Invalid tags");
    const packages = tiers.flatMap((tier) => {
      const p = {
        price: number(tier + "Price"),
        scope: text(tier + "Scope"),
        deliveryDays: number(tier + "Days"),
        revisions: number(tier + "Revisions"),
      };
      return Object.values(p).some((v) => v !== null) ? [{ tier, ...p }] : [];
    });
    return snapshot.parse({
      id: crypto.randomUUID(),
      provider: form.has("selection") ? "selection" : "manual",
      source: {
        ...origin(
          "observed",
          text("reference") ?? "Manual entry",
          new Date().toISOString(),
        ),
        confidence: text("confidence"),
        observedAt: when ? new Date(when).toISOString() : null,
      },
      gig: {
        id: text("listing"),
        title: text("title"),
        url: text("url"),
        tags,
        position: number("position"),
        seller: {
          id: text("seller"),
          level: text("level"),
          country: text("country"),
        },
        startingUSD: number("startingUSD"),
        favorites: number("favorites"),
        queue: number("queue"),
        rating: number("rating"),
        ratingScope: text("ratingScope"),
        reviews: number("reviews"),
        reviewScope: text("reviewScope"),
        packages: packages.length ? packages : null,
      },
    });
  },
};
// Parse only explicitly labelled lines of a single user-selected card.
export const selection: MarketplaceProvider<string, Record<string, string>> = {
  kind: "selection",
  read(text) {
    if (text.length > 16000) throw Error("Select one small card.");
    const fields = new Map(
      Object.entries({
        "listing id": "listing",
        "starting price usd": "startingUSD",
        title: "title",
        seller: "seller",
        country: "country",
        "seller level": "level",
        tags: "tags",
        favorites: "favorites",
        "visible queue": "queue",
        position: "position",
        "listing rating": "rating",
        "listing reviews": "reviews",
      }),
    );
    const result: Record<string, string> = {};
    for (const line of text.split(/[\r\n]+/)) {
      const i = line.indexOf(":");
      if (i < 1) continue;
      const key = fields.get(line.slice(0, i).trim().toLowerCase()),
        value = line.slice(i + 1).trim();
      if (!key || !value) continue;
      if (key in result) throw Error("Select only one listing.");
      if (
        [
          "startingUSD",
          "favorites",
          "queue",
          "position",
          "rating",
          "reviews",
        ].includes(key) &&
        !/^\d+(\.\d+)?$/.test(value)
      )
        continue;
      result[key] = value;
      if (key === "rating") result.ratingScope = "listing";
      if (key === "reviews") result.reviewScope = "listing";
    }
    if (!Object.keys(result).length)
      throw Error("Unsupported selection. Enter the fields manually.");
    return result;
  },
};
export function selectionHTML(html: string) {
  if (html.length > 64000) throw Error("Select a smaller fragment.");
  // Template content stays inert and is never attached to the page.
  const template = document.createElement("template");
  template.innerHTML = html;
  const root = template.content;
  root
    .querySelectorAll(
      'script,style,template,iframe,object,svg,noscript,[hidden],[aria-hidden="true"],[style],input,textarea',
    )
    .forEach((n) => n.remove());
  root
    .querySelectorAll("br,p,div,li,article,section,tr")
    .forEach((n) => n.after("\n"));
  return selection.read(root.textContent ?? "");
}
