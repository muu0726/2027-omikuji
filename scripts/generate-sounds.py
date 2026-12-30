#!/usr/bin/env python3
"""
Generate lightweight, physically-modeled Japanese shrine omikuji audio assets:
- shake.m4a  : Dry wooden cylinder + bamboo sticks rustling & rattling
- drawer.m4a : Wooden drawer sliding friction + soft stop knock
- result.m4a : Crisp wooden clapper (hyoshigi) + shimmering kagura bell
Uses only Python stdlib + macOS `afconvert` (AAC 48kbps mono).
"""
import math
import os
import random
import struct
import subprocess
import tempfile
import wave
from typing import List, Optional

SR = 44100


def clamp(v: float, lo: float = -1.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def write_wav(path: str, samples: List[float]) -> None:
    peak = max((abs(s) for s in samples), default=1.0)
    norm = 0.88 / peak if peak > 0 else 1.0
    frames = bytearray()
    for s in samples:
        v = int(clamp(s * norm) * 32767)
        frames.extend(struct.pack("<h", v))
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(bytes(frames))


def bandpass_noise_burst(
    buf: List[float],
    start_s: float,
    dur_s: float,
    freq: float,
    q: float,
    amp: float,
    attack_s: float = 0.002,
    rng: Optional[random.Random] = None,
) -> None:
    r = rng or random
    start_i = int(start_s * SR)
    n = int(dur_s * SR)
    if start_i >= len(buf) or n <= 0:
        return
    # Robert Bristow-Johnson biquad bandpass coefficients
    w0 = 2.0 * math.pi * freq / SR
    alpha = math.sin(w0) / (2.0 * q)
    b0 = alpha
    b2 = -alpha
    a0 = 1.0 + alpha
    a1 = -2.0 * math.cos(w0)
    a2 = 1.0 - alpha
    b0 /= a0
    b2 /= a0
    a1 /= a0
    a2 /= a0

    x1 = x2 = y1 = y2 = 0.0
    att_n = max(1, int(attack_s * SR))
    prev_w = 0.0
    for i in range(n):
        idx = start_i + i
        if idx >= len(buf):
            break
        w = r.uniform(-1.0, 1.0)
        x0 = 0.78 * w + 0.22 * prev_w
        prev_w = w
        y0 = b0 * x0 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1 = x1, x0
        y2, y1 = y1, y0

        if i < att_n:
            env = i / att_n
        else:
            t = (i - att_n) / max(1, n - att_n)
            env = math.exp(-5.4 * t)
        buf[idx] += y0 * env * amp


def add_bell_partial(
    buf: List[float], start_s: float, dur_s: float, freq: float, amp: float, decay: float
) -> None:
    start_i = int(start_s * SR)
    n = int(dur_s * SR)
    att_n = max(1, int(0.008 * SR))
    for i in range(n):
        idx = start_i + i
        if idx >= len(buf):
            break
        t = i / SR
        f = freq * (1.0 - 0.003 * min(1.0, t / dur_s))
        env = (i / att_n) if i < att_n else math.exp(-decay * (t - att_n / SR))
        buf[idx] += math.sin(2.0 * math.pi * f * t) * env * amp


def make_shake() -> List[float]:
    rng = random.Random(202701)
    buf = [0.0] * int(0.42 * SR)
    # Primary lift rustle (bamboo friction)
    bandpass_noise_burst(buf, 0.002, 0.09, 2050, 2.3, 0.55, 0.012, rng)
    bandpass_noise_burst(buf, 0.012, 0.075, 3850, 3.1, 0.36, 0.01, rng)
    # Primary dry wooden cylinder + bamboo stick knocks
    for i in range(6):
        t = 0.004 + i * rng.uniform(0.013, 0.022)
        if i in (0, 2):
            bandpass_noise_burst(buf, t, 0.068, rng.uniform(440, 590), 7.2, rng.uniform(1.1, 1.45), 0.0018, rng)
        bandpass_noise_burst(buf, t, 0.036, rng.uniform(1180, 1680), 10.5, rng.uniform(0.85, 1.25), 0.0015, rng)
        if i % 2 == 0:
            bandpass_noise_burst(buf, t + 0.002, 0.018, rng.uniform(2300, 2950), 6.2, rng.uniform(0.35, 0.55), 0.0012, rng)
    # Tail drop rattle
    tail = 0.145
    bandpass_noise_burst(buf, tail, 0.08, 2280, 2.6, 0.34, 0.01, rng)
    for i in range(4):
        t = tail + i * rng.uniform(0.018, 0.028)
        bandpass_noise_burst(buf, t, 0.052, rng.uniform(480, 620), 6.8, rng.uniform(0.55, 0.8), 0.0018, rng)
        bandpass_noise_burst(buf, t + 0.002, 0.028, rng.uniform(1280, 1780), 11.0, rng.uniform(0.45, 0.7), 0.0015, rng)
    return buf


def make_drawer() -> List[float]:
    rng = random.Random(202702)
    dur = 0.56
    buf = [0.0] * int(dur * SR)
    # Smooth wooden friction sweep built from overlapping filtered grains
    steps = 16
    for i in range(steps):
        frac = i / max(1, steps - 1)
        t = frac * 0.38
        freq = 400 + 380 * math.sin(math.pi * frac) + rng.uniform(-35, 35)
        amp = 0.42 * (0.45 + 0.55 * math.sin(math.pi * frac))
        bandpass_noise_burst(buf, t, 0.085, freq, 2.7, amp, 0.018, rng)
        bandpass_noise_burst(buf, t + 0.004, 0.06, freq * 2.2, 3.4, amp * 0.28, 0.015, rng)
    # Final soft wooden stop knock
    bandpass_noise_burst(buf, 0.415, 0.075, 670, 7.6, 1.35, 0.0018, rng)
    bandpass_noise_burst(buf, 0.418, 0.036, 1320, 9.5, 0.65, 0.0015, rng)
    return buf


def make_result() -> List[float]:
    rng = random.Random(202703)
    buf = [0.0] * int(1.95 * SR)
    # Crisp hyoshigi wooden clapper
    bandpass_noise_burst(buf, 0.004, 0.095, 1440, 11.0, 2.1, 0.0015, rng)
    bandpass_noise_burst(buf, 0.004, 0.11, 720, 7.2, 1.3, 0.0018, rng)
    bandpass_noise_burst(buf, 0.006, 0.042, 2680, 6.5, 0.85, 0.0012, rng)
    # Shimmering kagura bell
    bs = 0.095
    for idx, off in enumerate((0.0, 0.032, 0.068)):
        bandpass_noise_burst(buf, bs + off, 0.18, 4300 + idx * 820, 4.0, 0.45 if idx == 0 else 0.25, 0.014, rng)
    partials = [
        (1975.5, 0.24, 1.85),
        (1982.0, 0.14, 1.95),
        (2637.0, 0.26, 2.15),
        (3520.0, 0.20, 2.45),
        (4698.6, 0.14, 2.9),
        (5919.9, 0.08, 3.4),
    ]
    for idx, (freq, amp, dec) in enumerate(partials):
        add_bell_partial(buf, bs + idx * 0.007, 1.78, freq, amp, dec)
    return buf


def encode_m4a(wav_path: str, out_path: str) -> None:
    subprocess.run(
        [
            "afconvert",
            "-f", "m4af",
            "-d", "aac",
            "-b", "48000",
            "-c", "1",
            wav_path,
            out_path,
        ],
        check=True,
    )


def main() -> None:
    out_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "sounds")
    os.makedirs(out_dir, exist_ok=True)
    jobs = [
        ("shake", make_shake()),
        ("drawer", make_drawer()),
        ("result", make_result()),
    ]
    with tempfile.TemporaryDirectory() as tmp:
        total = 0
        for name, samples in jobs:
            wav_path = os.path.join(tmp, f"{name}.wav")
            out_path = os.path.join(out_dir, f"{name}.m4a")
            write_wav(wav_path, samples)
            encode_m4a(wav_path, out_path)
            sz = os.path.getsize(out_path)
            total += sz
            print(f"Generated {out_path}: {sz} bytes")
        print(f"Total compressed audio size: {total} bytes ({total / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
