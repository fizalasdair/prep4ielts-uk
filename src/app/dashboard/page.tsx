"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BandChart, WeaknessChart } from "@/components/BandChart";
import { useProgress } from "@/components/ProgressProvider";
import { catalog } from "@/lib/catalog";
import { bandTrend, dueMistakes, nextUnusedId, weaknessByType } from "@/lib/progress";
import { TARGET } from "@/lib/bands";

export default function DashboardPage() {
  const { progress, ready } = useProgress();
  const daysLeft = useSyncExternalStore(
    () => () => undefined,
    () => {
      const now = new Date();
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const exam = Date.UTC(2027, 1, 6);
      return Math.round((exam - today) / 86400000);
    },
    () => 0,
  );
  if (!ready) return <p className="p-6">Loading progress…</p>;
  if (!progress.mode) {
    return (
      <main className="p-6">
        <p>Choose computer or paper mode first.</p>
        <Link href="/" className="underline">
          Start
        </Link>
      </main>
    );
  }
  const due = dueMistakes(progress);
  const nextL = nextUnusedId(catalog.listening.map((x) => x.id), progress.usedScenarioIds);
  const nextR = nextUnusedId(catalog.reading.map((x) => x.id), progress.usedScenarioIds);
  const nextW = nextUnusedId(catalog.writing.map((x) => x.id), progress.usedScenarioIds);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-serif text-3xl">Dashboard</h1>
      <p className="mt-1 text-slate-600">
        {daysLeft > 1
          ? `${daysLeft} days until 6 February 2027`
          : daysLeft === 1
            ? "1 day until 6 February 2027"
            : daysLeft === 0
              ? "Today is the test: 6 February 2027"
              : "The 6 February 2027 test date has passed"} · target {TARGET.overall.toFixed(1)} · streak {progress.streak.current} (best {progress.streak.best})
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Link href={`/exam/listening/${nextL.id}`} className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Next Listening</h2>
          <p className="text-sm text-slate-600">{nextL.exhausted ? "Bank exhausted — cycling from the start" : "Unused scenario"}</p>
        </Link>
        <Link href={`/exam/reading/${nextR.id}`} className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Next Reading</h2>
          <p className="text-sm text-slate-600">{nextR.exhausted ? "Bank exhausted — cycling from the start" : "Unused scenario"}</p>
        </Link>
        <Link href={`/exam/writing/${nextW.id}`} className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Next Writing</h2>
          <p className="text-sm text-slate-600">{nextW.exhausted ? "Bank exhausted — cycling from the start" : "Unused prompt"}</p>
        </Link>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {(["listening", "reading", "writing"] as const).map((skill) => (
          <section key={skill} className="rounded-xl bg-white p-4 shadow-sm">
            <h2 className="font-semibold capitalize">{skill} band trend</h2>
            <BandChart points={bandTrend(progress.attempts, skill)} label={skill} />
          </section>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Error log by question type</h2>
          <WeaknessChart rows={weaknessByType(progress.attempts, progress.mistakes)} />
        </section>
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Mistake review</h2>
          <p className="text-sm">{due.length} item{due.length === 1 ? "" : "s"} due today.</p>
          <Link href="/review" className="mt-2 inline-block underline">
            Open review queue
          </Link>
          <h3 className="mt-4 font-semibold">Recent attempts</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {progress.attempts.slice(0, 8).map((a) => (
              <li key={a.id}>
                {a.createdAt.slice(0, 10)} · {a.title} · {a.band !== null ? `band ${a.band.toFixed(1)}` : "writing submitted"}
              </li>
            ))}
            {progress.attempts.length === 0 && <li>No attempts yet.</li>}
          </ul>
        </section>
      </div>
    </main>
  );
}
