#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快 → 高潮; 科普段轻快拨弦; 反转段温柔和弦; 切场景 叮 + 各段音效."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.5), ("family", 4.5), ("peek", 5.0), ("walk", 5.0), ("belly", 5.0), ("sock", 5.0), ("all", 5.0),
        ("why1", 6.0), ("why2", 6.5), ("who", 5.5), ("warm", 6.0), ("end", 4.0)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def sweep(f0, f1, d, decay=3):
        k = tt(d); f = f0 + (f1 - f0) * k / d
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * decay)

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    hot_end, calm = STARTS["why1"], STARTS["warm"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 81, 79, 77, 76]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:   # A: 越来越快 (到高潮); B: 科普段放慢、轻一点
        hot = t < hot_end
        bpm = (112 + 64 * (t / hot_end)) if hot else 104
        beat = 60 / bpm / 2
        v = 1.0 if hot else 0.6
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10 * v)
        if hot: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08 * v)
        if step % 4 == 0 and hot:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04 * v)
        t += beat; step += 1
    for name, _ in DURS[1:]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    S = STARTS
    add(noise_sweep(0.7), S["family"] + 1.4, 0.5)                                # 嗖——冲向主人
    add(sweep(1200, 400, 0.6, 4), S["family"] + 3.0, 0.15)                       # 家人: ???
    for j in range(3): add(note(mtof(88 + j), 0.12, "sin"), S["peek"] + 0.6 + j * 1.1, 0.08)   # 眼珠滴溜
    add(sweep(300, 900, 0.5, 4), S["peek"] + 3.3, 0.3)                           # 被抓包 boing
    for j in range(4): add(sweep(1500, 2400, 0.25, 8), S["peek"] + 3.7 + j * 0.25, 0.06)   # 吹口哨
    for j in range(int(5.0 / 0.18)):                                             # 遛弯小碎步
        add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 120), S["walk"] + j * 0.18, 0.08)
    for t0 in (0.8, 2.2, 3.6): add(sweep(500, 1000, 0.3, 5), S["walk"] + t0, 0.2)  # 回头: 嗯?
    add(sweep(700, 180, 0.5, 3), S["belly"] + 1.0, 0.35)                         # 翻肚皮 噗通
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), S["belly"] + 1.5, 0.25)
    add(sweep(900, 1400, 0.2, 10), S["sock"] + 1.45, 0.3)                        # 叼袜子 吱
    add(sweep(600, 300, 0.35, 5), S["sock"] + 2.0, 0.2)                          # 主人: 啊!
    for j in range(int(3.4 / 0.05)):                                             # 高潮: 鼓点滚奏
        add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), S["all"] + j * 0.05, 0.05 + 0.08 * j / 68)
    for j, m in enumerate([72, 76, 79, 84]): add(note(mtof(m), 1.2, "sq"), S["all"] + 3.5 + j * 0.08, 0.12)  # 认证完成 号角
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72), (64, 67, 72, 76), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.7 + jj * 0.12, 0.09)
    for kk, m in enumerate([76, 79, 84, 79, 81, 84, 88, 84]):                    # 反转段八音盒
        add(note(mtof(m), 1.0, "sin"), calm + 0.4 + kk * 0.85, 0.05)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
