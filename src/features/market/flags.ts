const regions = new Intl.DisplayNames(["en"], {
  type: "region",
  fallback: "none",
});
const names = new Map<string, string>();
export function flag(country: string) {
  if (!names.size)
    for (let i = 0; i < 676; i++) {
      const code = String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26));
      const name = regions.of(code);
      if (name && !["ZZ", "XA", "XB"].includes(code)) {
        const icon = String.fromCodePoint(
          ...[...code].map((c) => 127397 + c.charCodeAt(0)),
        );
        names.set(name.toLowerCase(), icon);
        names.set(code.toLowerCase(), icon);
      }
    }
  return names.get(country.toLowerCase()) ?? "";
}
