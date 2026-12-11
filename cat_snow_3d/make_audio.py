#!/usr/bin/env python3
"""程序合成配乐 (无旁白). 声音设计:
开场八音盒 + 铃铛 → 门口: 轻轻的拨弦 + 小心翼翼的停顿 → 爪子碰雪: 咯吱 + “凉!”上滑 + 甩爪 噗噗噗 → 舔爪 小水声
→ 扑雪花: 盯 (很轻的悬念音) → 扭屁股 (鼓点加速) → 扑! 噗通 → 玩起来轻快
→ 风大了: 小调 + 呼呼的风, 抖毛 + 喵 → 跑回家 → 科普温柔和弦 → 擦干 + 清单叮 → 夜里呼噜声 + 暖和弦 → 结尾上行琶音, 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.5), ("door", 5.0), ("touch", 5.0), ("pounce", 5.0), ("retreat", 5.0), ("why", 6.0),
        ("care", 6.0), ("back", 6.0), ("end", 4.5)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(11)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="sin", decay=3.5):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "bell": s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.008) * np.exp(-t * decay)

    def lp_noise(d, smooth=20):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(smooth) / smooth, "same")

    def swell(d):
        k = tt(d); return np.sin(np.pi * k / d) ** 2

    def crunch(t0, vol=0.35):   # 踩雪: 几个很短的颗粒噪声叠在一起
        for j in range(5):
            d = 0.03 + 0.02 * rng.random()
            g = rng.standard_normal(int(d * SR)) * np.exp(-tt(d) * 60)
            g = np.convolve(g, np.ones(4) / 4, "same")
            add(g, t0 + j * 0.018 + 0.01 * rng.random(), vol * (1 - j * 0.12))

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    melody = [76, 79, 84, 79, 81, 79, 76, 72, 74, 76, 79, 76, 74, 72, 71, 72]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]

    def groove(t0, t1, bpm0, bpm1, vol=1.0, drums=True, octave=0):
        t, step = t0, 0
        while t < t1 - 0.05:
            u = (t - t0) / max(1e-6, t1 - t0)
            beat = 60 / (bpm0 + (bpm1 - bpm0) * u) / 2
            add(note(mtof(melody[step % 16] + octave), beat * 1.8, "sin"), t, 0.10 * vol)
            if step % 2 == 0: add(note(mtof(melody[step % 16] + 12 + octave), beat * 1.1, "bell", 6), t, 0.03 * vol)
            if step % 4 == 0:
                for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07 * vol)
            if drums and step % 4 == 0:
                k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.26 * vol)
            if drums and step % 2 == 0:
                add(rng.standard_normal(int(0.035 * SR)) * np.exp(-tt(0.035) * 90), t + beat, 0.03 * vol)
            t += beat; step += 1

    S = STARTS
    # ---- 开场: 八音盒 + 铃铛
    for k, m in enumerate([84, 79, 76, 79, 84, 88, 86, 84]):
        add(note(mtof(m), 1.2, "bell", 2.6), 0.15 + k * 0.42, 0.07)
    for m in (48, 55, 64, 72): add(note(mtof(m), 4.0, "sin", 0.7), 0.1, 0.045)
    for j in range(6): add(note(2600 + 400 * (j % 3), 0.3, "bell", 10), 1.4 + j * 0.09, 0.03)
    # ---- 门口: 轻轻拨弦, 一下一下, 中间留白 (猫在观察)
    for k_, m in enumerate([72, 76, 79, 76, 74, 72]):
        add(note(mtof(m), 0.9, "tri", 3.5), S["door"] + 0.2 + k_ * 0.75, 0.06)
    add(lp_noise(5.0, 60) * swell(5.0), S["door"], 0.18)
    for m in (60, 64, 67, 72): add(note(mtof(m), 2.0, "sin", 1.2), S["door"] + 3.2, 0.06)   # “想出去看看吗？”
    # ---- 碰雪: 咯吱, 凉! (上滑), 甩爪 噗噗噗, 舔爪
    add(lp_noise(5.0, 60) * swell(5.0), S["touch"], 0.15)
    for j in range(3): add(note(mtof(79 + j * 2), 0.5, "tri", 6), S["touch"] + 0.2 + j * 0.3, 0.04)
    crunch(S["touch"] + 1.1, 0.45)
    k = tt(0.35); add(np.sin(2 * np.pi * (500 + 1400 * k) * k) * np.exp(-k * 7), S["touch"] + 1.25, 0.25)
    for j in range(8): add(lp_noise(0.06, 5) * np.exp(-tt(0.06) * 40), S["touch"] + 1.6 + j * 0.15, 0.35)
    for j in range(5): add(lp_noise(0.08, 3) * swell(0.08), S["touch"] + 3.7 + j * 0.25, 0.12)
    for k_, m in enumerate([72, 74, 76, 79]): add(note(mtof(m), 0.6, "tri", 5), S["touch"] + 3.2 + k_ * 0.35, 0.05)
    # ---- 扑雪花: 盯 (高音悬念) → 扭屁股 (越来越快的小鼓) → 扑! → 轻快
    for j, m in enumerate([96, 93, 91, 88]): add(note(mtof(m), 0.6, "bell", 5), S["pounce"] + 0.3 + j * 0.3, 0.04)
    k = tt(1.6); add(np.sin(2 * np.pi * 880 * k) * swell(1.6) * (1 + 0.5 * np.sin(2 * np.pi * 6 * k)), S["pounce"] + 0.4, 0.02)
    t_ = S["pounce"] + 1.8; gap = 0.16
    while t_ < S["pounce"] + 2.6:
        add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t_, 0.1); t_ += gap; gap *= 0.82
    k = tt(0.3); add(np.sin(2 * np.pi * (300 + 900 * k) * k) * np.exp(-k * 6), S["pounce"] + 2.6, 0.2)   # 嗖
    k = tt(0.25); add(np.sin(2 * np.pi * (90 * np.exp(-k * 12)) * k * 6) * np.exp(-k * 14), S["pounce"] + 3.1, 0.5)   # 噗通
    add(lp_noise(0.4, 4) * np.exp(-tt(0.4) * 9), S["pounce"] + 3.1, 0.5)
    groove(S["pounce"] + 3.3, S["retreat"] - 0.1, 128, 134, 0.9)
    # ---- 想回家: 呼呼的风 + 小调 + 抖毛 + 喵 + 小碎步
    wind = lp_noise(5.0, 40); k = tt(5.0)
    add(wind * (0.4 + 0.6 * np.abs(np.sin(k * 1.3))) * swell(5.0), S["retreat"], 0.5)
    for j in range(10): add(lp_noise(0.05, 4) * np.exp(-tt(0.05) * 40), S["retreat"] + 0.12 + j * 0.08, 0.25)
    k = tt(0.5); f = 650 + 250 * np.sin(np.pi * k / 0.5)
    add(np.sin(2 * np.pi * np.cumsum(f) / SR) * swell(0.5) * (1 + 0.3 * np.sin(2 * np.pi * 2 * k)), S["retreat"] + 1.0, 0.16)   # 喵～
    for j in range(8): crunch(S["retreat"] + 1.95 + j * 0.15, 0.2)
    for kk, ch in enumerate([(57, 60, 64), (53, 57, 60), (52, 55, 59)]):
        for m in ch: add(note(mtof(m), 2.0, "sin", 0.9), S["retreat"] + 0.2 + kk * 1.6, 0.06)
    # ---- 科普: 温柔和弦 + 每条一声叮
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72)]
    for kk in range(4):
        for jj, m in enumerate(soft[kk]): add(note(mtof(m), 3.0, "sin", 1.3), S["why"] + kk * 1.5 + jj * 0.1, 0.09)
        add(note(mtof(84 + [0, 2, 4, 7][kk]), 0.7, "bell", 4), S["why"] + 0.6 + kk * 0.85, 0.06)
    k = tt(0.2); add(np.sin(2 * np.pi * (90 * np.exp(-k * 12)) * k * 6) * np.exp(-k * 18), S["why"] + 0.7, 0.3)   # 落地
    # ---- 擦干: 沙沙 + 清单叮 + 温暖拨弦
    for j in range(10): add(lp_noise(0.15, 6) * swell(0.15), S["care"] + 0.5 + j * 0.28, 0.12)
    for i in range(4): add(note(mtof(84 + [0, 2, 4, 7][i]), 0.7, "bell", 4), S["care"] + 0.7 + i * 0.9, 0.07)
    groove(S["care"] + 0.4, S["back"], 108, 108, 0.55, drums=False)
    # ---- 夜里: 呼噜声 + 更慢更暖的和弦
    k = tt(4.5); pur = np.convolve(rng.standard_normal(len(k)), np.ones(30) / 30, "same") * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * k)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.45 * k)) ** 2
    add(pur * swell(4.5), S["back"] + 1.5, 0.5)
    warm = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67)]
    for kk in range(4):
        for jj, m in enumerate(warm[kk]): add(note(mtof(m), 3.2, "sin", 1.0), S["back"] + kk * 1.5 + jj * 0.16, 0.085)
    for j, m in enumerate([84, 88, 91]): add(note(mtof(m), 1.5, "bell", 2), S["back"] + 1.4 + j * 0.3, 0.04)
    for jj, m in enumerate([72, 76, 79, 84, 88]): add(note(mtof(m), 2.0, "bell", 1.8), S["end"] + 0.2 + jj * 0.18, 0.06)
    for m in (48, 55, 64, 72): add(note(mtof(m), 4.0, "sin", 0.8), S["end"] + 0.2, 0.06)
    # ---- 切场景 叮 (除开场)
    for name in ["door", "touch", "pounce", "retreat", "why", "care", "back", "end"]:
        add(note(mtof(96), 0.5, "sin"), S[name], 0.1); add(note(mtof(103), 0.5, "sin"), S[name] + 0.07, 0.08)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
