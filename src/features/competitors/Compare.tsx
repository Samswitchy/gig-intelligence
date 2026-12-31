import { normalize, percentile } from "../market/engine";
import { useState } from "react";
import type { Controls } from "../../lib/storage";
import {
  origin,
  profile,
  startingPrice,
  type Competitor,
} from "../../lib/evidence";
import { competitors } from "./mock";

const samples: Competitor[] = competitors.map(({ name, service, price }) => ({
  name,
  service,
  id: name,
  source: origin("mock"),
  rating: null,
  reviews: null,
  queue: null,
  url: null,
  level: null,
  packages: [
    { tier: "Basic", price, scope: null, deliveryDays: null, revisions: null },
  ],
}));
const tiers = ["Basic", "Standard", "Premium"];
function parse(form: FormData) {
  const text = (key: string) => form.get(key)?.toString().trim() || null;
  const number = (key: string) =>
    text(key) === null ? null : Number(text(key));
  return profile.safeParse({
    id: crypto.randomUUID(),
    name: text("name"),
    service: text("service"),
    level: text("level"),
    sellerId: text("sellerId"),
    listingId: text("listingId"),
    country: text("country"),
    tags: text("tags")?.split(",").map(normalize).filter(Boolean) ?? null,
    favorites: number("favorites"),
    ratingScope: text("ratingScope"),
    reviewScope: text("reviewScope"),
    reviews: number("reviews"),
    rating: number("rating"),
    url: text("url"),
    queue: number("queue"),
    source: {
      ...origin("observed", "Manual entry", new Date().toISOString()),
      observedAt: text("when") ? new Date(text("when")!).toISOString() : null,
    },
    packages: tiers
      .map((tier) => ({
        tier,
        price: number(tier + "price"),
        scope: text(tier + "scope"),
        deliveryDays: number(tier + "days"),
        revisions: number(tier + "revisions"),
      }))
      .filter(
        (p) =>
          p.tier === "Basic" ||
          [p.price, p.scope, p.deliveryDays, p.revisions].some(
            (v) => v !== null,
          ),
      ),
  });
}
export function Compare({ data: { rivals }, update }: Controls) {
  const [mock, setMock] = useState(!rivals.length);
  const [service, choose] = useState("");
  const [price, setPrice] = useState("");
  const [error, report] = useState("");
  const [comparison, setComparison] = useState("");
  const source = mock ? samples : rivals;
  const rows = source
    .filter((r) => !service || r.service === service)
    .sort(
      (a, b) => (startingPrice(a) ?? Infinity) - (startingPrice(b) ?? Infinity),
    );
  const groupKey = (r: Competitor, p: Competitor["packages"][number]) =>
    JSON.stringify([
      normalize(r.service),
      normalize(p.tier),
      normalize(p.scope ?? ""),
    ]);
  const groups = new Map(
    rows.flatMap((r) =>
      r.packages.flatMap((p) =>
        p.scope?.trim()
          ? [
              [
                groupKey(r, p),
                [r.service, p.tier, p.scope].join(" · "),
              ] as const,
            ]
          : [],
      ),
    ),
  );
  const active = groups.has(comparison) ? comparison : "";
  const comparedPrice = (r: Competitor) =>
    active
      ? (r.packages.find((p) => groupKey(r, p) === active)?.price ?? null)
      : startingPrice(r);
  const prices = rows.flatMap((r) => {
    const p = comparedPrice(r);
    return p === null ? [] : [p];
  });
  const avg = prices.length
    ? prices.reduce((sum, r) => sum + r, 0) / prices.length
    : null;
  return (
    <>
      <section className="card row space-y-3">
        <h2>{mock ? "Mock competitors" : "Your observations"}</h2>
        <button
          className="link"
          onClick={() => {
            setMock(!mock);
            choose("");
          }}
        >
          {mock ? "Show my entries" : "Show mock data"}
        </button>
        <details>
          <summary>Add competitor</summary>
          <form
            className="space-y-3 mt-3"
            onSubmit={(e) => {
              e.preventDefault();
              const result = parse(new FormData(e.currentTarget));
              if (!result.success)
                return report(
                  "Check names, numbers and HTTPS URL. Do not include credentials.",
                );
              update({ rivals: [...rivals, result.data] });
              setMock(false);
              choose(result.data.service);
              report("");
              e.currentTarget.reset();
            }}
          >
            <p>Enter permitted observations only. Leave unknowns blank.</p>
            <label>
              Business label
              <input required name="name" type="text" maxLength={80} />
            </label>
            <label>
              Service
              <input required name="service" type="text" maxLength={80} />
            </label>
            {Object.entries({
              sellerId: "Seller ID",
              listingId: "Listing ID",
              country: "Country",
              tags: "Tags, comma separated",
            }).map(([name, label]) => (
              <label key={name}>
                {label}
                <input name={name} type="text" />
              </label>
            ))}
            <label>
              Favorites
              <input type="number" min="0" name="favorites" />
            </label>
            {["rating", "review"].map((k) => (
              <label key={k}>
                {k === "rating" ? "Rating" : "Review count"} scope
                <select name={k + "Scope"}>
                  <option value="unknown">Unknown</option>
                  <option value="seller">Seller</option>
                  <option value="listing">Listing</option>
                </select>
              </label>
            ))}
            <label>
              Public gig URL
              <input name="url" type="url" />
            </label>
            <label>
              Observed at (local)
              <input name="when" type="datetime-local" max="9999-12-31T23:59" />
            </label>
            <label>
              Seller level
              <input name="level" type="text" />
            </label>
            <label>
              Rating out of 5
              <input type="number" name="rating" min="0" max="5" step=".01" />
            </label>
            <label>
              Review count
              <input type="number" min="0" name="reviews" />
            </label>
            <label>
              Visible queue
              <input type="number" min="0" name="queue" />
            </label>
            {tiers.map((tier) => (
              <fieldset key={tier} className="space-y-2">
                <legend className="font-bold">{tier}</legend>
                <label>
                  {tier} price (USD)
                  <input
                    type="number"
                    name={tier + "price"}
                    step=".01"
                    min="0"
                  />
                </label>
                <label>
                  Delivery days
                  <input name={tier + "days"} type="number" min="0" />
                </label>
                <label>
                  Revisions
                  <input name={tier + "revisions"} type="number" min="0" />
                </label>
                <label>
                  Service scope
                  <input name={tier + "scope"} type="text" />
                </label>
              </fieldset>
            ))}
            {error && <p role="alert">{error}</p>}
            <button className="primary">Add comparison</button>
          </form>
        </details>
        <select
          value={service}
          aria-label="Service filter"
          onChange={(e) => choose(e.target.value)}
          className="w-full"
        >
          <option value="">All services</option>
          {[...new Set(source.map((r) => r.service))].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Comparable package"
          className="w-full"
          value={active}
          onChange={(e) => setComparison(e.target.value)}
        >
          <option value="">Overview · choose matching terms</option>
          {Array.from(groups, ([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        {!active && (
          <p>
            Overview includes different scopes. Add package scope and select
            matching terms to compare your price.
          </p>
        )}
        <label>
          Your price (USD)
          <input
            type="number"
            min="0"
            step=".01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
      </section>
      {!rows.length ? (
        <p>Add a business to begin comparing prices.</p>
      ) : (
        <>
          <section className="chart">
            <b>
              {active ? "Comparable mean" : "Overview · average starting price"}{" "}
              · {prices.length} of {rows.length}
            </b>
            <div className="text-3xl">
              {avg === null ? "Unknown" : "$" + avg.toFixed(2)}
            </div>
            {active && prices.length > 0 && (
              <p className="text-white">
                Median USD {percentile(prices, 0.5)?.toFixed(2)}
              </p>
            )}
            {active && avg !== null && avg > 0 && +price > 0 && (
              <div>
                Your price is {((+price / avg - 1) * 100).toFixed(1)}% relative
                to average.
              </div>
            )}
          </section>
          {rows.map((r) => (
            <article key={r.id} className="card row space-y-2">
              <h2>{r.name}</h2>
              <p>
                {r.service} · {r.source.kind} ·{" "}
                {r.source.observedAt ?? "Unknown observation date"}
              </p>
              <p>
                Seller {r.sellerId ?? "unknown"} · Listing{" "}
                {r.listingId ?? "unknown"} · {r.country ?? "Unknown country"} ·
                Favorites {r.favorites ?? "unknown"}
              </p>
              <p>Tags · {r.tags?.join(", ") ?? "unknown"}</p>
              {active && comparedPrice(r) !== null && (
                <progress
                  className="w-full accent-emerald-600"
                  max={Math.max(...prices, 1)}
                  value={comparedPrice(r)!}
                />
              )}
              <p>
                Level {r.level ?? "unknown"} · Rating (
                {r.ratingScope ?? "unknown"}) {r.rating ?? "unknown"} · Reviews
                ({r.reviewScope ?? "unknown"}) {r.reviews ?? "unknown"} · Queue{" "}
                {r.queue ?? "unknown"}
              </p>
              {r.url && <p>{r.url}</p>}
              {r.packages.map((p, i) => (
                <div key={i}>
                  <b>
                    {p.tier} ·{" "}
                    {p.price === null
                      ? "Unknown price"
                      : "$" + p.price.toFixed(2)}
                  </b>
                  <p>
                    Days {p.deliveryDays ?? "unknown"} · Revisions{" "}
                    {p.revisions ?? "unknown"} · {p.scope ?? "Unknown scope"}
                  </p>
                </div>
              ))}
              {!mock && (
                <button
                  className="link"
                  onClick={() => {
                    if (!confirm("Remove this observation?")) return;
                    update({ rivals: rivals.filter((x) => x !== r) });
                    choose("");
                  }}
                >
                  Remove
                </button>
              )}
            </article>
          ))}
        </>
      )}
    </>
  );
}
