#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按 SCRIPT.md 的声音设计:
钩子 = 最快的节奏 + 风声轰隆 + 惊叫 → 标题俏皮拨弦 → 白天慢摇篮曲 + 呼噜 → 傍晚球滚 + 喵～ + 和弦降下来
→ 凌晨越来越快 (脚步/咚/蹬墙/惊叫/轰隆) → 开灯“啪”全部静音 + 一声“喵？” → 科普温柔和弦
→ 打猎轻快拨弦 + 扑 boing + 咔哧 → 回扣呼噜 + 暖和弦 → 结尾上行琶音淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.5), ("title", 3.0), ("day", 4.0), ("dusk", 4.0), ("dash", 3.2), ("sofa", 3.2), ("tree", 3.0), ("bed", 3.2),
        ("wall", 3.6), ("light", 3.4), ("why", 5.5), ("hunt", 5.5), ("callback", 4.0), ("end", 3.5)]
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

    night_mel = [69, 72, 76, 72, 74, 77, 76, 72, 69, 71, 72, 76, 79, 76, 74, 71]
    night_ch = [(45, 52, 60), (41, 48, 57), (43, 50, 59), (40, 47, 56)]
    # ---- 钩子: 最快的节奏 + 风声 + 轰隆 + 惊叫
    groove(0, S["title"], 186, 196, night_mel, night_ch)
    k = tt(3.4)
    add(noise(3.4, 8) * np.minimum(1, (3.4 - k) / 0.2), 0.05, 0.25)
    add(np.sin(2 * np.pi * 45 * k) * 0.6 * np.minimum(1, (3.4 - k) / 0.3), 0.05, 0.3)
    k = tt(0.7); add(np.sin(2 * np.pi * np.cumsum(950 - 500 * k + 40 * np.sin(k * 50)) / SR) * np.exp(-k * 2.5), 0.65, 0.25)
    # ---- 标题: 俏皮拨弦 (若无其事)
    for j, m in enumerate([72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84]):
        add(note(mtof(m), 0.4, "pluck"), S["title"] + 0.1 + j * 0.24, 0.16)
    for j, ch in enumerate([(48, 55, 64), (50, 57, 65), (48, 55, 64)]):
        for m in ch: add(note(mtof(m), 1.0, "tri", 2.5), S["title"] + j * 1.0, 0.06)
    # ---- 白天: 慢摇篮曲 + 呼噜
    lull = [76, 74, 72, 74, 76, 76, 76, 74, 74, 74, 76, 79, 79]
    for j, m in enumerate(lull): add(note(mtof(m), 0.9, "sin", 2.0), S["day"] + 0.1 + j * 0.3, 0.09)
    for j, ch in enumerate([(48, 55, 64), (53, 57, 65), (48, 55, 64), (55, 59, 62)]):
        for m in ch: add(note(mtof(m), 1.4, "sin", 1.2), S["day"] + j * 1.0, 0.05)
    add(purr(3.8), S["day"] + 0.1, 1.2)
    # ---- 傍晚: 球滚 + 喵～ + 和弦降下来
    k = tt(1.5); add(noise(1.5, 120) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * k)) * np.minimum(1, (1.5 - k) / 0.3), S["dusk"], 1.4)
    for j, m in enumerate([72, 76, 79, 76, 72, 74]): add(note(mtof(m), 0.6, "pluck"), S["dusk"] + j * 0.3, 0.12)
    add(meow(0.6), S["dusk"] + 1.8, 0.2)
    for j, ch in enumerate([(60, 64, 67), (59, 62, 67), (57, 60, 64), (53, 57, 60)]):   # 下行, 失落
        for m in ch: add(note(mtof(m), 1.6, "sin", 1.3), S["dusk"] + 2.3 + j * 0.42, 0.07)
    # ---- 凌晨: 越来越快
    groove(S["dash"], S["light"], 112, 192, night_mel, night_ch)
    for name in ["title", "day", "dusk", "dash", "sofa", "tree", "bed", "wall", "light", "why", "hunt", "callback", "end"]:
        if name != "light": ding(S[name])
    for name, a, b, rate in [("dash", 0.45, 3.2, 14), ("sofa", 0.0, 0.55, 14), ("sofa", 2.35, 3.2, 14), ("tree", 0.0, 0.55, 15),
                             ("bed", 0.0, 0.45, 15), ("bed", 0.8, 1.3, 15), ("bed", 1.75, 3.2, 16)]:
        for kk in np.arange(a, b, 1 / rate): add(tap(), S[name] + kk, 0.12)
    k = tt(0.4); add(np.sin(2 * np.pi * (300 + 900 * k) * k) * np.exp(-k * 6), S["dash"] + 0.15, 0.25)   # ！
    for t0 in [0.9, 1.8, 2.6]: add(whoosh(0.5), S["dash"] + t0, 0.5)
    for t0 in [0.95, 1.3]: add(thump(110), S["sofa"] + t0, 0.5)
    add(thump(70, 0.25), S["sofa"] + 1.65, 0.7); add(whoosh(0.6), S["sofa"] + 1.7, 0.5); add(thump(55, 0.3), S["sofa"] + 2.35, 0.8)
    for j, t0 in enumerate([0.95, 1.35, 1.75]): add(thump(100 + j * 30), S["tree"] + t0, 0.6)
    k = tt(0.7); add(np.sin(2 * np.pi * (200 + 30 * np.sin(k * 40)) * k) * np.exp(-k * 4), S["tree"] + 1.8, 0.2)
    add(thump(55, 0.3), S["tree"] + 3.0, 0.6)
    k = tt(0.7); add(np.sin(2 * np.pi * np.cumsum(900 - 500 * k + 40 * np.sin(k * 50)) / SR) * np.exp(-k * 2.5), S["bed"] + 1.15, 0.28)
    k = tt(3.5)
    add(noise(3.5, 8) * (0.3 + 0.7 * k / 3.5) * np.minimum(1, (3.5 - k) / 0.2), S["wall"] + 0.05, 0.35)
    add(np.sin(2 * np.pi * 45 * k) * 0.6 * np.minimum(1, (3.5 - k) / 0.3), S["wall"] + 0.05, 0.35)
    # ---- 开灯: 啪 → 全部静音 → 喵？ → 一个低音
    cut = int((S["light"] + 0.35) * SR); out[cut:int(S["why"] * SR)] = 0
    k = tt(0.06); add(np.sin(2 * np.pi * 1800 * k) * np.exp(-k * 80) + rng.standard_normal(len(k)) * np.exp(-k * 120) * 0.5, S["light"] + 0.35, 0.5)
    add(meow(0.55, 520, 640, 860), S["light"] + 2.2, 0.22)
    add(note(mtof(45), 1.2, "sin", 1.5), S["light"] + 2.9, 0.15)
    # ---- 科普: 温柔和弦
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.4, "sin"), S["why"] + kk * 0.92 + jj * 0.1, 0.08)
    for j in range(4): add(note(mtof(84 + [0, 4, 7, 12][j]), 0.4, "pluck"), S["why"] + 1.2 + j * 0.8, 0.1)
    # ---- 打猎: 轻快拨弦 + 扑 boing + 咔哧
    hunt_mel = [72, 79, 76, 79, 74, 79, 77, 79, 72, 79, 76, 79, 81, 79, 77, 76]
    t, j = S["hunt"], 0
    while t < S["hunt"] + 3.6:
        add(note(mtof(hunt_mel[j % 16]), 0.3, "pluck"), t, 0.14)
        if j % 4 == 0:
            for m in [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)][(j // 8) % 4]: add(note(mtof(m), 0.8, "tri"), t, 0.06)
        t += 0.2 if not (1.5 < t - S["hunt"] < 2.3) else 0.12; j += 1
    k = tt(0.8); add(note(mtof(91), 0.8, "sin") * (k < 0.8), S["hunt"] + 1.5, 0.05)   # 扑之前的高音悬念
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), S["hunt"] + 2.3, 0.35)
    for kk in np.arange(3.8, 5.3, 0.22): add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 70), S["hunt"] + kk, 0.12)
    for kk, ch in enumerate([(60, 64, 67), (65, 69, 72), (60, 64, 67, 72)]):
        for m in ch: add(note(mtof(m), 1.6, "sin", 1.4), S["hunt"] + 3.7 + kk * 0.6, 0.06)
    # ---- 回扣: 呼噜 + 暖和弦
    add(purr(4.0), S["callback"], 1.6)
    for kk, ch in enumerate([(60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77)]):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.5, "sin", 1.0), S["callback"] + kk * 1.0 + jj * 0.12, 0.07)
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
