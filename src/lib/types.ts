export type TestMode = "computer" | "paper";
export type PracticeMode = "exam" | "practice";
export type Skill = "listening" | "reading" | "writing";

export type ListeningPart = 1 | 2 | 3 | 4;
export type ReadingSection = 1 | 2 | 3;
export type WritingTask = 1 | 2;

export type QuestionType =
  | "form-completion"
  | "note-completion"
  | "table-completion"
  | "flowchart-completion"
  | "sentence-completion"
  | "summary-completion"
  | "mcq-single"
  | "mcq-multiple"
  | "matching"
  | "matching-headings"
  | "matching-information"
  | "matching-features"
  | "map-labelling"
  | "plan-labelling"
  | "short-answer"
  | "true-false-not-given"
  | "yes-no-not-given";

export type TrapType =
  | "distractor"
  | "word-limit"
  | "spelling"
  | "plural"
  | "paraphrase"
  | "ng-vs-false"
  | "correction"
  | "number-change"
  | "capitalisation"
  | "wrong-option"
  | "incomplete"
  | "none";

export interface Explanation {
  evidence: string;
  trap: TrapType;
  whyWrong: string;
  improve: string;
  avoid: string;
  tip: string;
}

export interface Question {
  id: string;
  number: number;
  type: QuestionType;
  prompt: string;
  options?: string[];
  /** Canonical answer. For mcq-multiple, a sorted comma-separated list such as "A,C". */
  answer: string;
  alternatives?: string[];
  wordLimit?: number;
  explanation: Explanation;
}

export interface TranscriptTurn {
  speaker: string;
  text: string;
}

export interface MapLabel {
  id: string;
  x: number;
  y: number;
  text: string;
}

export interface MapFeature {
  id: string;
  kind: "rect" | "circle" | "path";
  x: number;
  y: number;
  w?: number;
  h?: number;
  r?: number;
  d?: string;
  label?: string;
  landmark?: boolean;
}

export interface SvgMap {
  title: string;
  width: number;
  height: number;
  features: MapFeature[];
  labels: MapLabel[];
}

export interface ListeningSet {
  id: string;
  skill: "listening";
  part: ListeningPart;
  title: string;
  scenario: string;
  speakers: { name: string; gender: "male" | "female" }[];
  transcript: TranscriptTurn[];
  questions: Question[];
  map?: SvgMap;
  instructions: string;
  audio?: string;
  audioDurationSeconds?: number;
}

export interface ReadingText {
  id: string;
  title: string;
  kind: string;
  body: string;
}

export interface ReadingSet {
  id: string;
  skill: "reading";
  section: ReadingSection;
  title: string;
  scenario: string;
  texts: ReadingText[];
  questions: Question[];
  instructions: string;
}

export type LetterFormality = "formal" | "semi-formal" | "informal";
export type EssayType =
  | "opinion"
  | "discussion"
  | "advantages-disadvantages"
  | "problem-solution"
  | "two-part";

export interface WritingPrompt {
  id: string;
  skill: "writing";
  task: WritingTask;
  title: string;
  scenario: string;
  prompt: string;
  bullets?: string[];
  formality?: LetterFormality;
  essayType?: EssayType;
  plan: string[];
  usefulPhrases: string[];
  modelAnswer: string;
  minWords: number;
}

export interface MockTest {
  id: string;
  title: string;
  listeningIds: string[];
  readingIds: string[];
  writingIds: string[];
}

export interface CatalogEntry {
  id: string;
  skill: Skill;
  title: string;
  scenario: string;
  part?: number;
  section?: number;
  task?: number;
  questionCount: number;
  questionTypes: QuestionType[];
  path: string;
}

export interface Catalog {
  generatedAt: string;
  counts: {
    listening: number;
    reading: number;
    writing: number;
    mocks: number;
    totalScenarios: number;
    listeningQuestions: number;
    readingQuestions: number;
  };
  listening: CatalogEntry[];
  reading: CatalogEntry[];
  writing: CatalogEntry[];
  mocks: MockTest[];
}

export interface MarkedQuestion {
  question: Question;
  given: string;
  correct: boolean;
  normalisedGiven: string;
  normalisedAnswer: string;
  reason?: string;
}

export interface AttemptRecord {
  id: string;
  createdAt: string;
  skill: Skill | "mock-listening" | "mock-reading" | "mock-writing" | "mock-full";
  mode: TestMode;
  practiceMode: PracticeMode;
  scenarioIds: string[];
  title: string;
  rawScore: number;
  maxScore: number;
  band: number | null;
  answers: Record<string, string>;
  writingText?: Record<string, string>;
  durationSeconds: number;
  questionTypes: QuestionType[];
}

export interface MistakeItem {
  id: string;
  questionId: string;
  scenarioId: string;
  skill: Skill;
  questionType: QuestionType;
  prompt: string;
  given: string;
  answer: string;
  evidence: string;
  trap: TrapType;
  dueAt: string;
  intervalDays: number;
  ease: number;
  reviews: number;
}

export interface ProgressState {
  version: 1;
  mode: TestMode | null;
  startedAt: string | null;
  attempts: AttemptRecord[];
  usedScenarioIds: string[];
  mistakes: MistakeItem[];
  planChecks: Record<string, boolean>;
  streak: { current: number; best: number; lastStudyDate: string | null };
  settings: {
    fontSize: "small" | "medium" | "large";
    contrast: "standard" | "high" | "yellow";
    handwriting: boolean;
    apiKey: string;
    apiProvider: "openai" | "custom";
    customEndpoint: string;
  };
  autosave: Record<string, ExamAutosave>;
}

export interface ExamAutosave {
  examKey: string;
  answers: Record<string, string>;
  flags: string[];
  notes: Record<string, string>;
  highlights: string[];
  writingText: Record<string, string>;
  remainingSeconds: number;
  phase: string;
  updatedAt: string;
}
