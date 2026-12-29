"use client";

import { useProgress } from "@/components/ProgressProvider";
import { dueMistakes, reviewMistake } from "@/lib/progress";

export default function ReviewPage() {
  const { progress, setProgress, ready } = useProgress();
  if (!ready) return <p className="p-6">Loading…</p>;
  const due = dueMistakes(progress);
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-serif text-3xl">Mistake review</h1>
      <p className="mt-2 text-slate-600">
        Spaced repetition: items you miss return soon. Mark whether you now remember the correct answer.
      </p>
      <ul className="mt-6 space-y-4">
        {due.map((m) => (
          <li key={m.id} className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{m.questionType}</p>
            <p className="font-semibold">{m.prompt}</p>
            <p className="text-sm">You wrote: {m.given || "—"}</p>
            <p className="text-sm">Answer: {m.answer}</p>
            <p className="mt-2 text-sm">
              <strong>Evidence:</strong> {m.evidence}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="rounded bg-teal-900 px-3 py-1 text-white"
                onClick={() => setProgress((p) => reviewMistake(p, m.id, true))}
              >
                I remember
              </button>
              <button
                type="button"
                className="rounded border px-3 py-1"
                onClick={() => setProgress((p) => reviewMistake(p, m.id, false))}
              >
                Still unsure
              </button>
            </div>
          </li>
        ))}
        {due.length === 0 && <li>Nothing is due. Complete a test to build the queue.</li>}
      </ul>
    </main>
  );
}
