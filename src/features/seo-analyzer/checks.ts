export type Draft = { title: string; description: string; keyword: string };
export const blank: Draft = { title: "", description: "", keyword: "" };

function words(text: string) {
  return (
    text
      .normalize("NFC")
      .toLowerCase()
      .match(/[\p{L}\p{N}\p{M}]+/gu) ?? []
  );
}

function occurrences(text: string[], phrase: string[]) {
  if (!phrase.length) return 0;
  return text.filter((_, i) => phrase.every((word, j) => text[i + j] === word))
    .length;
}

export function analyze(draft: Draft) {
  const title = draft.title.trim();
  const length = Array.from(title).length;
  const description = words(draft.description);
  const phrase = words(draft.keyword);
  const inTitle = occurrences(words(title), phrase);
  const inBody = occurrences(description, phrase);
  const rules = [
    {
      points: 10,
      pass: /^i will\s/i.test(title),
      text: "Start the title with “I will”",
    },
    {
      points: 15,
      pass: length >= 20 && length <= 80,
      text: "Use 20–80 characters in the title",
    },
    {
      points: 25,
      pass: inTitle === 1,
      text:
        inTitle > 1
          ? "Remove repeated keywords from the title"
          : "Use the target phrase once in the title",
    },
    {
      points: 20,
      pass: description.length >= 50,
      text: "Write at least 50 words describing the service",
    },
    {
      points: 20,
      pass: occurrences(description.slice(0, 40), phrase) > 0,
      text: "Include the phrase in the first 40 words",
    },
    {
      points: 10,
      pass: inBody > 0 && inBody <= 3,
      text: "Use the phrase 1–3 times in the description",
    },
  ];
  return {
    length,
    wordCount: description.length,
    rules,
    score: rules.reduce((sum, r) => sum + (r.pass ? r.points : 0), 0),
  };
}
