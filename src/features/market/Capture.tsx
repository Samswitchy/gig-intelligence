import { useState } from "react";
import type { Competitor } from "../../lib/evidence";
import type { Snapshot } from "./model";
import { manual, selection, selectionHTML, tiers } from "./provider";

export function Capture({
  append,
  profiles,
}: {
  append: (entry: Snapshot) => boolean;
  profiles: Competitor[];
}) {
  const [message, setMessage] = useState("");
  const [paste, setPaste] = useState("");
  const [preset, setPreset] = useState<Record<string, string>>({});
  const [generation, reset] = useState(0);
  function prepare(fields: Record<string, string>) {
    if (
      !confirm(
        "Replace the entry form with these fields for review? Saved observations stay intact.",
      )
    )
      return;
    setPreset(fields);
    reset((n) => n + 1);
    setPaste("");
    setMessage("Review all fields before saving. Blank fields are unknown.");
  }
  function review() {
    try {
      const parsed = paste.trimStart().startsWith("<")
        ? selectionHTML(paste)
        : selection.read(paste);
      prepare({ ...parsed, selection: "yes", reference: "User selection" });
    } catch {
      setMessage(
        "Unsupported or ambiguous selection. Use one listing with labelled fields or enter it manually.",
      );
    }
  }
  function reuse(id: string) {
    const c = profiles.find((r) => r.id === id);
    if (!c) return;
    const fields: Record<string, string> = {
      reference: "Local profile " + c.id,
    };
    for (const [key, value] of Object.entries({
      listing: c.listingId,
      seller: c.sellerId,
      country: c.country,
      tags: c.tags?.join(", "),
      favorites: c.favorites,
      ratingScope: c.ratingScope,
      reviewScope: c.reviewScope,
      url: c.url,
      level: c.level,
      rating: c.rating,
      reviews: c.reviews,
      queue: c.queue,
    })) {
      if (value != null) fields[key] = String(value);
    }
    for (const p of c.packages) {
      const tier = p.tier === "Starting price" ? "Basic" : p.tier;
      for (const [key, value] of Object.entries({
        Price: p.price,
        Days: p.deliveryDays,
        Scope: p.scope,
        Revisions: p.revisions,
      })) {
        if (value !== null) fields[tier + key] = String(value);
      }
    }
    prepare(fields);
  }
  return (
    <details className="card row space-y-3">
      <summary>Add observation</summary>
      <p>
        Only enter public information you may use. Keep IDs consistent between
        visits. Omit private details.
      </p>
      <details>
        <summary>Review a copied listing</summary>
        <p>
          Paste one permitted selection with one label per line. Supported
          labels include Listing ID, Seller, Title, Tags, Favorites, Listing
          reviews and Visible queue.
        </p>
        <textarea
          rows={4}
          aria-label="Listing selection"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          maxLength={64000}
          placeholder={"Listing ID: example\nTags: branding, logo"}
        />
        <button className="link" onClick={review}>
          Review fields
        </button>
      </details>
      {!!profiles.length && (
        <select
          aria-label="Reuse competitor"
          value=""
          onChange={(e) => reuse(e.target.value)}
        >
          <option value="">Reuse a saved competitor</option>
          {profiles.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.service}
            </option>
          ))}
        </select>
      )}
      <form
        key={generation}
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const entry = manual.read(new FormData(e.currentTarget));
            if (!append(entry))
              return setMessage(
                "Already saved with the same details, source and observation date.",
              );
            setPreset({});
            reset((n) => n + 1);
            setMessage("Observation added. Check save status above.");
          } catch {
            setMessage(
              "Check listing ID, dates, HTTPS URL, tag length, numeric ranges and session limit.",
            );
          }
        }}
      >
        {preset.selection && (
          <input type="hidden" name="selection" value="yes" />
        )}
        <label>
          Listing ID
          <input
            type="text"
            required
            name="listing"
            maxLength={200}
            defaultValue={preset.listing}
          />
        </label>
        <label>
          Listing title
          <input
            type="text"
            name="title"
            maxLength={200}
            defaultValue={preset.title}
          />
        </label>
        <label>
          Public HTTPS URL
          <input type="url" name="url" defaultValue={preset.url} />
        </label>
        <label>
          Displayed starting price (USD)
          <input
            type="number"
            min="0"
            step="0.01"
            name="startingUSD"
            defaultValue={preset.startingUSD}
          />
        </label>
        <label>
          Seller ID
          <input type="text" name="seller" defaultValue={preset.seller} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label>
            Country
            <input type="text" name="country" defaultValue={preset.country} />
          </label>
          <label>
            Seller level
            <input type="text" name="level" defaultValue={preset.level} />
          </label>
        </div>
        <label>
          Tags, comma separated
          <input type="text" name="tags" defaultValue={preset.tags} />
        </label>
        <label>
          <input type="checkbox" name="emptyTags" /> Confirmed no tags
        </label>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries({
            position: "Search position",
            favorites: "Favorites",
            queue: "Visible queue",
            rating: "Rating",
            reviews: "Review count",
          }).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                name={key}
                min={key === "position" ? 1 : 0}
                max={key === "rating" ? 5 : 1e9}
                step={key === "rating" ? ".01" : 1}
                defaultValue={preset[key]}
              />
            </label>
          ))}
        </div>
        {["rating", "review"].map((k) => (
          <label key={k}>
            {k === "rating" ? "Rating" : "Review count"} scope
            <select
              name={k + "Scope"}
              defaultValue={preset[k + "Scope"] ?? "unknown"}
            >
              <option value="unknown">Unknown</option>
              <option value="listing">Listing</option>
              <option value="seller">Seller</option>
            </select>
          </label>
        ))}
        {tiers.map((t) => (
          <details key={t}>
            <summary>{t} package</summary>
            <label>
              {t} scope
              <input
                name={t + "Scope"}
                type="text"
                defaultValue={preset[t + "Scope"]}
              />
            </label>
            {Object.entries({
              Price: "Price (USD)",
              Days: "Delivery days",
              Revisions: "Revisions",
            }).map(([key, label]) => (
              <label key={key}>
                {t} {label}
                <input
                  type="number"
                  name={t + key}
                  min="0"
                  step={key === "Price" ? ".01" : 1}
                  defaultValue={preset[t + key]}
                />
              </label>
            ))}
          </details>
        ))}
        <label>
          Observed at (local)
          <input type="datetime-local" name="when" />
        </label>
        <label>
          Source reference
          <input
            type="text"
            name="reference"
            maxLength={250}
            defaultValue={preset.reference}
          />
        </label>
        <label>
          Evidence confidence
          <select name="confidence">
            {["unknown", "low", "medium", "high"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <button className="primary">Save observation</button>
      </form>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
