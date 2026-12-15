#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按 SCRIPT.md 的声音设计:
钩子 = 皇家鼓点 + 长吼 → 标题俏皮拨弦 → 入梦摇篮曲 + 呼噜 + 上行滑音 → 变身魔法琶音 + 砰
→ 王座/进贡/宿敌/高潮: 皇家进行曲越来越快, 吼声越来越长 → 梦醒“啵”全部静音 + 超小声“咪～”
→ 低谷三个滴 + 低音 → 装没事鬼鬼祟祟拨弦 → 扫地机嗡 + boing + 滑哨 → 科普温柔和弦 → 纸王冠呼噜 + 暖和弦 → 结尾琶音淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.5), ("title", 3.0), ("dream", 3.6), ("grow", 3.6), ("throne", 3.2), ("feast", 3.2), ("vacuum", 3.2), ("climax", 3.6),
        ("wake", 3.4), ("paw", 3.4), ("lick", 3.6), ("startle", 2.8), ("why", 6.0), ("crown", 4.6), ("end", 3.6)]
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

    def roar(d, f0=95, bright=1.0):   # 吼: 低频锯齿 + 抖动 + 粗糙噪声, 起音快, 尾巴长
        k = tt(d); u = k / d
        f = f0 * (1 + 0.25 * np.sin(np.pi * u)) * (1 + 0.04 * np.sin(2 * np.pi * 23 * k))
        ph = np.cumsum(f) / SR
        saw = 2 * (ph % 1) - 1
        grit = noise(d, 6) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * k))
        env = np.minimum(1, k / 0.06) * (1 - u) ** 0.6
        return (saw * 0.7 + 0.5 * np.sin(2 * np.pi * ph * 2) + grit * 0.9 * bright) * env

    def buzz(d, f=118):   # 扫地机嗡嗡
        k = tt(d); ph = np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 3 * k))) / SR
        return (2 * (ph % 1) - 1) * 0.4 * np.minimum(1, np.minimum(k, d - k) / 0.15) + noise(d, 30) * 0.2

    def slide(d, f0, f1):  # 滑哨
        k = tt(d); ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (k / d)) / SR
        return np.sin(ph) * np.sin(np.pi * k / d)

    def chime(t0, root=96, vol=0.1):
        for j, m in enumerate([0, 4, 7, 12]): add(note(mtof(root + m), 0.8, "sin", 2.5), t0 + j * 0.05, vol)

    royal_mel = [72, 72, 79, 79, 77, 76, 74, 76, 72, 76, 79, 84, 83, 79, 77, 79]
    royal_ch = [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)]
    def timp(t0, f=62, v=0.5): add(thump(f, 0.35), t0, v)
    # ---- 钩子: 皇家鼓点 + 长吼
    groove(0, S["title"], 150, 160, royal_mel, royal_ch)
    for kk in np.arange(0.0, 3.3, 0.4): timp(kk, 60, 0.45)
    add(roar(2.6, 90), 0.3, 0.55)
    # ---- 标题: 俏皮拨弦 (揭晓: 其实在睡觉)
    for j, m in enumerate([72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84]):
        add(note(mtof(m), 0.4, "pluck"), S["title"] + 0.1 + j * 0.24, 0.16)
    for j, ch in enumerate([(48, 55, 64), (50, 57, 65), (48, 55, 64)]):
        for m in ch: add(note(mtof(m), 1.0, "tri", 2.5), S["title"] + j * 1.0, 0.06)
    # ---- 入梦: 摇篮曲 + 呼噜 + 上行滑音 (梦泡撑满)
    lull = [76, 74, 72, 74, 76, 76, 76, 74, 74]
    for j, m in enumerate(lull): add(note(mtof(m), 0.9, "sin", 2.0), S["dream"] + 0.1 + j * 0.28, 0.09)
    for j, ch in enumerate([(48, 55, 64), (53, 57, 65), (48, 55, 64)]):
        for m in ch: add(note(mtof(m), 1.4, "sin", 1.2), S["dream"] + j * 0.9, 0.05)
    add(purr(2.6), S["dream"] + 0.1, 1.2)
    for j in range(14): add(note(mtof(72 + j * 2), 0.5, "sin", 3), S["dream"] + 2.5 + j * 0.075, 0.06)
    # ---- 变身: 魔法琶音 + 砰 + 越变越大的低音
    for j, m in enumerate([84, 88, 91, 96]): add(note(mtof(m), 0.4, "sin", 4), S["grow"] + 0.2 + j * 0.12, 0.08)
    add(thump(70, 0.35), S["grow"] + 0.8, 0.8); add(noise(0.4, 4) * np.exp(-tt(0.4) * 9), S["grow"] + 0.8, 0.35)
    chime(S["grow"] + 0.85, 91, 0.08)
    for j, m in enumerate([48, 50, 52, 53, 55]): add(note(mtof(m), 0.6, "tri", 2), S["grow"] + 1.0 + j * 0.5, 0.18)
    for j, m in enumerate([67, 71, 74, 79, 83]): add(note(mtof(m), 0.4, "pluck"), S["grow"] + 1.0 + j * 0.5, 0.1)
    # ---- 王座 → 进贡 → 宿敌 → 高潮: 皇家进行曲越来越快
    groove(S["throne"], S["wake"], 116, 176, royal_mel, royal_ch)
    for kk in np.arange(0, S["wake"] - S["throne"], 0.52): timp(S["throne"] + kk, 62, 0.35)
    for name in ["title", "dream", "grow", "throne", "feast", "vacuum", "climax", "paw", "lick", "startle", "why", "crown", "end"]: ding(S[name])
    k = tt(1.0); add(np.sin(2 * np.pi * (1600 - 1200 * k) * k) * 0.3 * np.exp(-k * 2), S["throne"], 0.3)      # 王冠下落
    chime(S["throne"] + 1.0, 96, 0.14)
    add(thump(90, 0.2), S["feast"] + 0.2, 0.2)
    for kk in np.arange(0.0, 1.2, 0.18): add(tap(), S["feast"] + kk, 0.1)
    add(slide(0.4, 500, 1400), S["feast"] + 1.55, 0.12)
    add(thump(120, 0.15), S["feast"] + 1.95, 0.7); add(noise(0.12, 3) * np.exp(-tt(0.12) * 30), S["feast"] + 1.97, 0.4)
    for kk in np.arange(2.3, 3.1, 0.2): add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 70), S["feast"] + kk, 0.14)
    add(buzz(1.1), S["vacuum"], 0.35)
    add(roar(1.0, 110), S["vacuum"] + 0.95, 0.5)
    k = tt(0.7); add(np.sin(2 * np.pi * np.cumsum(400 + 600 * np.abs(np.sin(k * 30))) / SR) * 0.4, S["vacuum"] + 1.05, 0.15)   # 转圈
    add(thump(60, 0.3), S["vacuum"] + 2.15, 0.7)
    for j in range(3): add(note(1760, 0.08, "sq", 20), S["vacuum"] + 2.25 + j * 0.16, 0.12)                         # 嘀嘀嘀
    for kk in np.arange(0, 3.4, 0.26): timp(S["climax"] + kk, 55, 0.4)
    add(roar(2.3, 82), S["climax"] + 1.2, 0.7)
    # ---- 梦醒: 啵 → 全部静音 → 超小声“咪～”
    cut = int(S["wake"] * SR); out[cut:int(S["lick"] * SR)] = 0
    k = tt(0.12); add(np.sin(2 * np.pi * (300 + 1800 * k) * k) * np.exp(-k * 30), S["wake"] + 0.02, 0.45)
    add(meow(0.35, 1100, 1350, 1000), S["wake"] + 1.6, 0.07)
    for j, ch in enumerate([(60, 64, 67)]):
        for m in ch: add(note(mtof(m), 1.2, "sin", 2.5), S["wake"] + 0.6, 0.03)
    # ---- 低谷: 三个滴 + 一个低音
    ding(S["paw"])
    for j in range(3): add(note(mtof(84), 0.25, "sin", 8), S["paw"] + 2.1 + j * 0.3, 0.08)
    add(note(mtof(43), 1.4, "sin", 1.3), S["paw"] + 2.0, 0.16)
    # ---- 装没事: 鬼鬼祟祟的拨弦 + 舔舔
    sneak = [48, 0, 55, 0, 51, 0, 55, 0, 48, 0, 55, 0, 50, 51, 53, 55]
    for j, m in enumerate(sneak):
        if m: add(note(mtof(m + 12), 0.25, "pluck"), S["lick"] + j * 0.2, 0.18)
    for t0 in [0.3, 0.8, 1.3, 1.8, 3.1, 3.4]: add(noise(0.08, 3) * np.exp(-tt(0.08) * 40), S["lick"] + t0, 0.12)
    add(note(mtof(91), 0.3, "sin", 6), S["lick"] + 2.55, 0.08)    # 偷瞄
    # ---- 露馅: 嗡 + boing + 上行滑哨
    add(buzz(1.2), S["startle"], 0.35)
    add(slide(0.5, 400, 1800), S["startle"] + 0.85, 0.22)
    k = tt(0.5); add(np.sin(2 * np.pi * (180 + 500 * k) * k) * np.exp(-k * 5), S["startle"] + 0.85, 0.3)
    add(thump(90, 0.2), S["startle"] + 1.5, 0.5)
    for j, m in enumerate([72, 76, 79, 76, 72, 74, 72]): add(note(mtof(m), 0.3, "pluck"), S["startle"] + 1.6 + j * 0.16, 0.1)
    # ---- 科普: 温柔和弦
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.4, "sin"), S["why"] + kk * 0.9 + jj * 0.1, 0.08)
    for j in range(4): add(note(mtof(84 + [0, 4, 7, 12][j]), 0.4, "pluck"), S["why"] + 1.2 + j * 0.9, 0.1)
    # ---- 纸王冠: 呼噜 + 暖和弦 + 叮
    add(purr(3.0), S["crown"] + 1.6, 1.5)
    chime(S["crown"] + 1.55, 91, 0.12)
    for kk, ch in enumerate([(60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77), (60, 64, 67, 72)]):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.5, "sin", 1.0), S["crown"] + kk * 0.9 + jj * 0.12, 0.07)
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
