#!/usr/bin/env python3
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
for path in sorted((ROOT / "public" / "data" / "listening").glob("*.json")):
    data = json.loads(path.read_text(encoding="utf-8"))
    audio = ROOT / "public" / "audio" / f"{data['id']}.mp3"
    probe = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(audio)],
        text=True,
    ).strip()
    data["audio"] = f"/audio/{data['id']}.mp3"
    data["audioDurationSeconds"] = round(float(probe), 2)
    path.write_text(json.dumps(data), encoding="utf-8")
print("stamped durations")
