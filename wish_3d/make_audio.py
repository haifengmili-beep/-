#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按 SCRIPT.md 的声音设计:
钩子: 钟表滴答 + 蓄力 → 拉开瞬间全乐队 + 连串叮 → 标题拨弦
→ 第1/2/3分钟: 轻快拨弦 (她很开心); 猫许愿 = 蓄力上滑音, 星光到达 = 叮 + 闪光琶音; 猫望着她没被看见 = 两个下行小音
→ 第10分钟气球噗噗噗 → 加速段越来越快 → 高潮最快, 星星熄灭 = 下滑音 + 全停
→ 低谷寂静 + 稀疏八音盒 → 科普温柔和弦 + 呼噜 → 傍晚暖和弦, 星光反飞 + 重新亮起的上行琶音 → 回扣 → 结尾琶音淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.4), ("title", 2.8), ("m1", 3.6), ("m2", 3.4), ("m3", 3.4), ("m10", 3.4), ("rush", 3.4),
        ("climax", 3.4), ("tired", 5.0), ("why", 6.0), ("home", 5.0), ("callback", 3.6), ("end", 3.6)]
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

    def tick(t0):
        k = tt(0.03); add(np.sin(2 * np.pi * 2400 * k) * np.exp(-k * 200), t0, 0.12)

    def sparkle(t0, base=84, n=5, vol=0.08):   # 星光到达: 上行闪光琶音
        for j in range(n): add(note(mtof(base + [0, 4, 7, 12, 16, 19][j % 6]), 0.4, "sin"), t0 + j * 0.045, vol)

    def charge(t0, d=0.6, f1=900):            # 猫许愿: 蓄力上滑音 + 一点噪声
        add(slide(d, 300, f1), t0, 0.06); add(whoosh(d, 30), t0, 0.12)

    def pop_(t0):
        k = tt(0.06); add(np.sin(2 * np.pi * (300 + 1200 * np.exp(-k * 60)) * k) * np.exp(-k * 50), t0, 0.35)

    def rain(t0, d):
        add(noise(d, 3) * 0.35 * np.minimum(1, np.minimum(tt(d), d - tt(d)) / 0.3), t0, 0.25)

    # ---- 钩子: 0–1.3 滴答 + 蓄力; 1.3 拉开: 重拍 + 全乐队 + 连串叮
    for k in np.arange(0, 1.3, 0.25): tick(k)
    add(slide(1.2, 220, 1100), 0.1, 0.07); add(whoosh(1.2, 40), 0.1, 0.15)
    add(thump(55, 0.35), 1.3, 0.9); add(note(mtof(36), 1.5, "sin", 1.5), 1.3, 0.25)
    groove(1.3, S["title"], 156, 160, mel, ch)
    for k in np.arange(1.4, 3.3, 0.21): add(note(mtof(96 + int(k * 7) % 3 * 3), 0.25, "sin"), k, 0.06)
    # ---- 标题: 俏皮拨弦
    for j, m in enumerate([72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84]):
        add(note(mtof(m), 0.4, "pluck"), S["title"] + 0.1 + j * 0.21, 0.16)
    for name in ["title", "m1", "m2", "m3", "m10", "rush", "climax", "why", "home", "callback", "end"]:
        ding(S[name])
    # ---- 第1/2/3/10分钟: 同一结构重复, 节奏一段比一段快
    groove(S["m1"], S["m10"], 112, 128, mel, ch, kick=False)
    groove(S["m10"], S["rush"], 132, 140, mel, ch)
    for name in ["m1", "m2", "m3", "m10"]:
        t = S[name]
        charge(t + 0.95); add(note(mtof(91), 0.6, "sin"), t + 1.9, 0.12); sparkle(t + 1.95)
        if name != "m10":   # 她喊运气好, 猫在后景没被看见: 两个下行小音
            add(note(mtof(76), 0.5, "sin", 3), t + 2.85, 0.07); add(note(mtof(72), 0.7, "sin", 3), t + 3.05, 0.07)
    for j in range(6): add(note(mtof(55 + j * 2), 0.12, "sin", 10), S["m2"] + 1.95 + j * 0.06, 0.12)   # 咕嘟
    rain(S["m3"], 3.4); add(whoosh(0.15, 4), S["m3"] + 1.9, 0.5); add(thump(140, 0.12), S["m3"] + 1.92, 0.4)  # 砰
    for j in range(10): pop_(S["m10"] + 1.95 + j * 0.09)
    # ---- 加速: 越来越快 + 每个愿望一个叮
    groove(S["rush"], S["climax"], 144, 172, mel, ch)
    for t0 in [0.15, 0.65, 1.15, 1.85, 2.5]: add(note(mtof(91), 0.4, "sin"), S["rush"] + t0 + 0.3, 0.1); sparkle(S["rush"] + t0 + 0.32, 88, 3, 0.06)
    # ---- 高潮: 最快 → 2.3s 熄灭: 下滑音 → 全停
    groove(S["climax"], S["climax"] + 2.3, 176, 184, mel, ch)
    for k in np.arange(0, 2.2, 0.12): add(note(mtof(91 + int(k * 9) % 4 * 2), 0.2, "sin"), S["climax"] + k, 0.05)
    for k in np.arange(0, 1.8, 0.3): add(thump(70, 0.15), S["climax"] + k + 0.1, 0.35)
    cut = int((S["climax"] + 2.3) * SR); out[cut:int(S["why"] * SR)] = 0
    add(slide(0.9, 900, 70), S["climax"] + 2.3, 0.14); add(thump(45, 0.4), S["climax"] + 2.6, 0.5)
    # ---- 低谷: 寂静, 一个低音 + 稀疏八音盒
    add(note(mtof(41), 2.5, "sin", 0.8), S["tired"] + 0.3, 0.18)
    for j, m in enumerate([76, 72, 69, 67, 64]): add(note(mtof(m), 1.2, "pluck", 3), S["tired"] + 1.6 + j * 0.6, 0.08)
    add(note(mtof(52), 2.0, "sin", 1.0), S["tired"] + 3.9, 0.14)
    # ---- 科普: 温柔和弦 + 呼噜
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72)]
    for kk, c in enumerate(soft):
        for jj, m in enumerate(c): add(note(mtof(m), 2.4, "sin"), S["why"] + kk * 1.0 + jj * 0.1, 0.08)
    for j in range(4): add(note(mtof(84 + [0, 4, 7, 12][j]), 0.4, "pluck"), S["why"] + 1.4 + j * 0.85, 0.1)
    add(purr(2.0), S["why"] + 3.9, 0.12)
    # ---- 换我许愿: 暖和弦; 星光反飞 → 重新亮起 → 喵
    for kk, c in enumerate([(60, 64, 67), (57, 60, 64), (53, 57, 60, 65), (55, 59, 62, 67), (60, 64, 67, 72)]):
        for m in c: add(note(mtof(m), 1.6, "sin", 1.2), S["home"] + 0.3 + kk * 0.95, 0.06)
    charge(S["home"] + 2.2, 0.5, 700); add(note(mtof(91), 0.8, "sin"), S["home"] + 2.75, 0.12); sparkle(S["home"] + 2.8, 79, 6, 0.09)
    add(meow(0.55, 620, 820, 560), S["home"] + 3.6, 0.12)
    # ---- 回扣: 温柔和弦
    for kk, c in enumerate([(60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77)]):
        for jj, m in enumerate(c): add(note(mtof(m), 2.5, "sin", 1.0), S["callback"] + kk * 0.9 + jj * 0.12, 0.07)
    for t0 in [0.5, 1.5]: add(note(mtof(88), 0.9, "sin", 2), S["callback"] + t0, 0.05)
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
