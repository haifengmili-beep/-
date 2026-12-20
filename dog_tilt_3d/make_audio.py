#!/usr/bin/env python3
"""程序合成配乐 (没有配音): 轻快俏皮的拨弦 (类似尤克里里) + 低音, 音量压低给人声留位置;
每个镜头切换 叮, 每次歪头一声小 boing; 看兽医那段换成安静的柔和和弦; 结尾回到拨弦再淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = [("hook", 4), ("q", 6), ("ears", 8), ("words", 9), ("pov", 11), ("survey", 12), ("study", 10),
         ("bars", 7), ("match", 7), ("reward", 5), ("vet", 12), ("end", 7)]
STARTS, acc = {}, 0.0
for n, d in SHOTS:
    STARTS[n] = acc; acc += d
TOTAL = acc
# 歪头时刻 (和 web/scene.js 里各镜头的 tiltSeq 对应)
TILTS = [1.1, 4.7, 7.6, 12.0, 15.4, 19.6, 22.6, 25.2, 30.6, 40.0, 41.2, 43.5, 46.0, 47.0, 55.3,
         61.4, 63.6, 65.6, 67.8, 71.5, 74.4, 76.8, 92.6, 95.4]
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def pluck(f, d=1.2, damp=0.996):   # Karplus-Strong 拨弦
        p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p); m = int(d * SR); y = np.zeros(m)
        for i in range(m):
            y[i] = buf[i % p]; buf[i % p] = damp * 0.5 * (buf[i % p] + buf[(i + 1) % p])
        return y * np.minimum(1, np.arange(m) / 80)

    def sine(f, d, decay=2.2):
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.01) * np.exp(-t * decay)

    def pad(f, d):
        t = tt(d); env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)
        return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t)) * env

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    cache = {}
    def pl(m, d=1.0):
        if (m, d) not in cache: cache[(m, d)] = pluck(mtof(m), d)
        return cache[(m, d)]

    # 和弦: C G Am F (尤克里里把位), 每小节一个
    chords = [(60, 64, 67, 72), (59, 62, 67, 71), (57, 60, 64, 69), (57, 60, 65, 69)]
    bass = [36, 43, 45, 41]
    beat = 60 / 100
    vet0, vet1 = STARTS["vet"], STARTS["end"]
    t, step = 0.0, 0
    melody = [76, 79, 81, 79, 76, 74, 72, 74]
    while t < TOTAL - 0.5:
        bar = int(t / (beat * 4)) % 4; sub = step % 8
        calm = vet0 - 0.3 <= t < vet1 - 0.2
        if not calm:
            ch = chords[bar]
            # 拨弦节奏: 下 下上 上下上
            if sub in (0, 2, 3, 5, 6, 7):
                dn = sub in (0, 2, 6)
                for j, m in enumerate(ch if dn else ch[::-1]):
                    add(pl(m, 0.9), t + j * 0.012, 0.055 if dn else 0.035)
            if sub in (0, 4): add(sine(mtof(bass[bar]), 0.6, 4), t, 0.16)
            if sub % 2 == 0 and step % 32 >= 16:   # 偶尔一段小旋律, 很轻
                add(pl(melody[(step // 2) % 8], 0.8), t, 0.05)
            if sub in (2, 6): add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 120), t, 0.025)   # 轻拍
        t += beat / 2; step += 1
    # 看兽医: 安静的柔和和弦
    for k, ch in enumerate([(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]):
        for m in ch: add(pad(mtof(m), 3.4), vet0 + k * 3.0, 0.045)
    # 切镜头 叮
    for name, _ in SHOTS[1:]:
        add(sine(mtof(96), 0.5), STARTS[name], 0.08); add(sine(mtof(103), 0.5), STARTS[name] + 0.07, 0.06)
    # 歪头 boing (上滑音)
    for tm in TILTS:
        k = tt(0.35); f = 300 + 500 * k / 0.35
        add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * 9), tm, 0.12 if vet0 <= tm < vet1 else 0.2)
    # 数据画面: 柱子长起来的上行音
    for tm in (STARTS["survey"] + 1.0, STARTS["survey"] + 2.6, STARTS["bars"] + 0.4, STARTS["bars"] + 0.9):
        for j, m in enumerate((72, 76, 79, 84)): add(sine(mtof(m), 0.4, 6), tm + j * 0.09, 0.05)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out[: int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    out = out / (np.abs(out).max() + 1e-9) * 0.6   # 整体偏小声, 给口播留空间
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
