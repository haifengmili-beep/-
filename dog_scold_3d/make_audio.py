#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 每次被骂 "咚!", 呜~/哈欠/翻滚音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("s1", 3.2), ("s2", 3.2), ("s3", 3.0), ("s4", 3.0), ("s5", 3.0), ("s6", 3.2),
        ("max", 3.6), ("why", 4.6), ("guilt", 4.2), ("back", 4.8), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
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

    def glide(f0, f1, d, vib=0.0):
        k = tt(d); f = f0 + (f1 - f0) * k / d + vib * np.sin(2 * np.pi * 7 * k)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * k / d)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 76, 74, 72, 69, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 118 + 60 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.1, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["s1", "s2", "s3", "s4", "s5", "s6", "max", "why", "guilt", "back"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    for name in ["s1", "s2", "s3", "s4", "s5", "s6"]:   # 主人骂: 低沉的 "咚咚!"
        for j in range(2):
            k = tt(0.16); add(np.sign(np.sin(2 * np.pi * 150 * k)) * np.exp(-k * 18) * 0.6, STARTS[name] + 0.1 + j * 0.17, 0.12)
        add(glide(900, 620, 0.45, vib=25), STARTS[name] + 1.1, 0.10)   # 狗狗 呜~
    add(glide(500, 260, 0.8), STARTS["s4"] + 1.9, 0.12)                # 哈欠
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["s6"] + 1.0, 0.3)  # 翻身 boing
    for j in range(8):                                                   # 高潮: 骂声连发
        k = tt(0.1); add(np.sign(np.sin(2 * np.pi * 170 * k)) * np.exp(-k * 25), STARTS["max"] + j * 0.22, 0.06)
    for j in range(6):                                                   # 笑场 噗哈哈
        add(glide(700 - j * 30, 560 - j * 30, 0.12), STARTS["max"] + 1.95 + j * 0.15, 0.1)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72), (65, 69, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    for j in range(4):                                                   # 和好: 开心的小汪 (短促上滑音)
        add(glide(600, 950, 0.1), STARTS["back"] + 1.4 + j * 0.5, 0.08)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
