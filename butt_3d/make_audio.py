#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按 SCRIPT.md 的声音设计:
钩子 = 欢快节奏 + 倒车哔哔 + 噗 + 咚 → 标题俏皮拨弦 → 升级段节奏一段比一段快 (门铃/滑稽下滑音/弹跳/嗖/倒车哔哔越来越密)
→ 怼脸最快 + 噗 + 咚 → “嫌弃我？”一出口全部静音, 低音 → 背靠背一个温柔的音
→ 科普温柔和弦 + 每条原因一声叮 → 和好暖和弦 + 蹬腿哒哒 → 回扣温柔和弦 → 结尾上行琶音淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.2), ("title", 3.0), ("door", 3.4), ("sofa", 3.0), ("turn", 3.0), ("reverse", 3.0), ("bump", 3.4),
        ("sulk", 4.6), ("why", 6.4), ("scratch", 4.6), ("callback", 3.8), ("end", 3.6)]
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

    def beep(d=0.11, f=1250):   # 倒车哔
        k = tt(d); return np.sign(np.sin(2 * np.pi * f * k)) * 0.5 * np.minimum(1, np.minimum(k, d - k) / 0.005)

    def poof():                 # 噗: 闷闷的噪声 + 低频
        d = 0.35; k = tt(d); th = thump(70, 0.3)
        return noise(d, 40) * np.exp(-k * 9) * 3 + np.pad(th, (0, len(k) - len(th)))

    mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 77, 74]
    ch = [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)]
    # ---- 钩子: 欢快节奏 + 倒车哔哔 + 噗 + 咚 (动作时间 u = lt + 0.45, 1.1s 撞上)
    groove(0, S["title"], 150, 160, mel, ch)
    for t0 in (0.0, 0.3, 0.55): add(beep(), t0, 0.07)
    add(poof(), 0.65, 0.5); add(thump(55, 0.35), 0.8, 0.8); add(whoosh(0.3), 0.55, 0.4)
    add(bark(), 1.5, 0.22)
    # ---- 标题: 俏皮拨弦
    for j, m in enumerate([72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84]):
        add(note(mtof(m), 0.4, "pluck"), S["title"] + 0.1 + j * 0.24, 0.16)
    for name in ["title", "door", "sofa", "turn", "reverse", "bump", "sulk", "why", "scratch", "callback", "end"]:
        ding(S[name])
    # ---- 升级段: 节奏一段比一段快
    groove(S["door"], S["bump"], 110, 156, mel, ch)
    add(note(mtof(88), 0.7, "sin"), S["door"] + 0.05, 0.12); add(note(mtof(84), 0.9, "sin"), S["door"] + 0.3, 0.12)   # 门铃
    for kk in np.arange(0.3, 1.4, 1 / 14): add(tap(), S["door"] + kk, 0.1)
    add(slide(0.5, 900, 260), S["door"] + 1.6, 0.12)     # 滑稽下滑音: 转身了
    add(slide(0.35, 300, 800), S["sofa"] + 0.35, 0.1); add(thump(90, 0.15), S["sofa"] + 0.9, 0.5)   # 弹跳 + 落地
    add(slide(0.5, 900, 260), S["sofa"] + 1.2, 0.1)
    add(whoosh(0.4), S["turn"] + 1.45, 0.6); add(squeak(), S["turn"] + 1.5, 0.2); add(squeak(), S["turn"] + 1.68, 0.2)
    for j in range(2): add(note(mtof(76 + j * 3), 0.2, "sq"), S["turn"] + 1.95 + j * 0.16, 0.05)   # ？？
    for k_ in range(5):   # 倒车: 每一步两声哔, 越来越快
        t0 = S["reverse"] + 0.2 + k_ * 0.48
        add(beep(), t0, 0.06); add(beep(), t0 + 0.2 - k_ * 0.02, 0.06)
    # ---- 怼脸: 最快 + 哔哔 + 噗 + 咚
    groove(S["bump"], S["sulk"] + 1.5, 168, 176, mel, ch)
    for t0 in (0.3, 0.6, 0.85, 1.1, 1.25): add(beep(), S["bump"] + t0, 0.07)
    add(poof(), S["bump"] + 1.4, 0.6); add(thump(55, 0.35), S["bump"] + 1.55, 0.9); add(whoosh(0.4), S["bump"] + 1.3, 0.5)
    add(bark(), S["bump"] + 2.2, 0.25); add(bark(700), S["bump"] + 2.45, 0.22)
    # ---- 背过身: “嫌弃我？”一出口 全部静音 → 低音 → 背靠背一个温柔的音
    cut = int((S["sulk"] + 1.5) * SR); out[cut:int(S["why"] * SR)] = 0
    for j, m in enumerate([67, 64, 60]): add(note(mtof(m), 1.4, "sin", 1.5), S["sulk"] + 1.6 + j * 0.45, 0.07)
    add(note(mtof(45), 1.6, "sin", 1.2), S["sulk"] + 1.7, 0.16)
    for kk in np.arange(2.6, 3.6, 0.25): add(tap(), S["sulk"] + kk, 0.05)
    for jj, m in enumerate((72, 76, 79)): add(note(mtof(m), 2.0, "sin", 1.0), S["sulk"] + 3.7 + jj * 0.15, 0.08)
    # ---- 科普: 温柔和弦 + 每条原因一声叮
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67)]
    for kk, c in enumerate(soft):
        for jj, m in enumerate(c): add(note(mtof(m), 2.4, "sin"), S["why"] + kk * 0.95 + jj * 0.1, 0.08)
    for j in range(4): add(note(mtof(84 + [0, 4, 7, 12][j]), 0.4, "pluck"), S["why"] + 1.2 + j * 0.9, 0.1)
    add(note(mtof(91), 0.4, "pluck"), S["why"] + 4.9, 0.08)
    # ---- 和好: 暖和弦 + 欢快拨弦 + 蹬腿哒哒
    for kk, c in enumerate([(60, 64, 67), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77)]):
        for m in c: add(note(mtof(m), 1.8, "sin", 1.2), S["scratch"] + 0.2 + kk * 1.1, 0.06)
    for kk in np.arange(1.3, 4.5, 0.21): add(thump(150, 0.05), S["scratch"] + kk, 0.25)
    for j, m in enumerate([72, 76, 79, 84, 79, 76, 79, 84]): add(note(mtof(m), 0.35, "pluck"), S["scratch"] + 1.4 + j * 0.25, 0.12)
    add(bark(), S["scratch"] + 2.0, 0.18)
    # ---- 回扣: 温柔和弦 + 轻哔
    for kk, c in enumerate([(60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77)]):
        for jj, m in enumerate(c): add(note(mtof(m), 2.5, "sin", 1.0), S["callback"] + kk * 0.9 + jj * 0.12, 0.07)
    for t0 in (0.15, 0.55, 0.95): add(beep(0.08, 1500), S["callback"] + t0, 0.03)
    for kk in np.arange(1.6, 3.6, 0.21): add(thump(150, 0.05), S["callback"] + kk, 0.18)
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
