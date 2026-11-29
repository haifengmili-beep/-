#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快越热, 每箭 嘣+嗖, 太阳躲开 嘿嘿, 河水嘶嘶, 煎蛋滋滋, 科普段转温柔和弦, 太阳回家叮铃铃, 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("s1", 3.4), ("s3", 3.4), ("s5", 3.4), ("s7", 3.4), ("s9", 3.8), ("why", 4.8), ("twist", 5.4), ("end", 3.8)]
SHOTS = {"s1": [0.9], "s3": [0.6, 1.9], "s5": [0.6, 1.9], "s7": [0.6, 1.9], "s9": [0.5, 1.5]}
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
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def noise(d, smooth=20):
        k = tt(d); return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 74, 76, 79, 81, 79, 76, 74, 76, 79, 84, 81, 79, 76, 74, 72]   # 五声音阶, 有点古风
    chords = [(48, 55, 64), (45, 52, 60), (43, 50, 59), (45, 52, 57)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 112 + 70 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        hot = t >= STARTS["s9"]
        if step % 4 == 0 or (hot and step % 2 == 0):
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["s1", "s3", "s5", "s7", "s9", "why", "twist"]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    for name, rels in SHOTS.items():
        for r in rels:
            t0 = STARTS[name] + r
            k = tt(0.25); add(np.sin(2 * np.pi * 180 * k) * np.exp(-k * 18) * (1 + 0.5 * np.sin(2 * np.pi * 9 * k)), t0, 0.35)   # 弓弦 嘣
            k = tt(0.7); add(noise(0.7) * np.sin(np.pi * k / 0.7) ** 2, t0 + 0.02, 0.5)                                         # 箭 嗖
            for j in range(3):                                                                                                      # 太阳 嘿嘿嘿
                k = tt(0.09); add(np.sin(2 * np.pi * (700 + 900 * k + 120 * j) * k) * np.exp(-k * 25), t0 + 0.75 + j * 0.11, 0.12)
    k = tt(2.6); add(noise(2.6, 4) * np.minimum(1, k / 0.5) * 0.6, STARTS["s5"] + 0.5, 0.25)                   # 河水 嘶嘶
    k = tt(3.0); add(noise(3.0, 2) * (0.6 + 0.4 * (rng.random(len(k)) > 0.97)) * np.minimum(1, k / 0.3), STARTS["s7"] + 0.3, 0.22)   # 煎蛋 滋滋
    for j in range(6):   # 略略略 (高潮)
        k = tt(0.12); add(np.sin(2 * np.pi * (900 + 300 * (j % 2)) * k) * np.exp(-k * 12), STARTS["s9"] + 2.5 + j * 0.15, 0.12)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (62, 67, 71), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.75 + jj * 0.12, 0.09)
    for j in range(9):   # 九个太阳回家: 叮铃铃往上
        add(note(mtof(84 + [0, 2, 4, 7, 9, 12, 14, 16, 19][j]), 0.6, "sin"), STARTS["twist"] + 1.2 + j * 0.22, 0.07)
    for j, m in enumerate([76, 79, 84, 79, 81, 84, 88]):
        add(note(mtof(m), 1.0, "sin"), STARTS["end"] + 0.2 + j * 0.3, 0.06)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
