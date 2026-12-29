import type { Question } from "./types";

export interface LoadedExam {
  kind: "listening" | "reading" | "writing" | "mock-listening" | "mock-reading" | "mock-writing";
  title: string;
  scenarioIds: string[];
  questions: Question[];
  listening?: import("./types").ListeningSet[];
  reading?: import("./types").ReadingSet[];
  writing?: import("./types").WritingPrompt[];
  durationSeconds: number;
  reviewSeconds: number;
  transferSeconds: number;
}

export function flattenQuestions(
  sets: { questions: Question[] }[],
): Question[] {
  let n = 1;
  const out: Question[] = [];
  for (const set of sets) {
    for (const q of set.questions) {
      out.push({ ...q, number: n++ });
    }
  }
  return out;
}
