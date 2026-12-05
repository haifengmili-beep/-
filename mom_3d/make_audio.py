#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 温柔钢琴分解和弦 + 环境音 (雨/火车/电话);
反转那句“妈，我不喜欢吃肉”时音乐突然停住, 妈妈笑出来那一刻弦乐和钢琴一起涌上来, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.6), ("fish", 5.4), ("rain", 5.2), ("station", 5.4), ("jacket", 5.2), ("phone", 5.4),
        ("old", 8.8), ("reveal", 6.4), ("walk", 5.6), ("end", 5.0)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR * 3
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def piano(m, d=2.5):
        t = tt(d); f = mtof(m)
        s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.6 + k * 0.9)) for k, a in [(1, 1), (2, 0.45), (3, 0.18), (4, 0.08)])
        return s * np.minimum(1, t / 0.004)

    def pad(m, d, att=0.8):
        t = tt(d); f = mtof(m)
        s = sum(np.sin(2 * np.pi * f * dt * t + ph) for dt, ph in [(1, 0), (1.003, 1.1), (0.997, 2.3)]) / 3
        s += 0.25 * np.sin(2 * np.pi * 2 * f * t)
        env = np.minimum(1, t / att) * np.minimum(1, (d - t) / 0.6).clip(0)
        return s * env * (1 + 0.15 * np.sin(2 * np.pi * 5 * t))  # 弦乐颤音

    def bell(m, d=2.0):
        t = tt(d); f = mtof(m)
        return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 2.5)

    beat = 60 / 72
    chords = [(48, 55, 64, 67), (47, 55, 62, 67), (45, 52, 60, 64), (40, 52, 59, 64),
              (41, 53, 60, 65), (40, 52, 60, 67), (38, 53, 57, 62), (43, 55, 59, 62)]   # C G/B Am Em F C/E Dm G (卡农式)
    melody = [76, 74, 72, 71, 69, 67, 69, 71, 72, 71, 69, 67, 65, 64, 65, 67]
    stop0, stop1 = S["old"] + 3.25, S["old"] + 5.0          # 静默段
    def gain(t):
        if stop0 <= t < stop1: return 0.0
        if t >= stop1: return 1.25
        return 0.75 + 0.25 * t / stop0
    t, step = 0.0, 0
    while t < TOTAL - 1.0:
        bar = int(step // 8); ch = chords[bar % 8]; g = gain(t)
        if g > 0:
            pat = [0, 1, 2, 3, 2, 1, 2, 3]
            m = ch[pat[step % 8]] + (12 if step % 8 else 0)
            add(piano(m), t, 0.09 * g)
            if step % 8 == 0: add(piano(ch[0] - 12, 3.5), t, 0.10 * g)
            if step % 4 == 0 and t > S["fish"]:
                mm = melody[(step // 4) % 16] + (12 if t >= stop1 else 0)
                add(piano(mm, 3.0), t, (0.07 if t < stop1 else 0.09) * g)
        if t >= stop1 and step % 8 == 0:   # 弦乐垫底 (高潮之后)
            for mm in ch[1:]: add(pad(mm + 12, beat * 4 + 0.6, 0.6), t, 0.045)
        t += beat / 2; step += 1
    # 静默中一声长长的高音 (愣住)
    add(pad(88, 1.9, 0.5), stop0 + 0.1, 0.035)
    # 笑出来: 上行琶音涌上来
    for j, m in enumerate([60, 64, 67, 72, 76, 79, 84]): add(bell(m, 2.5), stop1 + j * 0.07, 0.06)
    # 切场景: 轻轻的风铃
    for name in ["fish", "rain", "station", "jacket", "phone", "old", "reveal", "walk", "end"]:
        add(bell(96, 1.2), S[name], 0.05); add(bell(100, 1.2), S[name] + 0.08, 0.04)
    # 雨声
    def rainnoise(d, vol):
        k = tt(d); x = rng.standard_normal(len(k)); x = np.convolve(x, np.ones(6) / 6, "same")
        env = np.minimum(1, k / 0.6) * np.minimum(1, (d - k) / 0.6)
        drops = np.zeros(len(k))
        for _ in range(int(d * 18)):
            i = rng.integers(0, len(k) - 2000); drops[i:i + 2000] += np.exp(-np.arange(2000) / 120) * rng.uniform(0.3, 1) * np.sin(np.arange(2000) * rng.uniform(0.15, 0.4))
        return (x * 0.5 + drops * 0.6) * env * vol
    add(rainnoise(DURS[2][1] + 0.3, 0.09), S["rain"] - 0.1)
    add(rainnoise(DURS[8][1] + 0.2, 0.045), S["walk"] - 0.1)
    # 火车: 汽笛 + 咔嗒
    k = tt(1.4); wh = (np.sin(2 * np.pi * 523 * k) + np.sin(2 * np.pi * 659 * k)) * np.minimum(1, k / 0.1) * np.minimum(1, (1.4 - k) / 0.3)
    add(wh, S["station"] + 2.4, 0.05)
    for j in range(10):
        kk = tt(0.06); add(rng.standard_normal(len(kk)) * np.exp(-kk * 60), S["station"] + 2.7 + j * (0.4 - j * 0.02), 0.06)
    # 电话: 嘟—嘟
    for j in range(2):
        kk = tt(0.35); add(np.sin(2 * np.pi * 440 * kk) * np.minimum(1, (0.35 - kk) / 0.05), S["phone"] + 0.1 + j * 0.5, 0.04)
    kk = tt(0.25); add(np.sin(2 * np.pi * 480 * kk), S["phone"] + 2.5, 0.03)  # 挂断
    fade, end = int(2.5 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade) ** 1.5; out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
