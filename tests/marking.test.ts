import { describe, expect, it } from "vitest";
import { listeningBand, readingGtBand, scaledBand } from "../src/lib/bands";
import { answersMatch, markQuestion, wordCount } from "../src/lib/marking";
import type { Question } from "../src/lib/types";

function q(partial: Partial<Question> & Pick<Question, "answer" | "type">): Question {
  return {
    id: "t1",
    number: 1,
    prompt: "Test",
    explanation: {
      evidence: "evidence",
      trap: "none",
      whyWrong: "wrong",
      improve: "improve",
      avoid: "avoid",
      tip: "tip",
    },
    ...partial,
  };
}

describe("answer normalisation", () => {
  it("is case-insensitive", () => {
    const question = q({ type: "form-completion", answer: "Patel" });
    expect(answersMatch(question, "patel")).toBe(true);
    expect(answersMatch(question, "PATEL")).toBe(true);
  });

  it("accepts listed alternatives", () => {
    const question = q({
      type: "note-completion",
      answer: "two hours",
      alternatives: ["2 hours"],
    });
    expect(answersMatch(question, "2 hours")).toBe(true);
  });

  it("enforces word limits", () => {
    const question = q({
      type: "sentence-completion",
      answer: "places remain",
      wordLimit: 2,
    });
    expect(answersMatch(question, "places remain")).toBe(true);
    expect(answersMatch(question, "only if places remain")).toBe(false);
  });

  it("is strict about spelling", () => {
    const question = q({ type: "form-completion", answer: "Okafor" });
    expect(answersMatch(question, "Okafor")).toBe(true);
    expect(answersMatch(question, "Okaforr")).toBe(false);
  });

  it("is strict about plurals", () => {
    const question = q({ type: "short-answer", answer: "diaries" });
    expect(answersMatch(question, "diary")).toBe(false);
    expect(answersMatch(question, "diaries")).toBe(true);
  });

  it("accepts common number formats", () => {
    const question = q({
      type: "form-completion",
      answer: "9.15",
      alternatives: ["9:15"],
    });
    expect(answersMatch(question, "9:15")).toBe(true);
    expect(answersMatch(question, "9.15")).toBe(true);
  });

  it("marks TFNG variants", () => {
    const question = q({ type: "true-false-not-given", answer: "NOT GIVEN" });
    expect(answersMatch(question, "ng")).toBe(true);
    expect(answersMatch(question, "Not Given")).toBe(true);
    expect(answersMatch(question, "FALSE")).toBe(false);
  });

  it("marks multiple choice letters regardless of order", () => {
    const question = q({ type: "mcq-multiple", answer: "A,C" });
    expect(answersMatch(question, "C,A")).toBe(true);
    expect(answersMatch(question, "A")).toBe(false);
  });

  it("diagnoses empty answers", () => {
    const question = q({ type: "short-answer", answer: "tonight" });
    const marked = markQuestion(question, "");
    expect(marked.correct).toBe(false);
    expect(marked.reason).toMatch(/No answer/);
  });
});

describe("band tables", () => {
  it("converts Listening raw scores", () => {
    expect(listeningBand(40)).toBe(9);
    expect(listeningBand(30)).toBe(7);
    expect(listeningBand(26)).toBe(6.5);
    expect(listeningBand(23)).toBe(6);
  });

  it("converts GT Reading raw scores", () => {
    expect(readingGtBand(40)).toBe(9);
    expect(readingGtBand(32)).toBe(7);
    expect(readingGtBand(30)).toBe(6.5);
    expect(readingGtBand(27)).toBe(6);
  });

  it("scales drill scores", () => {
    expect(scaledBand("listening", 10, 10)).toBe(9);
    expect(wordCount("NO MORE THAN TWO")).toBe(4);
  });
});
