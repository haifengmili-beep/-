#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 太空感欢快旋律 → 越来越快, 切场景 叮, 扫描/摇尾/舔/扔球/舰队音效, 反转段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("scan", 3.4), ("wag", 3.4), ("lick", 3.2), ("tilt", 3.2), ("fetch", 3.6),
        ("fleet", 3.8), ("why", 4.6), ("home", 4.8), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n_, d in DURS:
    STARTS[n_] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def sweep(f0, f1, d, decay=3.0, vib=0.0):
        k = tt(d); f = f0 + (f1 - f0) * k / d + vib * np.sin(2 * np.pi * 7 * k)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * decay)

    def noise(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [69, 72, 76, 74, 72, 76, 79, 81, 79, 76, 74, 72, 74, 76, 72, 69]
    chords = [(45, 52, 60), (41, 48, 57), (43, 50, 59), (40, 47, 55)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 112 + 64 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    # 太空垫音 (theremin 感)
    k = tt(calm); add(np.sin(2 * np.pi * np.cumsum(330 + 30 * np.sin(2 * np.pi * 0.3 * k) + 6 * np.sin(2 * np.pi * 6 * k)) / SR) * 0.5, 0, 0.05)
    for name in ["scan", "wag", "lick", "tilt", "fetch", "fleet", "why", "home"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    S = STARTS
    add(sweep(1200, 300, 0.9, 2.5), S["scan"] + 0.4, 0.2)                       # 掉下来 下滑音
    k = tt(0.5); add(np.sin(2 * np.pi * (180 + 500 * k) * k) * np.exp(-k * 6), S["scan"] + 1.1, 0.3)  # 落地 boing
    for j in range(6): add(sweep(1500, 1500, 0.08, 30), S["scan"] + 1.2 + j * 0.25, 0.12)        # 扫描 嘀嘀
    for j in range(5): add(sweep(500, 900, 0.18, 8), S["wag"] + 0.9 + j * 0.31, 0.15)            # 天线 嘀呦
    add(noise(0.35, 6) * np.sin(2 * np.pi * 9 * tt(0.35)), S["lick"] + 0.9, 0.5)                   # 舔 slurp
    add(sweep(400, 1400, 0.6, 1.5), S["lick"] + 1.1, 0.15)                                         # 脸红 上滑音
    for j in range(6): add(sweep(600 + j * 120, 900 + j * 160, 0.15, 6), S["tilt"] + 0.3 + j * 0.4, 0.12)  # 歪头 ?
    add(noise(0.6, 10), S["fetch"] + 0.45, 0.6)                                                    # 扔 嗖
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), S["fetch"] + 1.45, 0.35)  # 月球 砰
    add(sweep(300, 900, 1.6, 0.8, 60), S["fetch"] + 1.6, 0.12)                                     # 飞碟
    for j in range(5): add(sweep(250 + j * 40, 700 + j * 60, 2.4, 0.9, 80), S["fleet"] + 0.3 + j * 0.15, 0.06)  # 舰队
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
