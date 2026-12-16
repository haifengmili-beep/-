#!/usr/bin/env python3
"""程序合成配乐 (无旁白, 给口播留空间): 轻快拨弦钢琴 + 木吉他感和弦, 切镜头 叮,
扑通/刨地/柱状图 等音效; 第④段换成更安静的和弦, 结尾回到温柔和弦并淡出."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
TOTAL, SR = TL["dur"], 44100
SHOT = {n: t for t, n in TL["shots"]}
SEC = TL["sections"]


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig))
        if e > i0: out[i0:e] += sig[: e - i0] * vol

    def piano(f, d, decay=3.0):
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
        return s * np.minimum(1, t / 0.005) * np.exp(-t * decay)

    def pluck(f, d):   # 木吉他感: 三角波快衰减
        t = tt(d); s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        return s * np.minimum(1, t / 0.003) * np.exp(-t * 4.5)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # I - vi - IV - V (C 大调), 第④段 vi - IV - I - V 更安静
    bright = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]
    calm = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
    mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 72, 69, 72, 74, 76, 74, 72]
    bpm = 92; beat = 60 / bpm; bar = beat * 4
    t, k = 0.0, 0
    while t < TOTAL - 1.5:
        quiet = SEC[4] <= t < SEC[5]
        prog = calm if quiet else bright
        root, ch = prog[k % 4]
        add(piano(mtof(root - 12), bar * 1.2, 1.6), t, 0.10)
        for j in range(8):   # 分解和弦拨弦
            add(pluck(mtof(ch[[0, 1, 2, 1, 0, 1, 2, 1][j]]), beat), t + j * beat / 2, 0.045 if quiet else 0.06)
        if not quiet and t >= 1.0:
            for j in range(4):
                m = mel[(k * 4 + j) % 16]
                if (k + j) % 3 != 2: add(piano(mtof(m), beat * 1.5, 3.5), t + j * beat, 0.05)
        if not quiet:   # 轻轻的沙锤
            for j in range(8): add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 120), t + j * beat / 2 + beat / 4, 0.012)
        t += bar; k += 1
    for name, t0 in SHOT.items():   # 切镜头 叮
        if t0 > 0: add(piano(mtof(96), 0.6, 6), t0, 0.05); add(piano(mtof(103), 0.6, 6), t0 + 0.07, 0.04)
    k = tt(0.35)   # 扑通
    add(np.sin(2 * np.pi * (140 - 80 * k) * k) * np.exp(-k * 10), SHOT["flop"] + 2.4, 0.35)
    k = tt(1.4); add(np.convolve(rng.standard_normal(len(k)), np.ones(60) / 60, "same") * np.sin(np.pi * k / 1.4) ** 2, SHOT["flop"] + 3.0, 0.5)  # 呼~
    for j in range(10):   # 草沙沙
        k = tt(0.35); add(np.convolve(rng.standard_normal(len(k)), np.ones(6) / 6, "same") * np.sin(np.pi * k / 0.35), SHOT["press"] + j * 0.6, 0.12)
    for j in range(6):    # 刨地毯
        k = tt(0.18); add(np.convolve(rng.standard_normal(len(k)), np.ones(10) / 10, "same") * np.sin(np.pi * k / 0.18), SHOT["split"] + 1.1 + j * 0.42, 0.18)
    for j, dt in enumerate([0.8, 1.8]):   # 柱子长高
        k = tt(0.9); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * np.exp(-k * 3), SHOT["chart"] + dt, 0.08)
    for j in range(3):   # 录像 嘀
        k = tt(0.1); add(np.sin(2 * np.pi * 1500 * k) * np.exp(-k * 30), SHOT["film"] + 1.0 + j * 0.15, 0.08)
    end = int(TOTAL * SR); fade = int(2.0 * SR)
    out[:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.6   # 音量留给口播
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
