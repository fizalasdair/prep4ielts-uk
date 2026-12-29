import type {
  AttemptRecord,
  ExamAutosave,
  MistakeItem,
  ProgressState,
  QuestionType,
  Skill,
  TestMode,
  TrapType,
} from "./types";

const KEY = "prep4ielts-uk-progress-v1";

export const DEFAULT_PROGRESS: ProgressState = {
  version: 1,
  mode: null,
  startedAt: null,
  attempts: [],
  usedScenarioIds: [],
  mistakes: [],
  planChecks: {},
  streak: { current: 0, best: 0, lastStudyDate: null },
  settings: {
    fontSize: "medium",
    contrast: "standard",
    handwriting: false,
    apiKey: "",
    apiProvider: "openai",
    customEndpoint: "",
  },
  autosave: {},
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadProgress(): ProgressState {
  if (!canUseStorage()) return structuredClone(DEFAULT_PROGRESS);
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const parsed = JSON.parse(raw) as ProgressState;
    return {
      ...structuredClone(DEFAULT_PROGRESS),
      ...parsed,
      settings: { ...DEFAULT_PROGRESS.settings, ...parsed.settings },
      streak: { ...DEFAULT_PROGRESS.streak, ...parsed.streak },
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(state: ProgressState): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function todayIso(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function touchStreak(state: ProgressState): ProgressState {
  const today = todayIso();
  const last = state.streak.lastStudyDate;
  if (last === today) return state;
  const yesterday = todayIso(new Date(Date.now() - 86400000));
  const current = last === yesterday ? state.streak.current + 1 : 1;
  return {
    ...state,
    streak: {
      current,
      best: Math.max(state.streak.best, current),
      lastStudyDate: today,
    },
  };
}

export function setMode(state: ProgressState, mode: TestMode): ProgressState {
  return {
    ...state,
    mode,
    startedAt: state.startedAt ?? new Date().toISOString(),
  };
}

export function markScenariosUsed(state: ProgressState, ids: string[]): ProgressState {
  const used = new Set(state.usedScenarioIds);
  ids.forEach((id) => used.add(id));
  return { ...state, usedScenarioIds: [...used] };
}

export function nextUnusedId(
  ids: string[],
  used: string[],
): { id: string | null; exhausted: boolean } {
  const usedSet = new Set(used);
  const next = ids.find((id) => !usedSet.has(id));
  if (next) return { id: next, exhausted: false };
  return { id: ids[0] ?? null, exhausted: ids.length > 0 };
}

export function addAttempt(state: ProgressState, attempt: AttemptRecord): ProgressState {
  return touchStreak({
    ...state,
    attempts: [attempt, ...state.attempts].slice(0, 400),
  });
}

export function upsertMistakes(
  state: ProgressState,
  items: Omit<MistakeItem, "dueAt" | "intervalDays" | "ease" | "reviews" | "id">[],
): ProgressState {
  const mistakes = [...state.mistakes];
  for (const item of items) {
    const existing = mistakes.find((m) => m.questionId === item.questionId);
    if (existing) {
      existing.given = item.given;
      existing.dueAt = new Date().toISOString();
      existing.intervalDays = 1;
    } else {
      mistakes.push({
        ...item,
        id: `${item.questionId}-${Date.now()}`,
        dueAt: new Date().toISOString(),
        intervalDays: 1,
        ease: 2.3,
        reviews: 0,
      });
    }
  }
  return { ...state, mistakes };
}

export function reviewMistake(
  state: ProgressState,
  mistakeId: string,
  remembered: boolean,
): ProgressState {
  const mistakes = state.mistakes.map((m) => {
    if (m.id !== mistakeId) return m;
    if (!remembered) {
      return {
        ...m,
        intervalDays: 1,
        dueAt: new Date(Date.now() + 86400000).toISOString(),
        reviews: m.reviews + 1,
        ease: Math.max(1.3, m.ease - 0.2),
      };
    }
    const interval = Math.max(1, Math.round(m.intervalDays * m.ease));
    return {
      ...m,
      intervalDays: interval,
      dueAt: new Date(Date.now() + interval * 86400000).toISOString(),
      reviews: m.reviews + 1,
      ease: Math.min(2.8, m.ease + 0.05),
    };
  });
  return touchStreak({ ...state, mistakes });
}

export function dueMistakes(state: ProgressState, now = new Date()): MistakeItem[] {
  return state.mistakes.filter((m) => new Date(m.dueAt) <= now);
}

export function saveAutosave(state: ProgressState, snap: ExamAutosave): ProgressState {
  return {
    ...state,
    autosave: { ...state.autosave, [snap.examKey]: snap },
  };
}

export function clearAutosave(state: ProgressState, examKey: string): ProgressState {
  const autosave = { ...state.autosave };
  delete autosave[examKey];
  return { ...state, autosave };
}

export function exportProgress(state: ProgressState, results: unknown = {}): string {
  const clone = structuredClone(state);
  clone.settings.apiKey = "";
  return JSON.stringify({ ...clone, results }, null, 2);
}

export function importProgress(json: string): ProgressState & { results?: Record<string, unknown> } {
  const parsed = JSON.parse(json) as ProgressState & { results?: Record<string, unknown> };
  if (parsed.version !== 1) throw new Error("Unsupported progress file.");
  return {
    ...structuredClone(DEFAULT_PROGRESS),
    ...parsed,
    settings: {
      ...DEFAULT_PROGRESS.settings,
      ...parsed.settings,
      apiKey: parsed.settings?.apiKey ?? "",
    },
  };
}

export function weaknessByType(
  attempts: AttemptRecord[],
  mistakes: MistakeItem[],
): { type: QuestionType; misses: number }[] {
  const counts = new Map<QuestionType, number>();
  for (const m of mistakes) {
    counts.set(m.questionType, (counts.get(m.questionType) ?? 0) + 1);
  }
  void attempts;
  return [...counts.entries()]
    .map(([type, misses]) => ({ type, misses }))
    .sort((a, b) => b.misses - a.misses);
}

export function bandTrend(
  attempts: AttemptRecord[],
  skill: Skill,
): { date: string; band: number }[] {
  return attempts
    .filter((a) => a.skill === skill && a.band !== null)
    .slice()
    .reverse()
    .map((a) => ({ date: a.createdAt.slice(0, 10), band: a.band as number }));
}

export type { TrapType };
