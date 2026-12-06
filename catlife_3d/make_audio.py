#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 八音盒 (小猫) → 越来越慢、混进钟表滴答 → 挂钟快转 → 小调钢琴 (变老)
→ 忙完的欢快一下后突然静音 + 心跳 → 抱着: 悲伤钢琴 + 呼噜声 → 梦醒: 叮 + 小猫叫 → 温暖大调, 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.4), ("arrive", 4.2), ("play", 3.6), ("busy", 4.0), ("window", 3.6), ("paw", 3.6), ("clock", 2.0),
        ("jump", 4.2), ("sleep", 3.6), ("old", 3.6), ("done", 4.4), ("hold", 5.4), ("wake", 4.6), ("choose", 5.0), ("end", 4.6)]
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

    def bell(f, d, decay=2.5):      # 八音盒
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6)) * np.minimum(1, t / 0.004) * np.exp(-t * decay)

    def piano(f, d, decay=1.6):
        t = tt(d)
        s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * decay * k ** 0.6) for k, a in [(1, 1), (2, 0.45), (3, 0.2), (4, 0.08)])
        return s * np.minimum(1, t / 0.006)

    def pad(f, d):
        t = tt(d); s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t)
        return s * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)

    def noise(d, smooth=20):
        x = np.convolve(rng.standard_normal(int(d * SR)), np.ones(smooth) / smooth, "same"); return x

    def tick(t0, vol=0.12, f=2400):
        k = tt(0.03); add(np.sin(2 * np.pi * f * k) * np.exp(-k * 150), t0, vol)

    def meow(t0, vol=0.25, f0=820, d=0.55):   # 小猫叫: 音高先升后降 + 共振峰
        k = tt(d); f = f0 * (1 + 0.35 * np.sin(np.pi * k / d) ** 0.7 - 0.15 * k / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = sum(np.sin(ph * h) / h ** 0.9 for h in range(1, 7)) * (0.6 + 0.4 * np.sin(np.pi * k / d))
        add(s * np.sin(np.pi * k / d) ** 1.2, t0, vol)

    # ---- 1) 八音盒主题 (title → paw), 越来越慢越来越轻
    mel = [76, 79, 84, 83, 81, 79, 76, 77, 79, 72, 74, 76, 74, 72, 71, 72]
    ch = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step, end1 = 0.0, 0, S["clock"]
    while t < end1:
        k = t / end1
        bpm = 104 - 26 * k; beat = 60 / bpm / 2
        add(bell(mtof(mel[step % 16]), 1.2), t, 0.16 - 0.06 * k)
        if step % 4 == 0:
            for m in ch[(step // 4) % 4]: add(piano(mtof(m), beat * 4.5), t, 0.05)
        if t >= S["busy"] and step % 2 == 0: tick(t, 0.05 + 0.05 * k)   # 钟表滴答混进来
        t += beat; step += 1
    # ---- 2) 挂钟快转: 滴答越来越快
    t = S["clock"]
    while t < S["jump"]:
        u = (t - S["clock"]) / 2.0; tick(t, 0.16, 2400 if int(t * 50) % 2 else 1900); t += 0.32 * (1 - u) + 0.04
    k = tt(1.6); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * np.minimum(1, k / 1.4) * 0.3, S["clock"] + 0.3, 0.25)   # 上升的风声
    # ---- 3) 小调钢琴 (jump → old), 慢
    prog = [(45, 52, 60, 64), (41, 48, 57, 60), (48, 55, 60, 64), (43, 50, 55, 59)]
    mel2 = [76, None, 74, 72, None, 71, 72, None, 69, None, 67, 69, 71, None, 72, None]
    t, step = S["jump"], 0
    while t < S["done"]:
        beat = 60 / 66 / 2
        if step % 4 == 0:
            for j, m in enumerate(prog[(step // 4) % 4]): add(piano(mtof(m), 3.0, 1.0), t + j * 0.05, 0.06)
        m = mel2[step % 16]
        if m: add(piano(mtof(m), 2.0, 1.4), t, 0.11)
        if step % 2 == 0: tick(t, 0.035)
        t += beat; step += 1
    # ---- 4) done: 合电脑 啪 + 欢快琶音 → 静音 → 心跳
    k = tt(0.12); add(noise(0.12, 4) * np.exp(-k * 40), S["done"] + 0.35, 0.5)
    for j, m in enumerate([72, 76, 79, 84, 88]): add(bell(mtof(m), 0.8), S["done"] + 0.5 + j * 0.09, 0.14)
    for j in range(3):
        for dt in (0, 0.22):
            k = tt(0.25); add(np.sin(2 * np.pi * 52 * k) * np.exp(-k * 12), S["done"] + 2.2 + j * 0.85 + dt, 0.55)
    add(pad(mtof(33), 2.4), S["done"] + 2.0, 0.08)
    k = tt(1.1); add(np.sin(2 * np.pi * 180 * k) * np.exp(-k * 1.5) * 0.4, S["done"] + 3.1, 0.15)   # 逗猫棒落地 轻轻一声
    # ---- 5) hold: 悲伤钢琴 + 呼噜
    prog = [(45, 57, 60, 64), (41, 53, 57, 60), (48, 55, 60, 64), (43, 55, 59, 62)]
    mel3 = [(0, 76), (0.6, 74), (1.2, 72), (1.8, 74), (2.6, 76), (3.2, 79), (3.8, 77), (4.4, 76), (4.9, 72)]
    for j, chd in enumerate(prog):
        for q, m in enumerate(chd): add(piano(mtof(m), 3.2, 0.7), S["hold"] + j * 1.35 + q * 0.06, 0.06)
        add(pad(mtof(chd[0] + 12), 1.6), S["hold"] + j * 1.35, 0.04)
    for dt, m in mel3: add(piano(mtof(m), 2.4, 1.0), S["hold"] + dt, 0.13)
    k = tt(4.0); purr = noise(4.0, 60) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * k)) * np.sin(np.pi * k / 4.0)
    add(purr / (np.abs(purr).max() + 1e-9), S["hold"] + 1.0, 0.18)
    for j, m in enumerate([84, 88, 91, 96, 100]): add(bell(mtof(m), 2.0, 1.2), S["hold"] + 4.0 + j * 0.15, 0.07)   # 白光
    # ---- 6) wake: 叮 + 小猫叫 + 温暖大调, 一直到结尾
    add(bell(mtof(96), 1.5, 2), S["wake"], 0.15); add(bell(mtof(91), 1.5, 2), S["wake"] + 0.05, 0.12)
    meow(S["wake"] + 1.95, 0.22, 900, 0.5)
    prog = [(48, 55, 64, 67), (43, 50, 59, 62), (45, 52, 60, 64), (41, 48, 57, 60)]
    mel4 = [72, 76, 79, 76, 74, 79, 74, 71, 72, 76, 81, 79, 77, 76, 74, 72]
    t, step = S["wake"] + 2.4, 0
    while t < TOTAL:
        beat = 60 / 92 / 2
        if step % 4 == 0:
            for q, m in enumerate(prog[(step // 4) % 4]): add(piano(mtof(m), 2.4, 1.0), t + q * 0.03, 0.055)
        add(bell(mtof(mel4[step % 16]), 1.0), t, 0.12)
        t += beat; step += 1
    meow(S["choose"] + 1.2, 0.12, 950, 0.35)
    # 切场景叮 (悲伤段换成很轻的钢琴单音)
    sad = {"jump", "sleep", "old", "done", "hold"}
    for name in [d[0] for d in DURS[1:]]:
        if name == "wake": continue
        if name in sad: add(piano(mtof(84), 1.0, 2.5), S[name], 0.05)
        else: add(bell(mtof(96), 0.5), S[name], 0.1); add(bell(mtof(103), 0.5), S[name] + 0.07, 0.08)
    # 小音效
    meow(S["arrive"] + 1.3, 0.2, 1000, 0.4)                      # 小奶猫 喵
    for tj in [0.5]: k = tt(0.3); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * np.exp(-k * 8), S["play"] + tj, 0.2)
    meow(S["busy"] + 1.3, 0.12, 700, 0.35)
    for j in range(8): tick(S["paw"] + 0.6 + j * 0.09, 0.08, 1200 + 200 * (j % 3))   # 踩键盘
    k = tt(0.6); add(noise(0.6, 8) * np.exp(-k * 4), S["jump"] + 1.0, 0.15)   # 滑下来
    fade, end = int(2.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = np.convolve(out, np.r_[1, np.zeros(int(0.09 * SR)), 0.25], "full")[:end]   # 一点点回声
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
