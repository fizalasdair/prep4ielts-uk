export interface CriterionEstimate {
  name: string;
  band: number;
  notes: string[];
}

export interface WritingCheck {
  wordCount: number;
  minWords: number;
  meetsWordCount: boolean;
  paragraphCount: number;
  bulletsCovered: boolean[];
  salutationOk: boolean | null;
  signOffOk: boolean | null;
  linkingVariety: number;
  linkingUsed: string[];
  avgSentenceLength: number;
  sentenceLengthVariety: number;
  repetition: { word: string; count: number }[];
  spellingIssues: string[];
  commonErrors: string[];
  criteria: CriterionEstimate[];
  estimatedBand: number;
  disclaimer: string;
}

const LINKING = [
  "however",
  "therefore",
  "furthermore",
  "moreover",
  "in addition",
  "on the other hand",
  "for example",
  "for instance",
  "as a result",
  "consequently",
  "nevertheless",
  "although",
  "whereas",
  "in contrast",
  "firstly",
  "secondly",
  "finally",
  "in conclusion",
  "to sum up",
  "overall",
  "because",
  "since",
  "while",
  "despite",
  "in spite of",
];

const COMMON_ERROR_PATTERNS: { re: RegExp; message: string }[] = [
  { re: /\bi\b/g, message: "Use capital I for the first-person pronoun." },
  { re: /\b(dont|doesnt|cant|wont|isnt|arent|wasnt|werent)\b/gi, message: "Missing apostrophes in contractions (do not → don't)." },
  { re: /\b(informations|advices|furnitures|equipments|knowledges)\b/gi, message: "Uncountable nouns should not take a plural -s." },
  { re: /\b(peoples)\b/gi, message: "Use people, not peoples, unless you mean nations." },
  { re: /\bmore better\b/gi, message: "Avoid double comparatives such as more better." },
  { re: /\bdiscuss about\b/gi, message: "Discuss does not take about." },
  { re: /\bin my opinion I think\b/gi, message: "Do not stack opinion markers." },
  { re: /\ba lot of peoples\b/gi, message: "Use a lot of people." },
];

const FORMAL_OPEN = /^(dear (sir or madam|sir|madam|mr|mrs|ms|miss|dr)\b)/i;
const SEMI_OPEN = /^(dear [A-Z][a-z]+)/;
const INFORMAL_OPEN = /^(hi|hello|dear)\b/i;
const FORMAL_CLOSE = /(yours faithfully|yours sincerely)/i;
const SEMI_CLOSE = /(best regards|kind regards|yours sincerely|best wishes)/i;
const INFORMAL_CLOSE = /(best wishes|love|take care|cheers|see you|thanks)/i;

export function countWords(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z'\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

export function evaluateWriting(opts: {
  text: string;
  task: 1 | 2;
  minWords: number;
  bullets?: string[];
  formality?: "formal" | "semi-formal" | "informal";
  dictionary: Set<string>;
}): WritingCheck {
  const text = opts.text ?? "";
  const wordCount = countWords(text);
  const paras = paragraphs(text);
  const sents = sentences(text);
  const lengths = sents.map((s) => countWords(s));
  const avgSentenceLength =
    lengths.length === 0 ? 0 : lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const mean = avgSentenceLength;
  const variance =
    lengths.length === 0
      ? 0
      : lengths.reduce((a, b) => a + (b - mean) ** 2, 0) / lengths.length;
  const sentenceLengthVariety = Math.sqrt(variance);

  const lower = text.toLowerCase();
  const linkingUsed = LINKING.filter((p) => {
    const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(text);
  });
  const words = tokens(text);
  const capitalised = new Set(
    (text.match(/\b[A-Z][a-z]+\b/g) ?? []).map((w) => w.toLowerCase()),
  );
  const freq = new Map<string, number>();
  for (const w of words) {
    if (["the", "and", "that", "this", "with", "from", "have", "been", "were", "they", "their", "which"].includes(w)) {
      continue;
    }
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const repetition = [...freq.entries()]
    .filter(([, c]) => c >= 6)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  const spellingIssues: string[] = [];
  const seen = new Set<string>();
  for (const w of words) {
    const clean = w.replace(/'s$/, "").replace(/'/g, "");
    if (clean.length < 4) continue;
    if (opts.dictionary.has(clean) || opts.dictionary.has(w)) continue;
    if (capitalised.has(clean)) continue;
    if (/^\d/.test(clean)) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    spellingIssues.push(clean);
    if (spellingIssues.length >= 20) break;
  }

  const commonErrors: string[] = [];
  for (const p of COMMON_ERROR_PATTERNS) {
    if (p.re.test(text)) commonErrors.push(p.message);
    p.re.lastIndex = 0;
  }

  const bulletsCovered = (opts.bullets ?? []).map((b) => {
    const keys = b
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 4)
      .slice(0, 4);
    if (keys.length === 0) return text.length > 40;
    return keys.some((k) => lower.includes(k));
  });

  let salutationOk: boolean | null = null;
  let signOffOk: boolean | null = null;
  if (opts.task === 1) {
    const first = text.trim().split("\n")[0] ?? "";
    const last = text.trim().split("\n").slice(-3).join(" ");
    if (opts.formality === "formal") {
      salutationOk = FORMAL_OPEN.test(first) || /^dear /i.test(first);
      signOffOk = FORMAL_CLOSE.test(last) || FORMAL_CLOSE.test(text);
    } else if (opts.formality === "semi-formal") {
      salutationOk = SEMI_OPEN.test(first) || /^dear /i.test(first);
      signOffOk = SEMI_CLOSE.test(text);
    } else {
      salutationOk = INFORMAL_OPEN.test(first);
      signOffOk = INFORMAL_CLOSE.test(text);
    }
  }

  const meetsWordCount = wordCount >= opts.minWords;
  const bulletRatio =
    bulletsCovered.length === 0
      ? 1
      : bulletsCovered.filter(Boolean).length / bulletsCovered.length;

  const taRaw =
    (meetsWordCount ? 6.5 : 4.5) +
    (opts.task === 1 ? bulletRatio * 1.2 : wordCount >= 270 ? 0.8 : 0.3) +
    (paras.length >= (opts.task === 1 ? 3 : 4) ? 0.4 : 0) +
    (opts.task === 1 && salutationOk && signOffOk ? 0.3 : 0);
  const ta = clampBand(meetsWordCount ? taRaw : Math.min(taRaw, 5.5));
  const cc = clampBand(
    5.5 +
      (paras.length >= 3 ? 0.6 : 0) +
      Math.min(1.2, linkingUsed.length * 0.15) +
      (sentenceLengthVariety > 4 ? 0.4 : 0),
  );
  const lr = clampBand(
    5.5 +
      (repetition.length === 0 ? 0.7 : 0.2) +
      (spellingIssues.length <= 3 ? 0.6 : spellingIssues.length <= 8 ? 0.3 : 0) +
      (uniqueRatio(words) > 0.45 ? 0.4 : 0),
  );
  const gra = clampBand(
    5.5 +
      (commonErrors.length === 0 ? 0.8 : 0.2) +
      (avgSentenceLength >= 12 && avgSentenceLength <= 24 ? 0.5 : 0.1) +
      (sentenceLengthVariety > 3 ? 0.4 : 0),
  );

  const criteria: CriterionEstimate[] = [
    {
      name: opts.task === 1 ? "Task Achievement" : "Task Response",
      band: ta,
      notes: [
        meetsWordCount
          ? `Word count ${wordCount} meets the ${opts.minWords}-word minimum.`
          : `Word count ${wordCount} is below the ${opts.minWords}-word minimum, which will cap this criterion.`,
        opts.task === 1
          ? `Bullet coverage: ${bulletsCovered.filter(Boolean).length}/${bulletsCovered.length || 0}.`
          : "Check that every part of the question is answered with a clear position.",
      ],
    },
    {
      name: "Coherence & Cohesion",
      band: cc,
      notes: [
        `${paras.length} paragraph${paras.length === 1 ? "" : "s"} detected.`,
        `Linking devices used: ${linkingUsed.length ? linkingUsed.join(", ") : "none detected"}.`,
      ],
    },
    {
      name: "Lexical Resource",
      band: lr,
      notes: [
        repetition.length
          ? `Repeated words: ${repetition.map((r) => `${r.word} (${r.count})`).join(", ")}.`
          : "No heavy repetition of content words detected.",
        spellingIssues.length
          ? `Possible spelling issues: ${spellingIssues.slice(0, 8).join(", ")}.`
          : "No obvious spelling issues against the built-in dictionary.",
      ],
    },
    {
      name: "Grammatical Range & Accuracy",
      band: gra,
      notes: [
        `Average sentence length: ${avgSentenceLength.toFixed(1)} words; variety index ${sentenceLengthVariety.toFixed(1)}.`,
        commonErrors.length ? commonErrors.join(" ") : "No common error patterns flagged.",
      ],
    },
  ];

  const rawOverall = Math.round((criteria.reduce((a, c) => a + c.band, 0) / 4) * 2) / 2;
  const estimatedBand = meetsWordCount ? rawOverall : Math.min(rawOverall, 5.5);

  return {
    wordCount,
    minWords: opts.minWords,
    meetsWordCount,
    paragraphCount: paras.length,
    bulletsCovered,
    salutationOk,
    signOffOk,
    linkingVariety: linkingUsed.length,
    linkingUsed,
    avgSentenceLength,
    sentenceLengthVariety,
    repetition,
    spellingIssues,
    commonErrors,
    criteria,
    estimatedBand,
    disclaimer:
      "These bands are automated estimates for practice only. They are not official IELTS scores.",
  };
}

function uniqueRatio(words: string[]): number {
  if (words.length === 0) return 0;
  return new Set(words).size / words.length;
}

function clampBand(n: number): number {
  const rounded = Math.round(n * 2) / 2;
  return Math.max(4, Math.min(8.5, rounded));
}

export const SELF_ASSESSMENT = [
  "I answered every bullet / every part of the question.",
  "I wrote at least 150 words (Task 1) or 250 words (Task 2).",
  "I used a clear opening, body paragraphs and a closing.",
  "The tone matches the reader (formal, semi-formal or informal).",
  "I used a range of linking words without overusing however or firstly.",
  "I checked spelling, articles and subject-verb agreement.",
  "I left time to reread and correct slips.",
];
