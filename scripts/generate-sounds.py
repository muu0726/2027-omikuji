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
    decay_rate: float = 5.4,
    wrap: bool = False,
) -> None:
    r = rng or random
    buf_len = len(buf)
    start_i = int(start_s * SR)
    n = int(dur_s * SR)
    if buf_len <= 0 or n <= 0 or (not wrap and start_i >= buf_len):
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
        idx = (start_i + i) % buf_len if wrap else (start_i + i)
        if not wrap and idx >= buf_len:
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
            env = math.exp(-decay_rate * t)
        buf[idx] += y0 * env * amp


def apply_one_pole_highpass(buf: List[float], cutoff_hz: float) -> List[float]:
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    dt = 1.0 / SR
    alpha = rc / (rc + dt)
    out = [0.0] * len(buf)
    prev_x = 0.0
    prev_y = 0.0
    for i, x in enumerate(buf):
        y = alpha * (prev_y + x - prev_x)
        out[i] = y
        prev_x = x
        prev_y = y
    return out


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
    """
    2.40s seamlessly loopable recording of dozens of slender bamboo sticks
    colliding and rubbing inside a hollow hexagonal wooden cylinder.
    8 rhythmic half-strokes (4 full up-down shake cycles, ~0.30s per stroke).
    """
    rng = random.Random(202705)
    dur_s = 2.40
    buf = [0.0] * int(dur_s * SR)
    strokes = 8
    stroke_period = dur_s / strokes

    def add_bamboo_click(t_s: float, strength: float) -> None:
        # Primary slender bamboo flexural mode
        f_main = rng.uniform(1900.0, 3900.0)
        bandpass_noise_burst(
            buf,
            t_s,
            rng.uniform(0.010, 0.022),
            f_main,
            rng.uniform(11.0, 18.0),
            strength * rng.uniform(0.65, 1.15),
            attack_s=0.0008,
            rng=rng,
            decay_rate=7.5,
            wrap=True,
        )
        # Bright dry bamboo-skin transient
        f_skin = rng.uniform(3800.0, 6200.0)
        bandpass_noise_burst(
            buf,
            t_s + rng.uniform(0.0, 0.0012),
            rng.uniform(0.006, 0.014),
            f_skin,
            rng.uniform(7.0, 12.0),
            strength * rng.uniform(0.32, 0.62),
            attack_s=0.0008,
            rng=rng,
            decay_rate=7.8,
            wrap=True,
        )

    for s_idx in range(strokes):
        center = s_idx * stroke_period + stroke_period * 0.34 + rng.uniform(-0.018, 0.018)
        stroke_gain = 1.0 if s_idx % 2 == 0 else rng.uniform(0.84, 0.96)

        # Layer 2: Dry bamboo-on-bamboo sliding friction swelling on every stroke
        for g_idx in range(4):
            g_t = center - 0.045 + g_idx * rng.uniform(0.032, 0.046)
            g_env = 0.72 if g_idx in (0, 3) else 1.0
            bandpass_noise_burst(
                buf,
                g_t,
                rng.uniform(0.065, 0.13),
                rng.uniform(2600.0, 5800.0),
                rng.uniform(1.8, 3.2),
                rng.uniform(0.18, 0.30) * stroke_gain * g_env,
                attack_s=0.016,
                rng=rng,
                decay_rate=4.6,
                wrap=True,
            )

        # Layer 1a: Dense slender bamboo-on-bamboo micro-clicks clustered on each stroke
        cluster_hits = rng.randint(17, 22)
        for _ in range(cluster_hits):
            offset = rng.gauss(0.0, 0.048)
            offset = clamp(offset, -0.105, 0.125)
            prox = math.exp(-((offset / 0.075) ** 2))
            add_bamboo_click(center + offset, stroke_gain * (0.45 + 0.68 * prox))

        # Layer 1b: Continuous inter-stick trickle between strokes
        trickle_hits = rng.randint(5, 7)
        for tr_idx in range(trickle_hits):
            tr_t = (
                s_idx * stroke_period
                + stroke_period * 0.62
                + (tr_idx / trickle_hits) * (stroke_period * 0.50)
                + rng.uniform(-0.015, 0.015)
            )
            add_bamboo_click(tr_t, stroke_gain * rng.uniform(0.26, 0.52))

        # Layer 3: Subtle hollow hexagonal wooden wall resonance (2-4 per stroke)
        wall_hits = rng.randint(2, 4)
        for w_idx in range(wall_hits):
            w_t = center + w_idx * rng.uniform(0.024, 0.048) + rng.uniform(-0.015, 0.015)
            bandpass_noise_burst(
                buf,
                w_t,
                rng.uniform(0.028, 0.048),
                rng.uniform(680.0, 1150.0),
                rng.uniform(5.5, 8.5),
                rng.uniform(0.28, 0.50) * stroke_gain,
                attack_s=0.0018,
                rng=rng,
                decay_rate=6.2,
                wrap=True,
            )

    # Gentle high-pass cleanup (~220 Hz) to remove sub-bass mud
    return apply_one_pole_highpass(buf, 220.0)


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
