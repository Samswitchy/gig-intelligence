import { useState } from "react";
import type { Controls } from "../../lib/storage";
import { rival } from "../../lib/research";
import { competitors } from "./mock";
export function Compare({ data: { rivals }, update }: Controls) {
  const [mock, setMock] = useState(!rivals.length);
  const [service, choose] = useState("");
  const [price, setPrice] = useState("");
  const [error, report] = useState("");
  const source = mock ? competitors : rivals;
  const rows = source
    .filter((r) => !service || r.service === service)
    .sort((a, b) => a.price - b.price);
  const avg = rows.reduce((sum, r) => sum + r.price, 0) / rows.length;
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
              const form = new FormData(e.currentTarget);
              const result = rival.safeParse({
                name: form.get("name"),
                service: form.get("service"),
                price: Number(form.get("price")),
              });
              if (!result.success)
                return report(
                  "Enter a name, service and positive price. Start names with a letter or number.",
                );
              update({ rivals: [...rivals, result.data] });
              setMock(false);
              choose(result.data.service);
              report("");
              e.currentTarget.reset();
            }}
          >
            <label>
              Business label
              <input required name="name" type="text" maxLength={80} />
            </label>
            <label>
              Service
              <input required name="service" type="text" maxLength={80} />
            </label>
            <label>
              Starting price (USD)
              <input required type="number" name="price" step=".01" min=".01" />
            </label>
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
            <b>Average starting price · {rows.length} listings</b>
            <div className="text-3xl">${avg.toFixed(2)}</div>
            {+price > 0 && (
              <div>
                Your price is {((+price / avg - 1) * 100).toFixed(1)}% relative
                to average.
              </div>
            )}
          </section>
          {rows.map((r, i) => (
            <article key={i} className="card row space-y-2">
              <h2>{r.name}</h2>
              <p>
                {r.service} · ${r.price.toFixed(2)}
              </p>
              <progress
                className="w-full accent-emerald-600"
                max={rows.at(-1)!.price}
                value={r.price}
              />
              {!mock && (
                <button
                  className="link"
                  onClick={() => {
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
