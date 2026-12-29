import type { LoadedExam } from "./exam-session";
import type { MarkedQuestion, TestMode } from "./types";

export interface StoredResult {
  exam: LoadedExam;
  answers: Record<string, string>;
  marked?: MarkedQuestion[];
  rawScore?: number;
  maxScore?: number;
  band?: number | null;
  writingText?: Record<string, string>;
  writingBands?: Record<string, number>;
  practice: boolean;
  mode: TestMode;
  durationSeconds: number;
}

const KEY = "prep4ielts-uk-results-v1";

function readAll(): Record<string, StoredResult> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<string, StoredResult>;
  } catch {
    return {};
  }
}

export function saveResult(id: string, payload: StoredResult): void {
  if (typeof window === "undefined") return;
  const all = readAll();
  all[id] = payload;
  const ids = Object.keys(all);
  if (ids.length > 120) {
    ids.slice(0, ids.length - 120).forEach((old) => delete all[old]);
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    const trimmed = Object.fromEntries(Object.entries(all).slice(-40));
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
  }
}

export function loadResult(id: string): StoredResult | null {
  return readAll()[id] ?? null;
}
