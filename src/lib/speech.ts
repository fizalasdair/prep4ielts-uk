export function pickGbVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const voices = window.speechSynthesis.getVoices();
  const gb = voices.filter((v) => v.lang.toLowerCase().startsWith("en-gb"));
  if (gb.length) return gb;
  return voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
}

export function voiceForSpeaker(
  speakerIndex: number,
  gender: "male" | "female",
): SpeechSynthesisVoice | null {
  const voices = pickGbVoices();
  if (!voices.length) return null;
  const gendered = voices.filter((v) => {
    const n = v.name.toLowerCase();
    if (gender === "female") return /female|woman|susan|hazel|serena|kate|libby|sonia/.test(n);
    return /male|man|george|ryan|daniel|thomas|arthur/.test(n);
  });
  const pool = gendered.length ? gendered : voices;
  return pool[speakerIndex % pool.length] ?? voices[0];
}

export function stopSpeech(): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
}
