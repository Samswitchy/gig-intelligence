export function Trend({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => [
    (i * 240) / Math.max(1, values.length - 1),
    48 - (44 * v) / max,
  ]);
  return (
    <figure>
      <svg
        viewBox="-3 0 246 52"
        className="w-full max-h-24"
        role="img"
        aria-label={label + ": " + values.join(", ")}
      >
        <path
          d="M0 48H240 M0 26H240 M0 4H240"
          stroke="#dde9e7"
          strokeDasharray="3 3"
        />
        <polyline
          stroke="#008460"
          strokeWidth="2"
          fill="none"
          points={points.map((p) => p.join(",")).join(" ")}
        />
        {points.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" fill="#008460">
            <title>{values[i]}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="text-xs text-slate-600">
        {label} · {values[0]} → {values.at(-1)} · peak {Math.max(...values)}
      </figcaption>
    </figure>
  );
}
