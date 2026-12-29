import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Catalog, ListeningSet, Question, ReadingSet, WritingPrompt } from "../src/lib/types";

const root = join(process.cwd(), "public", "data");
const catalog = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8")) as Catalog;

function checkQuestion(q: Question) {
  expect(q.answer, q.id).toBeTruthy();
  expect(q.explanation.evidence, q.id).toBeTruthy();
  expect(q.explanation.whyWrong, q.id).toBeTruthy();
  expect(q.explanation.improve, q.id).toBeTruthy();
  expect(q.explanation.avoid, q.id).toBeTruthy();
  expect(q.explanation.tip, q.id).toBeTruthy();
}

describe("content bank schema", () => {
  it("contains at least 500 distinct scenarios", () => {
    expect(catalog.counts.totalScenarios).toBeGreaterThanOrEqual(500);
    const ids = [
      ...catalog.listening.map((x) => x.id),
      ...catalog.reading.map((x) => x.id),
      ...catalog.writing.map((x) => x.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("validates every listening set", () => {
    const files = readdirSync(join(root, "listening")).filter((f) => f.endsWith(".json"));
    expect(files.length).toBe(catalog.counts.listening);
    for (const f of files) {
      const set = JSON.parse(readFileSync(join(root, "listening", f), "utf8")) as ListeningSet;
      expect(set.transcript.length).toBeGreaterThan(0);
      expect(set.questions.length).toBe(10);
      const audioPath = join(process.cwd(), "public", "audio", `${set.id}.mp3`);
      expect(existsSync(audioPath), `${set.id} missing audio`).toBe(true);
      set.questions.forEach(checkQuestion);
    }
  });

  it("validates every reading set", () => {
    const files = readdirSync(join(root, "reading")).filter((f) => f.endsWith(".json"));
    expect(files.length).toBe(catalog.counts.reading);
    for (const f of files) {
      const set = JSON.parse(readFileSync(join(root, "reading", f), "utf8")) as ReadingSet;
      expect(set.texts.length).toBeGreaterThan(0);
      expect(set.questions.length).toBeGreaterThanOrEqual(13);
      set.questions.forEach(checkQuestion);
    }
  });

  it("validates every writing prompt", () => {
    const files = readdirSync(join(root, "writing")).filter((f) => f.endsWith(".json"));
    expect(files.length).toBe(catalog.counts.writing);
    for (const f of files) {
      const item = JSON.parse(readFileSync(join(root, "writing", f), "utf8")) as WritingPrompt;
      expect(item.prompt).toBeTruthy();
      expect(item.modelAnswer.split(/\s+/).length).toBeGreaterThan(80);
      expect(item.plan.length).toBeGreaterThan(0);
    }
  });
});
