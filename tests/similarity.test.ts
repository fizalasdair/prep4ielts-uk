import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { jaccard, shingles, wordCount } from "../src/lib/similarity";
import type { Catalog, ListeningSet, ReadingSet, WritingPrompt } from "../src/lib/types";

const root = join(process.cwd(), "public", "data");
const catalog = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8")) as Catalog;

function listeningText(set: ListeningSet): string {
  return set.transcript.map((turn) => turn.text).join(" ");
}

function readingText(set: ReadingSet): string {
  return set.texts.map((text) => text.body).join(" ");
}

describe("content distinctness", () => {
  it("keeps at least 500 scenarios", () => {
    expect(catalog.counts.totalScenarios).toBeGreaterThanOrEqual(500);
  });

  it("keeps every Reading Section 3 passage unique and between 700 and 900 words", () => {
    const passages = readdirSync(join(root, "reading"))
      .filter((file) => file.startsWith("R3-"))
      .map((file) => JSON.parse(readFileSync(join(root, "reading", file), "utf8")) as ReadingSet);
    expect(passages.length).toBe(60);
    const bodies = passages.map((set) => set.texts[0].body);
    expect(new Set(bodies).size).toBe(bodies.length);
    for (const body of bodies) {
      const count = wordCount(body);
      expect(count).toBeGreaterThanOrEqual(700);
      expect(count).toBeLessThanOrEqual(900);
    }
  });

  it("fails if any two passages or transcripts are more than 60% similar", () => {
    const items: { id: string; grams: Set<string> }[] = [];
    for (const file of readdirSync(join(root, "listening")).filter((name) => name.endsWith(".json"))) {
      const set = JSON.parse(readFileSync(join(root, "listening", file), "utf8")) as ListeningSet;
      items.push({ id: set.id, grams: shingles(listeningText(set)) });
    }
    for (const file of readdirSync(join(root, "reading")).filter((name) => name.endsWith(".json"))) {
      const set = JSON.parse(readFileSync(join(root, "reading", file), "utf8")) as ReadingSet;
      items.push({ id: set.id, grams: shingles(readingText(set)) });
    }
    const offenders: string[] = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const score = jaccard(items[i].grams, items[j].grams);
        if (score > 0.6) offenders.push(`${items[i].id} ~ ${items[j].id} (${score.toFixed(3)})`);
      }
    }
    expect(offenders).toEqual([]);
  }, 120000);

  it("fails if any two Writing prompts are more than 60% similar", () => {
    const items = readdirSync(join(root, "writing"))
      .filter((file) => file.endsWith(".json"))
      .map((file) => {
        const item = JSON.parse(readFileSync(join(root, "writing", file), "utf8")) as WritingPrompt;
        const question = item.prompt
          .split("Give reasons for your answer")[0]
          .split("Begin your letter as follows:")[0]
          .trim();
        return { id: item.id, grams: shingles(question) };
      });
    const offenders: string[] = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const score = jaccard(items[i].grams, items[j].grams);
        if (score > 0.6) offenders.push(`${items[i].id} ~ ${items[j].id} (${score.toFixed(3)})`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps listening transcripts at realistic lengths", () => {
    const ranges: Record<number, [number, number]> = {
      1: [500, 700],
      2: [600, 800],
      3: [700, 900],
      4: [800, 1000],
    };
    for (const file of readdirSync(join(root, "listening")).filter((name) => name.endsWith(".json"))) {
      const set = JSON.parse(readFileSync(join(root, "listening", file), "utf8")) as ListeningSet;
      const count = wordCount(listeningText(set));
      const [min, max] = ranges[set.part];
      expect(count, set.id).toBeGreaterThanOrEqual(min);
      expect(count, set.id).toBeLessThanOrEqual(max);
    }
  });

  it("does not print target room names on Part 2 maps", () => {
    for (const file of readdirSync(join(root, "listening")).filter((name) => name.startsWith("L2-"))) {
      const set = JSON.parse(readFileSync(join(root, "listening", file), "utf8")) as ListeningSet;
      expect(set.map).toBeTruthy();
      const hidden = set.map!.features.filter((feature) => !feature.landmark);
      expect(hidden.length).toBeGreaterThan(0);
      for (const question of set.questions.filter((item) => item.type === "map-labelling")) {
        const feature = set.map!.features.find((item) => item.id === question.answer);
        expect(feature?.landmark).not.toBe(true);
      }
    }
  });
});
