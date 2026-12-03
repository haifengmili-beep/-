#!/usr/bin/env python3
"""程序合成配乐 (无旁白). 一首原创摇篮曲贯穿全片:
1986 八音盒+妈妈的声音 → 四十年 钟声飞转 → 失忆段 D小调钢琴+滴答声越来越紧 → 握手 只剩心跳
→ 安娜清唱第一句 → 妈妈接第二句, 弦乐铺开 → 温暖大和弦 → 结尾八音盒淡出."""
import json, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
STARTS, acc = {}, 0.0
for n, d in TL["scenes"]:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100
rng = np.random.default_rng(7)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR

# 原创摇篮曲 (F 大调, 3/4 拍): (音高, 拍数)
PHRASE_A = [(72, 2), (69, 1), (70, 1), (72, 1), (74, 1), (72, 2), (69, 1), (65, 3)]          # 嘘，睡吧，我的小鸟……
PHRASE_B = [(69, 1), (70, 1), (72, 1), (74, 2), (72, 1), (70, 1), (69, 1), (67, 1), (65, 3)]  # 无论你飞到哪里，我都会找到你
CH = {"F": (41, 57, 60, 65), "Bb": (46, 58, 62, 65), "C": (48, 55, 60, 64), "Dm": (50, 57, 62, 65), "Gm": (43, 58, 62, 67),
      "A": (45, 57, 61, 64), "Dm_lo": (38, 57, 62, 65)}
CH_A, CH_B = ["F", "Bb", "F", "F"], ["F", "Bb", "C", "F"]


def music_box(f, d):
    t = tt(d)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.6) + 0.35 * np.sin(2 * np.pi * 4.0 * f * t) * np.exp(-t * 9) \
        + 0.15 * np.sin(2 * np.pi * 6.27 * f * t) * np.exp(-t * 14)
    return s * np.minimum(1, t / 0.004)


def voice(f, d, vib=0.006, breath=0.02, bright=0.25):
    """像人哼唱: 慢起音 + 颤音 + 一点气声."""
    t = tt(d + 0.25)
    v = 1 + vib * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, np.maximum(0, t - 0.15) / 0.3)
    ph = 2 * np.pi * f * np.cumsum(v) / SR
    s = np.sin(ph) + bright * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    s += breath * np.convolve(rng.standard_normal(len(t)), np.ones(30) / 30, "same")
    env = np.minimum(1, t / 0.09) * np.clip((d + 0.25 - t) / 0.3, 0, 1)
    return s * env


def pad(ch, d, att=0.5):
    t = tt(d)
    s = sum(np.sin(2 * np.pi * mtof(m) * t) + 0.6 * np.sin(2 * np.pi * mtof(m) * 1.004 * t) for m in ch)
    return s / len(ch) * np.minimum(1, t / att) * np.clip((d - t) / 0.8, 0, 1)


def piano(f, d):
    t = tt(d)
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)
    return s * np.minimum(1, t / 0.005) * np.exp(-t * 1.8)


def click(freq, d=0.05):
    t = tt(d); return np.sin(2 * np.pi * freq * t) * np.exp(-t * 90)


def heartbeat():
    t = tt(0.5)
    th = lambda t0, a: a * np.sin(2 * np.pi * 52 * np.maximum(t - t0, 0)) * np.exp(-np.maximum(t - t0, 0) * 18) * (t >= t0)
    return th(0, 1.0) + th(0.22, 0.7)


def main(path):
    n = int(TOTAL * SR) + SR * 2
    bus = {k: np.zeros(n) for k in ("mel", "pad", "fx")}

    def add(sig, t0, vol=1.0, b="fx"):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); bus[b][i0:e] += sig[: e - i0] * vol

    def phrase(notes, t0, q, kind, vol, chords=None, chvol=0.0, transpose=0):
        t = t0
        for bar, k in enumerate(range(0, len(notes))):
            pass
        beat = 0
        for m, b in notes:
            f = mtof(m + transpose)
            if kind == "box": add(music_box(f, b * q + 1.2), t, vol, "mel")
            elif kind == "voice": add(voice(f, b * q), t, vol, "mel")
            elif kind == "old": add(voice(f, b * q, vib=0.012, breath=0.035, bright=0.12), t, vol, "mel")
            if chords and beat % 3 == 0:
                add(pad(CH[chords[beat // 3]], 3 * q + 0.6, 0.15), t, chvol, "pad")
                add(piano(mtof(CH[chords[beat // 3]][0] + 12), 3 * q), t, chvol * 0.8, "pad")
            beat += b; t += b * q
        return t

    S = STARTS
    # ---- 开场 + 1986
    add(pad(CH["F"], 3.4, 1.0), 0, 0.10, "pad")
    for j, m in enumerate([72, 69, 70, 72]): add(music_box(mtof(m + 12), 1.5), 0.7 + j * 0.45, 0.10, "mel")
    phrase(PHRASE_A, S["sing86"] + 0.4, 0.42, "box", 0.16, CH_A, 0.10)
    phrase(PHRASE_A, S["sing86"] + 0.4, 0.42, "voice", 0.07)
    phrase(PHRASE_B, S["finger"] + 2.3, 0.42, "box", 0.16, CH_B, 0.10)
    phrase(PHRASE_B, S["finger"] + 2.3, 0.42, "voice", 0.07)
    for j in range(4):   # 摇篮边的小铃铛
        add(music_box(mtof(84 + [0, 4, 7, 12][j]), 1.0), S["finger"] + 0.6 + j * 0.3, 0.05, "mel")
    # ---- 四十年: 旋律淡出, 钟飞快地走, 呼啸
    y0 = S["years"]
    k = 0.0; tt_ = y0 + 0.1
    while tt_ < y0 + 3.4:
        add(click(2400 if k % 2 == 0 else 1700), tt_, 0.18)
        tt_ += max(0.045, 0.32 * np.exp(-(tt_ - y0) * 1.3)); k += 1
    w = tt(3.4); sw = np.convolve(rng.standard_normal(len(w)), np.ones(25) / 25, "same") * np.sin(np.pi * w / 3.4) ** 2
    add(sw, y0, 0.5)
    for j, m in enumerate([65, 69, 72, 77, 81, 84]): add(music_box(mtof(m), 1.5), y0 + 0.2 + j * 0.45, 0.06, "mel")
    # ---- 失忆段: D 小调, 钢琴单音 + 滴答, 越来越紧
    sad0, sad1 = S["forget"], S["hand"]
    chords = ["Dm_lo", "Bb", "Gm", "A"]
    t, j = sad0, 0
    while t < sad1 - 0.3:
        add(pad(CH[chords[j % 4]], 2.6, 0.6), t, 0.10, "pad")
        add(piano(mtof(CH[chords[j % 4]][0] + 12), 2.4), t, 0.10, "pad")
        t += 2.3; j += 1
    motif = [69, 65, 67, 64, 69, 70, 69, 65, 62, 64, 65, 62]
    for q, m in enumerate(motif):
        tm = sad0 + 0.6 + q * 1.45
        if tm < sad1 - 0.5: add(piano(mtof(m), 1.4), tm, 0.09, "mel")
    t = sad0 + 0.2; k = 0
    while t < sad1 - 0.1:   # 滴答, 越来越快
        add(click(1500 if k % 2 == 0 else 1100, 0.04), t, 0.07 + 0.08 * (t - sad0) / (sad1 - sad0))
        t += lerp_(0.62, 0.36, (t - sad0) / (sad1 - sad0)); k += 1
    # "没认出来" 时的不和谐音, 一直推到握手前
    t0 = S["iam"] + 2.0; d = sad1 - t0
    tq = tt(d)
    cl = sum(np.sin(2 * np.pi * mtof(m) * tq) for m in (62, 63, 68)) / 3 * (tq / d) ** 2
    add(cl, t0, 0.10, "pad")
    # ---- 握手: 静, 只剩心跳
    h0 = S["hand"]
    for j in range(3): add(heartbeat(), h0 + 0.35 + j * 1.05, 0.55)
    tq = tt(3.4); add(np.sin(2 * np.pi * 1760 * tq) * np.sin(np.pi * tq / 3.4) ** 2, h0, 0.012)
    # ---- 安娜清唱第一句
    s0 = S["sings"]
    phrase(PHRASE_A, s0 + 0.45, 0.38, "voice", 0.20)
    add(pad(CH["F"], 3.0, 1.5), s0 + 2.2, 0.05, "pad")
    # ---- 妈妈认出来: 闪回的叮叮声, 然后接唱第二句, 弦乐铺开
    r0 = S["remember"]
    for a in (0.75, 1.3, 1.95):
        for j, m in enumerate([84, 88, 91]): add(music_box(mtof(m), 1.0), r0 + a + j * 0.05, 0.07, "mel")
    add(music_box(mtof(77), 2.0), r0 + 1.85, 0.08, "mel")
    phrase(PHRASE_B, r0 + 2.95, 0.40, "old", 0.18)
    phrase(PHRASE_B, r0 + 2.95, 0.40, "box", 0.08, CH_B, 0.12)
    for j, m in enumerate([77, 81, 84, 89]): add(music_box(mtof(m), 1.5), r0 + 3.2 + j * 0.08, 0.08, "mel")   # 数字变成 1
    # ---- 温暖段: F - Dm - Bb - C
    k0 = S["knows"] + 2.2
    prog = ["F", "Dm", "Bb", "C", "F", "Dm", "Bb", "C", "F"]
    for j, c in enumerate(prog):
        t = k0 + j * 1.15
        if t > S["why"] + 0.2: break
        add(pad(CH[c], 1.6, 0.25), t, 0.13, "pad")
        for q, m in enumerate(sorted(CH[c][1:]) + [CH[c][1] + 12]):
            add(music_box(mtof(m + 12), 1.0), t + q * 0.28, 0.05, "mel")
    phrase(PHRASE_A, S["bird"] + 0.5, 0.42, "box", 0.15)
    for j in range(7):   # 窗外鸟叫
        tq = tt(0.12); f = 2600 + 900 * np.sin(np.pi * tq / 0.12)
        add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tq / 0.12), S["bird"] + 2.8 + j * 0.33 + (j % 2) * 0.1, 0.05)
    # ---- 科普: 轻柔琶音
    w0 = S["why"]
    for j, c in enumerate(["F", "Bb", "Dm", "C", "F"]):
        add(pad(CH[c], 1.6, 0.3), w0 + j * 1.15, 0.09, "pad")
        for q, m in enumerate(CH[c][1:]): add(music_box(mtof(m + 12), 1.0), w0 + j * 1.15 + q * 0.3, 0.05, "mel")
    # ---- 结尾: 八音盒最后一遍
    e0 = S["end"]
    add(pad(CH["F"], 5.0, 0.8), e0, 0.10, "pad")
    phrase(PHRASE_A, e0 + 0.3, 0.40, "box", 0.17)
    # ---- 切场景: 轻轻的叮 (握手那一下保持安静)
    for name in list(STARTS)[1:]:
        if name in ("hand",): continue
        add(music_box(mtof(96), 0.6), STARTS[name], 0.05); add(music_box(mtof(103), 0.6), STARTS[name] + 0.06, 0.04)
    # ---- 混音: 年代切换时旋律淡出
    env = np.ones(n); a, b = int((y0 + 0.4) * SR), int((y0 + 1.6) * SR); env[a:b] = np.linspace(1, 0.15, b - a); env[b:int((y0 + 3.6) * SR)] = 0.15
    bus["mel"] *= env
    outp = bus["mel"] + bus["pad"] + bus["fx"]
    # 简单混响 (几个延迟叠加), 让声音更柔
    rev = np.zeros_like(outp)
    for dl, g in [(0.031, 0.35), (0.047, 0.3), (0.071, 0.25), (0.113, 0.2), (0.17, 0.12)]:
        k = int(dl * SR); rev[k:] += outp[:-k] * g
    outp = outp + 0.5 * rev
    end = int(TOTAL * SR); fade = int(1.2 * SR)
    outp = outp[:end]; outp[end - fade:] *= np.linspace(1, 0, fade)
    outp = outp / (np.abs(outp).max() + 1e-9) * 0.88
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes((outp * 32767).astype(np.int16).tobytes())


def lerp_(a, b, k): return a + (b - a) * min(1, max(0, k))


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", round(TOTAL, 2))
