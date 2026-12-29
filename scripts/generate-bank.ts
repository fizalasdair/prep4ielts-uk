/**
 * Deterministic original IELTS GT content bank.
 * All scenarios are generated for this site and are not copied from published papers.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type {
  Catalog,
  CatalogEntry,
  ListeningSet,
  MockTest,
  Question,
  QuestionType,
  ReadingSet,
  SvgMap,
  TrapType,
  WritingPrompt,
} from "../src/lib/types";

const ROOT = join(process.cwd(), "public", "data");

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function pick<T>(r: () => number, arr: T[]): T {
  return arr[Math.floor(r() * arr.length) % arr.length];
}

function pickN<T>(r: () => number, arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length) {
    const i = Math.floor(r() * copy.length);
    out.push(copy.splice(i, 1)[0]);
  }
  return out;
}

const FIRST_F = ["Amelia", "Priya", "Hannah", "Sofia", "Grace", "Aisha", "Chloe", "Mei", "Fatima", "Lucy", "Nia", "Erin"];
const FIRST_M = ["Oliver", "Jamal", "Noah", "Callum", "Hassan", "Leo", "Daniel", "Ryan", "Ibrahim", "Mateo", "Ben", "Kofi"];
const SURNAMES = ["Patel", "Okafor", "Hughes", "Khan", "Nowak", "Campbell", "Silva", "Ahmed", "Brennan", "Walsh", "Mensah", "Clarke", "Begum", "Fraser"];
const TOWNS = ["Leeds", "Bristol", "Cardiff", "Glasgow", "Sheffield", "Nottingham", "Leicester", "Coventry", "Brighton", "Newcastle", "Plymouth", "York", "Swansea", "Aberdeen"];
const STREETS = ["King Street", "Mill Lane", "Harbour Road", "Station Approach", "Victoria Avenue", "Church Path", "Oak Crescent", "Market Square"];
const CARE_HOMES = ["Willow Lodge", "Harbour View Care Home", "Meadowbank House", "St Bride's Residence", "Northgate Manor", "Riverside Court"];
const COURSES = ["Moving and Handling", "Safeguarding Adults", "Infection Prevention", "Dementia Awareness", "Medication Awareness", "Fire Safety Refresher"];
const ROOMS = ["Reception", "Quiet Lounge", "Training Room", "Garden Room", "Nurses' Station", "Dining Hall", "Staff Room", "Physio Suite", "Chapel", "Laundry"];

function person(r: () => number, gender?: "male" | "female") {
  const g = gender ?? (r() > 0.5 ? "female" : "male");
  const first = g === "female" ? pick(r, FIRST_F) : pick(r, FIRST_M);
  const last = pick(r, SURNAMES);
  return { first, last, full: `${first} ${last}`, gender: g };
}

function spell(name: string): string {
  return name.toUpperCase().split("").join("-");
}

function phone(r: () => number): string {
  const a = 7000 + Math.floor(r() * 999);
  const b = 100000 + Math.floor(r() * 899999);
  return `07${String(a).slice(0, 3)} ${String(b).slice(0, 6)}`;
}

function q(
  id: string,
  number: number,
  type: QuestionType,
  prompt: string,
  answer: string,
  evidence: string,
  trap: TrapType,
  extra?: Partial<Question>,
): Question {
  return {
    id,
    number,
    type,
    prompt,
    answer,
    ...extra,
    explanation: {
      evidence,
      trap,
      whyWrong:
        extra?.explanation?.whyWrong ??
        `The recording or text supports "${answer}". A different answer usually means a distractor, a missed paraphrase, or a spelling slip.`,
      improve:
        extra?.explanation?.improve ??
        "Underline the key words in the question, then listen or read for a paraphrase rather than an exact copy.",
      avoid:
        extra?.explanation?.avoid ??
        "Do not write the first detail you hear if the speaker later corrects it.",
      tip:
        extra?.explanation?.tip ??
        "Check word limits, plurals and spelling before you move on.",
    },
  };
}

function makeMap(r: () => number, title: string): SvgMap {
  const chosen = pickN(r, ROOMS, 8);
  const features = chosen.map((label, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return {
      id: String.fromCharCode(65 + i),
      kind: "rect" as const,
      x: 20 + col * 90,
      y: 30 + row * 80,
      w: 80,
      h: 60,
      label,
    };
  });
  return {
    title,
    width: 400,
    height: 220,
    features,
    labels: features.map((f) => ({
      id: f.id,
      x: f.x + 8,
      y: f.y + 34,
      text: f.id,
    })),
  };
}

function listeningPart1(i: number): ListeningSet {
  const r = rng(1000 + i);
  const caller = person(r);
  const clerk = person(r);
  const town = pick(r, TOWNS);
  const streetNo = 10 + Math.floor(r() * 80);
  const street = pick(r, STREETS);
  const wrongNo = streetNo + 2;
  const course = pick(r, COURSES);
  const day = pick(r, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  const timeWrong = "10.30";
  const timeRight = pick(r, ["9.15", "11.00", "13.45", "14.30", "16.00"]);
  const feeWrong = 45 + Math.floor(r() * 20);
  const fee = feeWrong + 10;
  const ref = `GT${2000 + i}`;
  const firstPhone = phone(r);
  const correctedPhone = phone(r);
  const id = `L1-${String(i).padStart(3, "0")}`;
  const transcript = [
    { speaker: clerk.full, text: `Good morning, ${town} Community Learning desk, ${clerk.first} speaking.` },
    { speaker: caller.full, text: `Hello, I'd like to book a place on the ${course} course, please.` },
    { speaker: clerk.full, text: `Of course. Can I take your full name?` },
    { speaker: caller.full, text: `Yes, it's ${caller.full}. That's ${spell(caller.last)}.` },
    { speaker: clerk.full, text: `Thank you. And your address?` },
    { speaker: caller.full, text: `I thought it was ${wrongNo} ${street}, but I've just checked — it's ${streetNo} ${street}, ${town}.` },
    { speaker: clerk.full, text: `Right, ${streetNo} ${street}. Contact number?` },
    { speaker: caller.full, text: `${firstPhone}. Sorry, let me read that again: ${correctedPhone}.` },
    { speaker: clerk.full, text: `The next session was going to be ${timeWrong}, but the tutor has moved it to ${timeRight} on ${day}.` },
    { speaker: caller.full, text: `That's fine. How much is the fee?` },
    { speaker: clerk.full, text: `It was advertised at £${feeWrong}, but the concession rate for care staff is £${fee}.` },
    { speaker: caller.full, text: `I'll pay by debit card. Do I need a reference?` },
    { speaker: clerk.full, text: `Yes, your booking reference is ${ref}. Please arrive fifteen minutes early and bring photo ID.` },
  ];
  const phoneAns = correctedPhone;
  const questions: Question[] = [
    q(`${id}-1`, 1, "form-completion", "Family name", caller.last, `That's ${spell(caller.last)}.`, "spelling", {
      wordLimit: 1,
      alternatives: [caller.last.toLowerCase()],
      explanation: {
        evidence: `That's ${spell(caller.last)}.`,
        trap: "spelling",
        whyWrong: "The surname is spelled letter by letter. A near-spelling is marked wrong.",
        improve: "Write letters as they are spelled, then check double letters.",
        avoid: "Do not guess the spelling from the pronunciation alone.",
        tip: "In Part 1, names are often spelled out. Copy them carefully.",
      },
    }),
    q(`${id}-2`, 2, "form-completion", "House number", String(streetNo), `it's ${streetNo} ${street}`, "correction", {
      wordLimit: 1,
      explanation: {
        evidence: `I thought it was ${wrongNo} ${street}, but I've just checked — it's ${streetNo} ${street}`,
        trap: "correction",
        whyWrong: `The speaker first said ${wrongNo}, then corrected it to ${streetNo}.`,
        improve: "Wait for the correction marker: actually, sorry, I've just checked.",
        avoid: "Do not keep the first number you hear.",
        tip: "Self-corrections are a classic Part 1 trap.",
      },
    }),
    q(`${id}-3`, 3, "form-completion", "Street name", street, street, "spelling", { wordLimit: 3 }),
    q(`${id}-4`, 4, "form-completion", "Town", town, town, "spelling", { wordLimit: 1 }),
    q(`${id}-5`, 5, "form-completion", "Telephone", phoneAns, phoneAns, "number-change", {
      wordLimit: 2,
      alternatives: [phoneAns.replace(/\s/g, "")],
    }),
    q(`${id}-6`, 6, "form-completion", "Course name", course, course, "paraphrase", { wordLimit: 3 }),
    q(`${id}-7`, 7, "form-completion", "Day of session", day, day, "distractor", { wordLimit: 1 }),
    q(`${id}-8`, 8, "form-completion", "Start time", timeRight, `moved it to ${timeRight}`, "correction", {
      wordLimit: 1,
      alternatives: [timeRight.replace(".", ":")],
    }),
    q(`${id}-9`, 9, "form-completion", "Fee in pounds (numbers only)", String(fee), `concession rate for care staff is £${fee}`, "number-change", {
      wordLimit: 1,
      alternatives: [`£${fee}`],
    }),
    q(`${id}-10`, 10, "form-completion", "Booking reference", ref, ref, "spelling", { wordLimit: 1 }),
  ];
  return {
    id,
    skill: "listening",
    part: 1,
    title: `Course booking in ${town}`,
    scenario: `${caller.full} books a ${course} place at a community learning desk in ${town}.`,
    speakers: [
      { name: clerk.full, gender: clerk.gender },
      { name: caller.full, gender: caller.gender },
    ],
    transcript,
    questions,
    instructions: "Complete the form. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.",
  };
}

function listeningPart2(i: number): ListeningSet {
  const r = rng(2000 + i);
  const guide = person(r, "female");
  const home = pick(r, CARE_HOMES);
  const town = pick(r, TOWNS);
  const map = makeMap(r, `${home} ground floor`);
  const rooms = map.features;
  const id = `L2-${String(i).padStart(3, "0")}`;
  const visitDay = pick(r, ["Saturday", "Sunday", "Wednesday"]);
  const parking = pick(r, ["the rear courtyard", "Mill Lane", "the visitor bays"]);
  const transcript = [
    { speaker: guide.full, text: `Welcome to ${home} in ${town}. I'm ${guide.full}, the deputy manager.` },
    { speaker: guide.full, text: `Before we walk round, a few practical points. Visiting is welcome on ${visitDay} afternoons, not weekday mornings, because mornings are for personal care.` },
    { speaker: guide.full, text: `Please park in ${parking}. The front drive is kept clear for ambulances.` },
    { speaker: guide.full, text: `If you look at the plan, ${rooms[0].label} is marked ${rooms[0].id}, just inside the main door.` },
    { speaker: guide.full, text: `${rooms[1].label} is ${rooms[1].id}. Families sometimes wait there.` },
    { speaker: guide.full, text: `We used to hold training in the dining hall, but ${rooms[2].label} is now ${rooms[2].id}.` },
    { speaker: guide.full, text: `${rooms[3].label} is ${rooms[3].id}, and it opens onto the garden.` },
    { speaker: guide.full, text: `The ${rooms[4].label} is ${rooms[4].id}. That is where the senior carer sits.` },
    { speaker: guide.full, text: `Meals are served in the ${rooms[5].label}, labelled ${rooms[5].id}.` },
    { speaker: guide.full, text: `Staff take breaks in the ${rooms[6].label}, ${rooms[6].id}, not in residents' lounges.` },
    { speaker: guide.full, text: `Finally, the ${rooms[7].label} is ${rooms[7].id}. Please keep corridors quiet after eight in the evening.` },
  ];
  const questions: Question[] = [
    q(`${id}-1`, 1, "mcq-single", "When are visitors especially welcome?", "B", transcript[1].text, "distractor", {
      options: ["A Weekday mornings", `B ${visitDay} afternoons`, "C After eight in the evening"],
      answer: "B",
    }),
    q(`${id}-2`, 2, "mcq-single", "Where should visitors park?", "A", transcript[2].text, "distractor", {
      options: [`A ${parking}`, "B The front drive", "C On the main road only"],
    }),
    q(`${id}-3`, 3, "short-answer", "Who is leading the tour?", guide.full, guide.full, "spelling", {
      wordLimit: 3,
      alternatives: [guide.first],
    }),
    q(`${id}-4`, 4, "map-labelling", `Where is ${rooms[0].label}?`, rooms[0].id, transcript[3].text, "wrong-option"),
    q(`${id}-5`, 5, "map-labelling", `Where is ${rooms[1].label}?`, rooms[1].id, transcript[4].text, "wrong-option"),
    q(`${id}-6`, 6, "map-labelling", `Where is ${rooms[2].label}?`, rooms[2].id, transcript[5].text, "correction"),
    q(`${id}-7`, 7, "map-labelling", `Where is ${rooms[3].label}?`, rooms[3].id, transcript[6].text, "wrong-option"),
    q(`${id}-8`, 8, "map-labelling", `Where is ${rooms[4].label}?`, rooms[4].id, transcript[7].text, "wrong-option"),
    q(`${id}-9`, 9, "map-labelling", `Where is ${rooms[5].label}?`, rooms[5].id, transcript[8].text, "wrong-option"),
    q(`${id}-10`, 10, "note-completion", "Corridors should be kept quiet after", "eight", transcript[10].text, "paraphrase", {
      wordLimit: 2,
      alternatives: ["8", "8 pm", "eight pm", "8.00"],
    }),
  ];
  return {
    id,
    skill: "listening",
    part: 2,
    title: `Tour of ${home}`,
    scenario: `A deputy manager gives a visitor orientation and describes the ground-floor plan of ${home}.`,
    speakers: [{ name: guide.full, gender: "female" }],
    transcript,
    questions,
    map,
    instructions: "Questions 1–3: choose the correct letter or write a short answer. Questions 4–9: label the plan. Question 10: complete the note.",
  };
}

function listeningPart3(i: number): ListeningSet {
  const r = rng(3000 + i);
  const tutor = person(r);
  const a = person(r, "female");
  const b = person(r, "male");
  const topic = pick(r, [
    "a placement handover checklist",
    "a falls-prevention audit",
    "a resident activity survey",
    "a night-shift communication project",
    "a hydration monitoring trial",
  ]);
  const id = `L3-${String(i).padStart(3, "0")}`;
  const deadlineWrong = "Friday";
  const deadline = pick(r, ["Monday", "Tuesday", "Wednesday"]);
  const method = pick(r, ["short interviews", "observation notes", "a staff questionnaire"]);
  const transcript = [
    { speaker: tutor.full, text: `Thanks for coming. You're both working on ${topic}.` },
    { speaker: a.full, text: `We thought we would finish on ${deadlineWrong}, but the placement coordinator asked for ${deadline} instead.` },
    { speaker: b.full, text: `That's tight. Should we still use ${method}?` },
    { speaker: tutor.full, text: `Yes. ${method} will give you usable evidence. A long online survey would take too much time.` },
    { speaker: a.full, text: `I was worried the sample would be too small.` },
    { speaker: tutor.full, text: `A small sample is acceptable if you explain the limits. Do not invent extra responses.` },
    { speaker: b.full, text: `Who should we interview first?` },
    { speaker: tutor.full, text: `Start with the senior carer on duty, then two residents who have given consent.` },
    { speaker: a.full, text: `Can we record the interviews?` },
    { speaker: tutor.full, text: `Only with written consent. Notes are safer if anyone is unsure.` },
    { speaker: b.full, text: `We'll draft the findings in a shared document and send you the outline tonight.` },
    { speaker: tutor.full, text: `Good. Keep the language plain. Managers will read this, not academics.` },
  ];
  const questions: Question[] = [
    q(`${id}-1`, 1, "mcq-single", "What is the students' project about?", "A", topic, "paraphrase", {
      options: [`A ${topic}`, "B A hospital building design", "C A holiday rota only"],
    }),
    q(`${id}-2`, 2, "sentence-completion", "The revised deadline is", deadline, transcript[1].text, "correction", { wordLimit: 1 }),
    q(`${id}-3`, 3, "mcq-single", "Which method does the tutor support?", "A", transcript[3].text, "distractor", {
      options: [`A ${method}`, "B A long online survey", "C Hidden recording"],
    }),
    q(`${id}-4`, 4, "mcq-single", "What does the tutor say about a small sample?", "B", transcript[5].text, "paraphrase", {
      options: ["A It is never acceptable", "B It is acceptable if limits are explained", "C Extra responses may be invented"],
    }),
    q(`${id}-5`, 5, "matching", "Who should be interviewed first?", "A", transcript[7].text, "wrong-option", {
      options: ["A The senior carer on duty", "B The cook", "C A visiting relative"],
    }),
    q(`${id}-6`, 6, "matching", "How many consenting residents should they speak to?", "B", "two residents who have given consent", "distractor", {
      options: ["A One", "B Two", "C Five"],
      answer: "B",
    }),
    q(`${id}-7`, 7, "mcq-multiple", "Which TWO conditions apply to recording?", "A,C", transcript[9].text, "incomplete", {
      options: ["A Written consent is required", "B Recording is always preferred", "C Notes are safer if anyone is unsure"],
      answer: "A,C",
    }),
    q(`${id}-8`, 8, "short-answer", "When will they send the outline?", "tonight", "send you the outline tonight", "paraphrase", { wordLimit: 1 }),
    q(`${id}-9`, 9, "sentence-completion", "The report language should be", "plain", "Keep the language plain", "paraphrase", { wordLimit: 1 }),
    q(`${id}-10`, 10, "mcq-single", "Who is the intended reader?", "C", "Managers will read this, not academics", "paraphrase", {
      options: ["A Academics", "B Residents' families only", "C Managers"],
    }),
  ];
  return {
    id,
    skill: "listening",
    part: 3,
    title: `Tutorial on ${topic}`,
    scenario: `Two trainees discuss ${topic} with their tutor.`,
    speakers: [
      { name: tutor.full, gender: tutor.gender },
      { name: a.full, gender: "female" },
      { name: b.full, gender: "male" },
    ],
    transcript,
    questions,
    instructions: "Answer the questions. For multiple choice, choose the correct letter or letters.",
  };
}

function listeningPart4(i: number): ListeningSet {
  const r = rng(4000 + i);
  const lecturer = person(r);
  const topic = pick(r, [
    "sleep and night-shift recovery",
    "hydration in older adults",
    "the history of community nursing",
    "urban green space and wellbeing",
    "how memory works in dementia care",
    "food waste in hospital kitchens",
  ]);
  const id = `L4-${String(i).padStart(3, "0")}`;
  const year = 1970 + Math.floor(r() * 40);
  const pctWrong = 20 + Math.floor(r() * 15);
  const pct = pctWrong + 12;
  const transcript = [
    { speaker: lecturer.full, text: `Today's lecture is about ${topic}. I'll outline the background, the evidence, and the practical implications.` },
    { speaker: lecturer.full, text: `Interest in this area grew after a ${year} review, although some textbooks still quote an earlier unpublished note.` },
    { speaker: lecturer.full, text: `A common myth is that the effect is tiny. In the largest UK sample, the measured change was ${pct} per cent, not ${pctWrong} per cent as a pilot first suggested.` },
    { speaker: lecturer.full, text: `Researchers collected data in three waves: baseline, six weeks, and six months.` },
    { speaker: lecturer.full, text: `The first wave used paper diaries. The later waves used a simple digital form, which reduced missing entries.` },
    { speaker: lecturer.full, text: `One limitation is that participants who felt better were more likely to stay in the study.` },
    { speaker: lecturer.full, text: `Even so, the pattern was consistent across Leeds, Bristol and Glasgow sites.` },
    { speaker: lecturer.full, text: `For practitioners, the lecture recommends small, repeatable routines rather than one-off campaigns.` },
    { speaker: lecturer.full, text: `Training should include a demonstration, a supervised practice, and a short reflection.` },
    { speaker: lecturer.full, text: `In the final section I'll take questions, but please hold them until the summary slide.` },
  ];
  const questions: Question[] = [
    q(`${id}-1`, 1, "note-completion", "Lecture topic", topic, topic, "paraphrase", { wordLimit: 6 }),
    q(`${id}-2`, 2, "note-completion", "Year of the influential review", String(year), `${year} review`, "distractor", { wordLimit: 1 }),
    q(`${id}-3`, 3, "note-completion", "Measured change in the largest UK sample (per cent)", String(pct), `${pct} per cent, not ${pctWrong}`, "number-change", {
      wordLimit: 1,
      alternatives: [`${pct}%`],
    }),
    q(`${id}-4`, 4, "table-completion", "Number of data waves", "three", "three waves", "paraphrase", {
      wordLimit: 1,
      alternatives: ["3"],
    }),
    q(`${id}-5`, 5, "flowchart-completion", "First wave recording method", "paper diaries", "paper diaries", "paraphrase", { wordLimit: 2 }),
    q(`${id}-6`, 6, "flowchart-completion", "Later waves used a", "digital form", "digital form", "paraphrase", { wordLimit: 2 }),
    q(`${id}-7`, 7, "sentence-completion", "A limitation is that people who felt better were more likely to", "stay", "stay in the study", "paraphrase", {
      wordLimit: 3,
      alternatives: ["stay in the study"],
    }),
    q(`${id}-8`, 8, "mcq-single", "What does the lecturer recommend to practitioners?", "B", transcript[7].text, "paraphrase", {
      options: ["A One-off campaigns", "B Small, repeatable routines", "C Stopping all training"],
    }),
    q(`${id}-9`, 9, "mcq-multiple", "Which TWO elements should training include?", "A,C", transcript[8].text, "incomplete", {
      options: ["A A demonstration", "B An overnight exam", "C A short reflection"],
      answer: "A,C",
      alternatives: ["A,C", "C,A"],
    }),
    q(`${id}-10`, 10, "short-answer", "When should questions be asked?", "after the summary", "hold them until the summary slide", "paraphrase", {
      wordLimit: 4,
      alternatives: ["until the summary slide", "after summary", "summary slide"],
    }),
  ];
  return {
    id,
    skill: "listening",
    part: 4,
    title: `Lecture: ${topic}`,
    scenario: `${lecturer.full} delivers an academic-style lecture on ${topic}.`,
    speakers: [{ name: lecturer.full, gender: lecturer.gender }],
    transcript,
    questions,
    instructions: "Complete the notes. Write NO MORE THAN TWO WORDS AND/OR A NUMBER unless a question says otherwise.",
  };
}

function readingSection1(i: number): ReadingSet {
  const r = rng(5000 + i);
  const town = pick(r, TOWNS);
  const home = pick(r, CARE_HOMES);
  const course = pick(r, COURSES);
  const day = pick(r, ["Monday", "Thursday", "Saturday"]);
  const price = 6 + Math.floor(r() * 8);
  const id = `R1-${String(i).padStart(3, "0")}`;
  const notice = `${home} — VISITOR NOTICE\nFrom next ${day}, visiting hours are 14:00 to 19:30. Morning visits are by arrangement only, because personal care takes place before lunch. Children under 12 must stay with an adult. The garden café closes at 17:00. Please sign the visitor book at reception.`;
  const advert = `${town} Evening Class: ${course}\nSix weekly sessions. Fee £${price} per session for staff working in care. Others pay £${price + 8}. Enrol at the library desk or online. The first session includes a workbook. Late enrolment is possible only if places remain.`;
  const timetable = `${town} Community Shuttle\n${day} service: 08:10 town hall, 08:25 library, 08:40 ${home}, 08:55 station.\nThe shuttle does not run on bank holidays. Bicycles are not carried. A concession fare is available with a valid staff pass.`;
  const questions: Question[] = [
    q(`${id}-1`, 1, "true-false-not-given", "Morning visits to the home can be arranged.", "TRUE", "Morning visits are by arrangement only", "paraphrase"),
    q(`${id}-2`, 2, "true-false-not-given", "The garden café stays open until 19:30.", "FALSE", "The garden café closes at 17:00", "distractor"),
    q(`${id}-3`, 3, "true-false-not-given", "Visitors must pay a café fee.", "NOT GIVEN", "The notice does not mention a café fee.", "ng-vs-false", {
      explanation: {
        evidence: "The notice does not mention a café fee.",
        trap: "ng-vs-false",
        whyWrong: "Nothing in the text confirms or contradicts a café fee, so the answer is Not Given, not False.",
        improve: "Ask: does the text say the opposite, or is the information simply absent?",
        avoid: "Do not mark False just because a detail is missing.",
        tip: "False needs a contradiction. Not Given means silence.",
      },
    }),
    q(`${id}-4`, 4, "true-false-not-given", "Children under 12 may visit unaccompanied.", "FALSE", "Children under 12 must stay with an adult", "paraphrase"),
    q(`${id}-5`, 5, "short-answer", "Where must visitors sign in?", "reception", "sign the visitor book at reception", "paraphrase", { wordLimit: 1 }),
    q(`${id}-6`, 6, "sentence-completion", "Care staff pay £", String(price), `Fee £${price} per session for staff working in care`, "distractor", {
      wordLimit: 1,
      alternatives: [`${price}`],
    }),
    q(`${id}-7`, 7, "mcq-single", "How can people enrol?", "C", "Enrol at the library desk or online", "incomplete", {
      options: ["A Library desk only", "B Online only", "C Library desk or online"],
    }),
    q(`${id}-8`, 8, "true-false-not-given", "A workbook is included in the first session.", "TRUE", "The first session includes a workbook", "paraphrase"),
    q(`${id}-9`, 9, "short-answer", "At what time does the shuttle reach the care home?", "08:40", `08:40 ${home}`, "distractor", {
      wordLimit: 1,
      alternatives: ["8:40", "8.40"],
    }),
    q(`${id}-10`, 10, "true-false-not-given", "The shuttle runs on bank holidays.", "FALSE", "The shuttle does not run on bank holidays", "paraphrase"),
    q(`${id}-11`, 11, "true-false-not-given", "Bicycles can be carried if folded.", "FALSE", "Bicycles are not carried", "paraphrase"),
    q(`${id}-12`, 12, "matching-information", "Which text mentions a staff pass? A notice B advert C timetable", "C", "valid staff pass", "paraphrase"),
    q(`${id}-13`, 13, "matching-information", "Which text mentions visiting hours? A notice B advert C timetable", "A", "visiting hours are 14:00 to 19:30", "paraphrase"),
    q(`${id}-14`, 14, "sentence-completion", "Late enrolment is possible only if", "places remain", "only if places remain", "paraphrase", { wordLimit: 2 }),
  ];
  return {
    id,
    skill: "reading",
    section: 1,
    title: `Everyday texts ${i}: ${home}, ${town}`,
    scenario: `A visitor notice for ${home}, a ${course} advert and a shuttle timetable in ${town}.`,
    texts: [
      { id: `${id}-A`, title: "Visitor notice", kind: "notice", body: notice },
      { id: `${id}-B`, title: "Course advert", kind: "advert", body: advert },
      { id: `${id}-C`, title: "Shuttle timetable", kind: "timetable", body: timetable },
    ],
    questions,
    instructions: "Read the texts and answer questions 1–14.",
  };
}

function readingSection2(i: number): ReadingSet {
  const r = rng(6000 + i);
  const home = pick(r, CARE_HOMES);
  const course = pick(r, COURSES);
  const hours = pick(r, ["36", "37.5", "40"]);
  const noticeWeeks = pick(r, ["four", "six", "eight"]);
  const id = `R2-${String(i).padStart(3, "0")}`;
  const handbook = `${home} STAFF HANDBOOK (extract)\n\nA. Hours and breaks\nFull-time staff work ${hours} hours a week. A paid break of 20 minutes is given on shifts longer than six hours. Unpaid meal breaks are additional.\n\nB. Reporting absence\nIf you are unwell, telephone the nurse in charge at least two hours before the shift. Text messages are not accepted for first-day absence.\n\nC. Training\nAll new staff complete ${course} within the first month. Refresher training is booked through the deputy manager, not through colleagues.\n\nD. Uniform and valuables\nUniform is provided. The home does not accept responsibility for lost phones or jewellery.\n\nE. Raising concerns\nConcerns about safety should be raised with the registered manager. If the concern involves the manager, staff should contact the regional office.`;
  const contract = `${home} — KEY POINTS FOR NEW CARE ASSISTANTS\nThe probation period lasts twelve weeks. Notice during probation is one week; after probation it is ${noticeWeeks} weeks. Overtime is voluntary and paid at the standard rate unless a bank-holiday agreement applies. Annual leave must be requested in writing at least three weeks ahead.`;
  const questions: Question[] = [
    q(`${id}-1`, 1, "matching-headings", "Paragraph A heading", "ii", "Hours and breaks", "paraphrase", {
      options: ["i Lost property", "ii Working time", "iii Holiday requests", "iv Complaints about food"],
      answer: "ii",
    }),
    q(`${id}-2`, 2, "matching-headings", "Paragraph B heading", "i", "Reporting absence", "paraphrase", {
      options: ["i Telling the home you are ill", "ii Buying uniform", "iii Garden visits", "iv Training dates"],
      answer: "i",
    }),
    q(`${id}-3`, 3, "matching-headings", "Paragraph C heading", "iii", "Training", "paraphrase", {
      options: ["i Parking", "ii Night pay", "iii Learning requirements", "iv Visitor café"],
      answer: "iii",
    }),
    q(`${id}-4`, 4, "matching-information", "Which paragraph says text messages are not accepted?", "B", "Text messages are not accepted", "paraphrase"),
    q(`${id}-5`, 5, "matching-information", "Which paragraph mentions jewellery?", "D", "lost phones or jewellery", "paraphrase"),
    q(`${id}-6`, 6, "matching-information", "Which paragraph explains who to contact if the manager is involved?", "E", "contact the regional office", "paraphrase"),
    q(`${id}-7`, 7, "sentence-completion", "Full-time weekly hours:", hours, `${hours} hours a week`, "distractor", {
      wordLimit: 1,
      alternatives: [hours],
    }),
    q(`${id}-8`, 8, "sentence-completion", "Absence must be reported at least", "two hours", "at least two hours before the shift", "paraphrase", {
      wordLimit: 2,
      alternatives: ["2 hours"],
    }),
    q(`${id}-9`, 9, "true-false-not-given", "Meal breaks are paid.", "FALSE", "Unpaid meal breaks are additional", "paraphrase"),
    q(`${id}-10`, 10, "true-false-not-given", "The home insures staff phones.", "FALSE", "does not accept responsibility for lost phones", "paraphrase"),
    q(`${id}-11`, 11, "true-false-not-given", "Staff receive a free travel pass.", "NOT GIVEN", "The texts do not mention a travel pass.", "ng-vs-false"),
    q(`${id}-12`, 12, "short-answer", "How long is probation?", "twelve weeks", "probation period lasts twelve weeks", "paraphrase", {
      wordLimit: 2,
      alternatives: ["12 weeks"],
    }),
    q(`${id}-13`, 13, "sentence-completion", "Notice after probation is", `${noticeWeeks} weeks`, `after probation it is ${noticeWeeks} weeks`, "distractor", {
      wordLimit: 2,
    }),
  ];
  return {
    id,
    skill: "reading",
    section: 2,
    title: `Workplace texts ${i}: ${home}`,
    scenario: `Staff handbook extracts and key contract points for ${home}, including ${course}.`,
    texts: [
      { id: `${id}-H`, title: "Staff handbook extract", kind: "handbook", body: handbook },
      { id: `${id}-C`, title: "Key contract points", kind: "contract", body: contract },
    ],
    questions,
    instructions: "Read the workplace texts and answer questions 1–13.",
  };
}

function readingSection3(i: number): ReadingSet {
  const r = rng(7000 + i);
  const topic = pick(r, [
    { title: "The quiet value of local libraries", focus: "libraries" },
    { title: "Why night workers need daylight", focus: "night work" },
    { title: "How maps change the way we remember places", focus: "maps" },
    { title: "The return of repair cafés", focus: "repair cafés" },
    { title: "Walking buses and the school journey", focus: "walking buses" },
    { title: "What allotments still teach cities", focus: "allotments" },
  ]);
  const id = `R3-${String(i).padStart(3, "0")}`;
  const year = 1998 + Math.floor(r() * 20);
  const body = `${topic.title}

A
For much of the twentieth century, ${topic.focus} were treated as ordinary background to daily life. They rarely appeared in economic reports, yet they shaped how neighbours met, how information moved, and how people spent unpaid time. A ${year} local study in northern England found that regular users described the same benefit in different words: the place made ordinary weeks feel manageable.

B
The first change came when funding rules began to favour projects that could show a number. Volunteer hours were counted, but conversation was not. Some services survived by rewriting their purpose in the language of targets. Others closed, and the loss was noticed only later, when a nearby street had nowhere informal to go.

C
Researchers who returned to the same neighbourhoods a decade later were careful not to romanticise the past. Buildings had been cold, opening hours had been short, and not everyone had felt welcome. What people missed was not a golden age. They missed a reliable, low-cost setting in which a question could be asked without an appointment.

D
A second line of research looked at memory. People who used ${topic.focus} regularly could sketch the surrounding streets more accurately than people who only passed through by car. The finding does not prove that the service caused better memory. It does suggest that repeated, unhurried visits help people build a mental map of a district.

E
Policy writers now face a practical choice. They can fund ${topic.focus} only when a short-term saving is guaranteed, or they can treat them as part of the social infrastructure that keeps a town usable. The second approach is harder to defend in a spreadsheet. It is easier to defend when a newcomer asks where to begin.

F
The most successful recent projects have been modest. They kept a familiar room, trained a small group of volunteers, and published opening times that people could trust. Grand redesigns attracted headlines and then struggled to staff the extra hours. Reliability, more than novelty, turned occasional visitors into regulars.

G
None of this means every old model should be frozen. Digital catalogues, evening access and shared buildings can help. The evidence does warn against measuring success only by the number of transactions. A town that can still offer an unhurried public room is not inefficient. It is easier to live in.`;
  const questions: Question[] = [
    q(`${id}-1`, 1, "matching-headings", "Paragraph A", "iii", "ordinary background to daily life", "paraphrase", {
      options: [
        "i A warning about digital catalogues",
        "ii Why cars improve memory",
        "iii An overlooked part of everyday life",
        "iv How to write a funding bid",
        "v The failure of all volunteer projects",
        "vi What later studies refused to romanticise",
        "vii Modest projects that lasted",
        "viii Measuring more than transactions",
      ],
      answer: "iii",
    }),
    q(`${id}-2`, 2, "matching-headings", "Paragraph B", "iv", "language of targets", "paraphrase", {
      options: [
        "i A warning about digital catalogues",
        "ii Why cars improve memory",
        "iii An overlooked part of everyday life",
        "iv When numbers replaced conversation",
        "v The failure of all volunteer projects",
        "vi What later studies refused to romanticise",
        "vii Modest projects that lasted",
        "viii Measuring more than transactions",
      ],
      answer: "iv",
    }),
    q(`${id}-3`, 3, "matching-headings", "Paragraph C", "vi", "careful not to romanticise", "paraphrase", {
      options: [
        "i A warning about digital catalogues",
        "ii Why cars improve memory",
        "iii An overlooked part of everyday life",
        "iv When numbers replaced conversation",
        "v The failure of all volunteer projects",
        "vi What later studies refused to romanticise",
        "vii Modest projects that lasted",
        "viii Measuring more than transactions",
      ],
      answer: "vi",
    }),
    q(`${id}-4`, 4, "matching-headings", "Paragraph D", "ii", "sketch the surrounding streets", "paraphrase", {
      options: [
        "i A warning about digital catalogues",
        "ii A link with remembering local streets",
        "iii An overlooked part of everyday life",
        "iv When numbers replaced conversation",
        "v The failure of all volunteer projects",
        "vi What later studies refused to romanticise",
        "vii Modest projects that lasted",
        "viii Measuring more than transactions",
      ],
      answer: "ii",
    }),
    q(`${id}-5`, 5, "matching-headings", "Paragraph F", "vii", "most successful recent projects have been modest", "paraphrase", {
      options: [
        "i A warning about digital catalogues",
        "ii A link with remembering local streets",
        "iii An overlooked part of everyday life",
        "iv When numbers replaced conversation",
        "v The failure of all volunteer projects",
        "vi What later studies refused to romanticise",
        "vii Modest projects that lasted",
        "viii Measuring more than transactions",
      ],
      answer: "vii",
    }),
    q(`${id}-6`, 6, "yes-no-not-given", "The writer believes conversation was easy to count in funding reports.", "NO", "conversation was not", "paraphrase"),
    q(`${id}-7`, 7, "yes-no-not-given", "The writer claims every old building was comfortable.", "NO", "Buildings had been cold", "paraphrase"),
    q(`${id}-8`, 8, "yes-no-not-given", "The memory finding proves that the service caused better memory.", "NO", "does not prove that the service caused better memory", "paraphrase"),
    q(`${id}-9`, 9, "yes-no-not-given", "The writer thinks digital catalogues can be useful.", "YES", "Digital catalogues, evening access and shared buildings can help", "paraphrase"),
    q(`${id}-10`, 10, "mcq-single", "What do people say they missed?", "B", "a reliable, low-cost setting", "paraphrase", {
      options: ["A A golden age with no problems", "B A reliable place to ask a question without an appointment", "C Longer car journeys"],
    }),
    q(`${id}-11`, 11, "summary-completion", "Successful projects published opening times that people could", "trust", "opening times that people could trust", "paraphrase", {
      wordLimit: 1,
    }),
    q(`${id}-12`, 12, "summary-completion", "Grand redesigns later struggled to", "staff the extra hours", "struggled to staff the extra hours", "paraphrase", {
      wordLimit: 4,
      alternatives: ["staff extra hours"],
    }),
    q(`${id}-13`, 13, "short-answer", "In which year was the northern England study mentioned?", String(year), `${year} local study`, "distractor", {
      wordLimit: 1,
    }),
  ];
  return {
    id,
    skill: "reading",
    section: 3,
    title: topic.title,
    scenario: `A long general-interest passage on ${topic.focus}.`,
    texts: [{ id: `${id}-P`, title: topic.title, kind: "passage", body }],
    questions,
    instructions: "Read the passage and answer questions 1–13.",
  };
}

function writingTask1(i: number): WritingPrompt {
  const r = rng(8000 + i);
  const formality = pick(r, ["formal", "semi-formal", "informal"] as const);
  const town = pick(r, TOWNS);
  const home = pick(r, CARE_HOMES);
  const id = `W1-${String(i).padStart(3, "0")}`;
  const situations = [
    {
      title: "Letter about a damaged delivery",
      prompt: `You recently ordered a piece of equipment for home use from a company in ${town}. When it arrived, it was damaged. Write a letter to the company.`,
      bullets: ["Describe the item and when it arrived", "Explain the damage", "Say what you would like the company to do"],
    },
    {
      title: "Letter to a course tutor",
      prompt: `You missed two sessions of a training course because of work. Write a letter to your tutor.`,
      bullets: ["Explain why you missed the sessions", "Ask for the materials you missed", "Suggest how you will catch up"],
    },
    {
      title: "Letter about noisy building work",
      prompt: `Building work next to your home in ${town} starts very early. Write a letter to the site manager.`,
      bullets: ["Describe the problem", "Explain how it affects you", "Propose a reasonable change"],
    },
    {
      title: "Letter inviting a friend",
      prompt: `You have moved to a new flat. Write a letter to a friend.`,
      bullets: ["Give your new address", "Describe the flat", "Invite your friend to visit"],
    },
    {
      title: "Letter to a care-home manager",
      prompt: `A relative has recently moved into ${home}. Write a letter to the manager.`,
      bullets: ["Introduce yourself and your relative", "Ask about visiting arrangements", "Offer relevant background information"],
    },
  ];
  const s = situations[i % situations.length];
  const open =
    formality === "formal" ? "Dear Sir or Madam," : formality === "semi-formal" ? "Dear Ms Rahman," : "Hi Sam,";
  const close =
    formality === "formal" ? "Yours faithfully,\nAlex Morgan" : formality === "semi-formal" ? "Kind regards,\nAlex Morgan" : "Best wishes,\nAlex";
  const bodies = [
    `I am writing about an order I placed with your ${town} warehouse. The item was a folding walking frame, and it arrived last Thursday morning. I checked the box as soon as the courier left.

Unfortunately, one of the legs is bent and the brake cable is loose, so the frame is not safe to use. I have kept the packaging and taken photographs of the damage.

I would like you to collect the damaged frame and send a replacement this week. If a replacement is not available, please refund the full price to the card I used. I have already stopped using the item, and I can be available for a collection on weekday afternoons. Please confirm the next step by email. I can send the photographs today if that would help your team. Please let me know the collection date in writing so that I can be at home. I look forward to hearing from you.`,
    `I am writing to explain why I missed the last two sessions of the Moving and Handling course. My employer changed my rota at short notice, and I had to cover night shifts at the care home where I work.

Could you please send me the handouts and the practice questions from those sessions? I have already spoken to a colleague who attended, but I would like the official materials.

I will study the notes this weekend and complete the missed tasks before the next class. I am also happy to stay behind after the following session if you have time to check my understanding. I do not want to fall behind the rest of the group, and I will bring any questions to the next lesson. If the materials are online, a link would also be fine. Thank you for your help.`,
    `I am writing about the building work next to my home in ${town}. For the past ten days, drilling has started at 6.30 in the morning, including on Saturday.

The noise wakes my household and makes it difficult to sleep after a late shift. I have found it hard to rest before work, and the problem is affecting the whole street.

Would it be possible to start noisy work at 8.00 on weekdays and not at all on Sunday? A short written notice of the noisiest days would also help residents plan. I would be grateful if you could confirm what you can change. I am happy to speak by telephone if that is easier. Several neighbours have mentioned the same early start, so a clear reply would help more than one household. I hope we can settle this quickly. Thank you for your attention.`,
    `I have finally moved into my new flat, and I wanted to send you the address: 18 Oak Crescent, ${town}. It is a short walk from the station, so it should be easy for you to find.

The flat is on the second floor. There is a bright sitting room, a small kitchen and a spare sofa bed. The park is nearby, which is useful for a walk after lunch.

Would you like to visit next Saturday afternoon? I can meet you at the station at 14:00 if that helps. We could cook something simple and then walk into town. It would be lovely to see you and show you round. Let me know if another day is easier, and tell me if you have any food you cannot eat. I have missed our usual Saturday catch-up and would really like to see you soon.`,
    `I am writing to introduce myself. My name is Alex Morgan, and my aunt, Mrs Helen Morgan, moved into ${home} last Monday. She is settling in, but she is still finding the new routine tiring.

Could you please tell me the current visiting arrangements, including any booking rules and the best time to come? I would also like to know whether a short garden visit is possible this week.

It may help you to know that she prefers a quiet room and needs her glasses for reading. She also likes a short walk after lunch if a member of staff is free. I am happy to bring labelled clothing and a list of her usual routine. Please tell me if there is anything else the staff would find useful. I can visit on most afternoons after my own shift ends. Thank you for your help.`,
  ];
  const modelAnswer = `${open}

${bodies[i % bodies.length]}

${close}`;
  return {
    id,
    skill: "writing",
    task: 1,
    title: `${s.title} (${formality}, ${town})`,
    scenario: s.prompt,
    prompt: `${s.prompt}\n\nIn your letter:\n- ${s.bullets.join("\n- ")}\n\nWrite at least 150 words. You do NOT need to write any addresses. Begin your letter as appropriate.`,
    bullets: s.bullets,
    formality,
    plan: [
      "Choose the correct tone for the reader.",
      "Open with a clear reason for writing.",
      "Give one paragraph to each bullet.",
      "Close with a matching sign-off and your name.",
    ],
    usefulPhrases: [
      "I am writing to...",
      "I would be grateful if...",
      "Please let me know...",
      "Thank you for your help.",
      formality === "informal" ? "It would be lovely to see you." : "I look forward to your reply.",
    ],
    modelAnswer,
    minWords: 150,
  };
}

function writingTask2(i: number): WritingPrompt {
  const r = rng(9000 + i);
  const essayType = pick(r, [
    "opinion",
    "discussion",
    "advantages-disadvantages",
    "problem-solution",
    "two-part",
  ] as const);
  const topics = [
    "Some people think unpaid overtime should never be expected in care work.",
    "Many towns are closing evening bus routes.",
    "More adults are studying online rather than in a classroom.",
    "Some employers monitor staff with digital apps.",
    "Public libraries now offer more than books.",
    "Young people are encouraged to take a gap year before work or university.",
    "Fast food is cheaper than fresh food in many neighbourhoods.",
    "Some people believe community volunteering should be part of every job.",
  ];
  const topic = topics[i % topics.length];
  const id = `W2-${String(i).padStart(3, "0")}`;
  const questionLine =
    essayType === "opinion"
      ? `${topic} To what extent do you agree or disagree?`
      : essayType === "discussion"
        ? `${topic} Discuss both views and give your own opinion.`
        : essayType === "advantages-disadvantages"
          ? `${topic} What are the advantages and disadvantages of this development?`
          : essayType === "problem-solution"
            ? `${topic} What problems does this cause, and what solutions can you suggest?`
            : `${topic} Why is this happening, and what effects does it have on local people?`;
  const modelAnswer = `It is increasingly common to hear debate about this issue: ${topic.charAt(0).toLowerCase()}${topic.slice(1)} The effects are felt in ordinary working lives as well as in public policy, especially by people who already work irregular hours.

On the one hand, supporters argue that change can save money and offer flexibility. A service that is cheaper or easier to reach may help people who work long shifts. In that sense, a practical improvement can widen access rather than reduce it. For example, an evening class that moves online can help a care worker who finishes late and cannot travel across town.

On the other hand, the same change can create new pressure. If a route, a class or a workplace rule is redesigned only around cost, people with caring duties or irregular hours may lose a reliable option. The disadvantage is not always dramatic, but it accumulates over a month of early starts and late finishes. A cancelled evening bus, for instance, can turn a simple journey home into an expensive taxi ride.

A further point is fairness. A policy that looks efficient on paper may ignore people who cannot easily complain. Older residents, new staff and anyone without a car often feel the effect first. That is why consultation matters before a familiar service is reduced.

In my view, the best response is balanced. Organisations should keep a core service that people can trust, and then add flexible options where they genuinely help. Clear communication matters as much as the policy itself. Staff and residents need to know what has changed and why. A short trial, followed by an honest review, is usually safer than a sudden cut.

In conclusion, the issue is not whether change should happen, but whether it is planned around the people who rely on the service. A modest, well-explained adjustment is usually more useful than a sudden withdrawal.`;
  return {
    id,
    skill: "writing",
    task: 2,
    title: `Task 2 ${i}: ${essayType}`,
    scenario: questionLine,
    prompt: `${questionLine}\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.`,
    essayType,
    plan: [
      "Underline the task type and every part of the question.",
      "Spend four minutes planning two body paragraphs and a clear position.",
      "Write an introduction that paraphrases the question.",
      "Support each main idea with a reason and an example.",
      "Leave three minutes to check grammar and spelling.",
    ],
    usefulPhrases: [
      "It is often argued that...",
      "A clear advantage is that...",
      "This can lead to...",
      "A practical solution would be...",
      "In conclusion,...",
    ],
    modelAnswer,
    minWords: 250,
  };
}

function entryFromListening(s: ListeningSet): CatalogEntry {
  return {
    id: s.id,
    skill: "listening",
    title: s.title,
    scenario: s.scenario,
    part: s.part,
    questionCount: s.questions.length,
    questionTypes: [...new Set(s.questions.map((q) => q.type))],
    path: `/data/listening/${s.id}.json`,
  };
}
function entryFromReading(s: ReadingSet): CatalogEntry {
  return {
    id: s.id,
    skill: "reading",
    title: s.title,
    scenario: s.scenario,
    section: s.section,
    questionCount: s.questions.length,
    questionTypes: [...new Set(s.questions.map((q) => q.type))],
    path: `/data/reading/${s.id}.json`,
  };
}
function entryFromWriting(s: WritingPrompt): CatalogEntry {
  return {
    id: s.id,
    skill: "writing",
    title: s.title,
    scenario: s.scenario,
    task: s.task,
    questionCount: 1,
    questionTypes: [],
    path: `/data/writing/${s.id}.json`,
  };
}

function main() {
  mkdirSync(join(ROOT, "listening"), { recursive: true });
  mkdirSync(join(ROOT, "reading"), { recursive: true });
  mkdirSync(join(ROOT, "writing"), { recursive: true });

  const listening: ListeningSet[] = [];
  for (let i = 1; i <= 48; i++) listening.push(listeningPart1(i));
  for (let i = 1; i <= 48; i++) listening.push(listeningPart2(i));
  for (let i = 1; i <= 48; i++) listening.push(listeningPart3(i));
  for (let i = 1; i <= 48; i++) listening.push(listeningPart4(i));

  const reading: ReadingSet[] = [];
  for (let i = 1; i <= 60; i++) reading.push(readingSection1(i));
  for (let i = 1; i <= 60; i++) reading.push(readingSection2(i));
  for (let i = 1; i <= 60; i++) reading.push(readingSection3(i));

  const writing: WritingPrompt[] = [];
  for (let i = 1; i <= 80; i++) writing.push(writingTask1(i));
  for (let i = 1; i <= 80; i++) writing.push(writingTask2(i));

  for (const s of listening) writeFileSync(join(ROOT, "listening", `${s.id}.json`), JSON.stringify(s));
  for (const s of reading) writeFileSync(join(ROOT, "reading", `${s.id}.json`), JSON.stringify(s));
  for (const s of writing) writeFileSync(join(ROOT, "writing", `${s.id}.json`), JSON.stringify(s));

  const mocks: MockTest[] = [];
  for (let i = 0; i < 40; i++) {
    mocks.push({
      id: `MOCK-${String(i + 1).padStart(2, "0")}`,
      title: `Full mock ${i + 1}`,
      listeningIds: [
        `L1-${String((i % 48) + 1).padStart(3, "0")}`,
        `L2-${String(((i + 7) % 48) + 1).padStart(3, "0")}`,
        `L3-${String(((i + 13) % 48) + 1).padStart(3, "0")}`,
        `L4-${String(((i + 19) % 48) + 1).padStart(3, "0")}`,
      ],
      readingIds: [
        `R1-${String((i % 60) + 1).padStart(3, "0")}`,
        `R2-${String(((i + 11) % 60) + 1).padStart(3, "0")}`,
        `R3-${String(((i + 23) % 60) + 1).padStart(3, "0")}`,
      ],
      writingIds: [
        `W1-${String((i % 80) + 1).padStart(3, "0")}`,
        `W2-${String(((i + 17) % 80) + 1).padStart(3, "0")}`,
      ],
    });
  }

  const catalog: Catalog = {
    generatedAt: new Date().toISOString(),
    counts: {
      listening: listening.length,
      reading: reading.length,
      writing: writing.length,
      mocks: mocks.length,
      totalScenarios: listening.length + reading.length + writing.length,
      listeningQuestions: listening.reduce((a, s) => a + s.questions.length, 0),
      readingQuestions: reading.reduce((a, s) => a + s.questions.length, 0),
    },
    listening: listening.map(entryFromListening),
    reading: reading.map(entryFromReading),
    writing: writing.map(entryFromWriting),
    mocks,
  };
  writeFileSync(join(ROOT, "catalog.json"), JSON.stringify(catalog));
  writeFileSync(join(process.cwd(), "src", "data", "catalog.json"), JSON.stringify(catalog));

  const words = new Set<string>();
  const addText = (t: string) => {
    t.toLowerCase()
      .replace(/[^a-z'\s-]/g, " ")
      .split(/\s+/)
      .forEach((w) => {
        if (w.length > 1) words.add(w.replace(/'/g, ""));
      });
  };
  const COMMON = readFileSync(join(process.cwd(), "scripts", "wordlist.txt"), "utf8")
    .split(/\s+/)
    .filter(Boolean);
  COMMON.forEach((w) => words.add(w.toLowerCase()));
  listening.forEach((s) => {
    s.transcript.forEach((t) => addText(t.text));
    s.questions.forEach((q) => addText(`${q.prompt} ${q.answer}`));
  });
  reading.forEach((s) => s.texts.forEach((t) => addText(t.body)));
  writing.forEach((s) => addText(`${s.prompt} ${s.modelAnswer} ${s.usefulPhrases.join(" ")}`));
  writeFileSync(join(ROOT, "dictionary.json"), JSON.stringify([...words].sort()));

  console.log(JSON.stringify(catalog.counts, null, 2));
}

main();
