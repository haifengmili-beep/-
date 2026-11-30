#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快旋律 → 每分钟越来越快, 切场景 叮, 啪啪/风声/螺旋桨/外星人音效, 反转段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("m1", 3.2), ("m2", 3.2), ("m3", 3.2), ("m4", 3.4), ("m5", 3.4), ("m6", 3.6),
        ("m7", 3.8), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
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
    for name in ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "why", "back"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    S = STARTS
    whoosh = lambda d, sm=12: noise(d, sm)
    k = tt(0.5); add(np.sin(2 * np.pi * (180 + 500 * k) * k) * np.exp(-k * 6), S["m1"] + 0.55, 0.3)   # 落地 boing
    t = S["m2"] + 0.7                                                                                # 啪啪拍沙发
    while t < S["m3"]: add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 70), t, 0.25); t += 0.5
    for name, d, v in [("m3", 2.8, 0.25), ("m4", 3.1, 0.45), ("m5", 3.2, 0.6)]:                    # 风声越来越大
        add(whoosh(d, 30), S[name] + 0.3, v)
    k = tt(2.6); add(np.sin(2 * np.pi * np.cumsum(200 + 300 * k / 2.6) / SR) * np.exp(-k * 0.2) * 0.5, S["m5"] + 0.6, 0.12)  # 悬浮 上升音
    for name, rate, d in [("m6", 18, 3.6), ("m7", 22, 3.8)]:                                        # 螺旋桨 嗡嗡
        k = tt(d); add(np.sin(2 * np.pi * 95 * k) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * k))) * np.minimum(1, k * 4), S[name], 0.12)
    add(sweep(300, 1200, 0.8, 1.0), S["m6"] + 0.3, 0.2)                                            # 起飞
    add(sweep(500, 1100, 1.2, 0.8, 80), S["m7"] + 0.9, 0.15)                                       # 外星人 woo-ee
    add(sweep(1200, 400, 1.2, 1.2, 40), S["back"] + 0.0, 0.15)                                     # 光柱降落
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
