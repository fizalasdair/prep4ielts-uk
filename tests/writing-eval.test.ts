import { describe, expect, it } from "vitest";
import { evaluateWriting } from "../src/lib/writing-eval";

describe("writing evaluation", () => {
  it("caps task achievement when the letter is under length", () => {
    const result = evaluateWriting({
      text: "Dear Ms Taylor,\n\nI missed two sessions because of work. Please send the materials. I will catch up this weekend.\n\nKind regards,\nSam",
      task: 1,
      minWords: 150,
      bullets: ["Explain why you missed the sessions", "Ask for the materials you missed", "Suggest how you will catch up"],
      formality: "semi-formal",
      dictionary: new Set(["missed", "sessions", "because", "work", "please", "send", "materials", "will", "catch", "this", "weekend", "kind", "regards"]),
    });
    expect(result.meetsWordCount).toBe(false);
    expect(result.criteria[0].band).toBeLessThanOrEqual(5.5);
  });

  it("does not treat sincerely as the linker since", () => {
    const result = evaluateWriting({
      text: "Dear Ms Khan,\n\nI am writing to ask for help.\n\nYours sincerely,\nAlex",
      task: 1,
      minWords: 150,
      formality: "formal",
      dictionary: new Set(["writing", "ask", "help", "yours", "sincerely"]),
    });
    expect(result.linkingUsed).not.toContain("since");
  });
});
