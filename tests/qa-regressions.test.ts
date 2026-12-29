import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { specificWhyWrong } from "../src/lib/feedback";
import { singleListeningSeconds } from "../src/lib/listening-time";
import { exportProgress, importProgress } from "../src/lib/progress";
import type { ListeningSet, Question, ReadingSet, WritingPrompt } from "../src/lib/types";

const root = join(process.cwd(), "public", "data");

function listeningText(set: ListeningSet): string {
  return set.transcript.map((turn) => turn.text).join(" ");
}

function readingText(set: ReadingSet): string {
  return set.texts.map((text) => text.body).join(" ");
}

describe("QA regressions", () => {
  it("does not give away Part 2 map letters in the recording", () => {
    for (const file of readdirSync(join(root, "listening")).filter((name) => name.startsWith("L2-"))) {
      const set = JSON.parse(readFileSync(join(root, "listening", file), "utf8")) as ListeningSet;
      const text = listeningText(set);
      expect(text, set.id).not.toMatch(/\bletter [A-I]\b/i);
      for (const question of set.questions.filter((item) => item.type === "map-labelling")) {
        const room = question.prompt.replace(/^Which letter is the /i, "").replace(/\?$/, "");
        const letter = question.answer;
        const adjacent = new RegExp(`\\b${letter}\\b.{0,16}${room}|${room}.{0,16}\\b${letter}\\b`, "i");
        expect(text, `${set.id} ${question.id}`).not.toMatch(adjacent);
      }
    }
  });

  it("removes folder-and-case filler and lower-case sentence starts", () => {
    const files = [
      ...readdirSync(join(root, "listening")).map((file) => join(root, "listening", file)),
      ...readdirSync(join(root, "reading")).map((file) => join(root, "reading", file)),
    ];
    for (const file of files) {
      const data = JSON.parse(readFileSync(file, "utf8")) as ListeningSet | ReadingSet;
      const text = "transcript" in data ? listeningText(data) : readingText(data);
      expect(text, file).not.toMatch(/folder \d+-\d+, case \d+/i);
      expect(text, file).not.toMatch(/\. [a-z]/);
    }
  });

  it("keeps all 80 Task 2 prompts unique and grammatical", () => {
    const prompts = readdirSync(join(root, "writing"))
      .filter((file) => file.startsWith("W2-"))
      .map((file) => JSON.parse(readFileSync(join(root, "writing", file), "utf8")) as WritingPrompt);
    expect(prompts).toHaveLength(80);
    expect(new Set(prompts.map((item) => item.prompt)).size).toBe(80);
    for (const item of prompts) {
      expect(item.title.startsWith("Task 2:")).toBe(false);
      expect(item.prompt).not.toMatch(/\b(lists|buses|cafes|streets|banks|fridges|vans) is\b/);
      expect(item.prompt).toMatch(/\?|Discuss both views/);
    }
  });

  it("uses natural feedback wording", () => {
    const question: Question = {
      id: "q",
      number: 1,
      type: "true-false-not-given",
      prompt: "Early appointments can be arranged.",
      answer: "TRUE",
      explanation: {
        evidence: "Morning appointments are by arrangement only",
        trap: "paraphrase",
        whyWrong: "The notice says early appointments can be arranged.",
        improve: "Check whether the text agrees or disagrees.",
        avoid: "Do not choose False only because a detail is missing.",
        tip: "False needs a contradiction.",
      },
    };
    const reason = specificWhyWrong(question, "FALSE");
    expect(reason).not.toMatch(/unsupported choice is not/i);
    expect(reason).toContain("FALSE");
    expect(reason).toContain("TRUE");
  });

  it("gives a single Listening set enough time for the recording", () => {
    expect(singleListeningSeconds(420, "computer")).toBeGreaterThan(420 + 120);
    expect(singleListeningSeconds(420, "paper")).toBeGreaterThan(420 + 600);
    for (const file of readdirSync(join(root, "listening")).filter((name) => name.endsWith(".json"))) {
      const set = JSON.parse(readFileSync(join(root, "listening", file), "utf8")) as ListeningSet;
      expect(set.audioDurationSeconds, set.id).toBeGreaterThan(60);
      expect(singleListeningSeconds(set.audioDurationSeconds ?? 0, "computer")).toBeGreaterThan(set.audioDurationSeconds ?? 0);
    }
  });

  it("exports progress together with saved results", () => {
    const json = exportProgress(
      {
        version: 1,
        mode: "computer",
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
      },
      { "att-1": { band: 6.5 } },
    );
    const parsed = JSON.parse(json) as { results: { "att-1": { band: number } } };
    expect(parsed.results["att-1"].band).toBe(6.5);
    expect(importProgress(json).results).toBeTruthy();
  });
});
