import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { WritingPrompt } from "../src/lib/types";

const root = join(process.cwd(), "public", "data", "writing");

function prompts(): WritingPrompt[] {
  return readdirSync(root)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(root, file), "utf8")) as WritingPrompt);
}

function sentences(text: string): string[] {
  const found: string[] = [];
  for (const block of text.split(/\n+/)) {
    for (const part of block.split(/(?<=[.!?])\s+/)) {
      const clean = part.replace(/\s+/g, " ").trim();
      if (clean.split(/\s+/).length >= 8) found.push(clean);
    }
  }
  return found;
}

describe("writing model answers", () => {
  it("keeps Task 1 answers between 160 and 200 words and Task 2 answers between 270 and 320 words", () => {
    for (const item of prompts()) {
      const count = item.modelAnswer.split(/\s+/).length;
      if (item.task === 1) {
        expect(count, item.id).toBeGreaterThanOrEqual(160);
        expect(count, item.id).toBeLessThanOrEqual(200);
      } else {
        expect(count, item.id).toBeGreaterThanOrEqual(270);
        expect(count, item.id).toBeLessThanOrEqual(320);
      }
    }
  });

  it("does not repeat a model-answer sentence of 8 or more words in more than two answers", () => {
    const counts = new Map<string, string[]>();
    for (const item of prompts()) {
      for (const sentence of new Set(sentences(item.modelAnswer))) {
        const ids = counts.get(sentence) ?? [];
        ids.push(item.id);
        counts.set(sentence, ids);
      }
    }
    const repeated = [...counts.entries()]
      .filter(([, ids]) => ids.length > 2)
      .map(([sentence, ids]) => `${ids.join(", ")}: ${sentence}`);
    expect(repeated).toEqual([]);
  });
});
