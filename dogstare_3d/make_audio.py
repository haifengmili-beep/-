#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 俏皮拨弦 → 越来越快越紧张, 切场景 叮, 吃鸡腿咔嚓/歪头/口水/拍拍/震屏音效, 温暖段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("track", 3.3), ("tilt", 3.2), ("puppy", 3.6), ("chin", 3.3), ("paw", 3.2),
        ("max", 3.8), ("why", 5.0), ("back", 5.2), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", dec=3.5):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "pluck": s = np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + 0.4 * np.sin(4 * np.pi * f * t) * np.exp(-t * 14)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.008) * np.exp(-t * dec)

    def noise(d, smooth=8, dec=40):
        k = tt(d); return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.exp(-k * dec)

    def crunch(t0):   # 咬鸡腿 咔嚓
        for j in range(3): add(noise(0.06, 3, 60), t0 + j * 0.07, 0.35)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 72, 69, 67, 64, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.15:
        bpm = 112 + 70 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.6, "pluck", 2), t, 0.16)
        if step % 2 == 1: add(note(mtof(melody[(step + 3) % 16] + 12), beat, "sq", 6), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
            k = tt(0.12); add(np.sin(2 * np.pi * (85 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.32)
        if step % 2 == 0: add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t + beat, 0.035)
        t += beat; step += 1
    for name in ["track", "tilt", "puppy", "chin", "paw", "max", "why", "back"]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.11); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.09)
    crunch(STARTS["track"] + 0.4); crunch(STARTS["tilt"] + 0.35); crunch(1.2)
    for j in range(5):   # 头左右转 嗖嗖
        k = tt(0.25); add(np.convolve(rng.standard_normal(len(k)), np.ones(30) / 30, "same") * np.sin(np.pi * k / 0.25), STARTS["track"] + 1.0 + j * 0.87, 0.5)
    for j in range(2):   # 歪头 boing
        k = tt(0.4); add(np.sin(2 * np.pi * (300 + 250 * np.sin(k * 20)) * k) * np.exp(-k * 6), STARTS["tilt"] + 1.0 + j * 1.2, 0.18)
    for j, m in enumerate([84, 88, 91, 96]):   # 狗狗眼 闪闪
        add(note(mtof(m), 0.6, "sin", 4), STARTS["puppy"] + 0.45 + j * 0.08, 0.08)
    for j in range(3):   # 口水 滴
        k = tt(0.15); add(np.sin(2 * np.pi * (900 - 2500 * k) * k) * np.exp(-k * 25), STARTS["chin"] + 1.6 + j * 0.6, 0.25)
    for j in range(5):   # 拍拍
        k = tt(0.08); add(np.sin(2 * np.pi * 180 * k) * np.exp(-k * 50) + noise(0.08, 4, 70) * 0.5, STARTS["paw"] + 0.6 + j * 0.57 + 0.29, 0.4)
    # 终极盯: 冲击鼓 + 上升音
    k = tt(0.5); add(np.sin(2 * np.pi * (60 * np.exp(-k * 4)) * k * 4) * np.exp(-k * 5), STARTS["max"], 0.6)
    k = tt(1.4); add(np.sin(2 * np.pi * (200 + 500 * k) * k) * 0.5 * np.minimum(1, k * 3) * np.exp(-k * 0.5), STARTS["max"] + 0.05, 0.12)
    k = tt(0.6); add(np.sin(2 * np.pi * (500 - 300 * k) * k) * np.exp(-k * 4), STARTS["max"] + 1.6, 0.2)   # 藏到背后 咻
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.0, "sin", 1.6), calm + kk * 1.7 + jj * 0.12, 0.09)
        add(note(mtof(ch[-1] + 12), 1.0, "pluck", 2), calm + kk * 1.7 + 0.85, 0.07)
    crunch(STARTS["back"] + 1.65)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
