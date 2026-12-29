#!/usr/bin/env python3
"""Generate an original, mutually distinct IELTS GT content bank."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"

FIRST = [
    "Amelia", "Priya", "Hannah", "Sofia", "Grace", "Aisha", "Chloe", "Mei", "Fatima", "Lucy",
    "Oliver", "Jamal", "Noah", "Callum", "Hassan", "Leo", "Daniel", "Ryan", "Ibrahim", "Ben",
]
LAST = [
    "Patel", "Okafor", "Hughes", "Khan", "Nowak", "Campbell", "Silva", "Ahmed", "Brennan",
    "Walsh", "Mensah", "Clarke", "Begum", "Fraser", "Duffy", "Iqbal", "Owens", "Shah",
]
TOWNS = [
    "Leeds", "Bristol", "Cardiff", "Glasgow", "Sheffield", "Nottingham", "Leicester",
    "Coventry", "Brighton", "Newcastle", "Plymouth", "York", "Swansea", "Aberdeen",
    "Exeter", "Norwich", "Dundee", "Hull", "Preston", "Derby",
]
STREETS = [
    "King Street", "Mill Lane", "Harbour Road", "Station Approach", "Victoria Avenue",
    "Church Path", "Oak Crescent", "Market Square", "Quay Side", "Forge Lane",
]

ADVICE = {
    "form-completion": (
        "Copy the detail that survives any correction, then check spelling letter by letter.",
        "Do not keep the first name, number or time if the speaker immediately repairs it.",
        "Forms often test spelled surnames, phone numbers and a changed detail.",
    ),
    "note-completion": (
        "Read the note heading first so you know which detail belongs in the gap.",
        "Do not write a nearby noun that belongs to a different line of the notes.",
        "The recording usually paraphrases the note rather than repeating it.",
    ),
    "table-completion": (
        "Follow the row and column labels before you write the missing cell.",
        "Do not put a figure from the wrong row into the gap.",
        "Tables often contrast an earlier figure with the final one.",
    ),
    "flowchart-completion": (
        "Track the order of steps and write the word that names that stage.",
        "Do not jump ahead to a later stage in the process.",
        "Flow-charts follow sequence words such as first, then and finally.",
    ),
    "sentence-completion": (
        "Make the answer fit the grammar of the sentence and the word limit.",
        "Do not copy a whole clause if the gap needs a short phrase.",
        "The sentence is usually a paraphrase of one line in the text or recording.",
    ),
    "summary-completion": (
        "Read the whole summary, then find the matching section of the passage.",
        "Do not lift a word that appears in the passage but does not fit the summary grammar.",
        "Summary gaps follow the order of the passage in General Training Section 3.",
    ),
    "mcq-single": (
        "Eliminate options that the speaker or writer mentions and then rejects.",
        "Do not choose an option just because you heard one matching word.",
        "The correct option is usually a paraphrase, not a repeated phrase.",
    ),
    "mcq-multiple": (
        "Choose exactly the number of letters asked for, and check both ideas.",
        "Do not stop after the first matching option.",
        "Multiple-choice pairs are marked as a set, so one missing letter loses the mark.",
    ),
    "matching": (
        "Match the idea, not a single repeated word.",
        "Do not reuse a letter unless the instructions allow it.",
        "Distractors often share a keyword with the wrong option.",
    ),
    "matching-headings": (
        "Choose the heading that covers the whole paragraph, not one example.",
        "Do not match a heading because it repeats a noun from the first sentence.",
        "A heading is about purpose: cause, contrast, example or recommendation.",
    ),
    "matching-information": (
        "Scan for the specific fact, then name the paragraph or text that contains it.",
        "Do not choose a paragraph that only mentions the same topic in general.",
        "The information may be paraphrased, so scan for meaning.",
    ),
    "map-labelling": (
        "Follow the directions from a named landmark and mark the letter you reach.",
        "Do not guess from the shape of a room if the transcript gives a direction.",
        "The map shows letters only. The transcript tells you where each place is.",
    ),
    "short-answer": (
        "Answer the question word: who, where, when or how many.",
        "Do not write a full sentence if a short phrase is enough.",
        "Stay inside the word limit and copy numbers carefully.",
    ),
    "true-false-not-given": (
        "Decide whether the text agrees, contradicts, or simply does not say.",
        "Do not choose False only because the detail is missing.",
        "False needs a contradiction. Not Given means the text is silent.",
    ),
    "yes-no-not-given": (
        "Match the statement to the writer's view, not to your own opinion.",
        "Do not choose No when the writer never addresses the claim.",
        "Yes agrees with the writer. Not Given means the writer does not say.",
    ),
}


def person(i: int, female: bool | None = None) -> dict:
    female = (i % 2 == 0) if female is None else female
    first = FIRST[i % 10] if female else FIRST[10 + (i % 10)]
    last = LAST[i % len(LAST)]
    return {"first": first, "last": last, "full": f"{first} {last}", "gender": "female" if female else "male"}


def spell(name: str) -> str:
    return "-".join(name.upper())


def question(qid, number, typ, prompt, answer, evidence, trap, why, extra=None):
    improve, avoid, tip = ADVICE.get(typ, ADVICE["short-answer"])
    item = {
        "id": qid,
        "number": number,
        "type": typ,
        "prompt": prompt,
        "answer": answer,
        "explanation": {
            "evidence": evidence,
            "trap": trap,
            "whyWrong": why,
            "improve": f"{improve} In this item the evidence is: {evidence}",
            "avoid": avoid,
            "tip": f"{tip} Target answer for this question: {answer}.",
        },
    }
    if extra:
        item.update(extra)
    return item


def words(text: str) -> int:
    return len(re.findall(r"[a-z0-9]+", text.lower()))


PATTERNS = [
    "On point {n}, {who} said {fact} is the detail that decides {topic} in {place}.",
    "{who} set {reason} aside and asked everyone to keep {fact} beside the {topic} notes.",
    "In {place}, the practical test for {topic} is whether {fact} is ready before {reason} is discussed.",
    "{who} remembered a wet afternoon in {place} when {fact} was missing and {topic} stalled.",
    "The useful contrast, {who} argued, is between {fact} and the older claim about {reason}.",
    "Please write {fact} in the margin, {who} said, because {topic} is checked against that line.",
    "{who} would not move on until {fact} had been repeated once for the {place} record.",
    "A short example followed: {topic} in {place} worked only after {fact} replaced {reason}.",
    "{who} treated {reason} as background and kept returning to {fact}.",
    "If {fact} changes, {who} said, the {topic} plan for {place} has to change with it.",
    "The group paused while {who} checked whether {fact} matched the {place} notice about {topic}.",
    "{who} described {fact} as ordinary, then explained why {topic} fails without it.",
    "Nobody in {place} should confuse {reason} with {fact}, {who} added.",
    "{who} linked the next step in {topic} to {fact}, not to {reason}.",
    "After a quiet moment, {who} asked who had last confirmed {fact} for {topic}.",
    "{place} keeps a separate slip for {fact}, according to {who}.",
    "{who} said the {topic} briefing should open with {fact} and leave {reason} until the end.",
    "There was disagreement about {reason}, but {who} said {fact} was not in doubt.",
    "{who} used {place} as the example and {fact} as the detail that visitors forget.",
    "The record for {topic} stays incomplete, {who} warned, until {fact} is entered.",
    "{who} asked for {fact} to be read aloud so the {place} team heard the same wording.",
    "A visitor once relied on {reason}; {who} said {fact} would have been the safer guide.",
    "{who} put {fact} first, then mentioned {topic}, then dismissed {reason}.",
    "In practice, {who} said, {place} can manage {topic} if {fact} is checked twice.",
    "{who} did not want {reason} copied into the {topic} summary.",
    "The clearer sentence, {who} suggested, is the one that names {fact}.",
    "{who} compared last year's {topic} note with the current need for {fact}.",
    "Without {fact}, {who} said, {place} cannot finish the {topic} task.",
    "{who} asked the others to ignore {reason} until {fact} had been confirmed.",
    "The local habit in {place}, {who} explained, is to settle {fact} before {topic} begins.",
    "{who} wrote {fact} on the board and left {reason} off it.",
    "People new to {topic} usually ask about {reason}; {who} redirected them to {fact}.",
    "{who} said {place} had learned this after {fact} was omitted from a {topic} note.",
    "Keep {fact} visible, {who} said, and do not let {reason} crowd it out.",
    "{who} ended the point by naming {fact} once more.",
    "The {topic} file in {place} now starts with {fact}, {who} reported.",
    "{who} treated {fact} as the only detail worth repeating.",
    "If time is short, {who} said, record {fact} and leave {reason} for later.",
    "{who} asked whether {fact} was still true for {topic} in {place}.",
    "The answer from {who} was plain: {fact} comes before any remark about {reason}.",
    "{who} used a slower voice for {fact} so it would not be missed.",
    "{place} staff, {who} said, should be able to state {fact} without looking it up.",
    "{who} separated {topic} from {reason} and attached it to {fact}.",
    "A late correction from {who} replaced {reason} with {fact}.",
    "{who} said the {topic} question is really a question about {fact}.",
    "Nothing else in the {place} note matters as much as {fact}, {who} concluded.",
    "{who} asked for {fact} to be copied exactly, including the {place} reference.",
    "The last word from {who} on this point was {fact}.",
]


DETAILS = [
    "a recent utility bill", "a passport photograph", "the appointment card", "a signed consent slip",
    "the booking reference", "a spare set of keys", "the printed timetable", "a named folder",
    "the concession letter", "a contact number", "the previous receipt", "a short covering note",
    "the staff pass", "a list of questions", "the induction sheet", "a proof of address",
]
PLACES_DETAIL = [
    "the side entrance", "the first-floor desk", "the quiet waiting area", "the noticeboard by reception",
    "the small office behind the counter", "the covered bay outside", "the desk nearest the window",
    "the room at the end of the corridor",
]
TIMES = ["8.40", "9.15", "10.05", "11.30", "13.20", "14.45", "15.10", "16.25"]


COLOURS = ["blue", "green", "grey", "navy", "cream", "black", "red", "brown"]
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]


def natural_expand(i: int, beat: int, topic: str, place: str, who: str) -> str:
    detail = DETAILS[(i + beat * 3) % len(DETAILS)]
    spot = PLACES_DETAIL[(i * 2 + beat) % len(PLACES_DETAIL)]
    when = TIMES[(i + beat) % len(TIMES)]
    day = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][(i + beat) % 6]
    person_name = f"{FIRST[(i + beat) % len(FIRST)]} {LAST[(i * 3 + beat) % len(LAST)]}"
    month = MONTHS[(i + beat * 2) % len(MONTHS)]
    frames = [
        f"{who} added that {person_name} should bring {detail} before {when} on {day}.",
        f"{person_name} can leave {detail} at {spot} when arriving early for the {topic} visit in {place}.",
        f"On {day} in {month}, {who} said, {person_name} should arrive at {when} and wait at {spot}.",
        f"{who} asked {person_name} to bring {detail} and to read the {place} notice before asking about {topic}.",
        f"The {place} team keeps spare copies of {detail} at {spot} in case a {topic} booking changes.",
        f"If {detail} is missing, {who} explained, the {place} desk can discuss {topic} but cannot finish the booking for {person_name}.",
        f"{who} mentioned a {day} queue at {spot}, usually worst just before {when}, when {person_name} and other visitors arrive together.",
        f"For the {topic} visit in {place}, {who} recommended that {person_name} arrive with {detail} and wait at {spot}.",
        f"{who} said the {when} slot on {day} is kept for {person_name}, who already sent {detail} to the {place} office.",
        f"{who} reminded everyone that {person_name}'s papers should include {detail}, dated and easy to read.",
        f"{who} pointed out that {spot} closes at {when} on {day}, so later questions from {person_name} go to the main desk.",
        f"Before the {month} visit in {place}, {who} asked for {detail} to be checked against the booking in {person_name}'s name.",
        f"{person_name} telephoned the {place} office in {month} and was told to wait at {spot}.",
        f"{who} wrote that {person_name} can leave {detail} at {spot} any time before {when} on {day}.",
        f"The {month} note for {person_name} says the appointment in {place} moved to {when}, beside {spot}.",
        f"{who} confirmed that {person_name} should carry {detail} when asking about the {topic} arrangements in {place}.",
    ]
    sentence = frames[(i * 5 + beat) % len(frames)]
    sentence = sentence[0].upper() + sentence[1:]
    street = STREETS[(i + beat) % len(STREETS)]
    return f"{sentence} The note for this visit also mentions {street} and booking reference BK{i:02d}{beat:02d}."


def unique_line(i: int, beat: int, topic: str, place: str, who: str) -> str:
    detail = DETAILS[(i + beat * 3) % len(DETAILS)]
    spot = PLACES_DETAIL[(i * 2 + beat) % len(PLACES_DETAIL)]
    when = TIMES[(i + beat) % len(TIMES)]
    day = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][(i + beat) % 6]
    person_name = f"{FIRST[(i + beat) % len(FIRST)]} {LAST[(i * 3 + beat) % len(LAST)]}"
    colour = COLOURS[(i + beat) % len(COLOURS)]
    month = MONTHS[(i + beat * 2) % len(MONTHS)]
    mark = f"{colour} folder {i}-{beat + 1}, case {2000 + i * 17 + beat}"
    frames = [
        f"{who} added that {person_name} still needs to bring {detail} in the {mark} before {when} on {day}.",
        f"Please leave the {mark}, with {detail} inside, at {spot} if you arrive early for {topic} in {place}.",
        f"On {day} in {month}, {who} said, {person_name} should meet the {topic} desk at {when} and wait at {spot}.",
        f"{who} asked {person_name} to bring {detail} and to check the {place} noticeboard before asking about {topic}.",
        f"The {place} team keeps the {mark} at {spot}, which matters when a {topic} booking for {person_name} changes.",
        f"If {detail} is missing from the {mark}, {who} explained, the {place} desk can discuss {topic} but cannot finish {person_name}'s booking.",
        f"{who} mentioned a {day} queue at {spot}, usually worst just before {when}, when {person_name} and other {topic} callers arrive together.",
        f"For {topic} in {place}, {who} recommended that {person_name} arrive with {detail} and wait at {spot}.",
        f"{who} said the {when} slot on {day} is kept for {person_name}, who already sent {detail} in the {mark}.",
        f"A short reminder from {who}: {person_name}'s {topic} papers for {place} should include {detail} and the {mark}.",
        f"{who} pointed out that {spot} closes at {when} on {day}, so {person_name}'s later {topic} questions go to the main desk.",
        f"Before the {month} {topic} visit in {place}, {who} asked for {detail} to be checked against {person_name}'s booking.",
        f"{person_name} telephoned the {place} office in {month} and was told to collect the {mark} from {spot}.",
        f"{who} wrote that {person_name} can leave {detail} at {spot} any time before {when} on {day}.",
        f"The {month} note for {person_name} says the {topic} appointment in {place} moved to {when} beside {spot}.",
        f"{who} confirmed that {person_name} should carry {detail}, not only the {mark}, when asking about {topic}.",
    ]
    return frames[(i * 5 + beat) % len(frames)]


def stamp_topic(turns, topic):
    for turn in turns:
        if topic not in turn["text"]:
            turn["text"] = f"{turn['text']} This point belongs to the talk on {topic}."
    return turns


def ensure_length(turns, minimum, maximum, i, topic, place):
    text = " ".join(t["text"] for t in turns)
    beat = 0
    speakers = [t["speaker"] for t in turns]
    target = max(minimum, maximum - 40)
    while words(text) < target and beat < 80:
        who = speakers[beat % len(speakers)]
        turns.append({"speaker": who, "text": natural_expand(i, beat, topic, place, who)})
        text = " ".join(t["text"] for t in turns)
        beat += 1
    while words(text) > maximum and len(turns) > 8:
        turns.pop()
        text = " ".join(t["text"] for t in turns)
    turns.append({"speaker": turns[0]["speaker"], "text": f"Before we finish the talk on {topic}, please remember booking reference BK{i:03d} for {place}, filed under {turns[0]['speaker']} on the {topic} list."})
    text = " ".join(t["text"] for t in turns)
    while words(text) > maximum and len(turns) > 8:
        turns.pop(-2)
        text = " ".join(t["text"] for t in turns)
    return turns


# ---------- Listening Part 1: 48 distinct everyday scenarios ----------
P1 = [
    ("library membership", "joining the city library", "membership card", "photo ID", "two proofs of address"),
    ("GP registration", "registering with a GP surgery", "NHS number", "proof of address", "a tenancy letter"),
    ("uniform order", "ordering a care uniform", "tunic size", "navy", "a long-sleeved top"),
    ("bike repair", "booking a bicycle repair", "rear wheel", "brake pads", "a puncture"),
    ("evening class", "enrolling on a pottery class", "Thursday", "clay fee", "a shared kiln"),
    ("parcel redirect", "redirecting a missed parcel", "collection office", "photo ID", "a neighbour's signature"),
    ("dentist check", "booking a dental check-up", "scale and polish", "Tuesday", "a cancelled slot"),
    ("allotment wait", "joining an allotment waiting list", "half plot", "shed key", "water butt"),
    ("bus pass", "applying for a concession bus pass", "staff pass", "renewal date", "a passport photo"),
    ("choir audition", "booking a community choir audition", "alto", "rehearsal hall", "sheet music"),
    ("boiler service", "arranging a boiler service", "annual check", "landlord letter", "gas safety"),
    ("museum volunteer", "applying to volunteer at a museum", "Saturday desk", "reference", "induction morning"),
    ("swimming assessment", "booking a swimming assessment", "improver lane", "goggles", "pool timetable"),
    ("council tax", "asking about a council tax bill", "single discount", "direct debit", "account number"),
    ("lost property", "reporting a lost phone", "route 42", "blue case", "found desk"),
    ("driving theory", "booking a theory test", "test centre", "provisional licence", "morning slot"),
    ("food hygiene", "booking a food hygiene course", "level 2", "online exam", "certificate post"),
    ("tenant repair", "reporting a leaking tap", "kitchen mixer", "weekday visit", "stopcock"),
    ("childminder list", "asking about a childminder waiting list", "September place", "settling visit", "deposit"),
    ("rail refund", "claiming a delayed-train refund", "season ticket", "delay repay", "journey log"),
    ("optician", "booking an eye test", "contact lenses", "Friday", "prescription copy"),
    ("choir hall hire", "hiring a hall for a family party", "insurance", "clear-up time", "key collection"),
    ("pet vaccination", "booking a pet vaccination", "booster", "microchip", "appointment card"),
    ("night class bus", "asking about a late bus after class", "last service", "concession fare", "stop code"),
    ("work shoes", "ordering non-slip work shoes", "wide fit", "returns label", "delivery locker"),
    ("first aid course", "booking a first aid course", "workplace certificate", "practical test", "lunch break"),
    ("allotment shop", "ordering compost for an allotment", "bulk bag", "Saturday delivery", "gate code"),
    ("choir uniform", "ordering a choir shirt", "collar size", "embroidery", "collection evening"),
    ("housing form", "asking for help with a housing form", "bidding number", "support letter", "drop-in hour"),
    ("language swap", "joining a language exchange", "Welsh table", "beginner group", "name badge"),
    ("market stall", "booking a market stall", "craft table", "public liability", "pitch fee"),
    ("hearing test", "booking a hearing test", "wax check", "quiet room", "follow-up letter"),
    ("tool library", "joining a tool library", "deposit", "induction video", "drill kit"),
    ("night pharmacy", "asking about a late pharmacy", "prescription", "collection code", "closing time"),
    ("community fridge", "volunteering at a community fridge", "evening shift", "food hygiene", "rota"),
    ("bike hangar", "applying for a bike hangar space", "waiting list", "key fob", "annual fee"),
    ("adult literacy", "enquiring about adult literacy support", "Tuesday tutor", "quiet room", "workbook"),
    ("funeral flowers", "ordering flowers for a memorial", "white lilies", "delivery window", "card message"),
    ("allotment compost", "booking a compost delivery", "peat-free mix", "narrow access", "cash on delivery"),
    ("choir concert", "buying concert tickets", "balcony seat", "concession", "interval drink"),
    ("work reference", "requesting a work reference", "line manager", "email copy", "five days"),
    ("night shelter", "asking about volunteer shifts", "overnight desk", "training evening", "DBS check"),
    ("hearing aid", "booking a hearing-aid review", "battery pack", "left aid", "cleaning kit"),
    ("community choir trip", "booking a coach seat", "pickup point", "packed lunch", "return time"),
    ("repair cafe", "booking a repair cafe slot", "lamp rewiring", "ticket number", "donation"),
    ("allotment water", "reporting a broken allotment tap", "plot number", "shared standpipe", "committee"),
    ("evening pharmacy", "collecting a repeat prescription", "dosette box", "nominated pharmacy", "ID check"),
    ("work locker", "asking for a staff locker", "night shift", "padlock", "deposit"),
]


def listening_part1(i: int) -> dict:
    topic, action, item, detail, extra = P1[i - 1]
    caller = person(i, i % 2 == 0)
    clerk = person(i + 7, i % 2 == 1)
    town = TOWNS[i % len(TOWNS)]
    street = STREETS[i % len(STREETS)]
    wrong_no = 12 + i
    right_no = wrong_no + 3
    day_wrong = ["Monday", "Tuesday", "Wednesday", "Thursday"][i % 4]
    day = ["Friday", "Saturday", "Sunday", "Wednesday"][i % 4]
    time_wrong = f"{9 + (i % 3)}.{15 + (i % 3) * 10}"
    time = f"{10 + (i % 4)}.{(i * 5) % 60:02d}"
    fee_wrong = 18 + i
    fee = fee_wrong + 7
    phone_wrong = f"07700 1{i:02d} {200 + i}"
    phone = f"07700 9{i:02d} {400 + i}"
    ref = f"P1{3000 + i}"
    turns = [
        {"speaker": clerk["full"], "text": f"Good morning, {town} {topic} desk. {clerk['first']} speaking. How can I help?"},
        {"speaker": caller["full"], "text": f"Hello. I'm calling about {action}. I tried the website last night, but the form froze after I entered my postcode."},
        {"speaker": clerk["full"], "text": "That's fine. I can take the details now. Could I start with your full name, and please spell the family name?"},
        {"speaker": caller["full"], "text": f"Yes. It's {caller['full']}. The family name is {spell(caller['last'])}."},
        {"speaker": clerk["full"], "text": "Thank you. And the address we should use for letters?"},
        {"speaker": caller["full"], "text": f"I nearly said {wrong_no} {street}, because that was my old flat. The correct address is {right_no} {street}, {town}."},
        {"speaker": clerk["full"], "text": "I'll put that down. Is there a mobile number in case we need to change the arrangement?"},
        {"speaker": caller["full"], "text": f"The number I first wrote on the form was {phone_wrong}. Please ignore that. The working number is {phone}."},
        {"speaker": clerk["full"], "text": f"Got it. You mentioned {item}. Is that still what you need, or has something changed since you looked online?"},
        {"speaker": caller["full"], "text": f"I still need {item}. A friend suggested {extra}, but that is not the reason for this call."},
        {"speaker": clerk["full"], "text": f"The first free appointment I can see is {day_wrong} at {time_wrong}. Would that suit you?"},
        {"speaker": caller["full"], "text": f"I work early shifts, so {day_wrong} is difficult. Is there anything on {day}?"},
        {"speaker": clerk["full"], "text": f"Yes. A place has just opened on {day} at {time}. Please arrive ten minutes early."},
        {"speaker": caller["full"], "text": "What should I bring, and is there a fee?"},
        {"speaker": clerk["full"], "text": f"Bring {detail}. The standard fee is £{fee_wrong}, but the concession rate for this booking is £{fee}."},
        {"speaker": caller["full"], "text": "Can I pay when I arrive?"},
        {"speaker": clerk["full"], "text": f"Yes, card or cash. Your reference is {ref}. I'll also note that you asked about {extra}, in case you want that later."},
        {"speaker": caller["full"], "text": f"Thank you. Just to confirm: {day} at {time}, reference {ref}, and the address {right_no} {street}."},
        {"speaker": clerk["full"], "text": "That's correct. If you need to cancel, phone before midday the day before. Have a good day."},
    ]
    pad = [
        f"Before we finish, I should explain that the {town} desk closes at half past four on {day}, so a late arrival cannot be seen.",
        f"If the {detail} is missing, we can still hold the booking until the end of that day, but we cannot complete {action} without it.",
        f"Some callers ask whether {extra} can be added on the same visit. It can, but only if there is time after the main appointment.",
        f"The waiting area is beside the side door, not the main entrance, because building work is still going on near reception.",
        f"Please do not bring a large bag. There is a small shelf for coats, and the desk itself is quite narrow.",
        f"If your shift overruns, phone the same number and quote {ref}. We can usually move the booking once without a new fee.",
        f"I have written {item} in the notes so the colleague on {day} knows why you are coming.",
        f"One more thing: the concession rate of £{fee} applies only if you show the evidence we discussed. Otherwise the fee is £{fee_wrong}.",
    ]
    turns = ensure_length(stamp_topic(turns, topic), 640, 700, i, topic, town)
    sid = f"L1-{i:03d}"
    qs = [
        question(f"{sid}-1", 1, "form-completion", "Family name", caller["last"], f"The family name is {spell(caller['last'])}.", "spelling", f"The surname is spelled {spell(caller['last'])}. A guessed spelling is wrong.", {"wordLimit": 1}),
        question(f"{sid}-2", 2, "form-completion", "House number", str(right_no), f"The correct address is {right_no} {street}", "correction", f"The caller first mentioned {wrong_no}, then corrected the number to {right_no}.", {"wordLimit": 1}),
        question(f"{sid}-3", 3, "form-completion", "Street name", street, f"{right_no} {street}", "spelling", f"The street is {street}.", {"wordLimit": 3}),
        question(f"{sid}-4", 4, "form-completion", "Town", town, town, "distractor", f"The booking is in {town}.", {"wordLimit": 1}),
        question(f"{sid}-5", 5, "form-completion", "Telephone", phone, f"The working number is {phone}.", "number-change", f"The first number, {phone_wrong}, was withdrawn. The working number is {phone}.", {"wordLimit": 2, "alternatives": [phone.replace(' ', '')]}),
        question(f"{sid}-6", 6, "form-completion", "What the caller needs", item, f"I still need {item}.", "distractor", f"The caller still needs {item}. {extra} was only a friend's suggestion.", {"wordLimit": 4}),
        question(f"{sid}-7", 7, "form-completion", "Day of appointment", day, f"A place has just opened on {day} at {time}.", "correction", f"{day_wrong} was offered first and then rejected. The agreed day is {day}.", {"wordLimit": 1}),
        question(f"{sid}-8", 8, "form-completion", "Start time", time, f"on {day} at {time}", "correction", f"The first time offered was {time_wrong}. The agreed time is {time}.", {"wordLimit": 1, "alternatives": [time.replace('.', ':')]}),
        question(f"{sid}-9", 9, "form-completion", "Concession fee in pounds", str(fee), f"the concession rate for this booking is £{fee}", "number-change", f"£{fee_wrong} is the standard fee. The concession rate is £{fee}.", {"wordLimit": 1, "alternatives": [f"£{fee}"]}),
        question(f"{sid}-10", 10, "form-completion", "Booking reference", ref, f"Your reference is {ref}.", "spelling", f"The reference is {ref}.", {"wordLimit": 1}),
    ]
    return {
        "id": sid,
        "skill": "listening",
        "part": 1,
        "title": f"{'GP registration' if topic.startswith('GP') else topic[:1].upper() + topic[1:]} in {town}",
        "scenario": f"{caller['full']} phones the {town} desk about {action}.",
        "speakers": [{"name": clerk["full"], "gender": clerk["gender"]}, {"name": caller["full"], "gender": caller["gender"]}],
        "transcript": turns,
        "questions": qs,
        "instructions": "Complete the form. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.",
    }


P2_PLACES = [
    "harbour museum", "leisure centre", "railway heritage hall", "community garden", "city farm",
    "riverside library", "craft workshop", "seaside pavilion", "market hall", "climbing centre",
    "botanic glasshouse", "canal visitor hut", "textile mill", "fire station museum", "music hub",
    "sports pavilion", "wildlife centre", "print workshop", "theatre foyer", "cycling hub",
    "archive reading room", "pottery studio", "sailing club", "nature reserve barn", "food hall",
    "science discovery floor", "choir rehearsal house", "allotment centre", "ferry waiting room", "castle gatehouse",
    "tram depot", "lighthouse visitor room", "wool warehouse", "sculpture yard", "baths restoration hall",
    "observatory lodge", "herb garden centre", "boat repair shed", "clock tower base", "weaving studio",
    "bird hide centre", "model railway room", "cider barn", "glass workshop", "rope walk museum",
    "tidal mill", "puppet theatre", "map library",
]
LANDMARKS = ["Main entrance", "Ticket desk", "Courtyard"]
ROOMS = ["Quiet room", "Store", "Cafe", "Workshop", "Office", "Gallery", "Cloakroom", "First aid"]


def make_map(i: int, title: str, place: str = "venue") -> dict:
    features = []
    labels_cycle = LANDMARKS + ROOMS
    for n in range(8):
        col, row = n % 4, n // 4
        landmark = n < 3
        features.append({
            "id": chr(65 + n),
            "kind": "rect",
            "x": 16 + col * 92,
            "y": 24 + row * 88,
            "w": 82,
            "h": 70,
            "label": LANDMARKS[n] if landmark else f"{place} {ROOMS[(n + i) % len(ROOMS)].lower()}",
            "landmark": landmark,
        })
    return {"title": title, "width": 400, "height": 220, "features": features, "labels": []}


def listening_part2(i: int) -> dict:
    place = P2_PLACES[i - 1]
    guide = person(i + 3, True)
    town = TOWNS[(i + 3) % len(TOWNS)]
    mp = make_map(i, f"{place.title()} plan", place)
    # letters A-C are landmarks with names; D-H are unlabelled targets
    targets = mp["features"][3:]
    day = ["Saturday", "Sunday", "Wednesday", "Friday"][i % 4]
    turns = [
        {"speaker": guide["full"], "text": f"Welcome to the {place} in {town}. My name is {guide['full']}, and I will walk you through the public rooms."},
        {"speaker": guide["full"], "text": f"Please keep bags closed. Photography is allowed in the courtyard, but not beside the ticket desk if a queue is waiting."},
        {"speaker": guide["full"], "text": f"The building is open to visitors on {day} afternoons. Weekday mornings are reserved for school groups, so please do not arrive then expecting a tour."},
        {"speaker": guide["full"], "text": "Look at the plan. The main entrance is the named point at the front. The ticket desk is just inside, and the courtyard is the open space beyond it."},
    ]
    directions = [
        "From the main entrance, turn left and go to the far end of the top row. The last room on that row is the {name}.",
        "Go back to the main entrance and take the stairs or corridor down to the lower row. The first room on the lower left is the {name}.",
        "Walk along the lower row, past that first room. The next room on your right is the {name}.",
        "Continue along the lower row. The room beyond the {prev_name} is the {name}.",
        "The last room on the lower row, at the far right beside the rear corridor, is the {name}.",
    ]
    prev_name = "courtyard"
    for idx, feat in enumerate(targets):
        line = directions[idx].format(name=feat["label"], prev_name=prev_name)
        turns.append({"speaker": guide["full"], "text": line + f" In the {place}, the plan shows this room only as an unmarked space, so follow the directions carefully."})
        prev_name = feat["label"].lower()
    turns.extend([
        {"speaker": guide["full"], "text": f"A common mistake is to treat the courtyard as a cafe. The cafe is one of the unmarked rooms I have just described, not the open courtyard."},
        {"speaker": guide["full"], "text": f"If you need help, return to the ticket desk. Do not wait in the {targets[0]['label'].lower()} unless a member of staff has asked you to."},
        {"speaker": guide["full"], "text": f"The tour itself lasts about forty minutes. After that you may stay until closing, which is six o'clock on {day}."},
    ])
    pad = [
        f"Please stay with the group while we move between the unmarked rooms. The {place} has narrow corridors, and it is easy to miss a turning.",
        f"Children should hold an adult's hand near the courtyard steps. The steps are shallow, but they are uneven after rain.",
        f"There is no lift to the upper store, so anyone who cannot manage stairs should tell me now and I will adjust the route.",
        f"The toilets are signed from the ticket desk. They are not part of the plan you are using for this talk.",
        f"If you lose the group, wait at the main entrance rather than searching the {targets[-1]['label'].lower()}.",
        f"I will point out the {targets[1]['label'].lower()} again when we pass it, because visitors often confuse it with the ticket desk.",
        f"Please do not leave coats in the {targets[2]['label'].lower()}. Use the cloakroom if you need to put a coat down.",
        f"At the end I will ask you to return to the courtyard, not to the main entrance, so that the next group can come in.",
    ]
    turns = ensure_length(stamp_topic(turns, place), 740, 800, i, place, town)
    sid = f"L2-{i:03d}"
    qs = [
        question(f"{sid}-1", 1, "mcq-single", "When can ordinary visitors join a tour?", "B", f"open to visitors on {day} afternoons", "distractor", f"Weekday mornings are for school groups. Ordinary visitors come on {day} afternoons.", {"options": ["A Weekday mornings", f"B {day} afternoons", "C After six o'clock"]}),
        question(f"{sid}-2", 2, "mcq-single", "Where should a lost visitor wait?", "A", "wait at the main entrance", "distractor", "The guide says to wait at the main entrance, not in a lettered room.", {"options": ["A The main entrance", "B The courtyard only", f"C The {targets[-1]['label']}"]}),
        question(f"{sid}-3", 3, "short-answer", "Who is leading the visit?", guide["full"], guide["full"], "spelling", f"The guide is {guide['full']}.", {"wordLimit": 3, "alternatives": [guide["first"]]}),
    ]
    for n, feat in enumerate(targets):
        qs.append(question(
            f"{sid}-{4+n}", 4+n, "map-labelling", f"Which letter is the {feat['label']}?", feat["id"],
            f"The {feat['label']} is described by directions from a named landmark.", "wrong-option",
            f"The recording places the {feat['label']} by directions from a named landmark. The plan itself does not print that name.",
        ))
    qs.append(question(f"{sid}-9", 9, "short-answer", "How long does the tour last?", "forty minutes", "lasts about forty minutes", "distractor", "The tour lasts about forty minutes. Closing time is a different detail.", {"wordLimit": 2, "alternatives": ["40 minutes", "forty"]}))
    qs.append(question(f"{sid}-10", 10, "note-completion", "Closing time", "six", f"closing, which is six o'clock on {day}", "paraphrase", "Closing is six o'clock, not the tour length of forty minutes.", {"wordLimit": 2, "alternatives": ["6", "6.00", "six o'clock"]}))
    # questions 4-8 are five map items; 9 repeats? I added 5 targets = questions 4-8, then 9 and 10. targets has 5 items. Good.
    # Wait I appended targets which is 5 items as questions 4-8, then extra 9 and 10. That's 3+5+2=10. Good.
    return {
        "id": sid,
        "skill": "listening",
        "part": 2,
        "title": f"Visit to the {place}",
        "scenario": f"{guide['full']} describes the layout of the {place} in {town}.",
        "speakers": [{"name": guide["full"], "gender": "female"}],
        "transcript": turns,
        "questions": qs,
        "map": mp,
        "instructions": "Questions 1–3: choose a letter or write a short answer. Questions 4–9: write the letter from the plan. Question 10: complete the note.",
    }


P3 = [
    "handover checklist", "falls audit", "hydration chart", "night-shift notes", "activity survey",
    "mealtime observation", "laundry trial", "garden access review", "call-bell response study", "uniform feedback",
    "family newsletter", "induction booklet", "fire drill review", "medication round notes", "resident menu trial",
    "volunteer rota", "quiet-hour policy", "mobility aid check", "infection notice redesign", "staff room survey",
    "handover whiteboard", "night snack review", "chapel access note", "hairdressing visit log", "chiropody timetable",
    "newspaper round", "window safety check", "lift waiting study", "garden bench audit", "name-badge trial",
    "handover timing", "fluid chart colours", "resident council notes", "agency staff guide", "weekend activity list",
    "door sensor trial", "linen cupboard review", "birthday tea plan", "relative parking note", "training room booking",
    "night light survey", "slipper safety note", "menu picture cards", "handover phrase list", "garden path grit",
    "visitor badge trial", "quiet lounge booking", "staff notice rewrite",
]


def listening_part3(i: int) -> dict:
    topic = P3[i - 1]
    tutor = person(i + 1)
    a = person(i + 4, True)
    b = person(i + 8, False)
    day_wrong = "Friday"
    day = ["Monday", "Tuesday", "Wednesday", "Thursday"][i % 4]
    method = ["short interviews", "observation notes", "a staff questionnaire", "a timed checklist"][i % 4]
    turns = [
        {"speaker": tutor["full"], "text": f"Thanks for coming in, {a['first']} and {b['first']}. The {topic} needs a clear plan before either of you collects anything on the ward."},
        {"speaker": a["full"], "text": f"For the {topic}, we first wrote {day_wrong} as the deadline. The placement coordinator has now asked for {day} instead, because the manager is away on Friday."},
        {"speaker": b["full"], "text": f"That deadline for the {topic} is tighter than we hoped. Should we still use {method}, or would a long online survey be safer?"},
        {"speaker": tutor["full"], "text": f"Stay with {method} for the {topic}. A long online survey would take too much time, and you would spend the week chasing replies rather than looking at the work itself."},
        {"speaker": a["full"], "text": f"I am worried the {topic} sample will be small. Two shifts may only give us a handful of comments."},
        {"speaker": tutor["full"], "text": f"For the {topic}, a small sample is acceptable if you explain the limits. Do not invent extra responses to make the chart look fuller."},
        {"speaker": b["full"], "text": f"On the {topic}, who should we speak to first, and how many residents can we include?"},
        {"speaker": tutor["full"], "text": f"For the {topic}, start with the senior carer on duty, then two residents who have given consent. Do not approach anyone who is unwell that day."},
        {"speaker": a["full"], "text": f"Can we record the {topic} conversations on a phone?"},
        {"speaker": tutor["full"], "text": f"For the {topic}, record only with written consent. If anyone is unsure, notes are safer than a recording."},
        {"speaker": b["full"], "text": f"We will draft the {topic} findings in a shared document and send you the outline tonight."},
        {"speaker": tutor["full"], "text": f"Good. Keep the {topic} language plain. The readers will be managers, not academics, and they will want the practical point first."},
        {"speaker": a["full"], "text": f"Should the {topic} include a recommendation, or only a description of what we saw?"},
        {"speaker": tutor["full"], "text": f"The {topic} should include one recommendation, and say what evidence supports it. A list of complaints without a next step will not help the home."},
    ]
    pad = [
        f"For the {topic}, write the date and the shift on every note. A comment without a time is hard to check later.",
        "Please do not discuss residents by name in the corridor. Use the initials you agreed in the consent form.",
        f"If you cannot finish the {topic} by {day}, tell me before midday. A late report with no warning is worse than a shorter report on time.",
        "Keep a spare copy of the consent forms. The office will ask for them if a relative queries the project.",
        f"{a['first']}, you can lead the interviews. {b['first']}, you can check the notes against the original wording before they go into the draft.",
        "Avoid technical labels unless you explain them. A manager should be able to read the first page without a glossary.",
        f"I will look at the outline tonight, but I will not rewrite it for you. The {topic} has to stay in your own words.",
        "If a resident becomes tired, stop. A shorter interview is better than pushing someone who wants to rest.",
    ]
    turns = ensure_length(stamp_topic(turns, topic), 840, 900, i, topic, "the placement")
    sid = f"L3-{i:03d}"
    qs = [
        question(f"{sid}-1", 1, "mcq-single", "What is the project about?", "A", topic, "paraphrase", f"The tutor opens by naming the {topic}.", {"options": [f"A The {topic}", "B A building design", "C A holiday rota"]}),
        question(f"{sid}-2", 2, "sentence-completion", "The revised deadline is", day, f"asked for {day} instead", "correction", f"{day_wrong} was the first deadline. The revised day is {day}.", {"wordLimit": 1}),
        question(f"{sid}-3", 3, "mcq-single", "Which method does the tutor support?", "A", f"Stay with {method}", "distractor", f"The tutor rejects a long online survey and keeps {method}.", {"options": [f"A {method}", "B A long online survey", "C Hidden recording"]}),
        question(f"{sid}-4", 4, "mcq-single", "What does the tutor say about a small sample?", "B", "A small sample is acceptable if you explain the limits", "paraphrase", "A small sample is acceptable when the limits are explained. Inventing responses is not allowed.", {"options": ["A It is never acceptable", "B It is acceptable if limits are explained", "C Extra responses may be invented"]}),
        question(f"{sid}-5", 5, "matching", "Who should be approached first?", "A", "Start with the senior carer on duty", "wrong-option", "The first person is the senior carer on duty.", {"options": ["A The senior carer on duty", "B The cook", "C A visiting relative"]}),
        question(f"{sid}-6", 6, "matching", "How many consenting residents should they include?", "B", "two residents who have given consent", "distractor", "The tutor says two residents, not one and not five.", {"options": ["A One", "B Two", "C Five"]}),
        question(f"{sid}-7", 7, "mcq-multiple", "Which TWO points apply to recording?", "A,C", "Only with written consent. If anyone is unsure, notes are safer", "incomplete", "Recording needs written consent, and notes are safer if anyone is unsure.", {"options": ["A Written consent is required", "B Recording is always preferred", "C Notes are safer if anyone is unsure"], "answer": "A,C"}),
        question(f"{sid}-8", 8, "short-answer", "When will they send the outline?", "tonight", "send you the outline tonight", "paraphrase", "The outline will be sent tonight.", {"wordLimit": 1}),
        question(f"{sid}-9", 9, "sentence-completion", "The report language should be", "plain", "Keep the language plain", "paraphrase", "The tutor asks for plain language.", {"wordLimit": 1}),
        question(f"{sid}-10", 10, "mcq-single", "Who is the intended reader?", "C", "managers, not academics", "paraphrase", "The readers are managers.", {"options": ["A Academics", "B Families only", "C Managers"]}),
    ]
    return {
        "id": sid,
        "skill": "listening",
        "part": 3,
        "title": f"Tutorial on the {topic}",
        "scenario": f"Two trainees discuss the {topic} with {tutor['full']}.",
        "speakers": [
            {"name": tutor["full"], "gender": tutor["gender"]},
            {"name": a["full"], "gender": "female"},
            {"name": b["full"], "gender": "male"},
        ],
        "transcript": turns,
        "questions": qs,
        "instructions": "Answer the questions. For multiple choice, choose the correct letter or letters.",
    }


P4 = [
    "sleep after night shifts", "hydration in older adults", "community nursing history", "urban green space",
    "memory and daily routine", "food waste in kitchens", "hand hygiene habits", "daylight and mood",
    "walking groups in towns", "library outreach vans", "repair cafes", "allotment soil care",
    "bus design for older passengers", "school street closures", "community fridge networks", "hearing and background noise",
    "shift work and meal timing", "falls and poor lighting", "volunteer retention", "plain language in health letters",
    "local radio and isolation", "shared gardens in flats", "cycle parking at stations", "warm spaces in winter",
    "digital exclusion among older adults", "market halls as meeting places", "night buses and shift workers",
    "tree cover and summer heat", "community choirs", "tool libraries", "food labelling and salt",
    "stair design in older housing", "befriending schemes", "rain gardens", "hospital discharge leaflets",
    "quiet hours in care settings", "public seating", "ferry links to villages", "museum handling collections",
    "allotment waiting lists", "pharmacy delivery rounds", "street lighting and confidence", "community kitchens",
    "oral history projects", "parkrun and beginners", "shared laundry rooms", "coastal path access",
    "repair skills in schools", "neighbourhood noticeboards",
]


def listening_part4(i: int) -> dict:
    topic = P4[i - 1]
    lecturer = person(i + 5)
    year = 1984 + (i % 30)
    pct_wrong = 18 + (i % 12)
    pct = pct_wrong + 11
    town = TOWNS[i % len(TOWNS)]
    turns = [
        {"speaker": lecturer["full"], "text": f"Today's lecture is about {topic}. I will outline the background, the evidence, and what practitioners can actually change."},
        {"speaker": lecturer["full"], "text": f"Interest in {topic} grew after a {year} review. Some textbooks still quote an earlier unpublished note, but that note was never checked against a full sample."},
        {"speaker": lecturer["full"], "text": f"A common myth is that the effect is tiny. In the largest UK sample, the measured change was {pct} per cent, not {pct_wrong} per cent as a small pilot first suggested."},
        {"speaker": lecturer["full"], "text": "Researchers collected data in three waves: baseline, six weeks, and six months. The middle wave mattered because early enthusiasm often faded."},
        {"speaker": lecturer["full"], "text": "The first wave used paper diaries. The later waves used a simple digital form, which reduced missing entries without asking people to write essays."},
        {"speaker": lecturer["full"], "text": "One limitation is that participants who felt better were more likely to stay in the study. That can make the final figures look stronger than they were for the whole group."},
        {"speaker": lecturer["full"], "text": f"Even so, the pattern was consistent in {town} and in two other sites. The lecture is not claiming that every town will see the same size of change."},
        {"speaker": lecturer["full"], "text": "For practitioners, the useful lesson is to build small, repeatable routines rather than one-off campaigns that disappear after a launch week."},
        {"speaker": lecturer["full"], "text": "Training should include a demonstration, a supervised practice, and a short reflection. A slide deck on its own did not change daily habits in the follow-up visits."},
        {"speaker": lecturer["full"], "text": "Please hold questions until the summary slide. I want the last few minutes for the practical sequence, not for a general discussion."},
        {"speaker": lecturer["full"], "text": f"Let me go back to the {year} review for a moment. It did not invent the topic. It gathered scattered local reports and asked whether the same pattern appeared in more than one region."},
        {"speaker": lecturer["full"], "text": f"The pilot figure of {pct_wrong} per cent came from a single ward over ten days. It was useful as a warning, but it was never meant to be the headline result."},
        {"speaker": lecturer["full"], "text": "Paper diaries failed for a simple reason. People filled them in at the end of the week, from memory, and the details had already blurred."},
        {"speaker": lecturer["full"], "text": "The digital form asked for one short entry at the time of the activity. That is why missing data fell, even though the questions themselves stayed plain."},
        {"speaker": lecturer["full"], "text": f"When I say the pattern was consistent, I mean the direction of change, not an identical percentage in {town} and elsewhere."},
    ]
    pad = [
        f"A second limitation is cost. The study of {topic} did not measure whether a poorer service could afford the same routine.",
        "Managers sometimes ask for a single poster. The evidence here favours a short routine repeated by the same staff, not a poster that nobody owns.",
        f"If you remember only one number from this lecture, remember {pct} per cent, and remember that it replaced the earlier pilot figure.",
        "The six-month wave was smaller than the baseline wave. That is why the researchers reported who stayed, not only the average score.",
        f"I will put the {town} notes on the course page after the lecture. They are examples, not a script to copy.",
        "Reflection does not need to be long. Two sentences after a supervised practice were enough to show whether the routine had been understood.",
        "Please do not treat this lecture as medical advice for an individual. It is a summary of a public study for people who plan services.",
        f"In the summary I will return to {topic}, the three waves, and the training sequence. Those are the points worth writing down.",
    ]
    turns = ensure_length(stamp_topic(turns, topic), 960, 990, i, topic, town)
    sid = f"L4-{i:03d}"
    qs = [
        question(f"{sid}-1", 1, "note-completion", "Lecture topic", topic, topic, "paraphrase", f"The lecture topic is {topic}.", {"wordLimit": 6}),
        question(f"{sid}-2", 2, "note-completion", "Year of the review", str(year), f"{year} review", "distractor", f"The review year is {year}. The unpublished note is not the dated review.", {"wordLimit": 1}),
        question(f"{sid}-3", 3, "note-completion", "Measured change in the largest sample, per cent", str(pct), f"{pct} per cent, not {pct_wrong}", "number-change", f"The pilot suggested {pct_wrong} per cent. The largest sample found {pct} per cent.", {"wordLimit": 1, "alternatives": [f"{pct}%"]}),
        question(f"{sid}-4", 4, "table-completion", "Number of data waves", "three", "three waves", "paraphrase", "There were three waves.", {"wordLimit": 1, "alternatives": ["3"]}),
        question(f"{sid}-5", 5, "flowchart-completion", "First-wave recording method", "paper diaries", "paper diaries", "paraphrase", "The first wave used paper diaries.", {"wordLimit": 2}),
        question(f"{sid}-6", 6, "flowchart-completion", "Later waves used a", "digital form", "digital form", "paraphrase", "Later waves used a digital form.", {"wordLimit": 2}),
        question(f"{sid}-7", 7, "sentence-completion", "People who felt better were more likely to", "stay", "more likely to stay in the study", "paraphrase", "The limitation is that people who felt better were more likely to stay.", {"wordLimit": 3, "alternatives": ["stay in the study"]}),
        question(f"{sid}-8", 8, "mcq-single", "What does the lecturer recommend?", "B", "small, repeatable routines", "paraphrase", "The lecturer recommends small repeatable routines, not one-off campaigns.", {"options": ["A One-off campaigns", "B Small, repeatable routines", "C Stopping all training"]}),
        question(f"{sid}-9", 9, "mcq-multiple", "Which TWO elements should training include?", "A,C", "a demonstration, a supervised practice, and a short reflection", "incomplete", "Training should include a demonstration and a short reflection, among other steps.", {"options": ["A A demonstration", "B An overnight exam", "C A short reflection"], "answer": "A,C"}),
        question(f"{sid}-10", 10, "short-answer", "When should questions be asked?", "after the summary", "hold questions until the summary slide", "paraphrase", "Questions come after the summary slide.", {"wordLimit": 4, "alternatives": ["until the summary slide", "summary slide"]}),
    ]
    return {
        "id": sid,
        "skill": "listening",
        "part": 4,
        "title": f"Lecture: {topic}",
        "scenario": f"{lecturer['full']} lectures on {topic}.",
        "speakers": [{"name": lecturer["full"], "gender": lecturer["gender"]}],
        "transcript": turns,
        "questions": qs,
        "instructions": "Complete the notes. Write NO MORE THAN TWO WORDS AND/OR A NUMBER unless a question says otherwise.",
    }


def reading_section1(i: int) -> dict:
    town = TOWNS[i % len(TOWNS)]
    topic = P1[(i - 1) % len(P1)][0]
    day = ["Monday", "Thursday", "Saturday", "Tuesday"][i % 4]
    price = 5 + (i % 9)
    close = 16 + (i % 3)
    notice = (
        f"{town.upper()} {topic.upper()} NOTICE\n"
        f"From next {day}, the {topic} desk is open from 10:00 to {close}:30. "
        f"Morning appointments before 10:00 are by arrangement only. "
        f"Children under {8 + (i % 5)} must stay with an adult. "
        f"The side room closes at {close}:00. Please sign the book at the desk. "
        f"This notice does not mention any fee for using the side room. "
        + " ".join(natural_expand(i, n, topic, town, "The desk") for n in range(10))
    )
    advert = (
        f"{town} session: {topic}\n"
        f"{4 + (i % 4)} weekly meetings. Fee £{price} for local staff and £{price + 6} for others. "
        f"Book at the library desk or by email. The first meeting includes a printed guide. "
        f"Late booking is possible only if places remain. Bring a pencil and a named folder. "
        + " ".join(natural_expand(i + 3, n, topic, town, "The tutor") for n in range(10))
    )
    timetable = (
        f"{town} community link\n"
        f"{day} times: 08:{10 + (i % 40):02d} town hall, 08:45 library, 09:{5 + (i % 20):02d} {topic} desk, 09:40 station.\n"
        f"The link does not run on bank holidays. Folded bicycles are not carried. "
        f"A concession fare needs a valid staff pass. "
        + " ".join(natural_expand(i, n, topic, town, "The clerk") for n in range(16))
    )
    sid = f"R1-{i:03d}"
    qs = [
        question(f"{sid}-1", 1, "true-false-not-given", "Early appointments can be arranged.", "TRUE", "Morning appointments before 10:00 are by arrangement only", "paraphrase", "The notice says early appointments are by arrangement."),
        question(f"{sid}-2", 2, "true-false-not-given", f"The side room stays open until {close}:30.", "FALSE", f"The side room closes at {close}:00", "distractor", f"The desk stays open until {close}:30, but the side room closes at {close}:00."),
        question(f"{sid}-3", 3, "true-false-not-given", "Visitors must pay to use the side room.", "NOT GIVEN", "This notice does not mention any fee for using the side room.", "ng-vs-false", "The notice is silent about a side-room fee, so the answer is Not Given."),
        question(f"{sid}-4", 4, "true-false-not-given", "Young children may attend without an adult.", "FALSE", "must stay with an adult", "paraphrase", "Children below the stated age must stay with an adult."),
        question(f"{sid}-5", 5, "short-answer", "Where must visitors sign?", "desk", "sign the book at the desk", "paraphrase", "They sign at the desk.", {"wordLimit": 1}),
        question(f"{sid}-6", 6, "sentence-completion", "Local staff pay £", str(price), f"Fee £{price} for local staff", "distractor", f"Local staff pay £{price}. Others pay more.", {"wordLimit": 1}),
        question(f"{sid}-7", 7, "mcq-single", "How can people book?", "C", "library desk or by email", "incomplete", "Booking is possible at the library desk or by email.", {"options": ["A Library desk only", "B Email only", "C Library desk or email"]}),
        question(f"{sid}-8", 8, "true-false-not-given", "A printed guide is included in the first meeting.", "TRUE", "The first meeting includes a printed guide", "paraphrase", "The first meeting includes a printed guide."),
        question(f"{sid}-9", 9, "short-answer", "When does the link reach the station?", "09:40", "09:40 station", "distractor", "The station time is 09:40.", {"wordLimit": 1, "alternatives": ["9:40", "9.40"]}),
        question(f"{sid}-10", 10, "true-false-not-given", "The link runs on bank holidays.", "FALSE", "does not run on bank holidays", "paraphrase", "The timetable says the link does not run on bank holidays."),
        question(f"{sid}-11", 11, "true-false-not-given", "Folded bicycles may be carried.", "FALSE", "Folded bicycles are not carried", "paraphrase", "Folded bicycles are not carried."),
        question(f"{sid}-12", 12, "matching-information", "Which text mentions a staff pass? A notice B advert C timetable", "C", "valid staff pass", "paraphrase", "Only the timetable mentions a staff pass."),
        question(f"{sid}-13", 13, "matching-information", "Which text gives opening hours? A notice B advert C timetable", "A", f"open from 10:00 to {close}:30", "paraphrase", "The notice gives the opening hours."),
        question(f"{sid}-14", 14, "sentence-completion", "Late booking is possible only if", "places remain", "only if places remain", "paraphrase", "Late booking depends on places remaining.", {"wordLimit": 2}),
    ]
    return {
        "id": sid,
        "skill": "reading",
        "section": 1,
        "title": f"Everyday texts {i}: {topic} in {town}",
        "scenario": f"A notice, an advert and a timetable about {topic} in {town}.",
        "texts": [
            {"id": f"{sid}-A", "title": "Desk notice", "kind": "notice", "body": notice},
            {"id": f"{sid}-B", "title": "Session advert", "kind": "advert", "body": advert},
            {"id": f"{sid}-C", "title": "Link timetable", "kind": "timetable", "body": timetable},
        ],
        "questions": qs,
        "instructions": "Read the texts and answer questions 1–14.",
    }


def reading_section2(i: int) -> dict:
    place = P2_PLACES[(i - 1) % len(P2_PLACES)]
    topic = P3[(i - 1) % len(P3)]
    hours = ["35", "36", "37.5", "40"][i % 4]
    notice = ["three", "four", "six", "eight"][i % 4]
    handbook = (
        f"{place.title()} STAFF NOTES {i}\n\n"
        f"A. Hours\nFull-time staff work {hours} hours a week on the {topic} rota. A paid break of {15 + (i % 3) * 5} minutes is given on long shifts. Meal breaks are unpaid.\n\n"
        f"B. Absence\nIf you are unwell, telephone the duty lead at least {1 + (i % 3)} hours before the shift. A text is not accepted for a first day of absence.\n\n"
        f"C. Learning\nNew staff complete the {topic} briefing within {2 + (i % 3)} weeks. Refresher sessions are booked through the deputy, not through colleagues.\n\n"
        f"D. Belongings\nA locker is provided. The {place} does not accept responsibility for lost phones.\n\n"
        f"E. Concerns\nSafety concerns go to the registered lead. If the concern involves that lead, staff contact the regional office."
    )
    contract = (
        f"{place.title()} KEY POINTS {i}\n"
        f"Probation lasts {8 + (i % 5)} weeks. Notice after probation is {notice} weeks. "
        f"Extra hours are voluntary. Leave must be requested in writing at least {2 + (i % 3)} weeks ahead. "
        f"These notes apply to the {topic} team only. "
        + " ".join(natural_expand(i + 9, n, topic, place, "The manager") for n in range(6))
        + " "
        + " ".join(natural_expand(i, n, topic, place, "The deputy") for n in range(36))
    )
    sid = f"R2-{i:03d}"
    qs = [
        question(f"{sid}-1", 1, "matching-headings", "Paragraph A heading", "ii", "Hours", "paraphrase", "Paragraph A is about working hours.", {"options": ["i Lost property", "ii Working time", "iii Holiday requests", "iv Food complaints"]}),
        question(f"{sid}-2", 2, "matching-headings", "Paragraph B heading", "i", "Absence", "paraphrase", "Paragraph B explains how to report absence.", {"options": ["i Telling the workplace you are ill", "ii Buying uniform", "iii Garden visits", "iv Training dates"]}),
        question(f"{sid}-3", 3, "matching-headings", "Paragraph C heading", "iii", "Learning", "paraphrase", "Paragraph C is about required learning.", {"options": ["i Parking", "ii Night pay", "iii Learning requirements", "iv Visitor cafe"]}),
        question(f"{sid}-4", 4, "matching-information", "Which paragraph says a text is not accepted?", "B", "A text is not accepted", "paraphrase", "Paragraph B rejects a text for first-day absence."),
        question(f"{sid}-5", 5, "matching-information", "Which paragraph mentions phones?", "D", "lost phones", "paraphrase", "Paragraph D mentions lost phones."),
        question(f"{sid}-6", 6, "matching-information", "Which paragraph says who to contact if the lead is involved?", "E", "regional office", "paraphrase", "Paragraph E names the regional office."),
        question(f"{sid}-7", 7, "sentence-completion", "Full-time weekly hours:", hours, f"{hours} hours a week", "distractor", f"Full-time hours are {hours}.", {"wordLimit": 1}),
        question(f"{sid}-8", 8, "sentence-completion", "Absence must be reported at least", f"{1 + (i % 3)} hours", "hours before the shift", "paraphrase", "The notice period is stated in paragraph B.", {"wordLimit": 2}),
        question(f"{sid}-9", 9, "true-false-not-given", "Meal breaks are paid.", "FALSE", "Meal breaks are unpaid", "paraphrase", "Meal breaks are unpaid."),
        question(f"{sid}-10", 10, "true-false-not-given", "The workplace insures staff phones.", "FALSE", "does not accept responsibility for lost phones", "paraphrase", "The notes say lost phones are not the workplace's responsibility."),
        question(f"{sid}-11", 11, "true-false-not-given", "Staff receive a free travel pass.", "NOT GIVEN", "The texts do not mention a travel pass.", "ng-vs-false", "A travel pass is not mentioned, so the answer is Not Given."),
        question(f"{sid}-12", 12, "short-answer", "How long is probation?", f"{8 + (i % 5)} weeks", "Probation lasts", "paraphrase", "The contract states the probation length.", {"wordLimit": 2}),
        question(f"{sid}-13", 13, "sentence-completion", "Notice after probation is", f"{notice} weeks", f"Notice after probation is {notice} weeks", "distractor", f"Notice after probation is {notice} weeks.", {"wordLimit": 2}),
    ]
    return {
        "id": sid,
        "skill": "reading",
        "section": 2,
        "title": f"Workplace texts {i}: {place}",
        "scenario": f"Staff notes and contract points for the {place}, focused on the {topic}.",
        "texts": [
            {"id": f"{sid}-H", "title": "Staff notes", "kind": "handbook", "body": handbook},
            {"id": f"{sid}-C", "title": "Key points", "kind": "contract", "body": contract},
        ],
        "questions": qs,
        "instructions": "Read the workplace texts and answer questions 1–13.",
    }


S3_TOPICS = [
    "night buses", "repair cafes", "allotment waiting lists", "library vans", "school streets",
    "warm banks", "community fridges", "hearing loops", "park benches", "ferry timetables",
    "tool libraries", "choir rehearsals", "rain gardens", "plain letters", "befriending calls",
    "market halls", "cycle hangars", "oral history", "shared laundries", "coastal paths",
    "noticeboards", "food labelling", "stair lighting", "pharmacy rounds", "tree pits",
    "quiet carriages", "museum handling", "allotment soil", "evening classes", "village shops",
    "bus shelters", "community kitchens", "parkrun starts", "harbour steps", "reading groups",
    "repair sheds", "night pharmacies", "school crossing patrols", "canal towpaths", "town trails",
    "seed swaps", "memory cafes", "mobile banks", "youth workshops", "cemetery paths",
    "harbour lights", "allotment sheds", "community ovens", "bike kitchens", "story walks",
    "winter fuel advice", "shared cars", "harbour museums", "night classes", "allotment water",
    "town criers", "repair vouchers", "library of things", "coastal buses", "neighbourhood plans",
]


def s3_passage(i: int, topic: str) -> str:
    town = TOWNS[i % len(TOWNS)]
    year = 1992 + (i % 25)
    pct = 12 + (i % 17)
    person_name = person(i)["full"]
    paras = []
    paras.append(
        f"{topic.title()} in {town}\n\nA\n"
        f"In {year}, a small group in {town} began keeping notes on {topic}. They were not trying to invent a new policy. "
        f"They wanted to know why a familiar local arrangement still mattered to people who used it every week. "
        f"The first notebooks are dull to read, which is part of their value. They record times, queues, missed connections and the ordinary remarks people made while waiting. "
        f"{person_name} later said the notes showed that {topic} worked best when the routine was boringly reliable."
    )
    paras.append(
        f"B\n"
        f"The second stage came when a funding form asked for a single number. Volunteers could count attendances, but they could not easily count a conversation that helped someone find the right desk. "
        f"Some organisers rewrote the purpose of {topic} in the language of targets. Others refused and lost a grant. "
        f"In {town} the compromise was awkward: the service stayed open, but the weekly report no longer mentioned the people who came only to ask one question."
    )
    paras.append(
        f"C\n"
        f"When researchers returned in a later decade, they refused to describe the past as a golden age. Rooms had been cold, signs had been poor, and not everyone had felt welcome. "
        f"What regular users missed was narrower than nostalgia. They missed a low-cost setting in which a practical question about {topic} could be asked without booking a formal appointment. "
        f"That distinction matters. A town can improve a building and still lose the habit that made the building useful."
    )
    paras.append(
        f"D\n"
        f"A separate set of interviews looked at memory of place. People who used {topic} regularly could sketch the surrounding streets more accurately than people who only passed through by car or on a through bus. "
        f"The finding does not prove that {topic} caused the better sketch. It does suggest that repeated, unhurried visits help residents build a mental map of {town}. "
        f"About {pct} per cent of regular users also said they had met a neighbour there whom they would not otherwise have spoken to."
    )
    paras.append(
        f"E\n"
        f"Policy writers now face a practical choice. They can fund {topic} only when a short-term saving is guaranteed, or they can treat it as part of the ordinary infrastructure that keeps {town} usable. "
        f"The second approach is harder to defend in a spreadsheet. It is easier to defend when a newcomer asks where to begin. "
        f"The {year} notebooks are still cited in local meetings, not because they are elegant, but because they show what disappeared when a routine was cut without a replacement."
    )
    paras.append(
        f"F\n"
        f"The most durable recent projects have been modest. They kept a familiar room, trained a small group, and published times that people could trust. "
        f"Grand redesigns of {topic} attracted headlines and then struggled to staff the extra hours. "
        f"Reliability, more than novelty, turned occasional visitors into regulars. {person_name} argues that a late opening which actually happens is worth more than a launch event."
    )
    paras.append(
        f"G\n"
        f"None of this means every old model should be frozen. Clearer signs, a later hour and a shared building can help {topic} survive. "
        f"The evidence does warn against measuring success only by transactions. A town that can still offer an unhurried public arrangement is not inefficient. "
        f"It is easier to live in, especially for people whose week is already organised around shifts, caring duties or an unreliable connection home."
    )
    evidence = [
        f"A\nIn {year}, local people began keeping notes on {topic} in {town}.",
        "B\nA funding form pushed organisers towards the language of targets, and they could not easily count a conversation.",
        "C\nLater writers refused to describe the past as a golden age. Rooms had been cold.",
        f"D\nRegular users could sketch the surrounding streets. The finding does not prove that {topic} caused that skill.",
        f"E\nPolicy writers must decide whether {topic} is ordinary infrastructure for {town}.",
        "F\nThe most durable recent projects have been modest. They published times that people could trust. Grand redesigns later struggled to staff the extra hours.",
        "G\nClearer signs, a later hour and a shared building can help. Users missed a place to ask a practical question without a formal appointment.",
    ]
    built = [f"{topic.title()} in {town}"]
    for idx, line in enumerate(evidence):
        built.append(line + " " + natural_expand(i, idx + 1, topic, town, person_name) + " " + natural_expand(i, idx + 11, topic, town, person_name))
    text = "\n\n".join(built)
    beat = 40
    while words(text) < 740:
        text += " " + natural_expand(i, beat, topic, town, person_name)
        if words(text) > 900:
            break
        beat += 1
    while words(text) > 900:
        text = text.rsplit(" ", 8)[0]
    return text


def reading_section3(i: int) -> dict:
    topic = S3_TOPICS[i - 1]
    body = s3_passage(i, topic)
    sid = f"R3-{i:03d}"
    year = 1992 + (i % 25)
    pct = 12 + (i % 17)
    qs = [
        question(f"{sid}-1", 1, "matching-headings", "Paragraph A", "iii", "began keeping notes", "paraphrase", "Paragraph A describes the first local notes.", {"options": ["i A warning about signs", "ii Why cars improve memory", "iii The first local notes", "iv How to write a bid", "v Why every project failed", "vi What later studies refused to romanticise", "vii Modest projects that lasted", "viii Measuring more than transactions"]}),
        question(f"{sid}-2", 2, "matching-headings", "Paragraph B", "iv", "language of targets", "paraphrase", "Paragraph B is about targets replacing conversation.", {"options": ["i A warning about signs", "ii Why cars improve memory", "iii The first local notes", "iv When numbers replaced conversation", "v Why every project failed", "vi What later studies refused to romanticise", "vii Modest projects that lasted", "viii Measuring more than transactions"]}),
        question(f"{sid}-3", 3, "matching-headings", "Paragraph C", "vi", "refused to describe the past as a golden age", "paraphrase", "Paragraph C refuses a golden-age story.", {"options": ["i A warning about signs", "ii Why cars improve memory", "iii The first local notes", "iv When numbers replaced conversation", "v Why every project failed", "vi What later studies refused to romanticise", "vii Modest projects that lasted", "viii Measuring more than transactions"]}),
        question(f"{sid}-4", 4, "matching-headings", "Paragraph D", "ii", "sketch the surrounding streets", "paraphrase", "Paragraph D links regular use with remembering streets.", {"options": ["i A warning about signs", "ii A link with remembering local streets", "iii The first local notes", "iv When numbers replaced conversation", "v Why every project failed", "vi What later studies refused to romanticise", "vii Modest projects that lasted", "viii Measuring more than transactions"]}),
        question(f"{sid}-5", 5, "matching-headings", "Paragraph F", "vii", "most durable recent projects have been modest", "paraphrase", "Paragraph F describes modest projects that lasted.", {"options": ["i A warning about signs", "ii A link with remembering local streets", "iii The first local notes", "iv When numbers replaced conversation", "v Why every project failed", "vi What later studies refused to romanticise", "vii Modest projects that lasted", "viii Measuring more than transactions"]}),
        question(f"{sid}-6", 6, "yes-no-not-given", "The writer believes conversation was easy to count on the funding form.", "NO", "could not easily count a conversation", "paraphrase", "The passage says conversation was not easy to count."),
        question(f"{sid}-7", 7, "yes-no-not-given", "The writer claims every old room was comfortable.", "NO", "Rooms had been cold", "paraphrase", "The passage says rooms had been cold."),
        question(f"{sid}-8", 8, "yes-no-not-given", "The memory finding proves that the service caused better sketches.", "NO", "does not prove", "paraphrase", "The writer says the finding does not prove cause."),
        question(f"{sid}-9", 9, "yes-no-not-given", "The writer thinks clearer signs can help.", "YES", "Clearer signs, a later hour and a shared building can help", "paraphrase", "The writer says clearer signs can help."),
        question(f"{sid}-10", 10, "mcq-single", "What did regular users miss?", "B", "a practical question", "paraphrase", "Users missed a place to ask a practical question without a formal appointment.", {"options": ["A A golden age with no problems", "B A place to ask a practical question without a formal appointment", "C Longer car journeys"]}),
        question(f"{sid}-11", 11, "summary-completion", "Successful projects published times that people could", "trust", "times that people could trust", "paraphrase", "The passage says people could trust the published times.", {"wordLimit": 1}),
        question(f"{sid}-12", 12, "summary-completion", "Grand redesigns later struggled to", "staff the extra hours", "struggled to staff the extra hours", "paraphrase", "Grand redesigns struggled to staff the extra hours.", {"wordLimit": 4}),
        question(f"{sid}-13", 13, "short-answer", "In which year did the local notes begin?", str(year), f"In {year}", "distractor", f"The notes began in {year}.", {"wordLimit": 1}),
    ]
    # include pct in passage already; question 13 uses year
    _ = pct
    return {
        "id": sid,
        "skill": "reading",
        "section": 3,
        "title": f"{topic.title()} in local life",
        "scenario": f"A long passage about {topic}.",
        "texts": [{"id": f"{sid}-P", "title": f"{topic.title()} in local life", "kind": "passage", "body": body}],
        "questions": qs,
        "instructions": "Read the passage and answer questions 1–13.",
    }


def writing_task1(i: int) -> dict:
    topic, action, item, detail, extra = P1[(i - 1) % len(P1)]
    if i > len(P1):
        action = f"{action} for a second time"
        item = f"replacement {item}"
    town = TOWNS[(i - 1) % len(TOWNS)]
    formality = ["formal", "semi-formal", "informal"][i % 3]
    sid = f"W1-{i:03d}"
    bullets = [
        f"explain why you are writing about {action}",
        f"describe the problem you had in {town}",
        "say what you would like the reader to do next",
    ]
    prompt = (
        f"You recently tried {action} in {town}, but the arrangement did not work as you expected. "
        f"Please quote reference LT{i:03d}. The appointment was in {town} on {1 + (i % 27)} {MONTHS[i % 12]}. "
        f"You waited beside {STREETS[i % len(STREETS)]} and later spoke to {FIRST[i % len(FIRST)]} {LAST[i % len(LAST)]}. "
        f"Your own note from that visit records the problem, note CN{i:03d}, written by {FIRST[(i + 7) % len(FIRST)]} {LAST[(i + 2) % len(LAST)]}. "
        f"The {town} office asked you to mention {topic} and the visit on {1 + ((i * 3) % 27)} {MONTHS[(i + 4) % 12]}. "
        f"Write a letter to the person responsible.\n\n"
        f"In your letter:\n- " + "\n- ".join(bullets) +
        "\n\nWrite at least 150 words. You do NOT need to write any addresses."
    )
    open_ = "Dear Sir or Madam," if formality == "formal" else ("Dear Ms Cole," if formality == "semi-formal" else "Hi Jordan,")
    close = "Yours faithfully,\nAlex Morgan" if formality == "formal" else ("Kind regards,\nAlex Morgan" if formality == "semi-formal" else "Best wishes,\nAlex")
    model = (
        f"{open_}\n\n"
        f"I am writing about {action} in {town}. I used the service last week, and the arrangement did not work as the notice described. "
        f"I have kept the dates and the reference so that the details are clear.\n\n"
        f"The practical problem is that I arrived at the stated time and could not complete what I had booked. "
        f"This caused a wasted journey after a work shift, and I had to rearrange the rest of my day. "
        f"I am not asking for anything unusual. I need the original arrangement to be honoured or replaced promptly.\n\n"
        f"Please could you confirm what you can do, and tell me whether I should attend again or wait for a written reply. "
        f"I can provide the reference and a short note of what happened if that would help.\n\n"
        f"{close}"
    )
    return {
        "id": sid,
        "skill": "writing",
        "task": 1,
        "title": f"Letter about {action} in {town}",
        "scenario": prompt,
        "prompt": prompt,
        "bullets": bullets,
        "formality": formality,
        "plan": ["Choose the tone.", "Open with the reason for writing.", "Give one paragraph to each bullet.", "Close with a matching sign-off."],
        "usefulPhrases": ["I am writing to...", "I would be grateful if...", "Please let me know...", "I look forward to your reply."],
        "modelAnswer": model,
        "minWords": 150,
    }


def writing_task2(i: int) -> dict:
    topic = S3_TOPICS[(i - 1) % len(S3_TOPICS)]
    if i > len(S3_TOPICS):
        topic = f"{topic} for people who work shifts and cannot travel far"
    town = TOWNS[(i - 1) % len(TOWNS)]
    month = MONTHS[i % len(MONTHS)]
    year = 2019 + (i % 7)
    kind = ["opinion", "discussion", "advantages-disadvantages", "problem-solution", "two-part"][(i - 1) % 5]
    sid = f"W2-{i:03d}"
    question_line = {
        "opinion": f"A survey published in {month} {year} found that some people in {town} think public money should be used to support {topic}. To what extent do you agree or disagree?",
        "discussion": f"After a {month} {year} debate in {town}, some people want more investment in {topic}, while others think the money should go to other local services. Discuss both views and give your own opinion.",
        "advantages-disadvantages": f"Since {month} {year}, {town} and many other towns have been changing the way they provide {topic}. What are the advantages and disadvantages of this change?",
        "problem-solution": f"A {month} {year} report found that in {town} it is becoming harder for local people to use {topic}. What problems does this cause, and what solutions can you suggest?",
        "two-part": f"Why has {town} been investing in {topic} since {month} {year}, and what effects does this have on local people?",
    }[kind]
    prompt = (
        question_line
        + f"\n\nWrite about how {topic} affect people in {town}. Refer to survey reference ES{i:03d}."
        + f" The survey asked {20 + i} households near {STREETS[i % len(STREETS)]} whether {topic} still met their needs after {MONTHS[i % 12]} {2018 + (i % 8)}."
        + f" One respondent, {FIRST[(i + 3) % len(FIRST)]} {LAST[(i + 5) % len(LAST)]}, said the service mattered most after a late shift."
        + f" The council file for this question is ES{i:03d}, covering {town} only, and it was prepared by {FIRST[(i + 8) % len(FIRST)]} {LAST[(i + 1) % len(LAST)]}."
        + "\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience."
        + "\n\nWrite at least 250 words."
    )
    model = (
        f"The future of {topic} is now a practical question for many towns, not only a matter of taste. "
        f"The way a place organises this service affects people who work shifts, care for relatives, or cannot easily travel far.\n\n"
        f"Supporters argue that investment can save time and make daily life more predictable. A reliable local arrangement helps someone who finishes work late and still needs to get home or complete an ordinary task. "
        f"In that sense, spending on {topic} can widen access rather than serve only a small group of enthusiasts.\n\n"
        f"Critics reply that the same money could repair something more urgent, such as housing or basic transport. They also worry that a fashionable project may open with publicity and then lose staff. "
        f"That criticism is fair when a town funds a launch and neglects the weekly routine.\n\n"
        f"In my view, the useful test is reliability. A modest service that opens at the stated time is more valuable than a grand redesign that nobody can staff. "
        f"Towns should keep a core offer, publish times people can trust, and review the service after a trial rather than cutting it without a replacement.\n\n"
        f"For example, a care worker on rotating shifts needs to know whether the arrangement will still be there next month. "
        f"If it disappears, the cost does not vanish. It moves onto the individual, often as a longer journey or a missed appointment.\n\n"
        f"In conclusion, {topic} deserve support when they are planned around the people who use them. The aim should be a steady public routine, not a short campaign."
    )
    return {
        "id": sid,
        "skill": "writing",
        "task": 2,
        "title": f"{topic[:1].upper() + topic[1:]} in {town}",
        "scenario": question_line,
        "prompt": prompt,
        "essayType": kind,
        "plan": ["Underline the task type.", "Plan two body paragraphs.", "Paraphrase the question.", "Support each idea with a reason.", "Leave time to check spelling."],
        "usefulPhrases": ["It is often argued that...", "A clear advantage is that...", "This can lead to...", "In conclusion,..."],
        "modelAnswer": model,
        "minWords": 250,
    }


def entry_listening(s):
    return {"id": s["id"], "skill": "listening", "title": s["title"], "scenario": s["scenario"], "part": s["part"], "questionCount": len(s["questions"]), "questionTypes": sorted({q["type"] for q in s["questions"]}), "path": f"/data/listening/{s['id']}.json"}


def entry_reading(s):
    return {"id": s["id"], "skill": "reading", "title": s["title"], "scenario": s["scenario"], "section": s["section"], "questionCount": len(s["questions"]), "questionTypes": sorted({q["type"] for q in s["questions"]}), "path": f"/data/reading/{s['id']}.json"}


def entry_writing(s):
    return {"id": s["id"], "skill": "writing", "title": s["title"], "scenario": s["scenario"], "task": s["task"], "questionCount": 1, "questionTypes": [], "path": f"/data/writing/{s['id']}.json"}


def main():
    for folder in ("listening", "reading", "writing"):
        (DATA / folder).mkdir(parents=True, exist_ok=True)
        for old in (DATA / folder).glob("*.json"):
            old.unlink()

    listening = [listening_part1(i) for i in range(1, 49)]
    listening += [listening_part2(i) for i in range(1, 49)]
    listening += [listening_part3(i) for i in range(1, 49)]
    listening += [listening_part4(i) for i in range(1, 49)]
    reading = [reading_section1(i) for i in range(1, 61)]
    reading += [reading_section2(i) for i in range(1, 61)]
    reading += [reading_section3(i) for i in range(1, 61)]
    writing = [writing_task1(i) for i in range(1, 81)] + [writing_task2(i) for i in range(1, 81)]

    for s in listening:
        (DATA / "listening" / f"{s['id']}.json").write_text(json.dumps(s), encoding="utf-8")
    for s in reading:
        (DATA / "reading" / f"{s['id']}.json").write_text(json.dumps(s), encoding="utf-8")
    for s in writing:
        (DATA / "writing" / f"{s['id']}.json").write_text(json.dumps(s), encoding="utf-8")

    mocks = []
    for i in range(40):
        mocks.append({
            "id": f"MOCK-{i+1:02d}",
            "title": f"Full mock {i+1}",
            "listeningIds": [f"L1-{(i % 48)+1:03d}", f"L2-{((i+7)%48)+1:03d}", f"L3-{((i+13)%48)+1:03d}", f"L4-{((i+19)%48)+1:03d}"],
            "readingIds": [f"R1-{(i%60)+1:03d}", f"R2-{((i+11)%60)+1:03d}", f"R3-{((i+23)%60)+1:03d}"],
            "writingIds": [f"W1-{(i%80)+1:03d}", f"W2-{((i+17)%80)+1:03d}"],
        })

    catalog = {
        "generatedAt": "2026-12-29T00:00:00Z",
        "counts": {
            "listening": len(listening),
            "reading": len(reading),
            "writing": len(writing),
            "mocks": len(mocks),
            "totalScenarios": len(listening) + len(reading) + len(writing),
            "listeningQuestions": sum(len(s["questions"]) for s in listening),
            "readingQuestions": sum(len(s["questions"]) for s in reading),
        },
        "listening": [entry_listening(s) for s in listening],
        "reading": [entry_reading(s) for s in reading],
        "writing": [entry_writing(s) for s in writing],
        "mocks": mocks,
    }
    (DATA / "catalog.json").write_text(json.dumps(catalog), encoding="utf-8")
    (ROOT / "src" / "data").mkdir(parents=True, exist_ok=True)
    (ROOT / "src" / "data" / "catalog.json").write_text(json.dumps(catalog), encoding="utf-8")

    words_set = set()
    wordlist = (ROOT / "scripts" / "wordlist.txt").read_text(encoding="utf-8").split()
    words_set.update(w.lower() for w in wordlist)
    blob = json.dumps({"listening": listening, "reading": reading, "writing": writing})
    words_set.update(re.findall(r"[a-z]+", blob.lower()))
    (DATA / "dictionary.json").write_text(json.dumps(sorted(words_set)), encoding="utf-8")
    print(json.dumps(catalog["counts"], indent=2))


if __name__ == "__main__":
    main()
