"use client";

import { useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { exportProgress, importProgress, setMode } from "@/lib/progress";
import { exportResults, importResults } from "@/lib/results-store";
import type { StoredResult } from "@/lib/results-store";

export default function SettingsPage() {
  const { progress, setProgress, ready } = useProgress();
  const [message, setMessage] = useState("");
  if (!ready) return <p className="p-6">Loading…</p>;

  function download() {
    const blob = new Blob([exportProgress(progress, exportResults())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "prep4ielts-uk-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-serif text-3xl">Settings</h1>
      <section className="mt-6 space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Test mode</h2>
        <div className="flex gap-2">
          <button type="button" className="rounded border px-3 py-1" onClick={() => setProgress((p) => setMode(p, "computer"))}>
            Computer-delivered
          </button>
          <button type="button" className="rounded border px-3 py-1" onClick={() => setProgress((p) => setMode(p, "paper"))}>
            Paper-based
          </button>
        </div>
        <p className="text-sm">Current: {progress.mode ?? "not chosen"}</p>
      </section>
      <section className="mt-4 space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Display</h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={progress.settings.handwriting}
            onChange={(e) =>
              setProgress((p) => ({ ...p, settings: { ...p.settings, handwriting: e.target.checked } }))
            }
          />
          Handwriting-style font in paper Writing
        </label>
      </section>
      <section className="mt-4 space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Optional AI essay comments</h2>
        <p className="text-sm text-slate-600">
          The site is fully useful without a key. If you paste a key, it stays in this browser only and is never committed.
        </p>
        <input
          type="password"
          className="w-full rounded border px-2 py-1"
          placeholder="API key"
          value={progress.settings.apiKey}
          onChange={(e) => setProgress((p) => ({ ...p, settings: { ...p.settings, apiKey: e.target.value } }))}
        />
        <input
          className="w-full rounded border px-2 py-1"
          placeholder="Custom endpoint (optional)"
          value={progress.settings.customEndpoint}
          onChange={(e) =>
            setProgress((p) => ({
              ...p,
              settings: { ...p.settings, customEndpoint: e.target.value, apiProvider: e.target.value ? "custom" : "openai" },
            }))
          }
        />
      </section>
      <section className="mt-4 space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Backup</h2>
        <button type="button" className="rounded bg-teal-900 px-3 py-1 text-white" onClick={download}>
          Export progress JSON
        </button>
        <label className="block text-sm">
          Import progress JSON
          <input
            type="file"
            accept="application/json"
            className="mt-1 block"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const text = await file.text();
                const next = importProgress(text);
                importResults(next.results as Record<string, StoredResult> | undefined);
                setProgress(() => next);
                setMessage("Progress imported.");
              } catch {
                setMessage("That file could not be imported.");
              }
            }}
          />
        </label>
        {message && <p className="text-sm">{message}</p>}
      </section>
    </main>
  );
}
