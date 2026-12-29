"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { catalog } from "@/lib/catalog";

function MocksInner() {
  const skill = useSearchParams().get("skill");
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-3xl">Full mock tests</h1>
      <p className="mt-2 text-slate-600">
        {catalog.counts.mocks} unique combinations. Listening is 30 minutes plus review or transfer. Reading is 60 minutes and 40 questions. Writing is 60 minutes for both tasks.
      </p>
      <ul className="mt-6 space-y-3">
        {catalog.mocks.map((m) => (
          <li key={m.id} className="rounded-xl bg-white p-4 shadow-sm">
            <h2 className="font-semibold">{m.title}</h2>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {(!skill || skill === "listening") && (
                <Link className="rounded bg-teal-900 px-3 py-1 text-white" href={`/exam/mock-listening/${m.id}`}>
                  Listening
                </Link>
              )}
              {(!skill || skill === "reading") && (
                <Link className="rounded bg-teal-900 px-3 py-1 text-white" href={`/exam/mock-reading/${m.id}`}>
                  Reading
                </Link>
              )}
              {(!skill || skill === "writing") && (
                <Link className="rounded bg-teal-900 px-3 py-1 text-white" href={`/exam/mock-writing/${m.id}`}>
                  Writing
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function MocksPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <MocksInner />
    </Suspense>
  );
}
