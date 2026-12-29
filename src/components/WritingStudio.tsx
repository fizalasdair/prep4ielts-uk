"use client";

import { countWords } from "@/lib/writing-eval";
import type { TestMode, WritingPrompt } from "@/lib/types";

export function WritingStudio({
  prompts,
  mode,
  remaining,
  values,
  handwriting,
  onHandwritingChange,
  onChange,
  onSubmit,
}: {
  prompts: WritingPrompt[];
  mode: TestMode;
  remaining: number;
  values: Record<string, string>;
  handwriting: boolean;
  onHandwritingChange: (value: boolean) => void;
  onChange: (v: Record<string, string>) => void;
  onSubmit: () => void;
}) {
  const m = Math.floor(Math.max(0, remaining) / 60);
  const s = Math.max(0, remaining) % 60;
  return (
    <div className={`min-h-screen ${mode === "paper" ? "exam-paper" : "exam-computer"}`}>
      <div className="flex items-center justify-between bg-[#0f3d4c] px-3 py-2 text-white">
        <p className="font-semibold">Writing · {mode === "computer" ? "Computer" : "Paper"}</p>
        <p>
          {String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
        </p>
        <button type="button" className="rounded bg-amber-500 px-3 py-1 font-semibold text-black" onClick={onSubmit}>
          Submit
        </button>
      </div>
      <div className="mx-auto grid max-w-6xl gap-4 p-4 lg:grid-cols-2">
        {prompts.map((p) => {
          const text = values[p.id] ?? "";
          const words = countWords(text);
          return (
            <section key={p.id} className="rounded-lg bg-white p-4 shadow-sm">
              <h2 className="font-serif text-xl">
                Task {p.task}: {p.title}
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm">{p.prompt}</p>
              {mode === "computer" && (
                <p className="mt-2 text-sm">
                  Word count: {words} {words < p.minWords ? `(minimum ${p.minWords})` : ""}
                </p>
              )}
              <textarea
                className={`mt-3 min-h-[320px] w-full rounded border p-3 ${mode === "paper" ? "lined-paper" : ""} ${handwriting ? "font-hand text-xl" : ""}`}
                value={text}
                onChange={(e) => onChange({ ...values, [p.id]: e.target.value })}
                spellCheck={mode === "computer"}
                aria-label={`Answer for ${p.title}`}
              />
              {mode === "paper" && (
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={handwriting}
                    onChange={(e) => onHandwritingChange(e.target.checked)}
                  />
                  Use a handwriting-style font
                </label>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
