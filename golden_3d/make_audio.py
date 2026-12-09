#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 摇尾/叼回/扑通/甩毛/嗅嗅/长大/舔舔音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("wag", 3.4), ("fetch", 3.6), ("water", 3.6), ("shed", 3.4), ("nose", 3.6),
        ("big", 3.4), ("love", 3.8), ("why", 4.6), ("back", 4.8), ("shop", 3.6), ("end", 3.6)]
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
    for name in ["wag", "fetch", "water", "shed", "nose", "big", "love", "why", "shop"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    k = tt(0.5); add(np.sin(2 * np.pi * (300 - 220 * k) * k) * np.exp(-k * 4), STARTS["wag"] + 0.45, 0.35)   # 落地 咚
    for j in range(10):  # 摇尾巴 呼呼
        add(noise_sweep(0.12, 8), STARTS["wag"] + 0.9 + j * 0.2, 0.25)
    for j in range(4):   # 礼物落地 啵
        k = tt(0.2); add(np.sin(2 * np.pi * (500 + 300 * j - 900 * k) * k) * np.exp(-k * 18), STARTS["fetch"] + 0.4 + j * 0.75 + 0.25, 0.3)
    add(noise_sweep(1.4, 4) * 1.5, STARTS["water"] + 1.2, 0.6)   # 扑通 水花
    k = tt(0.3); add(np.sin(2 * np.pi * (180 - 100 * k) * k) * np.exp(-k * 9), STARTS["water"] + 1.2, 0.5)
    add(noise_sweep(1.8, 30), STARTS["shed"] + 0.4, 0.45)        # 甩毛
    add(noise_sweep(0.3, 6), STARTS["shed"] + 1.7, 0.5)          # 阿嚏
    for j in range(6):   # 嗅嗅
        add(noise_sweep(0.09, 5), STARTS["nose"] + 0.3 + j * 0.33, 0.35)
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["nose"] + 2.3, 0.35)  # 找到 boing
    k = tt(1.4); add(np.sin(2 * np.pi * (120 + 380 * k) * k) * np.exp(-k * 1.2), STARTS["big"] + 0.7, 0.25)  # 长大 上滑音
    k = tt(0.6); add(np.sin(2 * np.pi * 55 * k) * np.exp(-k * 6), STARTS["big"] + 1.95, 0.7)  # 咚
    for j in range(12):  # 舔舔
        k = tt(0.1); add(np.sin(2 * np.pi * (900 - 2500 * k) * k) * np.exp(-k * 25), STARTS["love"] + 0.4 + j * 0.7 * 2 * np.pi / 9 / 0.7 * 0.7, 0.2)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (62, 65, 69, 72), (65, 69, 72), (60, 64, 67, 72)]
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
