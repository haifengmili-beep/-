#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 八音盒开场 → 春天轻快 → 深夜 lo-fi → 8月雨声小调 → 搬家俏皮 → 圣诞铃铛
→ 相册段弦乐铺底渐强 → 反转段温柔钢琴 → 结尾和弦淡出. 切场景 叮 (低谷段换成低音)."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.2), ("jan", 4.2), ("spring", 4.2), ("june", 4.4), ("aug", 5.0), ("oct", 4.0),
        ("dec", 4.4), ("album", 5.2), ("twist", 5.0), ("end", 3.8)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = (acc, acc + d); acc += d
TOTAL = acc
SR = 44100
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def main(path):
    n = int(TOTAL * SR) + SR * 4
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(26)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def piano(m, d=1.6, dec=2.6):
        t = tt(d); f = mtof(m)
        s = sum(a * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k)) for k, a in [(1, 1), (2, 0.45), (3, 0.2), (4, 0.1)])
        return s * np.minimum(1, t / 0.006) * np.exp(-t * dec)

    def bell(m, d=1.2):
        t = tt(d); f = mtof(m)
        return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 3.5) * np.minimum(1, t / 0.003)

    def pad(ms, d):
        t = tt(d); env = np.minimum(1, t / (d * 0.4)) * np.minimum(1, (d - t) / 0.6).clip(0)
        return sum(np.sin(2 * np.pi * mtof(m) * t) + 0.3 * np.sin(2 * np.pi * mtof(m) * 1.003 * t) for m in ms) * env

    def noise(d, smooth=8):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(smooth) / smooth, "same")

    def kick():
        k = tt(0.15); return np.sin(2 * np.pi * (110 * np.exp(-k * 22)) * k * 5) * np.exp(-k * 25)

    def tick(d=0.03):
        return rng.standard_normal(int(d * SR)) * np.exp(-tt(d) * 120)

    C, G, Am, F, Em, Dm = (48, 55, 64, 67), (43, 50, 59, 67), (45, 52, 60, 64), (41, 48, 57, 65), (40, 47, 55, 64), (38, 45, 53, 62)

    def section(name, chords, bpm, melody, mvol=0.11, cvol=0.07, inst="piano", beat=None, arp=False):
        a, b = S[name]; spb = 60 / bpm; t, k = a, 0
        while t < b - 0.05:
            ch = chords[(k // 4) % len(chords)]
            if k % 4 == 0:
                for j, m in enumerate(ch): add(piano(m, 2.0, 1.6), t + j * 0.012, cvol)
            if arp: add(bell(ch[1 + k % 3] + 24, 0.6), t + spb / 2, 0.04)
            m = melody[k % len(melody)]
            if m: add(piano(m) if inst == "piano" else bell(m), t, mvol)
            if beat == "lofi":
                if k % 2 == 0: add(kick(), t, 0.25)
                add(tick(), t + spb / 2, 0.03)
            elif beat == "light":
                add(tick(0.02), t + spb / 2, 0.035)
                if k % 4 == 0: add(kick(), t, 0.15)
            elif beat == "bounce":
                if k % 2 == 0: add(kick(), t, 0.22)
                add(tick(), t + spb / 2, 0.05)
            t += spb; k += 1

    # 开场 / 1月: 八音盒
    section("title", [C, G], 92, [79, 76, 72, 76, 79, 84, 83, 79], 0.10, 0.05, "bell")
    section("jan", [C, Am, F, G], 88, [76, 79, 84, 79, 77, 76, 74, 72], 0.10, 0.06, "bell", arp=True)
    for bt in [0.2, 1.1, 2.0, 2.9, 3.6]:           # 窗外烟花 (远远的 砰)
        add(noise(0.4, 30) * np.exp(-tt(0.4) * 9), S["jan"][0] + bt, 0.18)
    # 4月: 轻快
    section("spring", [F, G, Em, Am], 104, [72, 74, 76, 79, 81, 79, 76, 74], 0.11, 0.06, beat="light", arp=True)
    # 6月: lo-fi + 打字声 + 啪嗒
    section("june", [Dm, G, C, Am], 80, [69, 0, 72, 0, 71, 0, 67, 0], 0.09, 0.06, beat="lofi")
    a = S["june"][0]
    for k in range(26):
        add(tick(0.015), a + 0.1 + k * 0.07 + 0.02 * np.sin(k * 3), 0.05)
    add(kick(), a + 2.05, 0.45); add(bell(84, 0.5), a + 2.1, 0.06)   # 啪嗒
    # 8月: 雨声 + 小调慢钢琴, 后半段变暖
    a, b = S["aug"]
    rain = noise(b - a + 0.5, 3) * 0.6
    env = np.minimum(1, tt(b - a + 0.5) / 0.5) * np.minimum(1, (b - a + 0.5 - tt(b - a + 0.5)) / 0.8)
    add(rain * env, a, 0.10)
    for j, (ch, mel) in enumerate([(Am, 72), (F, 69), (C, 67), (G, 71)]):
        for i, m in enumerate(ch): add(piano(m, 3.0, 1.0), a + j * 1.25 + i * 0.05, 0.06)
        add(piano(mel, 2.5, 1.2), a + j * 1.25 + 0.6, 0.10)
    add(pad((64, 67, 72), 2.6), a + 2.4, 0.03)
    # 10月: 俏皮
    section("oct", [C, F, G, C], 116, [72, 0, 76, 79, 0, 76, 74, 0], 0.11, 0.06, beat="bounce")
    k = tt(0.6); add(np.sin(2 * np.pi * (220 + 700 * k) * k) * np.exp(-k * 5), S["oct"][0] + 1.55, 0.35)  # boing
    # 12月: 圣诞铃铛
    section("dec", [C, Am, Dm, G], 100, [76, 76, 76, 0, 76, 76, 76, 0], 0.09, 0.06, "bell", beat="light")
    a = S["dec"][0]
    for k in range(18):
        add(noise(0.05, 2) * np.exp(-tt(0.05) * 60) * np.sin(2 * np.pi * 6000 * tt(0.05)), a + k * 0.3, 0.12)
    # 相册: 弦乐铺底 + 渐强钢琴
    a, b = S["album"]
    for j, ch in enumerate([F, G, Em, Am]):
        add(pad([m + 12 for m in ch], 1.6), a + j * 1.3, 0.025 + 0.012 * j)
    section("album", [F, G, Em, Am], 92, [72, 74, 76, 77, 79, 76, 74, 72], 0.10, 0.07)
    # 反转: 温柔钢琴, 2.4 秒处抬一下
    a, b = S["twist"]
    for j, (ch, mel) in enumerate([(F, 69), (G, 71), (Em, 72), (Am, 76), (F, 77), (G, 79), (C, 79)]):
        for i, m in enumerate(ch): add(piano(m, 3.0, 0.9), a + j * 0.72 + i * 0.04, 0.06)
        add(piano(mel, 2.5, 1.0), a + j * 0.72 + 0.36, 0.11)
    add(pad((60, 64, 67, 72), 3.6), a + 1.6, 0.035)
    # 结尾: 大 C 和弦 + 铃
    a = S["end"][0]
    for i, m in enumerate((36, 48, 55, 60, 64, 67, 72)): add(piano(m, 4.0, 0.7), a + 0.05 + i * 0.03, 0.08)
    for i, m in enumerate((84, 88, 91, 96)): add(bell(m, 1.5), a + 0.6 + i * 0.18, 0.06)
    # 转场 叮
    for nm in ["jan", "spring", "june", "oct", "dec", "album", "twist", "end"]:
        add(bell(96, 0.6), S[nm][0], 0.08); add(bell(103, 0.6), S[nm][0] + 0.07, 0.06)
    add(piano(33, 3, 1.0), S["aug"][0], 0.15)

    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
