import { webkit, devices } from "playwright";

const iPhone = devices["iPhone 13"];
const browser = await webkit.launch();
const context = await browser.newContext({ ...iPhone });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));

await page.goto("http://127.0.0.1:3000/exam/listening/L1-002?practice=1", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Start" }).click();

const result = await page.evaluate(async () => {
  const audio = document.querySelector("#listening-player") || document.querySelector("audio");
  if (!audio) return { ok: false, reason: "no audio element" };
  const started = Date.now();
  while (Date.now() - started < 8000) {
    if (audio.error) return { ok: false, reason: `media error ${audio.error.code}` };
    if (!audio.paused && audio.currentTime > 0) {
      return { ok: true, currentTime: audio.currentTime, src: audio.currentSrc, paused: audio.paused };
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return {
    ok: false,
    reason: "audio did not advance",
    paused: audio.paused,
    currentTime: audio.currentTime,
    src: audio.currentSrc,
    readyState: audio.readyState,
  };
});

await browser.close();
if (!result.ok) {
  console.error(JSON.stringify({ result, errors }, null, 2));
  process.exit(1);
}
console.log(JSON.stringify({ result, errors }, null, 2));
