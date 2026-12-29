/** Published IELTS conversion tables (approximate, as used for practice). */

export function listeningBand(raw: number): number {
  if (raw >= 39) return 9;
  if (raw >= 37) return 8.5;
  if (raw >= 35) return 8;
  if (raw >= 32) return 7.5;
  if (raw >= 30) return 7;
  if (raw >= 26) return 6.5;
  if (raw >= 23) return 6;
  if (raw >= 18) return 5.5;
  if (raw >= 16) return 5;
  if (raw >= 13) return 4.5;
  if (raw >= 10) return 4;
  if (raw >= 6) return 3.5;
  if (raw >= 4) return 3;
  return raw > 0 ? 2.5 : 0;
}

/** General Training Reading conversion (not Academic). */
export function readingGtBand(raw: number): number {
  if (raw >= 39) return 9;
  if (raw >= 37) return 8.5;
  if (raw >= 36) return 8;
  if (raw >= 34) return 7.5;
  if (raw >= 32) return 7;
  if (raw >= 30) return 6.5;
  if (raw >= 27) return 6;
  if (raw >= 23) return 5.5;
  if (raw >= 19) return 5;
  if (raw >= 15) return 4.5;
  if (raw >= 12) return 4;
  if (raw >= 9) return 3.5;
  if (raw >= 6) return 3;
  return raw > 0 ? 2.5 : 0;
}

/** Scale a drill score onto a 40-mark paper, then convert. */
export function scaledBand(
  skill: "listening" | "reading",
  raw: number,
  maxScore: number,
): number {
  if (maxScore <= 0) return 0;
  const scaled = Math.round((raw / maxScore) * 40);
  return skill === "listening" ? listeningBand(scaled) : readingGtBand(scaled);
}

export function overallBand(scores: number[]): number {
  if (scores.length === 0) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(avg * 2) / 2;
}

export function bandLabel(band: number): string {
  return band.toFixed(1);
}

export const TARGET = {
  examDate: "2027-02-06",
  overall: 7.0,
  minimum: 6.5,
  testType: "IELTS General Training (UKVI)",
} as const;
