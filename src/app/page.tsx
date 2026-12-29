"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { setMode } from "@/lib/progress";
import { TARGET } from "@/lib/bands";
import { useProgress } from "@/components/ProgressProvider";
import type { TestMode } from "@/lib/types";

export default function HomePage() {
  const { progress, setProgress, ready } = useProgress();
  const router = useRouter();

  function choose(mode: TestMode) {
    setProgress((p) => setMode(p, mode));
    router.push("/dashboard");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-800">IELTS General Training · UKVI</p>
      <h1 className="mt-2 font-serif text-4xl leading-tight text-[#0f3d4c]">
        A month of daily practice for Listening, Reading and Writing
      </h1>
      <p className="mt-4 max-w-3xl text-lg text-slate-700">
        Built for a UK care worker sitting the test on 6 February 2027, aiming for 7.0 overall with no
        band below 6.5. There is no Speaking section on this site. All scenarios are original.
      </p>
      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <dt className="text-sm text-slate-500">Scenarios</dt>
          <dd className="text-2xl font-semibold">{catalog.counts.totalScenarios}</dd>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <dt className="text-sm text-slate-500">Target</dt>
          <dd className="text-2xl font-semibold">{TARGET.overall.toFixed(1)} overall</dd>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <dt className="text-sm text-slate-500">Test date</dt>
          <dd className="text-2xl font-semibold">6 Feb 2027</dd>
        </div>
      </dl>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Choose your test mode</h2>
        <p className="mt-1 text-slate-600">
          You can change this later in Settings. Computer mode follows the on-screen test. Paper mode
          uses a booklet, an answer sheet and transfer time for Listening.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => choose("computer")}
            className="rounded-2xl border border-teal-800/20 bg-white p-6 text-left shadow-sm hover:border-teal-700"
          >
            <h3 className="text-lg font-semibold">Computer-delivered</h3>
            <p className="mt-2 text-sm text-slate-600">
              Split-screen Reading, question navigator, flags, highlights, notes, timer, font and
              contrast settings, live Writing word count, and a 2-minute Listening review.
            </p>
          </button>
          <button
            type="button"
            onClick={() => choose("paper")}
            className="rounded-2xl border border-teal-800/20 bg-white p-6 text-left shadow-sm hover:border-teal-700"
          >
            <h3 className="text-lg font-semibold">Paper-based</h3>
            <p className="mt-2 text-sm text-slate-600">
              Question booklet, separate answer sheet, 10-minute Listening transfer, no Reading
              transfer time, lined Writing booklet, and word count only after submission.
            </p>
          </button>
        </div>
        {ready && progress.mode && (
          <p className="mt-4">
            Current mode: <strong>{progress.mode}</strong>.{" "}
            <Link className="text-teal-800 underline" href="/dashboard">
              Go to dashboard
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
