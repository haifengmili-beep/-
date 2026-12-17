#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 喇叭/汪/嘀嘀/勒 等音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("leash", 3.4), ("noise", 3.6), ("social", 3.4), ("bad", 3.4), ("hot", 3.4),
        ("pain", 3.4), ("harness", 3.2), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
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

    def woof(t0, f0=330, vol=0.35):   # 汪: 下滑的方波 + 噪声
        k = tt(0.22); f = f0 * (1.2 - 0.6 * k / 0.22)
        s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + 0.3 * rng.standard_normal(len(k))
        add(np.convolve(s, np.ones(6) / 6, "same") * np.sin(np.pi * k / 0.22) ** 0.5, t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 116 + 60 * (t / calm); beat = 60 / bpm / 2
        mem = STARTS["bad"] + 0.25 <= t < STARTS["bad"] + 1.55
        add(note(mtof(melody[step % 16] - (12 if mem else 0)), beat * 1.8, "sin"), t, 0.10)
        if not mem: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["leash", "noise", "social", "bad", "hot", "pain", "harness", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    k = tt(0.5); add(np.sin(2 * np.pi * (500 - 300 * k) * k) * np.exp(-k * 4), STARTS["leash"] + 0.4, 0.25)   # 趴下 噗
    add(noise_sweep(2.6, 60), STARTS["noise"], 0.25)                                                       # 卡车驶过
    k = tt(1.2); horn = (np.sign(np.sin(2 * np.pi * 415 * k)) + np.sign(np.sin(2 * np.pi * 523 * k))) * 0.25
    add(horn * np.minimum(1, k / 0.02) * np.minimum(1, (1.2 - k) / 0.1), STARTS["noise"] + 0.85, 0.28)    # 喇叭
    for j, f0 in enumerate([300, 290, 310, 300]): woof(STARTS["social"] + 1.2 + j * 0.45, f0)              # 大狗 汪汪
    add(noise_sweep(1.2), STARTS["bad"] + 0.25, 0.4)                                                       # 回忆 嗖
    for j in range(2):
        k = tt(0.12); add(np.sign(np.sin(2 * np.pi * 1400 * k)) * 0.5 * np.exp(-k * 10), STARTS["bad"] + 0.5 + j * 0.2, 0.18)  # 嘀嘀
    k = tt(0.6); add(np.sin(2 * np.pi * 900 * k) * np.exp(-k * 6) * (np.sin(2 * np.pi * 8 * k) > 0), STARTS["bad"] + 1.7, 0.15)  # 警告
    add(np.convolve(rng.standard_normal(int(2.6 * SR)), np.ones(3) / 3, "same") * 0.15, STARTS["hot"] + 0.5, 0.25)  # 滋滋
    for j in range(5):                                                                                     # 勒! boing
        k = tt(0.3); add(np.sin(2 * np.pi * (180 + 300 * k) * k) * np.exp(-k * 9), STARTS["harness"] + 0.15 + j * 0.9, 0.3)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    woof(STARTS["back"] + 0.6, 520, 0.18); woof(STARTS["end"] + 0.5, 560, 0.2)                          # 开心小 汪
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
