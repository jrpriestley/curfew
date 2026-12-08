"""telly's calm sound, made here so it's ours: uv run --with numpy python tv/art/calm_sounds.py"""
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "telly/src/main/res/raw"


def room(x, mix=0.25):
    """A soft room: a few decaying echoes."""
    out = x.copy()
    for ms, g in ((37, 0.5), (53, 0.42), (71, 0.35), (97, 0.28), (131, 0.2)):
        d = int(RATE * ms / 1000)
        tail = np.zeros_like(x)
        tail[d:] = x[:-d] * g
        for _ in range(3):
            tail[d:] += tail[:-d] * 0.35
        out += tail * mix
    return out


def save(name, x, secs):
    x = x[: int(RATE * secs)]
    fade = int(RATE * 0.3)
    x[-fade:] *= np.linspace(1, 0, fade)
    x = x / np.max(np.abs(x)) * 0.35
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


t = np.arange(int(RATE * 4)) / RATE

# Pad: a warm chord that swells in and away.
env = np.minimum(t / 1.0, 1) * np.exp(-np.maximum(t - 1.4, 0) * 1.6)
pad = sum(np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t)
          for f in (220.0, 277.18, 329.63, 440.0))
save("calm_pad", room(pad * env, 0.35), 3.8)
