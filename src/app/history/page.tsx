"use client";

import Link from "next/link";
import { useProgress } from "@/components/ProgressProvider";

export default function HistoryPage() {
  const { progress, ready } = useProgress();
  if (!ready) return <p className="p-6">Loading…</p>;
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-3xl">Attempt history</h1>
      <ul className="mt-4 divide-y rounded-xl bg-white shadow-sm">
        {progress.attempts.map((a) => (
          <li key={a.id} className="px-4 py-3 text-sm">
            <p className="font-medium">
              <Link className="underline" href={`/results/${a.id}`}>
                {a.title}
              </Link>
            </p>
            <p>
              {a.createdAt.replace("T", " ").slice(0, 16)} · {a.mode} · {a.practiceMode} ·{" "}
              {a.maxScore ? `${a.rawScore}/${a.maxScore}` : "writing"} ·{" "}
              {a.band !== null ? `band ${a.band.toFixed(1)}` : "estimate on results page"}
            </p>
          </li>
        ))}
        {progress.attempts.length === 0 && <li className="px-4 py-3">No attempts yet.</li>}
      </ul>
    </main>
  );
}
