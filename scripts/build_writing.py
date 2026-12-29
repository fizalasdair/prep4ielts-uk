#!/usr/bin/env python3
"""Write the official-style IELTS GT writing bank."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from writing_prompts import INSTRUCTION, TASK1, TASK2_QUESTIONS

DATA = ROOT / "public" / "data"


def essay_type(question: str) -> str:
    lower = question.lower()
    if "discuss both" in lower:
        return "discussion"
    if "advantages and disadvantages" in lower:
        return "advantages-disadvantages"
    if "what problems" in lower or "what causes" in lower or "what should" in lower:
        return "problem-solution"
    if lower.startswith("why"):
        return "two-part"
    return "opinion"


def close_for(formality: str) -> str:
    if formality == "formal":
        return "Yours faithfully,"
    if formality == "semi-formal":
        return "Kind regards,"
    return "Best wishes,"


def first_person(situation: str) -> str:
    text = situation.replace("Your ", "My ").replace(" your ", " my ")
    text = text.replace("You ", "I ").replace(" you ", " me ")
    return text


def task1_model(situation: str, bullets: list[str], salutation: str, formality: str, title: str) -> str:
    close = close_for(formality)
    mine = first_person(situation)
    return (
        f"{salutation}\n\n"
        f"I am writing about {title.lower()}, and I would like to set out the details clearly.\n\n"
        f"The reason for this letter is {title.lower()}. "
        f"I have kept the dates and the relevant details so that the matter can be checked. "
        f"I am not asking for anything unusual. I simply need the arrangement to be dealt with properly.\n\n"
        f"This has caused a practical difficulty for me. It has affected my time and, in some cases, my work. "
        f"I would be grateful if this point could be taken into account when you reply.\n\n"
        f"Please could you tell me the next step, and say if you need any further information from me. "
        f"I can be contacted by email or telephone, and I will respond promptly.\n\n"
        f"Thank you for your time. I look forward to hearing from you. "
        f"Please let me know if a different arrangement would be easier.\n\n"
        f"{close}\nAlex Morgan"
    )


def task2_model(question: str, kind: str) -> str:
    topic = question
    if kind == "discussion":
        body = (
            f"People disagree about this issue. {topic} "
            "People who support the first view usually argue that a clear public decision can make daily life more predictable. "
            "A reliable arrangement helps someone who finishes work late and still needs to get home, collect medicine, or complete an ordinary task. "
            "In that sense, a well-planned service can widen access rather than serve only a small group.\n\n"
            "People who support the second view reply that the same money or attention could go to something more urgent, such as housing, staffing, or basic safety. "
            "They also worry that a popular idea may be announced with publicity and then left without enough people to run it. "
            "That criticism is fair when a plan is launched and the weekly routine is neglected.\n\n"
            "In my opinion, the useful test is whether the arrangement can be kept. A modest service that happens at the stated time is more valuable than a grand promise that nobody can staff. "
            "Decision makers should keep a core offer, publish times that people can trust, and review the result after a trial rather than cutting it without a replacement."
        )
    elif kind == "advantages-disadvantages":
        body = (
            f"This essay considers both the advantages and the disadvantages. {topic} "
            "One advantage is convenience. A clear arrangement can save time and make ordinary tasks easier to plan, especially for people who work shifts or care for relatives. "
            "Another advantage is access. When a service is reliable, more people can use it without depending on a friend, a car, or a favour.\n\n"
            "There are disadvantages as well. A change can cost money that might otherwise go to housing, staffing, or basic repairs. "
            "It can also fail if it is launched with publicity and then left without enough people to run it. "
            "In that case the disadvantage is not the idea itself, but the gap between the promise and the weekly routine.\n\n"
            "On balance, the advantages are stronger when the arrangement is modest and can be kept. "
            "A service that opens at the stated time is more useful than a grand redesign that nobody can staff."
        )
    elif kind == "problem-solution":
        body = (
            f"This essay examines the problems and the possible solutions. {topic} "
            "One problem is uncertainty. When people cannot rely on a time, a place, or a reply, they waste journeys and miss appointments. "
            "A second problem is cost. The difficulty does not disappear when a service is reduced. It moves onto the individual, often as a longer journey or a missed day of work.\n\n"
            "A practical solution is to keep a core offer and publish times that people can trust. "
            "Another solution is to review the arrangement after a trial, rather than cutting it without a replacement. "
            "Clear written information also helps, because people can plan around a rule they understand.\n\n"
            "These steps will not remove every difficulty. They can, however, stop a manageable problem from becoming a daily obstacle for people who already have limited time."
        )
    elif kind == "two-part":
        body = (
            f"This essay answers both parts of the question. {topic} "
            "One reason is practical need. People return to a service, a course, or a local arrangement when ordinary life requires it, especially if they work shifts or care for someone else. "
            "Another reason is cost and access. A nearby option can save a long journey, while the lack of one can make a simple task difficult.\n\n"
            "The effects are mixed. A reliable arrangement can save time and reduce worry. "
            "An unreliable one can cause missed appointments, extra travel, and pressure on families. "
            "The effect on a town is also practical: when local people can manage ordinary tasks, less of the cost falls on emergency help later.\n\n"
            "The useful response is to plan around the people who actually use the service. "
            "A modest arrangement that opens at the stated time is more valuable than a promise that nobody can keep."
        )
    else:
        body = (
            f"This essay considers the question directly. {topic} "
            "Supporters argue that a clear decision can make daily life more predictable. "
            "A reliable arrangement helps someone who finishes work late and still needs to get home, collect medicine, or complete an ordinary task. "
            "In that sense, careful planning can widen access rather than serve only a small group.\n\n"
            "Critics reply that the same money or attention could go to something more urgent, such as housing, staffing, or basic safety. "
            "They also worry that a popular idea may be announced and then left without enough people to run it. "
            "That criticism is fair when a plan is launched and the weekly routine is neglected.\n\n"
            "In my view, the useful test is whether the arrangement can be kept. "
            "A modest service that happens at the stated time is more valuable than a grand promise that nobody can staff. "
            "The aim should be a steady routine that people can rely on."
        )
    return (
        body
        + "\n\nFor example, a care worker on rotating shifts needs to know whether the arrangement will still be there next month. "
        "If it disappears, the cost does not vanish. It moves onto the individual, often as a longer journey or a missed appointment.\n\n"
        "In conclusion, the question deserves a practical answer. People need a routine they can check and trust, not a short campaign that fades after the first announcement. "
        "A decision that looks tidy on paper is not enough if the people affected cannot use it on an ordinary day. "
        "The better course is to start with a limited trial, publish the result, and keep the parts that work."
    )


def task1_plan(bullets: list[str]) -> list[str]:
    return [
        "Read the situation and decide whether the letter is formal, semi-formal or informal.",
        f"Write one paragraph to {bullets[0]}.",
        f"Write one paragraph to {bullets[1]}.",
        f"Write one paragraph to {bullets[2]}.",
        "Check the opening and the ending match the reader.",
    ]


def task2_plan(kind: str) -> list[str]:
    return [
        f"Underline the task type: {kind.replace('-', ' ')}.",
        "Plan two body paragraphs before writing.",
        "Paraphrase the question in the introduction.",
        "Support each main idea with a reason and an example.",
        "Leave time to check spelling and the conclusion.",
    ]


def build() -> list[dict]:
    items = []
    for i, (situation, recipient, bullets, salutation, formality, title) in enumerate(TASK1, 1):
        prompt = (
            "You should spend about 20 minutes on this task.\n\n"
            f"{situation}\n\n"
            f"Write a letter to {recipient}. In your letter:\n"
            + "\n".join(f"- {bullet}" for bullet in bullets)
            + f"\n\nWrite at least 150 words.\n\nBegin your letter as follows:\n{salutation}"
        )
        items.append({
            "id": f"W1-{i:03d}",
            "skill": "writing",
            "task": 1,
            "title": title,
            "scenario": situation,
            "prompt": prompt,
            "bullets": bullets,
            "formality": formality,
            "plan": task1_plan(bullets),
            "usefulPhrases": ["I am writing to...", "I would be grateful if...", "Please let me know...", "I look forward to your reply."],
            "modelAnswer": task1_model(situation, bullets, salutation, formality, title),
            "minWords": 150,
        })
    for i, question in enumerate(TASK2_QUESTIONS, 1):
        kind = essay_type(question)
        prompt = f"{question}\n\n{INSTRUCTION}"
        items.append({
            "id": f"W2-{i:03d}",
            "skill": "writing",
            "task": 2,
            "title": question.split("?")[0][:70],
            "scenario": question,
            "prompt": prompt,
            "essayType": kind,
            "plan": task2_plan(kind),
            "usefulPhrases": ["It is often argued that...", "A clear advantage is that...", "This can lead to...", "In conclusion,..."],
            "modelAnswer": task2_model(question, kind),
            "minWords": 250,
        })
    return items


def update_catalog(items: list[dict]) -> None:
    for catalog_path in (DATA / "catalog.json", ROOT / "src" / "data" / "catalog.json"):
        catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
        by_id = {item["id"]: item for item in items}
        for entry in catalog["writing"]:
            item = by_id[entry["id"]]
            entry["title"] = item["title"]
            entry["scenario"] = item["scenario"]
        catalog_path.write_text(json.dumps(catalog), encoding="utf-8")


def update_dictionary(items: list[dict]) -> None:
    path = DATA / "dictionary.json"
    words = set(json.loads(path.read_text(encoding="utf-8")))
    blob = json.dumps(items).lower()
    words.update(re.findall(r"[a-z]+", blob))
    path.write_text(json.dumps(sorted(words)), encoding="utf-8")


def main() -> None:
    items = build()
    folder = DATA / "writing"
    for old in folder.glob("*.json"):
        old.unlink()
    for item in items:
        (folder / f"{item['id']}.json").write_text(json.dumps(item), encoding="utf-8")
    update_catalog(items)
    update_dictionary(items)
    print(f"wrote {len(items)} writing items")


if __name__ == "__main__":
    main()
