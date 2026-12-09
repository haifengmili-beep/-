#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 跑/汪/扭屁股/啪叽/叮咚/号角/冲刺音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("arrive", 3.4), ("herd", 3.6), ("butt", 3.4), ("sploot", 3.4), ("smart", 3.6),
        ("queen", 3.4), ("zoom", 3.8), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 116 + 56 * (t / calm); beat = 60 / bpm / 2
        night = False
        add(note(mtof(melody[step % 16] - (12 if night else 0)), beat * 1.8, "sin"), t, 0.10)
        if not night: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 2 == 0 and step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["arrive", "herd", "butt", "sploot", "smart", "queen", "zoom", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

    def woof(t0, vol=0.4, f0=260):   # 合成的“汪”
        k = tt(0.22); env = np.minimum(1, k / 0.015) * np.exp(-k * 14)
        sig = np.sin(2 * np.pi * (f0 * (1 + 0.6 * np.exp(-k * 20))) * k) + 0.5 * np.sin(4 * np.pi * f0 * k)
        add((sig + 0.3 * rng.standard_normal(len(k))) * env, t0, vol)
    k = tt(0.5); add(np.sin(2 * np.pi * (300 - 220 * k) * k) * np.exp(-k * 4), STARTS["arrive"] + 0.45, 0.35)   # 落地 咚
    for j in range(12):  # 小短腿 哒哒哒
        k = tt(0.05); add(np.sin(2 * np.pi * 700 * k) * np.exp(-k * 80), STARTS["arrive"] + 0.9 + j * 0.19, 0.18)
    for j in range(6): woof(STARTS["herd"] + 0.4 + j * 0.5, 0.35, 250 + 30 * (j % 2))
    for j in range(6):   # 扭屁股 boing
        k = tt(0.25); add(np.sin(2 * np.pi * (220 + 260 * np.sin(k * 25)) * k) * np.exp(-k * 9), STARTS["butt"] + 0.9 + j * 0.3, 0.2)
    for j in range(4):   # 啪啪
        add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 90), STARTS["butt"] + 1.5 + j * 0.28, 0.3)
    k = tt(0.6); add(np.sin(2 * np.pi * (600 - 450 * k) * k) * np.exp(-k * 5), STARTS["sploot"] + 0.55, 0.3)   # 啪叽 下滑
    k = tt(0.6); add(np.sin(2 * np.pi * (500 - 380 * k) * k) * np.exp(-k * 5), STARTS["sploot"] + 1.75, 0.25)
    for t0 in (1.3, 2.1):  # 叮咚 (学会了)
        add(note(mtof(84), 0.5, "sin"), STARTS["smart"] + t0, 0.15); add(note(mtof(88), 0.6, "sin"), STARTS["smart"] + t0 + 0.12, 0.15)
    for j, m in enumerate([67, 72, 76, 79, 84]):  # 皇家号角
        add(note(mtof(m), 0.5, "sq"), STARTS["queen"] + 0.9 + j * 0.12, 0.08)
    for j in range(8):   # 冲刺 呼呼
        add(noise_sweep(0.25, 10), STARTS["zoom"] + 0.2 + j * 0.42, 0.3)
    woof(STARTS["zoom"] + 0.4, 0.4); woof(STARTS["end"] + 0.6, 0.3, 300)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
