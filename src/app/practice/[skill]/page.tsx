"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { catalog } from "@/lib/catalog";
import { useProgress } from "@/components/ProgressProvider";
import { Suspense } from "react";

function PracticeInner() {
  const { skill } = useParams<{ skill: string }>();
  const router = useRouter();
  const sp = useSearchParams();
  const allowed = skill === "listening" || skill === "reading" || skill === "writing";
  useEffect(() => {
    if (!allowed) router.replace("/dashboard");
  }, [allowed, router]);
  const { progress } = useProgress();
  const [practice, setPractice] = useState(true);
  const part = sp.get("part");
  const section = sp.get("section");
  const task = sp.get("task");

  const items = useMemo(() => {
    if (skill === "listening") {
      return catalog.listening.filter((x) => !part || String(x.part) === part);
    }
    if (skill === "reading") {
      return catalog.reading.filter((x) => !section || String(x.section) === section);
    }
    return catalog.writing.filter((x) => !task || String(x.task) === task);
  }, [skill, part, section, task]);

  if (!allowed) {
    return (
      <main className="p-6">
        <p>This site has no Speaking practice. Redirecting to the dashboard.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-3xl capitalize">{skill} practice</h1>
      <p className="mt-2 text-slate-600">
        {items.length} scenarios. Unused items are offered first.
        {skill === "listening"
          ? " Practice mode allows replay and the transcript."
          : skill === "reading"
            ? " Practice mode is untimed and lets you check each answer with the evidence."
            : " Untick practice mode if you want exam conditions."}
      </p>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={practice} onChange={(e) => setPractice(e.target.checked)} />
        {skill === "listening"
          ? "Practice mode (replay and transcript). Untick for exam conditions."
          : skill === "reading"
            ? "Practice mode (untimed, with answer checks). Untick for exam conditions."
            : "Practice mode. Untick for exam conditions."}
      </label>
      <ul className="mt-4 divide-y rounded-xl bg-white shadow-sm">
        {items.map((item) => {
          const used = progress.usedScenarioIds.includes(item.id);
          return (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-slate-600">{item.scenario}</p>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span>{used ? "Used" : "New"}</span>
                <Link
                  className="rounded bg-teal-900 px-3 py-1 text-white"
                  href={`/exam/${skill}/${item.id}${practice ? "?practice=1" : ""}`}
                >
                  Start
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <PracticeInner />
    </Suspense>
  );
}
