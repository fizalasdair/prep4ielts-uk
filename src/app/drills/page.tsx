"use client";

import Link from "next/link";
import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { catalog } from "@/lib/catalog";

const TYPES = [
  "form-completion",
  "note-completion",
  "table-completion",
  "flowchart-completion",
  "sentence-completion",
  "summary-completion",
  "mcq-single",
  "mcq-multiple",
  "matching",
  "matching-headings",
  "matching-information",
  "map-labelling",
  "short-answer",
  "true-false-not-given",
  "yes-no-not-given",
];

function DrillsInner() {
  const type = useSearchParams().get("type");
  const items = useMemo(() => {
    const all = [...catalog.listening, ...catalog.reading];
    if (!type) return all.slice(0, 40);
    return all.filter((x) => x.questionTypes.includes(type as never)).slice(0, 40);
  }, [type]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-3xl">Question-type drills</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <Link
            key={t}
            href={`/drills?type=${t}`}
            className={`rounded-full px-3 py-1 text-sm ${type === t ? "bg-teal-900 text-white" : "bg-white"}`}
          >
            {t}
          </Link>
        ))}
      </div>
      <ul className="mt-6 divide-y rounded-xl bg-white shadow-sm">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-slate-600">{item.questionTypes.join(", ")}</p>
            </div>
            <Link className="rounded bg-teal-900 px-3 py-1 text-sm text-white" href={`/exam/${item.skill}/${item.id}?practice=1`}>
              Drill
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function DrillsPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <DrillsInner />
    </Suspense>
  );
}
