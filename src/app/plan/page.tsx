"use client";

import Link from "next/link";
import { useProgress } from "@/components/ProgressProvider";
import { buildStudyPlan } from "@/lib/study-plan";

export default function PlanPage() {
  const { progress, setProgress, ready } = useProgress();
  const days = buildStudyPlan();
  if (!ready) return <p className="p-6">Loading…</p>;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-3xl">Study plan to 6 February 2027</h1>
      <p className="mt-2 text-slate-600">
        Daily tasks from 29 December 2026 to test day. Tick each task when you finish it. The plan includes weekly full mocks.
      </p>
      <ol className="mt-6 space-y-4">
        {days.map((day) => (
          <li key={day.date} className={`rounded-xl bg-white p-4 shadow-sm ${day.date === today ? "ring-2 ring-amber-400" : ""}`}>
            <h2 className="font-semibold">
              Day {day.dayNumber} · {day.date} · {day.title}
            </h2>
            <ul className="mt-2 space-y-1">
              {day.tasks.map((task) => (
                <li key={task.id} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(progress.planChecks[task.id])}
                    onChange={(e) =>
                      setProgress((p) => ({
                        ...p,
                        planChecks: { ...p.planChecks, [task.id]: e.target.checked },
                      }))
                    }
                  />
                  <Link href={task.href} className="underline">
                    {task.label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </main>
  );
}
