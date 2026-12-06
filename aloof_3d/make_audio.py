#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 擦除/关灯/扑的音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("call", 3.6), ("back", 3.4), ("blink", 3.6), ("tailup", 3.4), ("rub", 3.6),
        ("near", 3.4), ("belly", 3.8), ("why", 4.6), ("twist", 5.0), ("end", 3.6)]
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

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 116 + 56 * (t / calm); beat = 60 / bpm / 2
        night = False
        add(note(mtof(melody[step % 16] - (12 if night else 0)), beat * 1.8, "sin"), t, 0.10)
        if not night: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 2 == 0 and step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["call", "back", "blink", "tailup", "rub", "near", "belly", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    # 翻译成功: 嘀-嘟 上行音
    for name, at in [("call", 2.2), ("back", 1.5), ("blink", 1.8), ("tailup", 1.6), ("rub", 2.4), ("near", 2.3), ("belly", 1.4)]:
        add(note(mtof(84), 0.25, "sq"), STARTS[name] + at, 0.10); add(note(mtof(91), 0.35, "sq"), STARTS[name] + at + 0.1, 0.10)
    for j in range(2):  # 咪咪~
        k = tt(0.35); add(np.sin(2 * np.pi * (700 + 300 * np.sin(np.pi * k / 0.35)) * k) * np.sin(np.pi * k / 0.35), STARTS["call"] + 0.35 + j * 0.45, 0.15)
    k = tt(0.25); add(np.sin(2 * np.pi * (500 + 900 * k) * k) * np.exp(-k * 8), STARTS["call"] + 1.0, 0.2)   # 耳朵转 噗
    for at in [0.7, 1.5, 2.3]:  # 盖章 啵
        k = tt(0.15); add(np.sin(2 * np.pi * (180 * np.exp(-k * 12)) * k * 4) * np.exp(-k * 25), STARTS["rub"] + at, 0.5)
    add(noise_sweep(0.5), STARTS["near"] + 0.8, 0.4)                     # 躲开 嗖
    k = tt(0.6)  # 翻肚皮 boing
    add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["belly"] + 0.5, 0.35)
    k = tt(0.1); add(np.sign(np.sin(2 * np.pi * 220 * k)) * np.exp(-k * 20), STARTS["belly"] + 2.3, 0.3)   # 不行! 啪
    for b0 in [0.9, 2.2]:  # 慢眨眼 下滑-上滑 叮
        k = tt(0.6); add(np.sin(2 * np.pi * (900 - 300 * k) * k) * np.exp(-k * 3), STARTS["blink"] + b0, 0.12)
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
