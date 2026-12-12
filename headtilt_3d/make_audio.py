#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按 SCRIPT.md 的声音设计:
钩子 = 欢快节奏 + 拉长的上滑音 + 咚 → 标题俏皮拨弦 → 实验段节奏一段比一段快, 每次歪头一个上滑音, 角度越大滑得越高
→ 高潮最快 + 长滑音 + 咚 → 叼绳脚步/嗖/汪 → “乖乖的”一出口全部静音, 关门咔哒 + 低音
→ 科普温柔和弦 + 声波叮 → 傍晚门铃 + 暖和弦 + 汪汪 → 回扣温柔和弦 → 结尾上行琶音淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.2), ("title", 3.0), ("gibber", 3.4), ("name", 3.0), ("ball", 3.0), ("treat", 3.0), ("walk", 3.4),
        ("fetch", 3.0), ("leave", 4.4), ("why", 6.0), ("home", 5.0), ("callback", 3.6), ("end", 3.6)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "pluck": s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dk = decay if decay is not None else {"tri": 3.5, "sq": 3.5, "pluck": 9, "sin": 2.2}[kind]
        return s * np.minimum(1, t / 0.008) * np.exp(-t * dk)

    def noise(d, smooth=14):
        k = tt(d); return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")

    def whoosh(d, smooth=14):
        k = tt(d); return noise(d, smooth) * np.sin(np.pi * k / d) ** 2

    def thump(f=80, d=0.18):
        k = tt(d); return np.sin(2 * np.pi * (f * np.exp(-k * 18)) * k * 6) * np.exp(-k * 22)

    def tap():
        k = tt(0.03); return rng.standard_normal(len(k)) * np.exp(-k * 160)

    def meow(d=0.6, f0=650, f1=900, f2=560):   # 喵: 上去再下来的滑音 + 泛音 + 颤音
        k = tt(d); u = k / d
        f = np.where(u < 0.35, f0 + (f1 - f0) * u / 0.35, f1 + (f2 - f1) * (u - 0.35) / 0.65) * (1 + 0.02 * np.sin(2 * np.pi * 6 * k))
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
        return s * np.sin(np.pi * u) ** 0.6

    def purr(d):
        k = tt(d); return noise(d, 60) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * k)) * np.minimum(1, np.minimum(k, d - k) / 0.5)

    def groove(t0, t1, bpm0, bpm1, melody, chords, octave=0, lead=True, kick=True, seed_step=0):
        t, step = t0, seed_step
        while t < t1 - 0.05:
            bpm = bpm0 + (bpm1 - bpm0) * ((t - t0) / (t1 - t0)) ** 1.3; beat = 60 / bpm / 2
            add(note(mtof(melody[step % len(melody)] + octave), beat * 1.8, "sin"), t, 0.10)
            if lead: add(note(mtof(melody[(step + 2) % len(melody)] + 12 + octave), beat * 1.1, "sq"), t, 0.025)
            if step % 4 == 0:
                for m in chords[(step // 8) % len(chords)]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
                if kick: add(thump(90, 0.12), t, 0.3)
            if kick and step % 2 == 0: add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
            t += beat; step += 1

    def ding(t0):
        add(note(mtof(96), 0.5, "sin"), t0, 0.12); add(note(mtof(103), 0.5, "sin"), t0 + 0.07, 0.10)

    def slide(d, f0, f1):   # 歪头的上滑音 (哨子)
        k = tt(d); f = f0 * (f1 / f0) ** (k / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, k / 0.02) * np.minimum(1, (d - k) / 0.06)

    def bark(f0=620):        # 汪: 短促的谐波爆发, 音高往下掉
        d = 0.16; k = tt(d); f = f0 * (1 - 0.35 * k / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph) + 0.2 * noise(d, 4)) * np.sin(np.pi * k / d) ** 0.5

    def squeak():
        k = tt(0.12); return np.sin(2 * np.pi * np.cumsum(1800 + 900 * np.sin(np.pi * k / 0.12)) / SR) * np.sin(np.pi * k / 0.12)

    mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 77, 74]
    ch = [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)]
    # ---- 钩子: 欢快节奏 + 歪头滑音 + 侧倒咚
    groove(0, S["title"], 150, 160, mel, ch)
    add(slide(1.0, 400, 1400), 0.0, 0.12); add(thump(60, 0.3), 1.25, 0.8); add(whoosh(0.4), 1.0, 0.4)
    for kk in np.arange(1.35, 3.0, 1 / 12): add(tap(), kk, 0.08)
    # ---- 标题: 俏皮拨弦
    for j, m in enumerate([72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84]):
        add(note(mtof(m), 0.4, "pluck"), S["title"] + 0.1 + j * 0.24, 0.16)
    for name in ["title", "gibber", "name", "ball", "treat", "walk", "fetch", "leave", "why", "home", "callback", "end"]:
        ding(S[name])
    # ---- 实验段: 节奏一段比一段快
    groove(S["gibber"], S["walk"], 104, 150, mel, ch, kick=True)
    add(thump(70, 0.2), S["gibber"] + 1.6, 0.5); add(note(mtof(55), 0.5, "sin"), S["gibber"] + 1.6, 0.12)   # 空拍“咚”
    for name, t0, f1 in [("name", 0.7, 700), ("ball", 0.7, 900), ("treat", 0.7, 1200)]:
        add(slide(0.45, 400, f1), S[name] + t0, 0.12)
    for j, m in enumerate([79, 83, 86]): add(note(mtof(m), 0.3, "sin"), S["name"] + 0.5 + j * 0.1, 0.1)   # 耳朵竖起
    add(squeak(), S["ball"] + 0.2, 0.25); add(squeak(), S["ball"] + 0.38, 0.25)
    for j in range(4): add(note(mtof(96 + j * 2), 0.3, "sin"), S["treat"] + 1.0 + j * 0.08, 0.08)   # 眼睛亮了
    # ---- 高潮: 最快 + 长滑音 + 咚 + 蹬腿
    groove(S["walk"], S["fetch"], 168, 176, mel, ch)
    add(slide(1.3, 300, 2000), S["walk"] + 0.5, 0.14); add(thump(55, 0.35), S["walk"] + 1.75, 0.9); add(whoosh(0.4), S["walk"] + 1.5, 0.5)
    for kk in np.arange(2.1, 3.4, 1 / 12): add(tap(), S["walk"] + kk, 0.1)
    # ---- 叼绳: 欢快 + 脚步 + 嗖 + 汪
    groove(S["fetch"], S["leave"] + 0.9, 176, 176, mel, ch)
    for kk in np.arange(0.25, 2.15, 1 / 14): add(tap(), S["fetch"] + kk, 0.12)
    for t0 in [0.3, 1.4]: add(whoosh(0.5), S["fetch"] + t0, 0.5)
    add(bark(), S["fetch"] + 2.3, 0.3); add(bark(680), S["fetch"] + 2.55, 0.25)
    # ---- 出门: “乖乖的”一出口 全部静音 → 咔哒 → 低音
    cut = int((S["leave"] + 0.9) * SR); out[cut:int(S["why"] * SR)] = 0
    for j, m in enumerate([67, 64, 60]): add(note(mtof(m), 1.4, "sin", 1.5), S["leave"] + 1.2 + j * 0.5, 0.07)
    k = tt(0.06); add(np.sin(2 * np.pi * 1500 * k) * np.exp(-k * 80) + rng.standard_normal(len(k)) * np.exp(-k * 120) * 0.5, S["leave"] + 2.85, 0.5)
    add(thump(50, 0.3), S["leave"] + 2.85, 0.5)
    add(note(mtof(45), 1.5, "sin", 1.2), S["leave"] + 3.1, 0.16)
    # ---- 科普: 温柔和弦 + 声波叮
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72)]
    for kk, c in enumerate(soft):
        for jj, m in enumerate(c): add(note(mtof(m), 2.4, "sin"), S["why"] + kk * 1.0 + jj * 0.1, 0.08)
    for j in range(4): add(note(mtof(84 + [0, 4, 7, 12][j]), 0.4, "pluck"), S["why"] + 1.4 + j * 0.85, 0.1)
    # ---- 傍晚回家: 门铃 + 暖和弦 + 汪汪 + 欢快拨弦
    add(note(mtof(88), 0.8, "sin"), S["home"] + 0.1, 0.12); add(note(mtof(84), 1.0, "sin"), S["home"] + 0.4, 0.12)
    for kk, c in enumerate([(60, 64, 67), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77)]):
        for m in c: add(note(mtof(m), 1.8, "sin", 1.2), S["home"] + 0.6 + kk * 1.1, 0.06)
    add(slide(0.45, 400, 900), S["home"] + 2.2, 0.1)
    add(bark(), S["home"] + 3.25, 0.3); add(bark(700), S["home"] + 3.5, 0.28)
    for j, m in enumerate([72, 76, 79, 84, 79, 76, 79, 84]): add(note(mtof(m), 0.35, "pluck"), S["home"] + 3.2 + j * 0.2, 0.13)
    # ---- 回扣: 温柔和弦
    for kk, c in enumerate([(60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77)]):
        for jj, m in enumerate(c): add(note(mtof(m), 2.5, "sin", 1.0), S["callback"] + kk * 0.9 + jj * 0.12, 0.07)
    add(slide(0.45, 400, 800), S["callback"] + 0.3, 0.07)
    # ---- 结尾: 上行琶音
    for j, m in enumerate([60, 64, 67, 72, 76, 79, 84, 88]): add(note(mtof(m), 1.2, "sin", 1.6), S["end"] + 0.2 + j * 0.22, 0.08)
    for m in (60, 64, 67, 72): add(note(mtof(m), 3.0, "sin", 0.8), S["end"] + 0.2, 0.06)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
