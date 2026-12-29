import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { WritingPrompt } from "../src/lib/types";

const root = join(process.cwd(), "public", "data", "writing");

const ALLOWED_REPEATS = new Set([
  "You should spend about 20 minutes on this task.",
  "Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
  "To what extent do you agree or disagree?",
  "Discuss both views and give your own opinion.",
  "Discuss both views and give your opinion.",
]);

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
      if (clean.split(/\s+/).length >= 8 && !ALLOWED_REPEATS.has(clean)) found.push(clean);
    }
  }
  return found;
}

describe("writing bank", () => {
  it("uses official Task 1 and Task 2 form", () => {
    const items = prompts();
    expect(items).toHaveLength(160);
    for (const item of items.filter((entry) => entry.task === 1)) {
      expect(item.prompt).toContain("In your letter:");
      expect(item.prompt).toContain("Begin your letter as follows:");
      expect(item.prompt).toMatch(/Dear .+,|Hi .*,|Hi,/);
      expect(item.bullets).toHaveLength(3);
      expect(item.modelAnswer.startsWith(item.prompt.trim().split("\n").at(-1) ?? "")).toBe(true);
      expect(item.modelAnswer.split(/\s+/).length).toBeGreaterThanOrEqual(150);
    }
    for (const item of items.filter((entry) => entry.task === 2)) {
      expect(item.prompt.split(/\s+/).length).toBeLessThanOrEqual(60);
      expect(item.prompt).toContain("Give reasons for your answer and include any relevant examples from your own knowledge or experience.");
      expect(item.prompt).toContain("Write at least 250 words.");
      expect(item.prompt).not.toMatch(/survey reference|households near|council file/i);
      expect(item.modelAnswer.split(/\s+/).length).toBeGreaterThanOrEqual(250);
    }
  });

  it("does not repeat a long writing-prompt sentence in more than two items", () => {
    const counts = new Map<string, number>();
    for (const item of prompts()) {
      for (const sentence of new Set(sentences(item.prompt))) {
        counts.set(sentence, (counts.get(sentence) ?? 0) + 1);
      }
    }
    const repeated = [...counts.entries()].filter(([, count]) => count > 2).map(([sentence]) => sentence);
    expect(repeated).toEqual([]);
  });

  it("does not use banned generator patterns in writing prompts", () => {
    const banned = /[A-Z]{2}\d{3}|belongs to the talk on|unmarked space|note for this visit|Please quote reference/;
    for (const item of prompts()) {
      expect(item.prompt, item.id).not.toMatch(banned);
      expect(item.modelAnswer, item.id).not.toMatch(banned);
    }
  });
});
