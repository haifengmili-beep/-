#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 嗅嗅/关门/撕拉/抖毛/汪汪音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("wake", 3.6), ("leave", 3.4), ("chew", 3.4), ("shed", 3.4),
        ("home", 3.8), ("walk", 3.6), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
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

    def noise(d, smooth=20, shape="hump"):
        k = tt(d); x = np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")
        return x * (np.sin(np.pi * k / d) ** 2 if shape == "hump" else np.exp(-k * 25))

    def woof(t0, vol=0.4, f0=420):   # 卡通“汪”: 下滑的方波 + 一点噪声
        k = tt(0.22); f = f0 * (1.25 - 0.6 * k / 0.22)
        s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.6 + np.convolve(rng.standard_normal(len(k)), np.ones(6) / 6, "same") * 0.5
        add(s * np.minimum(1, k / 0.01) * np.exp(-k * 9), t0, vol)

    def sniff(t0, vol=0.35):
        for j in range(3): add(noise(0.07, 4), t0 + j * 0.11, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 116 + 60 * (t / calm); beat = 60 / bpm / 2
        sad = STARTS["leave"] + 1.7 <= t < STARTS["chew"]
        add(note(mtof(melody[step % 16] - (12 if sad else 0)), beat * 1.8, "sin"), t, 0.10)
        if not sad: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m - (3 if sad else 0)), beat * 4, "tri"), t, 0.08)
        if step % 4 == 0 and not sad:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["wake", "leave", "chew", "shed", "home", "walk", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    woof(STARTS["title"] + 0.6, 0.3); woof(STARTS["title"] + 0.9, 0.25)
    sniff(STARTS["wake"] + 0.5); sniff(STARTS["wake"] + 0.9)
    k = tt(0.5); add(np.sin(2 * np.pi * (500 + 700 * k) * k) * np.exp(-k * 4), STARTS["wake"] + 1.15, 0.25)  # 醒了 噔~
    k = tt(0.25); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 18) + noise(0.25, 30, "dec") * 0.6, STARTS["leave"] + 1.6, 0.7)  # 关门 砰
    k = tt(0.6); add(np.sin(2 * np.pi * (520 - 200 * k) * k) * np.exp(-k * 3), STARTS["leave"] + 2.3, 0.15)  # 呜~
    for j in range(4): add(noise(0.25, 3), STARTS["chew"] + 0.7 + j * 0.55, 0.45)  # 撕拉
    for j in range(5): add(noise(0.12, 8), STARTS["shed"] + 0.35 + j * 0.26, 0.4)    # 抖抖抖
    k = tt(0.5); add(np.sin(2 * np.pi * (300 + 300 * k) * k) * np.exp(-k * 5), STARTS["shed"] + 2.55, 0.3)  # 毛团 boing
    k = tt(0.1); add(np.sin(2 * np.pi * 1800 * k) * np.exp(-k * 50), STARTS["home"], 0.3); add(np.sin(2 * np.pi * 2400 * k) * np.exp(-k * 50), STARTS["home"] + 0.12, 0.25)  # 咔嚓
    for j, dt in enumerate([0.5, 0.75, 0.95, 1.6, 1.8]): woof(STARTS["home"] + dt, 0.35, 420 + 40 * (j % 2))
    k = tt(1.3); add(np.sin(2 * np.pi * (200 + 900 * k) * k) * 0.5 * np.exp(-k * 1.2), STARTS["home"] + 2.4, 0.25)  # 起飞
    add(noise(1.3, 12) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * tt(1.3))), STARTS["home"] + 2.45, 0.3)
    sniff(STARTS["walk"] + 0.6); sniff(STARTS["walk"] + 1.2)
    for j in range(3): add(note(mtof(88 + 3 * j), 0.3, "sin"), STARTS["walk"] + 1.0 + j * 0.55, 0.08)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    woof(STARTS["end"] + 0.4, 0.2, 520)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
