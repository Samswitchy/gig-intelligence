import { Check, Minus } from "lucide-react";
import { analyze, type Draft } from "./checks";

export function Optimizer({
  draft,
  change,
  save,
  saved,
  editing,
}: {
  draft: Draft;
  change: (d: Draft) => void;
  save: () => void;
  saved: string[];
  editing: boolean;
}) {
  const { length, wordCount, rules, score } = analyze(draft);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.title.trim()) save();
      }}
    >
      <section className="card row space-y-2">
        <div className="flex items-center justify-between">
          <h2>Draft score</h2>
          <b className="text-xl text-emerald-700" aria-live="polite">
            {score}/100
          </b>
        </div>
        <progress
          className="w-full accent-emerald-600"
          aria-label="Draft score"
          value={score}
          max={100}
        />
        <p className="text-xs">
          Local writing checklist · No ranking prediction
        </p>
      </section>
      <label>
        Target keyword
        <input
          type="text"
          maxLength={100}
          list="bookmarks"
          placeholder="logo design"
          value={draft.keyword}
          onChange={(e) => change({ ...draft, keyword: e.target.value })}
        />
      </label>
      <datalist id="bookmarks">
        {saved.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
      <label>
        Gig title
        <input
          type="text"
          placeholder="I will create a custom logo design"
          value={draft.title}
          onChange={(e) => change({ ...draft, title: e.target.value })}
        />
      </label>
      <small>{length} characters</small>
      <label>
        Description
        <textarea
          className="block mt-2 p-3 w-full bg-white rounded-xl border border-slate-300 font-normal"
          rows={5}
          placeholder="Describe the deliverables, process and revisions."
          value={draft.description}
          onChange={(e) => change({ ...draft, description: e.target.value })}
        />
      </label>
      <small>{wordCount} words</small>
      <button className="primary" disabled={!draft.title.trim()}>
        {editing ? "Update gig" : "Save to My Gigs"}
      </button>
      <section className="card row space-y-3">
        <h2>Writing checklist</h2>
        {rules.map(({ text, points, pass }) => (
          <div className="flex items-center gap-2" key={text}>
            {pass ? (
              <Check
                size={17}
                className="shrink-0 text-emerald-700"
                aria-label="Passed"
              />
            ) : (
              <Minus size={17} className="shrink-0" aria-label="Pending" />
            )}
            <span className="flex-1">{text}</span>
            <small>{points} pts</small>
          </div>
        ))}
      </section>
    </form>
  );
}
