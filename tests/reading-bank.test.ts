import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ReadingSet } from "../src/lib/types";

const root = join(process.cwd(), "public", "data", "reading");

function loadSets(): ReadingSet[] {
  return readdirSync(root)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => JSON.parse(readFileSync(join(root, file), "utf8")) as ReadingSet);
}

function passageText(set: ReadingSet): string {
  return set.texts.map((text) => text.body).join("\n");
}

function sentences(text: string): string[] {
  return text
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function wordCount(sentence: string): number {
  return sentence.split(/\s+/).filter(Boolean).length;
}

describe("handwritten reading bank", () => {
  const sets = loadSets();

  it("contains 180 reading sets", () => {
    expect(sets).toHaveLength(180);
  });

  it("does not reuse any sentence of 8 or more words in more than two sets", () => {
    const owners = new Map<string, Set<string>>();
    for (const set of sets) {
      const seen = new Set<string>();
      for (const sentence of sentences(passageText(set))) {
        if (wordCount(sentence) < 8) continue;
        const key = sentence.replace(/\s+/g, " ").trim();
        if (seen.has(key)) continue;
        seen.add(key);
        const ids = owners.get(key) ?? new Set<string>();
        ids.add(set.id);
        owners.set(key, ids);
      }
    }
    const offenders = [...owners.entries()]
      .filter(([, ids]) => ids.size > 2)
      .map(([sentence, ids]) => `${[...ids].sort().join(", ")} :: ${sentence}`);
    expect(offenders).toEqual([]);
  });

  it("bans generator codes and filler phrases", () => {
    const banned = [/\b[A-Z]{2}\d{3,4}\b/, /note for this visit/i, /booking reference/i];
    for (const set of sets) {
      const blob = `${set.title}\n${set.scenario}\n${passageText(set)}\n${set.questions
        .map((question) => `${question.prompt} ${question.explanation.evidence} ${question.explanation.whyWrong}`)
        .join("\n")}`;
      for (const pattern of banned) {
        expect(blob, `${set.id} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("keeps every answer evidence string inside the passage", () => {
    for (const set of sets) {
      const passage = passageText(set);
      for (const question of set.questions) {
        expect(
          passage.includes(question.explanation.evidence),
          `${set.id} ${question.id} evidence missing: ${question.explanation.evidence}`,
        ).toBe(true);
      }
    }
  });
});
