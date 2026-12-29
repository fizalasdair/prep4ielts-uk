"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { DEFAULT_PROGRESS, loadProgress, saveProgress } from "@/lib/progress";
import type { ProgressState } from "@/lib/types";

interface Ctx {
  ready: boolean;
  progress: ProgressState;
  setProgress: (updater: (prev: ProgressState) => ProgressState) => void;
}

const ProgressContext = createContext<Ctx | null>(null);

let memory: ProgressState = DEFAULT_PROGRESS;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ProgressState {
  if (!hydrated && typeof window !== "undefined") {
    memory = loadProgress();
    hydrated = true;
  }
  return memory;
}

function getServerSnapshot(): ProgressState {
  return DEFAULT_PROGRESS;
}

function getReadySnapshot(): boolean {
  return hydrated || typeof window !== "undefined";
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const progress = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = useSyncExternalStore(subscribe, getReadySnapshot, () => false);

  const setProgress = useCallback((updater: (prev: ProgressState) => ProgressState) => {
    memory = updater(getSnapshot());
    saveProgress(memory);
    hydrated = true;
    emit();
  }, []);

  const value = useMemo(() => ({ ready, progress, setProgress }), [ready, progress, setProgress]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used within ProgressProvider");
  return ctx;
}
