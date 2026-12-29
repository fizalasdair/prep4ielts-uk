"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { WeaknessChart } from "@/components/BandChart";
import { loadDictionary } from "@/lib/catalog";
import { evaluateWriting, SELF_ASSESSMENT } from "@/lib/writing-eval";
import type { LoadedExam } from "@/lib/exam-session";
import type { MarkedQuestion, TestMode } from "@/lib/types";
import { useProgress } from "@/components/ProgressProvider";
import { loadResult } from "@/lib/results-store";

interface ResultPayload {
  exam: LoadedExam;
  answers: Record<string, string>;
  marked?: MarkedQuestion[];
  rawScore?: number;
  maxScore?: number;
  band?: number;
  writingText?: Record<string, string>;
  practice: boolean;
  mode: TestMode;
  durationSeconds: number;
}

export default function ResultsPage() {
  const params = useParams<{ id: string }>();
  const { progress } = useProgress();
  const [dict, setDict] = useState<Set<string>>(new Set());
  const [aiNotes, setAiNotes] = useState<string>("");
  const [aiError, setAiError] = useState<string>("");
  const raw = useSyncExternalStore(
    () => () => undefined,
    () => sessionStorage.getItem(`result-${params.id}`) ?? JSON.stringify(loadResult(params.id)),
    () => null,
  );
  const payload = raw && raw !== "null" ? (JSON.parse(raw) as ResultPayload) : null;

  useEffect(() => {
    loadDictionary()
      .then(setDict)
      .catch(() => setDict(new Set()));
  }, []);

  const weaknesses = useMemo(() => {
    if (!payload?.marked) return [];
    const map = new Map<string, number>();
    payload.marked.filter((m) => !m.correct).forEach((m) => {
      map.set(m.question.type, (map.get(m.question.type) ?? 0) + 1);
    });
    return [...map.entries()].map(([type, misses]) => ({ type, misses }));
  }, [payload]);

  if (!payload) {
    return (
      <main className="p-6">
        <p>No result found for this attempt. It may have been opened in a new browser session.</p>
        <Link href="/dashboard" className="underline">
          Back to dashboard
        </Link>
      </main>
    );
  }

  const writing = payload.exam.writing;

  async function runAi(text: string, prompt: string) {
    setAiError("");
    setAiNotes("");
    const key = progress.settings.apiKey.trim();
    if (!key) {
      setAiError("Add an API key in Settings if you want optional AI comments. The automatic checker already works without one.");
      return;
    }
    const endpoint =
      progress.settings.apiProvider === "custom" && progress.settings.customEndpoint
        ? progress.settings.customEndpoint
        : "https://api.openai.com/v1/chat/completions";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are an IELTS General Training writing tutor. Give estimated bands and practical feedback in British English. Say clearly that the bands are estimates.",
            },
            { role: "user", content: `Prompt:\n${prompt}\n\nCandidate answer:\n${text}` },
          ],
        }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status}). Browser calls can be blocked by the provider.`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      setAiNotes(data.choices?.[0]?.message?.content ?? "No comment returned.");
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "AI marking failed.");
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <p className="text-sm text-slate-500">{payload.exam.title}</p>
      <h1 className="font-serif text-3xl">Results</h1>
      {!writing && (
        <section className="mt-4 rounded-xl bg-white p-4 shadow-sm">
          <p className="text-lg">
            Raw score: <strong>{payload.rawScore}</strong> / {payload.maxScore}
          </p>
          <p className="text-lg">
            Estimated band: <strong>{payload.band?.toFixed(1)}</strong>
            {payload.maxScore !== 40 ? " (scaled from this drill to a 40-mark paper)" : ""}
          </p>
          <p className="text-sm text-slate-600">Target: 7.0 overall, no band below 6.5.</p>
        </section>
      )}

      {payload.marked && (
        <section className="mt-6 space-y-4">
          <h2 className="text-xl font-semibold">Every answer</h2>
          {payload.marked.map((m) => (
            <article key={m.question.id} className={`rounded-xl p-4 shadow-sm ${m.correct ? "bg-emerald-50" : "bg-white"}`}>
              <p className="font-semibold">
                {m.question.number}. {m.question.prompt}
              </p>
              <p className="text-sm">Your answer: {m.given || "—"}</p>
              <p className="text-sm">Correct answer: {m.question.answer}</p>
              {!m.correct && (
                <div className="mt-2 space-y-1 text-sm">
                  <p>
                    <strong>Evidence:</strong> {m.question.explanation.evidence}
                  </p>
                  <p>
                    <strong>Why it was wrong:</strong> {m.reason ?? m.question.explanation.whyWrong}
                  </p>
                  <p>
                    <strong>Trap:</strong> {m.question.explanation.trap}
                  </p>
                  <p>
                    <strong>Improve:</strong> {m.question.explanation.improve}
                  </p>
                  <p>
                    <strong>Avoid:</strong> {m.question.explanation.avoid}
                  </p>
                  <p>
                    <strong>Tip:</strong> {m.question.explanation.tip}
                  </p>
                </div>
              )}
            </article>
          ))}
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <h3 className="font-semibold">Weaknesses by question type</h3>
            <WeaknessChart rows={weaknesses} />
            {weaknesses[0] && (
              <p className="mt-3 text-sm">
                Next drill:{" "}
                <Link className="underline" href={`/drills?type=${weaknesses[0].type}`}>
                  {weaknesses[0].type}
                </Link>
              </p>
            )}
          </div>
        </section>
      )}

      {writing &&
        writing.map((prompt) => {
          const text = payload.writingText?.[prompt.id] ?? "";
          const check = evaluateWriting({
            text,
            task: prompt.task,
            minWords: prompt.minWords,
            bullets: prompt.bullets,
            formality: prompt.formality,
            dictionary: dict,
          });
          return (
            <section key={prompt.id} className="mt-6 rounded-xl bg-white p-4 shadow-sm">
              <h2 className="font-serif text-2xl">
                Task {prompt.task}: {prompt.title}
              </h2>
              <p className="mt-2 text-sm">
                Word count: {check.wordCount} / minimum {check.minWords}. Paragraphs: {check.paragraphCount}.
              </p>
              <p className="mt-1 text-sm italic">{check.disclaimer}</p>
              <p className="mt-2 text-lg">
                Estimated overall writing band: <strong>{check.estimatedBand.toFixed(1)}</strong>
              </p>
              <ul className="mt-3 grid gap-2 md:grid-cols-2">
                {check.criteria.map((c) => (
                  <li key={c.name} className="rounded border p-3">
                    <p className="font-semibold">
                      {c.name}: {c.band.toFixed(1)} (estimate)
                    </p>
                    {c.notes.map((n) => (
                      <p key={n} className="text-sm text-slate-600">
                        {n}
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
              {prompt.task === 1 && (
                <p className="mt-3 text-sm">
                  Salutation match: {check.salutationOk ? "yes" : "check"} · Sign-off match: {check.signOffOk ? "yes" : "check"} ·
                  Bullets covered: {check.bulletsCovered.filter(Boolean).length}/{check.bulletsCovered.length}
                </p>
              )}
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="font-semibold">Your answer</h3>
                  <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-3 text-sm">{text || "—"}</pre>
                </div>
                <div>
                  <h3 className="font-semibold">Band 7+ model answer</h3>
                  <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-3 text-sm">{prompt.modelAnswer}</pre>
                </div>
              </div>
              <div className="mt-4">
                <h3 className="font-semibold">Plan</h3>
                <ol className="list-decimal pl-5 text-sm">
                  {prompt.plan.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <h3 className="mt-3 font-semibold">Useful phrases</h3>
                <p className="text-sm">{prompt.usefulPhrases.join(" · ")}</p>
              </div>
              <div className="mt-4">
                <h3 className="font-semibold">Self-assessment</h3>
                <ul className="list-disc pl-5 text-sm">
                  {SELF_ASSESSMENT.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                className="mt-4 rounded bg-teal-900 px-3 py-2 text-white"
                onClick={() => void runAi(text, prompt.prompt)}
              >
                Optional AI comments
              </button>
              {aiError && <p className="mt-2 text-sm text-red-700">{aiError}</p>}
              {aiNotes && <pre className="mt-2 whitespace-pre-wrap rounded bg-amber-50 p-3 text-sm">{aiNotes}</pre>}
            </section>
          );
        })}

      <p className="mt-8">
        <Link href="/dashboard" className="underline">
          Dashboard
        </Link>
        {" · "}
        <Link href="/review" className="underline">
          Mistake review
        </Link>
      </p>
    </main>
  );
}
