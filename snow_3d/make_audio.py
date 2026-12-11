#!/usr/bin/env python3
"""程序合成配乐 (无旁白). 声音设计:
开场八音盒 + 铃铛 → 狗冲出门的轻快几小节 → 爪子碰到雪的瞬间音乐“断掉”, 只剩风声和心跳 (雪会吸音)
→ 主人“别怕”一个暖和弦 → 踩雪咯吱 + 拨弦慢慢回来 → 嗅嗅 + 雪花叮 + 喷嚏 → 玩耍段最快最热闹
→ 发抖段转小调 + 呼呼的风 → 穿衣服“啵啵”+ 清单叮 → 总结温柔和弦 → 黄昏更慢更轻 → 结尾上行琶音, 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.5), ("freeze", 5.0), ("step", 5.0), ("sniff", 5.0), ("play", 5.0), ("cold", 5.5),
        ("care", 5.5), ("why", 6.0), ("back", 6.0), ("end", 4.5)]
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
    # ---- 冲出门: 几小节轻快 → 碰到雪, 音乐断掉
    groove(S["freeze"], S["freeze"] + 0.95, 128, 128, 0.9)
    add(lp_noise(4.0, 60) * swell(4.0), S["freeze"] + 0.95, 0.35)                 # 安静的风
    for j in range(5):                                                               # 心跳 咚-咚
        for q, v in ((0, 0.32), (0.16, 0.2)):
            k = tt(0.15); add(np.sin(2 * np.pi * 55 * k) * np.exp(-k * 22), S["freeze"] + 1.15 + j * 0.55 + q, v)
    crunch(S["freeze"] + 0.95, 0.25)
    for m in (60, 64, 67, 72): add(note(mtof(m), 2.5, "sin", 1.2), S["freeze"] + 2.95, 0.07)   # “别怕，我在”
    for k, m in enumerate([72, 76, 79]): add(note(mtof(m), 0.8, "bell", 4), S["freeze"] + 3.9 + k * 0.25, 0.05)
    # ---- 试探: 咯吱, 凉! (上滑 boing), 再咯吱, 一步一步 + 拨弦慢慢回来
    crunch(S["step"] + 1.0, 0.45)
    k = tt(0.35); add(np.sin(2 * np.pi * (500 + 1400 * k) * k) * np.exp(-k * 7), S["step"] + 1.9, 0.25)
    crunch(S["step"] + 2.8, 0.4)
    for j in range(6): crunch(S["step"] + 2.95 + j * 0.34, 0.28)
    for k_, m in enumerate([72, 74, 76, 79, 76, 79, 81, 84]):
        add(note(mtof(m), 0.6, "tri", 5), S["step"] + 2.9 + k_ * 0.26, 0.05)
    add(lp_noise(3.0, 60) * swell(3.0), S["step"], 0.18)
    # ---- 嗅嗅 + 雪花叮 + 喷嚏 + 开心
    for j in range(5): add(lp_noise(0.1, 6) * swell(0.1), S["sniff"] + 0.15 + j * 0.28, 0.22)
    for j, m in enumerate([96, 93, 91, 88]): add(note(mtof(m), 0.6, "bell", 5), S["sniff"] + 1.5 + j * 0.17, 0.05)
    k = tt(0.35); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * swell(0.35) * 0.5, S["sniff"] + 2.2, 0.25)   # 阿——
    add(lp_noise(0.25, 3) * np.exp(-tt(0.25) * 14), S["sniff"] + 2.58, 0.7)                                 # 嚏!
    groove(S["sniff"] + 3.0, S["play"], 120, 126, 0.8)
    # ---- 玩疯: 最快最热闹 + 溅雪 嗖嗖
    groove(S["play"], S["cold"] - 0.1, 134, 146, 1.05)
    for j in range(7): add(lp_noise(0.3, 10) * swell(0.3), S["play"] + 0.2 + j * 0.4, 0.22)
    for j in range(5): add(lp_noise(0.2, 8) * swell(0.2), S["play"] + 3.2 + j * 0.18, 0.2)
    # ---- 冷: 小调慢垫 + 呼呼的风 + 发抖颤音
    wind = lp_noise(5.5, 40); k = tt(5.5)
    add(wind * (0.4 + 0.6 * np.abs(np.sin(k * 1.3))) * swell(5.5), S["cold"], 0.55)
    for kk, ch in enumerate([(57, 60, 64), (53, 57, 60), (52, 55, 59)]):
        for m in ch:
            d = 2.2; s = note(mtof(m), d, "sin", 0.9) * (1 + 0.3 * np.sin(2 * np.pi * 7 * tt(d)))
            add(s, S["cold"] + 0.2 + kk * 1.8, 0.07)
    # ---- 帮它: 穿衣服 啵啵 + 清单叮 + 温暖拨弦
    for t0 in [0.5, 1.0, 1.18, 1.36, 1.54]:
        k = tt(0.12); add(np.sin(2 * np.pi * (400 + 900 * k / 0.12) * k) * np.exp(-k * 25), S["care"] + t0, 0.22)
    for i in range(4): add(note(mtof(84 + [0, 2, 4, 7][i]), 0.7, "bell", 4), S["care"] + 0.7 + i * 0.85, 0.07)
    groove(S["care"] + 1.9, S["why"], 112, 112, 0.6, drums=False)
    # ---- 总结: 温柔和弦; 黄昏: 更慢更轻; 结尾: 上行琶音
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72)]
    for kk in range(4):
        for jj, m in enumerate(soft[kk]): add(note(mtof(m), 3.0, "sin", 1.3), S["why"] + kk * 1.5 + jj * 0.1, 0.09)
    warm = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67)]
    for kk in range(4):
        for jj, m in enumerate(warm[kk]): add(note(mtof(m), 3.2, "sin", 1.0), S["back"] + kk * 1.5 + jj * 0.16, 0.085)
    for j, m in enumerate([84, 88, 91]): add(note(mtof(m), 1.5, "bell", 2), S["back"] + 1.4 + j * 0.3, 0.04)
    for jj, m in enumerate([72, 76, 79, 84, 88]): add(note(mtof(m), 2.0, "bell", 1.8), S["end"] + 0.2 + jj * 0.18, 0.06)
    for m in (48, 55, 64, 72): add(note(mtof(m), 4.0, "sin", 0.8), S["end"] + 0.2, 0.06)
    # ---- 切场景 叮 (除开场)
    for name in ["freeze", "step", "sniff", "play", "cold", "care", "why", "back", "end"]:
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
