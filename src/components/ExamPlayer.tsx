"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { catalog, loadDictionary, loadListening, loadReading, loadWriting } from "@/lib/catalog";
import { saveResult } from "@/lib/results-store";
import { evaluateWriting } from "@/lib/writing-eval";
import { singleListeningSeconds } from "@/lib/listening-time";
import { flattenQuestions, type LoadedExam } from "@/lib/exam-session";
import { scaledBand, listeningBand, readingGtBand } from "@/lib/bands";
import { markPaper } from "@/lib/marking";
import {
  addAttempt,
  clearAutosave,
  markScenariosUsed,
  saveAutosave,
  upsertMistakes,
} from "@/lib/progress";
import { stopSpeech, voiceForSpeaker } from "@/lib/speech";
import type { Question, TestMode } from "@/lib/types";
import { MapView } from "./MapView";
import { useProgress } from "./ProgressProvider";
import { WritingStudio } from "./WritingStudio";

function formatTime(s: number) {
  const m = Math.floor(Math.max(0, s) / 60);
  const sec = Math.max(0, s) % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

async function loadExam(kind: string, id: string): Promise<LoadedExam> {
  if (kind === "listening") {
    const set = await loadListening(id);
    return {
      kind: "listening",
      title: set.title,
      scenarioIds: [set.id],
      questions: set.questions,
      listening: [set],
      durationSeconds: singleListeningSeconds(set.audioDurationSeconds ?? 8 * 60),
      reviewSeconds: 2 * 60,
      transferSeconds: 10 * 60,
    };
  }
  if (kind === "reading") {
    const set = await loadReading(id);
    const mins = set.section === 1 ? 20 : 20;
    return {
      kind: "reading",
      title: set.title,
      scenarioIds: [set.id],
      questions: set.questions,
      reading: [set],
      durationSeconds: mins * 60,
      reviewSeconds: 0,
      transferSeconds: 0,
    };
  }
  if (kind === "writing") {
    const set = await loadWriting(id);
    return {
      kind: "writing",
      title: set.title,
      scenarioIds: [set.id],
      questions: [],
      writing: [set],
      durationSeconds: (set.task === 1 ? 20 : 40) * 60,
      reviewSeconds: 0,
      transferSeconds: 0,
    };
  }
  const mock = catalog.mocks.find((m) => m.id === id);
  if (!mock) throw new Error("Unknown mock");
  if (kind === "mock-listening") {
    const sets = await Promise.all(mock.listeningIds.map(loadListening));
    return {
      kind: "mock-listening",
      title: `${mock.title} · Listening`,
      scenarioIds: mock.listeningIds,
      questions: flattenQuestions(sets),
      listening: sets,
      durationSeconds: 30 * 60,
      reviewSeconds: 2 * 60,
      transferSeconds: 10 * 60,
    };
  }
  if (kind === "mock-reading") {
    const sets = await Promise.all(mock.readingIds.map(loadReading));
    return {
      kind: "mock-reading",
      title: `${mock.title} · Reading`,
      scenarioIds: mock.readingIds,
      questions: flattenQuestions(sets),
      reading: sets,
      durationSeconds: 60 * 60,
      reviewSeconds: 0,
      transferSeconds: 0,
    };
  }
  const sets = await Promise.all(mock.writingIds.map(loadWriting));
  return {
    kind: "mock-writing",
    title: `${mock.title} · Writing`,
    scenarioIds: mock.writingIds,
    questions: [],
    writing: sets,
    durationSeconds: 60 * 60,
    reviewSeconds: 0,
    transferSeconds: 0,
  };
}

export function ExamPlayer({
  kind,
  id,
  practice,
}: {
  kind: string;
  id: string;
  practice: boolean;
}) {
  const router = useRouter();
  const { progress, setProgress, ready } = useProgress();
  const mode: TestMode = progress.mode ?? "computer";
  const examKey = `${kind}:${id}:${practice ? "p" : "e"}`;
  const [exam, setExam] = useState<LoadedExam | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [highlights, setHighlights] = useState<string[]>([]);
  const [writingText, setWritingText] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [phase, setPhase] = useState<"intro" | "test" | "review" | "transfer" | "done">("intro");
  const [audioState, setAudioState] = useState<"idle" | "playing" | "ended">("idle");
  const [showTranscript, setShowTranscript] = useState(false);
  const [speechNote, setSpeechNote] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [paperView, setPaperView] = useState<"booklet" | "sheet">("booklet");
  const startedAt = useRef<number>(Date.now());
  const playOnce = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playlistRef = useRef<string[]>([]);
  const playlistIndex = useRef(0);

  useEffect(() => {
    loadExam(kind, id)
      .then((loaded) => {
        if (loaded.kind === "listening" && loaded.listening?.[0]?.audioDurationSeconds) {
          loaded = {
            ...loaded,
            durationSeconds: singleListeningSeconds(loaded.listening[0].audioDurationSeconds),
          };
        }
        setExam(loaded);
        setRemaining(loaded.durationSeconds);
        const snap = progress.autosave[examKey];
        if (snap) {
          setAnswers(snap.answers);
          setFlags(snap.flags);
          setNotes(snap.notes);
          setHighlights(snap.highlights);
          setWritingText(snap.writingText);
          setRemaining(snap.remainingSeconds);
          if (snap.phase === "test" || snap.phase === "review" || snap.phase === "transfer") {
            setPhase(snap.phase);
          }
        }
      })
      .catch((e: Error) => setError(e.message));
    // restore from the autosave present when the exam loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, id, ready]);

  useEffect(() => {
    if (!exam || phase === "intro" || phase === "done") return;
    if (practice && exam.kind.includes("reading")) return;
    const t = window.setInterval(() => {
      setRemaining((s) => {
        if (s > 1) return s - 1;
        if (phase === "test" && exam.kind.includes("listening")) {
          if (mode === "computer") {
            setPhase("review");
            return exam.reviewSeconds;
          }
          setPhase("transfer");
          setPaperView("sheet");
          return exam.transferSeconds;
        }
        window.setTimeout(() => {
          void submit();
        }, 0);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam, phase, mode]);

  useEffect(() => {
    if (!exam || phase === "intro") return;
    const handle = window.setTimeout(() => {
      setProgress((p) =>
        saveAutosave(p, {
          examKey,
          answers,
          flags,
          notes,
          highlights,
          writingText,
          remainingSeconds: remaining,
          phase,
          updatedAt: new Date().toISOString(),
        }),
      );
    }, 400);
    return () => window.clearTimeout(handle);
  }, [answers, flags, notes, highlights, writingText, remaining, phase, exam, examKey, setProgress]);

  const finishListeningAudio = useCallback(() => {
    setAudioState("ended");
    if (!practice && exam?.kind.includes("listening")) {
      if (mode === "computer") {
        setPhase("review");
        setRemaining(exam.reviewSeconds);
      } else {
        setPhase("transfer");
        setRemaining(exam.transferSeconds);
        setPaperView("sheet");
      }
    }
  }, [exam, mode, practice]);

  const playSpeechFallback = useCallback(
    (allowReplay: boolean) => {
      if (!exam?.listening || typeof window === "undefined") return;
      if (!allowReplay && playOnce.current) return;
      playOnce.current = true;
      stopSpeech();
      if (!window.speechSynthesis) {
        setSpeechNote("This browser cannot play speech. Open practice mode to read the transcript, or try another browser.");
        setAudioState("ended");
        if (practice) setShowTranscript(true);
        return;
      }
      window.speechSynthesis.getVoices();
      const turns = exam.listening.flatMap((set) =>
        set.transcript.map((turn) => ({ ...turn, speakers: set.speakers })),
      );
      let i = 0;
      setAudioState("playing");
      const speakNext = () => {
        if (i >= turns.length) {
          finishListeningAudio();
          return;
        }
        const turn = turns[i++];
        const u = new SpeechSynthesisUtterance(turn.text);
        u.lang = "en-GB";
        const idx = Math.max(
          0,
          turn.speakers.findIndex((s) => s.name === turn.speaker),
        );
        const gender = turn.speakers[idx]?.gender ?? "female";
        const voice = voiceForSpeaker(idx, gender);
        if (voice) u.voice = voice;
        u.rate = 0.95;
        u.onend = speakNext;
        u.onerror = () => {
          setSpeechNote("Speech playback failed on this device. The timer continues. Practice mode can show the transcript.");
          if (practice) setShowTranscript(true);
          speakNext();
        };
        window.speechSynthesis.speak(u);
      };
      speakNext();
    },
    [exam, finishListeningAudio, practice],
  );

  const playListening = useCallback(
    (allowReplay: boolean) => {
      if (!exam?.listening || typeof window === "undefined") return;
      if (!allowReplay && playOnce.current) return;
      playOnce.current = true;
      stopSpeech();
      const files = exam.listening.map((set) => set.audio ?? `/audio/${set.id}.mp3`);
      playlistRef.current = files;
      playlistIndex.current = 0;
      let audio = document.getElementById("listening-player") as HTMLAudioElement | null;
      if (!audio) {
        audio = document.createElement("audio");
        audio.id = "listening-player";
        audio.setAttribute("playsinline", "true");
        document.body.appendChild(audio);
      }
      audioRef.current = audio;
      audio.controls = practice;
      audio.onended = () => {
        const next = playlistIndex.current + 1;
        if (next < playlistRef.current.length && audioRef.current) {
          playlistIndex.current = next;
          audioRef.current.src = playlistRef.current[next];
          void audioRef.current.play();
          return;
        }
        finishListeningAudio();
      };
      audio.onerror = () => {
        setSpeechNote("The recording file failed to load, so the browser voice is being used instead.");
        playSpeechFallback(true);
      };
      setSpeechNote(null);
      setAudioState("playing");
      audio.src = files[0];
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch(() => {
          setSpeechNote("The recording could not start, so the browser voice is being used instead.");
          playSpeechFallback(true);
        });
      }
    },
    [exam, finishListeningAudio, playSpeechFallback, practice],
  );

  useEffect(() => () => stopSpeech(), []);

  useEffect(() => {
    if (phase === "intro" || !exam?.listening) return;
    const banner = document.getElementById("listening-banner");
    const player = document.getElementById("listening-player");
    if (banner && player && player.parentElement !== banner) {
      player.className = practice ? "mt-1 w-full" : "hidden";
      banner.appendChild(player);
    }
  }, [phase, exam, practice]);

  const questions = exam?.questions ?? [];
  const q = questions[current];

  const fontClass =
    progress.settings.fontSize === "large"
      ? "text-lg"
      : progress.settings.fontSize === "small"
        ? "text-sm"
        : "text-base";
  const contrastClass =
    progress.settings.contrast === "high"
      ? "contrast-high"
      : progress.settings.contrast === "yellow"
        ? "contrast-yellow"
        : "";

  async function submit() {
    if (!exam) return;
    stopSpeech();
    setPhase("done");
    const durationSeconds = Math.round((Date.now() - startedAt.current) / 1000);
    if (exam.writing) {
      const attemptId = `att-${Date.now()}`;
      const dictionary = await loadDictionary().catch(() => new Set<string>());
      const writingBands: Record<string, number> = {};
      for (const prompt of exam.writing) {
        writingBands[prompt.id] = evaluateWriting({
          text: writingText[prompt.id] ?? "",
          task: prompt.task,
          minWords: prompt.minWords,
          bullets: prompt.bullets,
          formality: prompt.formality,
          dictionary,
        }).estimatedBand;
      }
      const bandValues = Object.values(writingBands);
      const writingBand =
        bandValues.length === 0
          ? null
          : Math.round((bandValues.reduce((a, b) => a + b, 0) / bandValues.length) * 2) / 2;
      const payload = { exam, answers, writingText, writingBands, band: writingBand, practice, mode, durationSeconds };
      sessionStorage.setItem(`result-${attemptId}`, JSON.stringify(payload));
      saveResult(attemptId, payload);
      setProgress((p) =>
        clearAutosave(
          addAttempt(markScenariosUsed(p, exam.scenarioIds), {
            id: attemptId,
            createdAt: new Date().toISOString(),
            skill: exam.kind.startsWith("mock") ? "mock-writing" : "writing",
            mode,
            practiceMode: practice ? "practice" : "exam",
            scenarioIds: exam.scenarioIds,
            title: exam.title,
            rawScore: 0,
            maxScore: 0,
            band: writingBand,
            answers,
            writingText,
            durationSeconds,
            questionTypes: [],
          }),
          examKey,
        ),
      );
      router.push(`/results/${attemptId}`);
      return;
    }
    const { marked, rawScore, maxScore } = markPaper(questions, answers);
    const skill = exam.kind.includes("listening") ? "listening" : "reading";
    const band =
      maxScore === 40
        ? skill === "listening"
          ? listeningBand(rawScore)
          : readingGtBand(rawScore)
        : scaledBand(skill, rawScore, maxScore);
    const attemptId = `att-${Date.now()}`;
    const payload = { exam, answers, marked, rawScore, maxScore, band, practice, mode, durationSeconds };
    sessionStorage.setItem(`result-${attemptId}`, JSON.stringify(payload));
    saveResult(attemptId, payload);
    const misses = marked
      .filter((m) => !m.correct)
      .map((m) => ({
        questionId: m.question.id,
        scenarioId: exam.scenarioIds[0],
        skill: skill as "listening" | "reading",
        questionType: m.question.type,
        prompt: m.question.prompt,
        given: m.given,
        answer: m.question.answer,
        evidence: m.question.explanation.evidence,
        trap: m.question.explanation.trap,
      }));
    setProgress((p) =>
      clearAutosave(
        upsertMistakes(
          addAttempt(markScenariosUsed(p, exam.scenarioIds), {
            id: attemptId,
            createdAt: new Date().toISOString(),
            skill: exam.kind.startsWith("mock")
              ? skill === "listening"
                ? "mock-listening"
                : "mock-reading"
              : skill,
            mode,
            practiceMode: practice ? "practice" : "exam",
            scenarioIds: exam.scenarioIds,
            title: exam.title,
            rawScore,
            maxScore,
            band,
            answers,
            durationSeconds,
            questionTypes: [...new Set(questions.map((qq) => qq.type))],
          }),
          misses,
        ),
        examKey,
      ),
    );
    router.push(`/results/${attemptId}`);
  }

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (!exam || !ready) return <p className="p-6">Loading test…</p>;

  if (phase === "intro") {
    return (
      <main className={`mx-auto max-w-3xl px-4 py-10 ${mode === "paper" ? "exam-paper" : "exam-computer"}`}>
        {exam.listening && (
          <audio ref={audioRef} className="hidden" preload="auto" playsInline />
        )}
        <p className="text-sm uppercase tracking-wide">{mode === "computer" ? "Computer-delivered" : "Paper-based"} · {practice ? "Practice mode" : "Exam mode"}</p>
        <h1 className="mt-2 font-serif text-3xl">{exam.title}</h1>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-slate-700">
          <li>
            {practice && exam.kind.includes("reading")
              ? "This practice set is untimed."
              : exam.kind === "listening"
                ? `Listening time: ${formatTime(exam.durationSeconds)}. This covers the recording, including the reading pauses.`
                : `Time allowed: ${formatTime(exam.durationSeconds)}`}
          </li>
          {exam.kind.includes("listening") && (
            <li>
              Audio plays {practice ? "and may be replayed in practice mode" : "once only, with no pause"}.
              {mode === "computer"
                ? " After the recording ends, you then have a separate 2 minutes to check your answers."
                : " After the recording ends, you then have a separate 10 minutes to transfer your answers."}
            </li>
          )}
          {practice && exam.kind.includes("reading") && (
            <li>Practice mode is untimed. After you answer, you can check the correct answer and the evidence.</li>
          )}
          {exam.kind.includes("reading") && mode === "paper" && (
            <li>
              Write answers on the answer sheet during this {Math.round(exam.durationSeconds / 60)}-minute paper. There is no extra transfer time.
            </li>
          )}
          {exam.writing && mode === "paper" && <li>Write in the lined booklet. The word count is shown only after you submit.</li>}
        </ul>
        <button
          type="button"
          className="mt-6 rounded-lg bg-teal-900 px-4 py-2 text-white"
          onClick={() => {
            startedAt.current = Date.now();
            setPhase("test");
            if (exam.listening) playListening(practice);
          }}
        >
          Start
        </button>
      </main>
    );
  }

  if (exam.writing) {
    return (
      <WritingStudio
        prompts={exam.writing}
        mode={mode}
        remaining={remaining}
        values={writingText}
        handwriting={progress.settings.handwriting}
        onHandwritingChange={(value) =>
          setProgress((p) => ({ ...p, settings: { ...p.settings, handwriting: value } }))
        }
        onChange={setWritingText}
        onSubmit={() => void submit()}
      />
    );
  }

  const listening = exam.listening;
  const reading = exam.reading;

  return (
    <div className={`min-h-screen ${mode === "paper" ? "exam-paper" : "exam-computer"} ${contrastClass} ${fontClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f3d4c] px-3 py-2 text-white">
        <div>
          <p className="text-sm font-semibold">{exam.title}</p>
          <p className="text-xs text-teal-100">
            {practice && exam.kind.includes("reading")
            ? "Practice mode · untimed"
            : `${phase === "review" ? "Review time" : phase === "transfer" ? "Transfer time" : "Time remaining"} · ${formatTime(remaining)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {mode === "computer" && (
            <>
              <label>
                Font
                <select
                  className="ml-1 rounded bg-white px-1 text-black"
                  value={progress.settings.fontSize}
                  onChange={(e) =>
                    setProgress((p) => ({
                      ...p,
                      settings: { ...p.settings, fontSize: e.target.value as "small" | "medium" | "large" },
                    }))
                  }
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
              </label>
              <label>
                Contrast
                <select
                  className="ml-1 rounded bg-white px-1 text-black"
                  value={progress.settings.contrast}
                  onChange={(e) =>
                    setProgress((p) => ({
                      ...p,
                      settings: { ...p.settings, contrast: e.target.value as "standard" | "high" | "yellow" },
                    }))
                  }
                >
                  <option value="standard">Standard</option>
                  <option value="high">High</option>
                  <option value="yellow">Yellow</option>
                </select>
              </label>
            </>
          )}
          {practice && listening && (
            <button type="button" className="rounded bg-white/15 px-2 py-1" onClick={() => playListening(true)}>
              Replay audio
            </button>
          )}
          {practice && listening && (
            <button type="button" className="rounded bg-white/15 px-2 py-1" onClick={() => setShowTranscript((s) => !s)}>
              {showTranscript ? "Hide transcript" : "Show transcript"}
            </button>
          )}
          <button type="button" className="rounded bg-amber-500 px-3 py-1 font-semibold text-black" onClick={() => void submit()}>
            Submit
          </button>
        </div>
      </div>

      {listening && (
        <div id="listening-banner" className="bg-amber-100 px-3 py-1 text-sm">
          <p>
            Audio: {audioState === "playing" ? (practice ? "playing" : "playing — exam mode cannot be paused") : audioState === "ended" ? "finished" : "ready"}
            {speechNote ? ` · ${speechNote}` : ""}
          </p>
          <audio
            ref={audioRef}
            className="hidden"
            controls={practice}
            preload="auto"
            playsInline
            onEnded={() => {
              const next = playlistIndex.current + 1;
              if (next < playlistRef.current.length && audioRef.current) {
                playlistIndex.current = next;
                audioRef.current.src = playlistRef.current[next];
                void audioRef.current.play();
                return;
              }
              finishListeningAudio();
            }}
            onPause={() => {
              if (!practice && audioState === "playing" && audioRef.current && !audioRef.current.ended) {
                void audioRef.current.play();
              }
            }}
            onSeeking={() => {
              if (!practice && audioRef.current && audioState === "playing") {
                const audio = audioRef.current;
                if (Math.abs(audio.currentTime - (audio.dataset.lockedTime ? Number(audio.dataset.lockedTime) : audio.currentTime)) > 1.25) {
                  audio.currentTime = Number(audio.dataset.lockedTime ?? audio.currentTime);
                }
              }
            }}
            onTimeUpdate={() => {
              if (!practice && audioRef.current) {
                audioRef.current.dataset.lockedTime = String(audioRef.current.currentTime);
              }
            }}
            onError={() => {
              setSpeechNote("The recording file failed to load, so the browser voice is being used instead.");
              playSpeechFallback(true);
            }}
          />
        </div>
      )}

      {mode === "paper" && (
        <div className="flex gap-2 px-3 py-2">
          <button type="button" className={`rounded px-3 py-1 ${paperView === "booklet" ? "bg-teal-900 text-white" : "bg-white"}`} onClick={() => setPaperView("booklet")}>
            Question booklet
          </button>
          <button type="button" className={`rounded px-3 py-1 ${paperView === "sheet" ? "bg-teal-900 text-white" : "bg-white"}`} onClick={() => setPaperView("sheet")}>
            Answer sheet
          </button>
        </div>
      )}

      <div className={`grid gap-3 p-3 pb-28 ${mode === "computer" && reading ? "lg:grid-cols-2" : ""}`}>
        {(mode === "computer" || paperView === "booklet") && (
          <section className={`${mode === "paper" ? "min-h-[70vh]" : "max-h-[70vh] overflow-auto"} rounded-lg bg-white p-4 pb-16 shadow-sm`}>
            {mode === "computer" && <p className="mb-2 text-xs text-slate-500">Scroll this panel to read the full text.</p>}
            {reading?.map((set) => (
              <article key={set.id} className="mb-6">
                <h2 className="font-serif text-xl">{set.title}</h2>
                <p className="text-sm text-slate-600">{set.instructions}</p>
                {set.texts.map((t) => (
                  <div key={t.id} className="mt-3">
                    <h3 className="font-semibold">{t.title}</h3>
                    <PassageText
                      text={t.body}
                      highlights={highlights}
                      enabled={mode === "computer"}
                      onHighlight={(snippet) => setHighlights((h) => [...h, snippet])}
                    />
                  </div>
                ))}
              </article>
            ))}
            {listening?.map((set) => (
              <article key={set.id} className="mb-6">
                <h2 className="font-serif text-xl">{set.title}</h2>
                <p className="text-sm">{set.instructions}</p>
                {set.map && <MapView map={set.map} />}
                {showTranscript && (
                  <div className="mt-3 rounded bg-slate-50 p-3 text-sm">
                    {set.transcript.map((t, i) => (
                      <p key={i}>
                        <strong>{t.speaker}:</strong> {t.text}
                      </p>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {mode === "paper" &&
              questions.map((question) => (
                <div key={question.id} className="mt-4 border-t pt-3">
                  <p className="font-semibold">
                    {question.number}. {question.prompt}
                  </p>
                  {question.options && (
                    <ul className="mt-1 text-sm">
                      {question.options.map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ul>
                  )}
                  {practice && reading && (
                    <div className="mt-2 text-sm">
                      <button type="button" className="underline" onClick={() => setChecked((c) => ({ ...c, [question.id]: true }))}>
                        Check this answer
                      </button>
                      {checked[question.id] && (
                        <p className="mt-1">
                          Answer: {question.answer}. Evidence: {question.explanation.evidence}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
          </section>
        )}

        {(mode === "computer" && reading) || (mode === "paper" && paperView === "sheet") ? (
          <section className={`${mode === "paper" ? "min-h-[70vh]" : "max-h-[70vh] overflow-auto"} rounded-lg bg-white p-4 pb-16 shadow-sm`}>
            {mode === "paper" && paperView === "sheet" ? (
              <AnswerSheet questions={questions} answers={answers} onAnswer={(qid, v) => setAnswers((a) => ({ ...a, [qid]: v }))} />
            ) : (
              q && (
                <QuestionCard
                  question={q}
                  value={answers[q.id] ?? ""}
                  flagged={flags.includes(q.id)}
                  note={notes[q.id] ?? ""}
                  onAnswer={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                  onFlag={() =>
                    setFlags((f) => (f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id]))
                  }
                  onNote={(v) => setNotes((n) => ({ ...n, [q.id]: v }))}
                  computer
                  practiceCheck={practice && Boolean(reading)}
                  revealed={Boolean(checked[q.id])}
                  onCheck={() => setChecked((c) => ({ ...c, [q.id]: true }))}
                />
              )
            )}
          </section>
        ) : null}

        {mode === "computer" && listening && (
          <section className="rounded-lg bg-white p-4 shadow-sm">
            {q && (
              <QuestionCard
                question={q}
                value={answers[q.id] ?? ""}
                flagged={flags.includes(q.id)}
                note={notes[q.id] ?? ""}
                onAnswer={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                onFlag={() =>
                  setFlags((f) => (f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id]))
                }
                onNote={(v) => setNotes((n) => ({ ...n, [q.id]: v }))}
                computer
              />
            )}
          </section>
        )}
      </div>

      {mode === "computer" && (
        <nav className="sticky bottom-0 border-t bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" aria-label="Question navigator">
          <button type="button" className="mb-2 text-sm underline md:hidden" onClick={() => setNavOpen((open) => !open)}>
            {navOpen ? "Hide question numbers" : "Show question numbers"}
          </button>
          <div className={`flex flex-wrap gap-1 ${navOpen ? "" : "hidden md:flex"}`}>
          {questions.map((question, i) => {
            const answered = Boolean(answers[question.id]);
            const flagged = flags.includes(question.id);
            return (
              <button
                key={question.id}
                type="button"
                onClick={() => setCurrent(i)}
                className={`h-8 w-8 rounded border text-xs ${i === current ? "border-teal-900 bg-teal-900 text-white" : answered ? "bg-teal-100" : "bg-white"} ${flagged ? "ring-2 ring-amber-500" : ""}`}
              >
                {question.number}
              </button>
            );
          })}
          </div>
        </nav>
      )}
    </div>
  );
}

function PassageText({
  text,
  highlights,
  enabled,
  onHighlight,
}: {
  text: string;
  highlights: string[];
  enabled: boolean;
  onHighlight: (s: string) => void;
}) {
  return (
    <div
      className="mt-2 whitespace-pre-wrap leading-7"
      onMouseUp={() => {
        if (!enabled) return;
        const sel = window.getSelection()?.toString().trim();
        if (sel) onHighlight(sel);
      }}
    >
      {text.split("\n").map((line, i) => {
        const marked = highlights.some((h) => line.includes(h));
        return (
          <p key={i} className={marked ? "bg-yellow-200" : ""}>
            {line}
          </p>
        );
      })}
    </div>
  );
}

function QuestionCard({
  question,
  value,
  flagged,
  note,
  onAnswer,
  onFlag,
  onNote,
  computer,
  practiceCheck,
  revealed,
  onCheck,
}: {
  question: Question;
  value: string;
  flagged: boolean;
  note: string;
  onAnswer: (v: string) => void;
  onFlag: () => void;
  onNote: (v: string) => void;
  computer: boolean;
  practiceCheck?: boolean;
  revealed?: boolean;
  onCheck?: () => void;
}) {
  return (
    <div>
      <p className="text-sm text-slate-500">Question {question.number}</p>
      <p className="font-semibold">{question.prompt}</p>
      {question.wordLimit && <p className="text-xs text-slate-500">Word limit: {question.wordLimit}</p>}
      {question.options ? (
        <fieldset className="mt-2 space-y-1">
          {question.options.map((opt) => {
            const letter = opt.trim().charAt(0);
            const multi = question.type === "mcq-multiple";
            const checked = multi ? value.split(",").includes(letter) : value === letter || value === opt;
            return (
              <label key={opt} className="flex gap-2">
                <input
                  type={multi ? "checkbox" : "radio"}
                  name={question.id}
                  checked={checked}
                  onChange={() => {
                    if (!multi) onAnswer(letter);
                    else {
                      const set = new Set(value.split(",").filter(Boolean));
                      if (set.has(letter)) set.delete(letter);
                      else set.add(letter);
                      onAnswer([...set].sort().join(","));
                    }
                  }}
                />
                <span>{opt}</span>
              </label>
            );
          })}
        </fieldset>
      ) : question.type.includes("true-false") || question.type.includes("yes-no") ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {(question.type.includes("yes-no") ? ["YES", "NO", "NOT GIVEN"] : ["TRUE", "FALSE", "NOT GIVEN"]).map((opt) => (
            <button
              key={opt}
              type="button"
              className={`rounded border px-3 py-1 ${value === opt ? "bg-teal-900 text-white" : "bg-white"}`}
              onClick={() => onAnswer(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
      ) : (
        <input
          className="mt-2 w-full rounded border px-2 py-1"
          value={value}
          onChange={(e) => onAnswer(e.target.value)}
          aria-label={`Answer for question ${question.number}`}
        />
      )}
      {practiceCheck && (
        <div className="mt-3 rounded bg-amber-50 p-2 text-sm">
          <button type="button" className="underline" onClick={onCheck}>
            Check this answer
          </button>
          {revealed && (
            <p className="mt-2">
              Answer: {question.answer}. Evidence: {question.explanation.evidence}
            </p>
          )}
        </div>
      )}
      {computer && (
        <div className="mt-3 flex flex-col gap-2">
          <button type="button" className="self-start text-sm underline" onClick={onFlag}>
            {flagged ? "Unflag" : "Flag for review"}
          </button>
          <label className="text-sm">
            Note
            <textarea className="mt-1 w-full rounded border p-2" rows={2} value={note} onChange={(e) => onNote(e.target.value)} />
          </label>
        </div>
      )}
    </div>
  );
}

function AnswerSheet({
  questions,
  answers,
  onAnswer,
}: {
  questions: Question[];
  answers: Record<string, string>;
  onAnswer: (id: string, v: string) => void;
}) {
  return (
    <div>
      <h2 className="font-serif text-xl">Answer sheet</h2>
      <p className="text-sm text-slate-600">Write as on paper. Spelling and capital letters matter for names.</p>
      <ol className="mt-3 space-y-2">
        {questions.map((q) => (
          <li key={q.id} className="flex items-center gap-2">
            <span className="w-8 text-sm">{q.number}.</span>
            <input
              className="flex-1 rounded border px-2 py-1"
              value={answers[q.id] ?? ""}
              onChange={(e) => onAnswer(q.id, e.target.value)}
              aria-label={`Answer sheet question ${q.number}`}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
