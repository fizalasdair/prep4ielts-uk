import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ListeningSet } from "../src/lib/types";

const listeningDir = join(process.cwd(), "public", "data", "listening");
const audioDir = join(process.cwd(), "public", "audio");

function listeningText(set: ListeningSet): string {
  return set.transcript.map((turn) => turn.text).join(" ");
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function loadSets(): ListeningSet[] {
  return readdirSync(listeningDir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(listeningDir, name), "utf8")) as ListeningSet);
}

describe("listening transcript quality", () => {
  const sets = loadSets();

  it("gives every listening set an MP3", () => {
    expect(sets).toHaveLength(192);
    for (const set of sets) {
      const audioPath = join(audioDir, `${set.id}.mp3`);
      expect(existsSync(audioPath), `${set.id} missing audio`).toBe(true);
    }
  });

  it("bans templated filler and map-letter giveaways", () => {
    for (const set of sets) {
      const text = listeningText(set);
      expect(text, set.id).not.toMatch(/belongs to the talk on/i);
      expect(text, set.id).not.toMatch(/unmarked space/i);
      expect(text, set.id).not.toMatch(/\bletter [A-I]\b/i);
    }
  });

  it("keeps any sentence of eight or more words in at most two sets", () => {
    const owners = new Map<string, Set<string>>();
    for (const set of sets) {
      for (const sentence of sentences(listeningText(set))) {
        if (sentence.split(/\s+/).length < 8) continue;
        const key = sentence.toLowerCase();
        const ids = owners.get(key) ?? new Set<string>();
        ids.add(set.id);
        owners.set(key, ids);
      }
    }
    const offenders = [...owners.entries()]
      .filter(([, ids]) => ids.size > 2)
      .map(([sentence, ids]) => `${[...ids].sort().join(", ")}: ${sentence}`);
    expect(offenders).toEqual([]);
  });
});
