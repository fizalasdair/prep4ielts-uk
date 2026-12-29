export function BandChart({
  points,
  label,
}: {
  points: { date: string; band: number }[];
  label: string;
}) {
  const w = 320;
  const h = 120;
  if (points.length === 0) {
    return <p className="text-sm text-slate-500">No {label} attempts yet.</p>;
  }
  const xs = points.map((_, i) => (points.length === 1 ? w / 2 : (i / (points.length - 1)) * (w - 20) + 10));
  const ys = points.map((p) => h - 10 - ((p.band - 4) / 5) * (h - 20));
  const d = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x},${ys[i]}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full" role="img" aria-label={`${label} band trend`}>
      <line x1="10" y1={h - 10 - ((6.5 - 4) / 5) * (h - 20)} x2={w - 10} y2={h - 10 - ((6.5 - 4) / 5) * (h - 20)} stroke="#c9842a" strokeDasharray="4 3" />
      <path d={d} fill="none" stroke="#0f3d4c" strokeWidth="2" />
      {points.map((p, i) => (
        <circle key={`${p.date}-${i}`} cx={xs[i]} cy={ys[i]} r="3" fill="#0f3d4c" />
      ))}
    </svg>
  );
}

export function WeaknessChart({ rows }: { rows: { type: string; misses: number }[] }) {
  if (!rows.length) return <p className="text-sm text-slate-500">No errors logged yet.</p>;
  const max = Math.max(...rows.map((r) => r.misses), 1);
  return (
    <ul className="space-y-2">
      {rows.slice(0, 8).map((r) => (
        <li key={r.type}>
          <div className="flex justify-between text-sm">
            <span>{r.type}</span>
            <span>{r.misses}</span>
          </div>
          <div className="h-2 rounded bg-slate-200">
            <div className="h-2 rounded bg-teal-800" style={{ width: `${(r.misses / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
