export interface PlanDay {
  date: string;
  dayNumber: number;
  title: string;
  tasks: { id: string; label: string; href: string }[];
}

const START = "2026-12-29";
const EXAM = "2027-02-06";

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  const ms = new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime();
  return Math.round(ms / 86400000);
}

const ROTATION: { title: string; tasks: { label: string; href: string }[] }[] = [
  {
    title: "Listening foundations",
    tasks: [
      { label: "Listening Part 1 form completion drill", href: "/practice/listening?part=1" },
      { label: "Review yesterday's mistakes", href: "/review" },
      { label: "Read Listening trap advice", href: "/advice#listening" },
    ],
  },
  {
    title: "GT Reading Section 1",
    tasks: [
      { label: "Reading Section 1 timed set", href: "/practice/reading?section=1" },
      { label: "True / False / Not Given drill", href: "/drills?type=true-false-not-given" },
      { label: "Note three paraphrases from the passage", href: "/advice#reading" },
    ],
  },
  {
    title: "Writing Task 1 letters",
    tasks: [
      { label: "Write one GT Task 1 letter (20 minutes)", href: "/practice/writing?task=1" },
      { label: "Compare with the model answer", href: "/practice/writing?task=1" },
      { label: "Learn five letter phrases", href: "/advice#writing" },
    ],
  },
  {
    title: "Listening Parts 2 and 3",
    tasks: [
      { label: "Listening Part 2 map / monologue", href: "/practice/listening?part=2" },
      { label: "Listening Part 3 discussion", href: "/practice/listening?part=3" },
      { label: "Mistake review queue", href: "/review" },
    ],
  },
  {
    title: "Workplace reading",
    tasks: [
      { label: "Reading Section 2 workplace texts", href: "/practice/reading?section=2" },
      { label: "Matching headings drill", href: "/drills?type=matching-headings" },
      { label: "Timed 20-minute reading burst", href: "/practice/reading?section=2" },
    ],
  },
  {
    title: "Writing Task 2",
    tasks: [
      { label: "Plan and write a Task 2 essay (40 minutes)", href: "/practice/writing?task=2" },
      { label: "Self-assess against the four criteria", href: "/practice/writing?task=2" },
      { label: "Rewrite the weakest paragraph", href: "/advice#writing" },
    ],
  },
  {
    title: "Full skills mix",
    tasks: [
      { label: "Listening Part 4 lecture", href: "/practice/listening?part=4" },
      { label: "Reading Section 3 long passage", href: "/practice/reading?section=3" },
      { label: "Export progress backup", href: "/settings" },
    ],
  },
];

export function buildStudyPlan(): PlanDay[] {
  const total = daysBetween(START, EXAM);
  const days: PlanDay[] = [];
  for (let i = 0; i <= total; i++) {
    const date = addDays(START, i);
    const rot = ROTATION[i % ROTATION.length];
    const isExam = date === EXAM;
    const isMockDay = !isExam && (i + 1) % 7 === 0;
    days.push({
      date,
      dayNumber: i + 1,
      title: isExam ? "Test day — IELTS GT UKVI" : isMockDay ? "Full mock day" : rot.title,
      tasks: isExam
        ? [
            { id: `${date}-rest`, label: "Light review only: traps, timings, ID checklist", href: "/advice#testday" },
            { id: `${date}-arrive`, label: "Arrive early with passport and confirmation", href: "/advice#testday" },
          ]
        : isMockDay
          ? [
              { id: `${date}-ml`, label: "Full timed Listening mock", href: "/mocks?skill=listening" },
              { id: `${date}-mr`, label: "Full timed Reading mock (60 minutes)", href: "/mocks?skill=reading" },
              { id: `${date}-mw`, label: "Full timed Writing mock (60 minutes)", href: "/mocks?skill=writing" },
            ]
          : rot.tasks.map((t, idx) => ({ id: `${date}-${idx}`, ...t })),
    });
  }
  return days;
}

export const PLAN_START = START;
export const PLAN_EXAM = EXAM;
