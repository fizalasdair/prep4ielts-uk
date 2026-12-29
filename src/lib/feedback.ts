import type { Question, QuestionType } from "./types";

const TYPE_ADVICE: Record<string, { improve: string; avoid: string; tip: string }> = {
  "form-completion": {
    improve: "Copy the detail that survives any correction, then check spelling letter by letter.",
    avoid: "Do not keep the first name, number or time if the speaker immediately repairs it.",
    tip: "Forms often test spelled surnames, phone numbers and a changed detail.",
  },
  "note-completion": {
    improve: "Read the note heading first so you know which detail belongs in the gap.",
    avoid: "Do not write a nearby noun that belongs to a different line of the notes.",
    tip: "The recording usually paraphrases the note rather than repeating it.",
  },
  "table-completion": {
    improve: "Follow the row and column labels before you write the missing cell.",
    avoid: "Do not put a figure from the wrong row into the gap.",
    tip: "Tables often contrast an earlier figure with the final one.",
  },
  "flowchart-completion": {
    improve: "Track the order of steps and write the word that names that stage.",
    avoid: "Do not jump ahead to a later stage in the process.",
    tip: "Flow-charts follow sequence words such as first, then and finally.",
  },
  "sentence-completion": {
    improve: "Make the answer fit the grammar of the sentence and the word limit.",
    avoid: "Do not copy a whole clause if the gap needs a short phrase.",
    tip: "The sentence is usually a paraphrase of one line in the text or recording.",
  },
  "summary-completion": {
    improve: "Read the whole summary, then find the matching section of the passage.",
    avoid: "Do not lift a word that appears in the passage but does not fit the summary grammar.",
    tip: "Summary gaps follow the order of the passage in General Training Section 3.",
  },
  "mcq-single": {
    improve: "Eliminate options that the speaker or writer mentions and then rejects.",
    avoid: "Do not choose an option just because you heard one matching word.",
    tip: "The correct option is usually a paraphrase, not a repeated phrase.",
  },
  "mcq-multiple": {
    improve: "Choose exactly the number of letters asked for, and check both ideas.",
    avoid: "Do not stop after the first matching option.",
    tip: "Multiple-choice pairs are marked as a set, so one missing letter loses the mark.",
  },
  matching: {
    improve: "Match the idea, not a single repeated word.",
    avoid: "Do not reuse a letter unless the instructions allow it.",
    tip: "Distractors often share a keyword with the wrong option.",
  },
  "matching-headings": {
    improve: "Choose the heading that covers the whole paragraph, not one example.",
    avoid: "Do not match a heading because it repeats a noun from the first sentence.",
    tip: "A heading is about purpose: cause, contrast, example or recommendation.",
  },
  "matching-information": {
    improve: "Scan for the specific fact, then name the paragraph or text that contains it.",
    avoid: "Do not choose a paragraph that only mentions the same topic in general.",
    tip: "The information may be paraphrased, so scan for meaning.",
  },
  "matching-features": {
    improve: "Link each statement to the person or category that the text actually assigns it to.",
    avoid: "Do not assume two similar people share the same view.",
    tip: "Writers often give one person a view and then qualify it.",
  },
  "map-labelling": {
    improve: "Follow the directions from a named landmark and mark the letter you reach.",
    avoid: "Do not guess from the shape of a room if the transcript gives a direction.",
    tip: "The map shows letters only. The transcript tells you where each place is.",
  },
  "plan-labelling": {
    improve: "Start from the entrance or another given landmark and follow each turn.",
    avoid: "Do not label a room because it looks central on the plan.",
    tip: "Listen for left, right, opposite and beyond.",
  },
  "short-answer": {
    improve: "Answer the question word: who, where, when or how many.",
    avoid: "Do not write a full sentence if a short phrase is enough.",
    tip: "Stay inside the word limit and copy numbers carefully.",
  },
  "true-false-not-given": {
    improve: "Decide whether the text agrees, contradicts, or simply does not say.",
    avoid: "Do not choose False only because the detail is missing.",
    tip: "False needs a contradiction. Not Given means the text is silent.",
  },
  "yes-no-not-given": {
    improve: "Match the statement to the writer's view, not to your own opinion.",
    avoid: "Do not choose No when the writer never addresses the claim.",
    tip: "Yes agrees with the writer. Not Given means the writer does not say.",
  },
};

export function adviceFor(type: QuestionType) {
  return TYPE_ADVICE[type] ?? TYPE_ADVICE["short-answer"];
}

export function specificWhyWrong(question: Question, given: string): string {
  const answer = question.answer;
  const evidence = question.explanation.evidence;
  const trap = question.explanation.trap;
  const yours = given.trim() || "(blank)";
  const optionHit = question.options?.find((opt) => {
    const letter = opt.trim().charAt(0).toUpperCase();
    return letter === given.trim().toUpperCase() || opt.toLowerCase() === given.trim().toLowerCase();
  });
  const distractorNote = optionHit
    ? ` You chose "${optionHit}", which the evidence does not support.`
    : "";
  return `You wrote "${yours}". The correct answer is "${answer}". The evidence is: "${evidence}". This looks like a ${trap.replace(/-/g, " ")} error.${distractorNote} ${question.explanation.whyWrong}`;
}
