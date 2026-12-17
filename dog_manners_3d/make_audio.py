#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 走路/嗅嗅/汪/哈欠音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("curve", 4.0), ("sniff", 3.8), ("eyes", 3.6), ("bow", 3.8), ("calm", 3.6),
        ("human", 4.6), ("why", 4.8), ("back", 4.6), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def sniff(t0):   # 嗅嗅: 短促的带通噪声
        for j in range(4):
            k = tt(0.07); s = np.convolve(rng.standard_normal(len(k)), np.ones(6) / 6, "same") * np.sin(np.pi * k / 0.07)
            add(s, t0 + j * 0.11, 0.5)

    def woof(t0, f=330):   # 卡通 “汪”
        k = tt(0.22); fr = f * (1 + 0.5 * np.exp(-k * 18)) * (1 - 0.3 * k)
        s = np.sign(np.sin(2 * np.pi * np.cumsum(fr) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(fr) / SR)
        add(s * np.minimum(1, k / 0.01) * np.exp(-k * 9), t0, 0.16)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [67, 72, 76, 72, 74, 77, 76, 72, 69, 72, 74, 76, 79, 76, 74, 72]
    chords = [(48, 55, 64), (53, 57, 65), (45, 52, 60), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 118 + 50 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["curve", "sniff", "eyes", "bow", "calm", "human", "why", "back", "end"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    woof(0.5); woof(0.9, 400)
    for j in range(8):  # 弧线走路 哒哒
        k = tt(0.05); add(np.sin(2 * np.pi * 900 * k) * np.exp(-k * 90), STARTS["curve"] + 1.35 + j * 0.3, 0.15)
    add(note(mtof(84), 0.4, "sin"), STARTS["curve"] + 0.7, 0.12)       # ✗ 低一点
    add(note(mtof(91), 0.4, "sin"), STARTS["curve"] + 1.6, 0.12)       # ✓ 高一点
    sniff(STARTS["sniff"] + 0.6); sniff(STARTS["sniff"] + 1.8)
    k = tt(0.5); add(np.sin(2 * np.pi * (500 - 200 * k) * k) * np.exp(-k * 4), STARTS["eyes"] + 1.5, 0.15)  # 移开视线 咻
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["bow"] + 0.25, 0.3)    # 鞠躬 boing
    woof(STARTS["bow"] + 1.1); woof(STARTS["bow"] + 2.1, 380); woof(STARTS["bow"] + 2.4, 300)
    k = tt(1.2); add(np.sin(2 * np.pi * np.cumsum(420 - 220 * k / 1.2) / SR) * np.sin(np.pi * k / 1.2) ** 2, STARTS["calm"] + 0.45, 0.18)  # 哈欠
    for j in range(3):  # 舔鼻子 啵
        k = tt(0.08); add(np.sin(2 * np.pi * (600 + 900 * k / 0.08) * k) * np.exp(-k * 40), STARTS["calm"] + 2.05 + j * 0.48, 0.2)
    sniff(STARTS["human"] + 2.8)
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
