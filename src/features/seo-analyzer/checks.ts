import { keywords } from "../keywords/mock";
export function checks(title: string) {
  return [
    ["Start with “I will”", /^i will\s/i.test(title)],
    ["Use 20–80 characters", title.length >= 20 && title.length <= 80],
    [
      "Include a sample keyword",
      keywords.some((k) => title.toLowerCase().includes(k.name.toLowerCase())),
    ],
  ] as const;
}
