#!/usr/bin/env python3
"""程序合成配乐: 轻快的大调旋律 (越来越快) + 切场景 叮 + 落地 boing + 狗叫 汪 + 扔球 嗖 → 回家转温柔和弦 → 淡出."""
import os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
DURS = [3.0, 3.6, 3.6, 3.8, 4.2, 3.4]          # 与 web/scene.js 的 SCENES 一致
NAMES = ["title", "dog", "girl", "play", "home", "end"]
STARTS = dict(zip(NAMES, np.cumsum([0] + DURS[:-1])))
TOTAL = sum(DURS)
rng = np.random.default_rng(7)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR

def note(f, d, kind="sin"):
    k = tt(d); ph = 2 * np.pi * f * k
    w = {"sin": np.sin(ph), "tri": 2 / np.pi * np.arcsin(np.sin(ph)), "sq": np.sign(np.sin(ph)) * 0.5}[kind]
    env = np.minimum(1, k / 0.01) * np.exp(-k * 3.2 / max(d, 0.1))
    return w * env

def main(path):
    out = np.zeros(int((TOTAL + 2) * SR))
    def add(sig, t, g):
        i = int(t * SR); out[i:i + len(sig)] += sig[: len(out) - i] * g
    calm = STARTS["home"]
    melody = [72, 76, 79, 76, 74, 77, 81, 77, 76, 79, 84, 79, 77, 74, 71, 74]
    chords = [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)]
    t, step = 0.0, 0
    while t < calm - 0.1:
        bpm = 120 + 40 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.6, "tri"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "sin"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * 90 * np.exp(-k * 25) * k * 6) * np.exp(-k * 30), t, 0.3)   # 鼓
        if step % 2 == 1:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t, 0.04)                       # 沙锤
        t += beat; step += 1
    for n in NAMES[1:]:   # 切场景 叮
        add(note(mtof(96), 0.5), STARTS[n], 0.12); add(note(mtof(103), 0.5), STARTS[n] + 0.07, 0.10)
    def boing(t0):        # 从天而降落地
        k = tt(0.5); add(np.sin(2 * np.pi * (180 + 300 * k) * k) * np.exp(-k * 7), t0, 0.3)
    for n in ["dog", "girl", "home"]: boing(STARTS[n] + 0.3)
    def woof(t0):         # 合成 "汪": 快速下滑的带噪方波
        k = tt(0.22); f = 520 * np.exp(-k * 4)
        s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + rng.standard_normal(len(k)) * 0.15
        add(s * np.minimum(1, k / 0.01) * np.exp(-k * 14), t0, 0.22)
    for tw in [STARTS["title"] + 1.0, STARTS["dog"] + 1.0, STARTS["dog"] + 1.35, STARTS["play"] + 2.5, STARTS["end"] + 0.6]: woof(tw)
    k = tt(0.9); sweep = rng.standard_normal(len(k)) * np.sin(np.pi * k / 0.9) ** 2   # 扔球 嗖
    add(np.convolve(sweep, np.ones(30) / 30, "same"), STARTS["play"] + 0.5, 0.5)
    add(note(mtof(91), 0.2), STARTS["play"] + 1.55, 0.15)                              # 球落地 啵
    soft = [(64, 67, 72), (65, 69, 72), (62, 67, 71), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.0), calm + kk * 1.9 + jj * 0.12, 0.09)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
