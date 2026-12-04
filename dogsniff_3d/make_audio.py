#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 俏皮弹跳 → 越来越快, 切场景 叮, 嗅嗅/汪/盖章/电流等音效, 总结段转温柔和弦, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.2), ("meet", 3.4), ("human", 3.2), ("dog", 3.6), ("nose", 4.0), ("slits", 3.6), ("gland", 4.0),
        ("card", 4.0), ("vomero", 3.6), ("tail", 3.8), ("polite", 3.6), ("party", 4.0), ("copy", 3.4),
        ("why", 4.6), ("home", 4.8), ("end", 3.6)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def lp_noise(d, k=12):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(k) / k, "same")

    def sniff(t0, count=3, vol=0.35):   # 嗅嗅: 短促的气流声
        for j in range(count):
            d = 0.09; k = tt(d); add(lp_noise(d, 6) * np.sin(np.pi * k / d) ** 2, t0 + j * 0.13, vol)

    def woof(t0, f0=330, vol=0.5):      # 汪: 下滑的方波 + 噪声
        d = 0.22; k = tt(d); f = f0 * (1.2 - 0.6 * k / d)
        s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + 0.4 * lp_noise(d, 4)
        add(s * np.sin(np.pi * np.minimum(1, k / d)) ** 0.5 * np.exp(-k * 6), t0, vol)

    def boing(t0, vol=0.3):
        k = tt(0.5); add(np.sin(2 * np.pi * (200 + 500 * k) * k) * np.exp(-k * 6), t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = S["why"]
    melody = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 76, 74, 72, 69, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 120 + 60 * (t / calm); beat = 60 / bpm / 2
        tense = S["polite"] <= t < S["polite"] + 1.7
        m = melody[step % 16] - (5 if tense else 0)
        if step % 2 == 0 or t > S["party"]: add(note(mtof(m), beat * 1.6, "sin"), t, 0.10)
        add(note(mtof(m + 12), beat * 0.9, "sq"), t, 0.025)
        if step % 4 == 0:
            for c in chords[(step // 8) % 4]: add(note(mtof(c - (1 if tense else 0)), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0:   # kick
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 4 == 2:   # clap
            add(rng.standard_normal(int(0.06 * SR)) * np.exp(-tt(0.06) * 60), t, 0.06)
        if step % 2 == 1:
            add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t, 0.03)
        t += beat; step += 1
    for name, _ in DURS[1:-1]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), S[name], 0.11); add(note(mtof(103), 0.5, "sin"), S[name] + 0.07, 0.09)
    sniff(S["title"] + 0.9); sniff(S["title"] + 1.6, 4)
    woof(S["meet"] + 1.5, 360); woof(S["meet"] + 1.75, 280)
    k = tt(0.35); add(lp_noise(0.35, 3) * np.exp(-k * 8), S["dog"], 0.35)        # 甩镜头 嗖
    boing(S["dog"] + 0.7); sniff(S["dog"] + 1.2, 4)
    k = tt(0.4); add(np.sin(2 * np.pi * (900 - 600 * k) * k) * np.exp(-k * 4), S["dog"] + 2.25, 0.25)  # 喂!
    for j in range(5): sniff(S["nose"] + 0.3 + j * 0.7, 3, 0.3)
    for j in range(6): sniff(S["slits"] + 0.3 + j * 0.55, 2, 0.3)
    for j in range(6): add(note(mtof(84 + j * 2), 0.6, "sin"), S["gland"] + 0.8 + j * 0.08, 0.05)  # 闪光
    k = tt(0.3); add(np.sin(2 * np.pi * (500 - 300 * k) * k) * np.exp(-k * 6), S["gland"] + 2.6, 0.2)  # 回头 “嗯？”
    for j in range(5): add(note(mtof(88), 0.12, "sq"), S["card"] + 0.7 + j * 0.38, 0.08)  # 名片逐行 滴
    for j in range(2): add(note(mtof(91 + j * 4), 0.4, "sin"), S["vomero"] + 1.0 + j * 1.0, 0.12)
    k = tt(0.3); add(lp_noise(0.3, 3) * np.exp(-k * 8), S["tail"] + 1.75, 0.3)          # 甩镜头
    boing(S["tail"] + 2.9, 0.25)
    for j in range(6):   # 瞪眼 电流
        k = tt(0.12); add(np.sign(np.sin(2 * np.pi * 60 * k)) * rng.standard_normal(len(k)) * 0.5, S["polite"] + 0.4 + j * 0.22, 0.08)
    for j in range(8): sniff(S["party"] + j * 0.45, 2, 0.25); woof(S["party"] + 0.2 + j * 0.5, 300 + 40 * (j % 3), 0.18)
    k = tt(0.25); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 18) + 0.4 * lp_noise(0.25, 8) * np.exp(-k * 25), S["copy"] + 1.4, 0.6)  # 盖章 咚
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    sniff(S["home"] + 0.3, 4, 0.3); sniff(S["home"] + 1.2, 4, 0.3)
    woof(S["home"] + 3.0, 420, 0.3)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
