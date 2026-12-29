export function singleListeningSeconds(
  audioDurationSeconds: number,
  mode: "computer" | "paper",
): number {
  const readingTime = 30;
  const ending = mode === "computer" ? 2 * 60 : 10 * 60;
  return Math.ceil(audioDurationSeconds) + readingTime + ending;
}
