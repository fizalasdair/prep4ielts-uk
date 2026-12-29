import { specificWhyWrong } from "./feedback";
import type { MarkedQuestion, Question, TrapType } from "./types";

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  sixty: "60",
  seventy: "70",
  eighty: "80",
  ninety: "90",
  hundred: "100",
};

export function normaliseAnswer(value: string): string {
  return value
    .trim()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/[.,;:!?]+$/g, "")
    .toLowerCase();
}

export function stripForCompare(value: string): string {
  return normaliseAnswer(value)
    .replace(/£/g, "")
    .replace(/\$/g, "")
    .replace(/,/g, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function canonicalNumber(value: string): string {
  const stripped = stripForCompare(value);
  if (NUMBER_WORDS[stripped]) return NUMBER_WORDS[stripped];
  const asNum = stripped.replace(/\s/g, "");
  if (/^\d+(\.\d+)?$/.test(asNum)) {
    return String(Number(asNum));
  }
  const time = stripped.match(/^(\d{1,2})[:.](\d{2})\s*(am|pm)?$/);
  if (time) {
    return `${Number(time[1])}:${time[2]}${time[3] ?? ""}`;
  }
  return stripped;
}

export function wordCount(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function expandAccepted(question: Question): string[] {
  const raw = [question.answer, ...(question.alternatives ?? [])];
  const out = new Set<string>();
  for (const item of raw) {
    out.add(normaliseAnswer(item));
    out.add(stripForCompare(item));
    out.add(canonicalNumber(item));
  }
  return [...out];
}

function looksLikeMcq(question: Question): boolean {
  return (
    question.type === "mcq-single" ||
    question.type === "mcq-multiple" ||
    question.type === "matching" ||
    question.type === "matching-headings" ||
    question.type === "matching-information" ||
    question.type === "matching-features" ||
    question.type === "map-labelling" ||
    question.type === "plan-labelling" ||
    question.type === "true-false-not-given" ||
    question.type === "yes-no-not-given"
  );
}

function normaliseMcq(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z,]/g, "")
    .split(",")
    .filter(Boolean)
    .sort()
    .join(",");
}

function tfKey(value: string): string {
  const n = normaliseAnswer(value).replace(/\s+/g, " ");
  if (n === "t" || n === "true" || n === "yes" || n === "y") {
    if (n.startsWith("y")) return n === "yes" || n === "y" ? "YES" : "TRUE";
    return n === "true" || n === "t" ? "TRUE" : n.toUpperCase();
  }
  if (n === "true" || n === "t") return "TRUE";
  if (n === "false" || n === "f") return "FALSE";
  if (n === "yes" || n === "y") return "YES";
  if (n === "no" || n === "n") return "NO";
  if (n === "ng" || n === "not given" || n === "notgiven") return "NOT GIVEN";
  return n.toUpperCase();
}

export function answersMatch(question: Question, given: string): boolean {
  if (!given || !given.trim()) return false;

  if (question.wordLimit && wordCount(given) > question.wordLimit) {
    return false;
  }

  if (question.type === "true-false-not-given" || question.type === "yes-no-not-given") {
    const accepted = [question.answer, ...(question.alternatives ?? [])].map(tfKey);
    return accepted.includes(tfKey(given));
  }

  if (looksLikeMcq(question)) {
    const accepted = [question.answer, ...(question.alternatives ?? [])].map(normaliseMcq);
    return accepted.includes(normaliseMcq(given));
  }

  const givenKeys = new Set([
    normaliseAnswer(given),
    stripForCompare(given),
    canonicalNumber(given),
  ]);
  const accepted = expandAccepted(question);
  for (const key of givenKeys) {
    if (accepted.includes(key)) return true;
  }
  return false;
}

export function diagnoseWrong(question: Question, given: string): {
  reason: string;
  trap: TrapType;
} {
  if (!given.trim()) {
    return { reason: "No answer was entered.", trap: "incomplete" };
  }
  if (question.wordLimit && wordCount(given) > question.wordLimit) {
    return {
      reason: `The answer exceeds the word limit of ${question.wordLimit} word${question.wordLimit === 1 ? "" : "s"}.`,
      trap: "word-limit",
    };
  }
  const g = normaliseAnswer(given);
  const a = normaliseAnswer(question.answer);
  if (g.replace(/s$/, "") === a.replace(/s$/, "") && g !== a) {
    return {
      reason: "The plural or singular form does not match the recording or text.",
      trap: "plural",
    };
  }
  if (canonicalNumber(given) === canonicalNumber(question.answer) && g !== a) {
    return {
      reason: "The number is right, but the format does not match an accepted form.",
      trap: "spelling",
    };
  }
  if (g.length >= 4 && a.length >= 4 && Math.abs(g.length - a.length) <= 2 && levenshtein(g, a) <= 2 && g !== a) {
    return {
      reason: "The spelling is close to the correct answer but is not accurate enough for IELTS.",
      trap: "spelling",
    };
  }
  if (
    (question.type === "true-false-not-given" || question.type === "yes-no-not-given") &&
    ((tfKey(given) === "FALSE" && tfKey(question.answer) === "NOT GIVEN") ||
      (tfKey(given) === "NOT GIVEN" && tfKey(question.answer) === "FALSE") ||
      (tfKey(given) === "NO" && tfKey(question.answer) === "NOT GIVEN") ||
      (tfKey(given) === "NOT GIVEN" && tfKey(question.answer) === "NO"))
  ) {
    return {
      reason:
        "This looks like a False / Not Given (or No / Not Given) confusion. False means the text contradicts the statement; Not Given means the text neither confirms nor contradicts it.",
      trap: "ng-vs-false",
    };
  }
  return {
    reason: specificWhyWrong(question, given),
    trap: question.explanation.trap,
  };
}

export function markQuestion(question: Question, given: string): MarkedQuestion {
  const correct = answersMatch(question, given ?? "");
  const diagnosis = correct ? undefined : diagnoseWrong(question, given ?? "");
  return {
    question,
    given: given ?? "",
    correct,
    normalisedGiven: normaliseAnswer(given ?? ""),
    normalisedAnswer: normaliseAnswer(question.answer),
    reason: diagnosis?.reason,
  };
}

export function markPaper(
  questions: Question[],
  answers: Record<string, string>,
): { marked: MarkedQuestion[]; rawScore: number; maxScore: number } {
  const marked = questions.map((q) => markQuestion(q, answers[q.id] ?? ""));
  return {
    marked,
    rawScore: marked.filter((m) => m.correct).length,
    maxScore: questions.length,
  };
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}
