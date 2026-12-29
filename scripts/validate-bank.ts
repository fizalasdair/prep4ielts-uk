import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Catalog, ListeningSet, Question, ReadingSet, WritingPrompt } from "../src/lib/types";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

function checkQuestion(q: Question, ctx: string) {
  assert(q.id && q.prompt && q.answer, `${ctx}: question missing id/prompt/answer`);
  assert(q.explanation?.evidence, `${ctx} ${q.id}: missing evidence`);
  assert(q.explanation?.whyWrong, `${ctx} ${q.id}: missing whyWrong`);
  assert(q.explanation?.improve, `${ctx} ${q.id}: missing improve`);
  assert(q.explanation?.avoid, `${ctx} ${q.id}: missing avoid`);
  assert(q.explanation?.tip, `${ctx} ${q.id}: missing tip`);
}

const root = join(process.cwd(), "public", "data");
const catalog = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8")) as Catalog;

assert(catalog.counts.totalScenarios >= 500, `Need >= 500 scenarios, got ${catalog.counts.totalScenarios}`);

const listeningFiles = readdirSync(join(root, "listening")).filter((f) => f.endsWith(".json"));
const readingFiles = readdirSync(join(root, "reading")).filter((f) => f.endsWith(".json"));
const writingFiles = readdirSync(join(root, "writing")).filter((f) => f.endsWith(".json"));

assert(listeningFiles.length === catalog.counts.listening, "Listening file count mismatch");
assert(readingFiles.length === catalog.counts.reading, "Reading file count mismatch");
assert(writingFiles.length === catalog.counts.writing, "Writing file count mismatch");

for (const f of listeningFiles) {
  const s = JSON.parse(readFileSync(join(root, "listening", f), "utf8")) as ListeningSet;
  assert(s.transcript.length > 0, `${s.id} missing transcript`);
  const transcriptWords = s.transcript.map((turn) => turn.text).join(" ").split(/\s+/).length;
  const ranges: Record<number, [number, number]> = { 1: [500, 700], 2: [600, 800], 3: [700, 900], 4: [800, 1000] };
  const [minWords, maxWords] = ranges[s.part];
  assert(transcriptWords >= minWords && transcriptWords <= maxWords, `${s.id} transcript length ${transcriptWords}`);
  assert(s.questions.length >= 10, `${s.id} needs 10 questions`);
  s.questions.forEach((q) => checkQuestion(q, s.id));
}
for (const f of readingFiles) {
  const s = JSON.parse(readFileSync(join(root, "reading", f), "utf8")) as ReadingSet;
  assert(s.texts.length > 0, `${s.id} missing texts`);
  assert(s.questions.length >= 13, `${s.id} needs questions`);
  s.questions.forEach((q) => checkQuestion(q, s.id));
}
for (const f of writingFiles) {
  const s = JSON.parse(readFileSync(join(root, "writing", f), "utf8")) as WritingPrompt;
  assert(s.prompt && s.modelAnswer && s.plan.length, `${s.id} incomplete writing prompt`);
}

console.log("Bank valid:", catalog.counts);
