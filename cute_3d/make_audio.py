#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快越紧张, 切场景 叮, 各段音效, 科普/反转段转温柔和弦, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("m0", 3.0), ("m5", 3.2), ("m10", 3.2), ("m15", 3.0), ("m20", 3.0), ("m25", 3.0), ("m30", 3.0),
        ("m33", 3.4), ("m45", 3.0), ("m76", 3.8), ("why", 4.6), ("back", 4.8), ("end", 3.6)]  # 与 web/scene.js 一致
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

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        u = t / calm
        bpm = 112 + 78 * u ** 1.3; beat = 60 / bpm / 2
        up = 2 if t >= STARTS["m33"] else 0            # 高潮升调
        add(note(mtof(melody[step % 16] + up), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12 + up), beat * 1.2, "sq"), t, 0.02 + 0.03 * u)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m + up), beat * 4, "tri"), t, 0.08)
        if step % 4 == 0 or (u > 0.55 and step % 2 == 0):   # 越往后鼓越密
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0 or u > 0.7:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat * (0 if u > 0.7 else 1), 0.04)
        t += beat; step += 1
    for name, _ in DURS[1:12]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    k = tt(0.25); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 18), STARTS["m5"] + 0.7, 0.5)                 # 快递 咚
    for j in range(2):                                                                                         # 喇叭 嘀——
        k = tt(0.35); add(np.sign(np.sin(2 * np.pi * 440 * k)) * 0.4 * np.exp(-k * 3), STARTS["m15"] + 0.2 + j * 0.4, 0.12)
    for j in range(5):                                                                                         # 大屏一块块亮起
        add(note(mtof(84 + j * 2), 0.3, "sin"), STARTS["m20"] + 0.3 + j * 0.22, 0.08)
    for j in range(6):                                                                                         # 掌声
        add(noise_sweep(0.05, 3), STARTS["m30"] + 1.6 + j * 0.13, 0.4)
    for f in (1.5, 2.2):                                                                                       # 快门 咔嚓
        add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 60), STARTS["m45"] + f, 0.35)
        add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 70), STARTS["m45"] + f + 0.07, 0.25)
    k = tt(3.0); add(np.sin(2 * np.pi * (200 + 500 * k / 3) * k) * np.sin(np.pi * k / 3), STARTS["m76"] + 0.4, 0.12)  # 上升音
    add(noise_sweep(1.2), STARTS["m76"] + 0.2, 0.4)
    for j in range(8):                                                                                         # 柱子翻倍 叮叮叮
        add(note(mtof(72 + j * 2), 0.4, "sin"), calm + 0.2 + j * 0.3, 0.07)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.2, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
