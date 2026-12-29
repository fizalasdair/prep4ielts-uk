import type { SvgMap } from "@/lib/types";

export function MapView({ map }: { map: SvgMap }) {
  return (
    <figure className="rounded-lg border border-slate-300 bg-white p-3">
      <figcaption className="mb-2 text-sm font-semibold">{map.title}</figcaption>
      <svg viewBox={`0 0 ${map.width} ${map.height}`} className="h-auto w-full" role="img" aria-label={map.title}>
        <rect x="0" y="0" width={map.width} height={map.height} fill="#f4efe4" />
        {map.features.map((f) => (
          <g key={f.id}>
            {f.kind === "rect" && (
              <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="#d7e6ea" stroke="#0f3d4c" />
            )}
            <text x={(f.x ?? 0) + 6} y={(f.y ?? 0) + 18} fontSize="10" fill="#0f3d4c">
              {f.id}
            </text>
            <text x={(f.x ?? 0) + 6} y={(f.y ?? 0) + 36} fontSize="9" fill="#24343c">
              {f.label}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
