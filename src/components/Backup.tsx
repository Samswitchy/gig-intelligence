import { useState } from "react";
import { store, type Workspace } from "../lib/storage";
import { backup, restore, migrate } from "../lib/workspace";
function download(text: string, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  link.download = name + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
export function Backup({
  data,
  recovery = false,
  pendingCopy = false,
}: {
  data?: Workspace;
  recovery?: boolean;
  pendingCopy?: boolean;
}) {
  const [error, report] = useState("");
  async function replace(file?: File) {
    try {
      const expected = await store.raw();
      if (file && file.size > 12_000_000) throw Error();
      const next = file ? restore(await file.text()) : migrate(undefined);
      if (
        !confirm(
          "Replace all stored records and the active draft? Export a copy first.",
        )
      )
        return;
      await store.replace(expected, next);
      location.reload();
    } catch {
      report(
        "Invalid backup, concurrent change or storage failure. Replacement was not applied.",
      );
    }
  }
  return (
    <section className="card row space-y-3">
      <h2>{recovery ? "Recover local data" : "Workspace backup"}</h2>
      <p>
        JSON includes private research and drafts. Keep it outside your
        repository.
      </p>
      {data && (
        <button
          className="link"
          onClick={async () => {
            try {
              const snapshot = pendingCopy ? data : await store.load();
              download(backup(snapshot), "gig-workspace");
            } catch {
              report("Export failed. Check storage and retry.");
            }
          }}
        >
          Export workspace
        </button>
      )}
      {recovery && (
        <button
          className="link"
          onClick={async () => {
            try {
              const raw = await store.raw();
              if (raw === undefined) throw Error();
              download(
                typeof raw === "string" ? raw : JSON.stringify(raw),
                "gig-raw-recovery",
              );
            } catch {
              report("Cannot read stored data. Retry before resetting.");
            }
          }}
        >
          Download raw data
        </button>
      )}
      <label>
        Restore JSON
        <input
          className="block w-full mt-2"
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void replace(f);
            e.target.value = "";
          }}
        />
      </label>
      {recovery && (
        <button className="link" onClick={() => void replace()}>
          Reset workspace
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
