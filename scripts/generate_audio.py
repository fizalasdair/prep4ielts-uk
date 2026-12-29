#!/usr/bin/env python3
"""Build static Listening MP3s with edge-tts and ffmpeg."""
from __future__ import annotations

import asyncio
import json
import subprocess
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
LISTENING = ROOT / "public" / "data" / "listening"
AUDIO = ROOT / "public" / "audio"

FEMALE = ["en-GB-SoniaNeural", "en-GB-LibbyNeural", "en-GB-HollieNeural"]
MALE = ["en-GB-RyanNeural", "en-GB-ThomasNeural", "en-GB-OliverNeural"]
AU = "en-AU-NatashaNeural"


def voice_for(speaker: dict, index: int, set_index: int) -> str:
    if set_index % 11 == 0 and index == 1:
        return AU
    pool = FEMALE if speaker.get("gender") == "female" else MALE
    return pool[(set_index + index) % len(pool)]


async def synth(text: str, voice: str, dest: Path) -> None:
    communicate = edge_tts.Communicate(text, voice, rate="-5%")
    await asyncio.wait_for(communicate.save(str(dest)), timeout=45)


def silence(dest: Path, seconds: float) -> None:
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
            "-t", f"{seconds:.2f}", "-c:a", "libmp3lame", "-b:a", "64k", str(dest),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def normalise(src: Path, dest: Path) -> None:
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src), "-ac", "1", "-ar", "24000",
            "-c:a", "libmp3lame", "-b:a", "64k", str(dest),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def concat(parts: list[Path], dest: Path) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as handle:
        for part in parts:
            handle.write(f"file '{part}'\n")
        list_path = handle.name
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", list_path, "-c", "copy", str(dest)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    Path(list_path).unlink(missing_ok=True)


async def build_one(path: Path, sem: asyncio.Semaphore) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    dest = AUDIO / f"{data['id']}.mp3"
    if dest.exists() and dest.stat().st_size > 1000:
        return
    set_index = int(data["id"].split("-")[1])
    speakers = {s["name"]: s for s in data["speakers"]}
    narrator = "en-GB-SoniaNeural" if data["part"] in (1, 3) else "en-GB-RyanNeural"
    part = data["part"]
    intro = {
        1: f"Part 1. You will hear a conversation about {data['title']}. First, you have some time to look at questions 1 to 10.",
        2: f"Part 2. You will hear a talk about {data['title']}. First, you have some time to look at questions 1 to 10.",
        3: f"Part 3. You will hear a discussion about {data['title']}. First, you have some time to look at questions 1 to 10.",
        4: f"Part 4. You will hear a lecture about {data['title']}. First, you have some time to look at questions 1 to 10.",
    }[part]
    reading_pause = 20 if part < 4 else 30

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        pieces: list[Path] = []

        async def add_speech(text: str, voice: str, name: str) -> Path:
            raw = tmp_path / f"{name}-raw.mp3"
            out = tmp_path / f"{name}.mp3"
            async with sem:
                for attempt in range(4):
                    try:
                        await synth(text, voice, raw)
                        break
                    except Exception:
                        if attempt == 3:
                            raise
                        await asyncio.sleep(1.5 * (attempt + 1))
            await asyncio.to_thread(normalise, raw, out)
            return out

        jobs = [add_speech(intro, narrator, "intro"), add_speech("Now listen carefully and answer questions 1 to 10.", narrator, "listen")]
        for i, turn in enumerate(data["transcript"]):
            speaker = speakers.get(turn["speaker"], {"gender": "female"})
            idx = list(speakers).index(turn["speaker"]) if turn["speaker"] in speakers else 0
            jobs.append(add_speech(turn["text"], voice_for(speaker, idx, set_index), f"t{i}"))
        jobs.append(add_speech(f"That is the end of Part {part}.", narrator, "end"))
        rendered = await asyncio.gather(*jobs)
        intro_mp3, listen_mp3, *rest = rendered
        turn_mp3s, end_mp3 = rest[:-1], rest[-1]
        pause = tmp_path / "read.mp3"
        silence(pause, reading_pause)
        gap = tmp_path / "gap.mp3"
        silence(gap, 0.55)
        pieces = [intro_mp3, pause, listen_mp3, gap]
        for clip in turn_mp3s:
            pieces.extend([clip, gap])
        pieces.append(end_mp3)
        AUDIO.mkdir(parents=True, exist_ok=True)
        concat(pieces, dest)
        print(f"wrote {dest.name} ({dest.stat().st_size} bytes)", flush=True)


async def main() -> None:
    AUDIO.mkdir(parents=True, exist_ok=True)
    files = sorted(LISTENING.glob("*.json"))
    sem = asyncio.Semaphore(10)
    await asyncio.gather(*(build_one(path, sem) for path in files))


if __name__ == "__main__":
    asyncio.run(main())
