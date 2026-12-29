# Prep4IELTS UK

IELTS General Training (UKVI) practice for Listening, Reading and Writing. There is no Speaking section.

This site is built for daily use in the month before a test on **6 February 2027**, with a target of **7.0 overall** and no band below **6.5**. British English is used throughout.

## Scenario counts

| Bank | Count |
| --- | ---: |
| Listening sets (Parts 1–4) | 192 |
| Reading sets (Sections 1–3) | 180 |
| Writing prompts (Task 1 and Task 2) | 160 |
| **Total distinct scenarios** | **532** |
| Full mock combinations | 40 |
| Listening questions | 1,920 |
| Reading questions | 2,400 |

Live counts are also shown on `/stats`. All scenarios are original and are not copied from Cambridge or other published papers.

## Features

- Computer-delivered and paper-based modes
- Listening audio in the browser with the Web Speech API (en-GB voices when available)
- Exam mode plays audio once; practice mode allows replay and the transcript
- GT Reading and Listening band conversion
- Detailed feedback for every wrong answer
- Writing checks, estimated criterion bands, model answers and an optional local API key
- Dashboard, streaks, study plan, mistake review, export/import
- Progress stored in `localStorage` only — no database and no server secrets

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Regenerate the content bank with `npm run generate`.

## Deploy on Vercel

The project is a standard Next.js App Router app. It builds with zero extra configuration.

1. Import this GitHub repository into Vercel.
2. Use the project name `prep4ielts-uk`.
3. Deploy. The intended URL is `https://prep4ielts-uk.vercel.app`.

No environment variables are required.

## Limitations

- Listening audio uses the device speech engine. Voice quality depends on the browser and installed en-GB voices.
- Writing bands are automated estimates, not official IELTS scores.
- Optional AI comments need a key stored only in the browser. Some providers block client-side requests.
- Full mock Listening concatenates four original part recordings rather than a studio master tape.
