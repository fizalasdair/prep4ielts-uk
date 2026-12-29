import catalogJson from "@/data/catalog.json";
import type {
  Catalog,
  ListeningSet,
  ReadingSet,
  WritingPrompt,
} from "./types";

export const catalog = catalogJson as Catalog;

export async function loadListening(id: string): Promise<ListeningSet> {
  const res = await fetch(`/data/listening/${id}.json`);
  if (!res.ok) throw new Error(`Missing listening set ${id}`);
  return res.json() as Promise<ListeningSet>;
}

export async function loadReading(id: string): Promise<ReadingSet> {
  const res = await fetch(`/data/reading/${id}.json`);
  if (!res.ok) throw new Error(`Missing reading set ${id}`);
  return res.json() as Promise<ReadingSet>;
}

export async function loadWriting(id: string): Promise<WritingPrompt> {
  const res = await fetch(`/data/writing/${id}.json`);
  if (!res.ok) throw new Error(`Missing writing prompt ${id}`);
  return res.json() as Promise<WritingPrompt>;
}

export async function loadDictionary(): Promise<Set<string>> {
  const res = await fetch("/data/dictionary.json");
  const words = (await res.json()) as string[];
  return new Set(words);
}
