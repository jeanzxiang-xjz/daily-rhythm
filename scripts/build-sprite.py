#!/usr/bin/env python3
"""Cut the source clip (audio/day.mp3) into a sample sprite.

The clip is not an ambient loop. It is ~19 s of silence-separated events: dry
2.3 kHz ticks and tuned glass notes (B4 E5 F#5 A5 B5). The sprite keeps the
cleanest of each so the page can play them as wheel detents and state chimes.
WAV is used so the offsets in glass-sprite.json are exact (mp3 decoders differ
in how they trim encoder delay).

    python3 scripts/build-sprite.py
"""
import json, struct, subprocess, wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "audio" / "day.mp3"
SR = 44100
GAP = 0.05

TICKS = [7.26, 7.46, 11.06, 12.05, 12.35]
NOTES = [
    ("b4", 493.88, 13.60),
    ("e5", 659.26, 16.00),
    ("fs5", 739.99, 3.93),
    ("a5", 880.00, 2.83),
    ("b5", 987.77, 5.03),
]
PRE, TICK_LEN, NOTE_LEN, FADE = 0.006, 0.11, 0.95, 0.07

raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", str(SRC), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
    check=True, capture_output=True,
).stdout
x = np.frombuffer(raw, dtype=np.float32)


def cut(t, length, fade):
    seg = x[int((t - PRE) * SR): int((t - PRE + length) * SR)].copy()
    n = int(fade * SR)
    seg[-n:] *= np.linspace(1, 0, n) ** 2
    return seg


chunks, table, pos = [], {"rate": SR, "ticks": [], "notes": []}, 0.0


def put(seg):
    global pos
    start = pos
    chunks.append(seg)
    chunks.append(np.zeros(int(GAP * SR), dtype=np.float32))
    pos += len(seg) / SR + GAP
    return round(start, 4), round(len(seg) / SR, 4)


for t in TICKS:
    s, d = put(cut(t, TICK_LEN, 0.02))
    table["ticks"].append({"start": s, "dur": d})
for name, hz, t in NOTES:
    s, d = put(cut(t, NOTE_LEN, FADE))
    table["notes"].append({"id": name, "hz": hz, "start": s, "dur": d})

pcm = np.concatenate(chunks)
peak = float(np.max(np.abs(pcm)))
pcm = np.clip(pcm / peak * 0.89, -1, 1)
out = ROOT / "audio" / "glass-sprite.wav"
with wave.open(str(out), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((pcm * 32767).astype("<i2").tobytes())
(ROOT / "audio" / "glass-sprite.json").write_text(json.dumps(table, indent=1) + "\n")
print(out, out.stat().st_size, "bytes", round(pos, 2), "s")
