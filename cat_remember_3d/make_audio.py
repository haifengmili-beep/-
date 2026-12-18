#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 喵/汪/开门/叫名字等音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("leave", 3.6), ("voice", 3.6), ("name", 3.4), ("map", 3.6), ("scent", 3.4),
        ("attach", 3.6), ("compare", 3.4), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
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

    def meow(t0, f0=700, d=0.5, vol=0.16):   # 喵: 上扬再下滑 + 颤音
        k = tt(d); u = k / d
        f = f0 * (1 + 0.5 * np.sin(np.pi * u) - 0.15 * u) * (1 + 0.02 * np.sin(2 * np.pi * 7 * k))
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
        add(s * np.sin(np.pi * u) ** 0.6, t0, vol)

    def woof(t0, f0=420, vol=0.2):
        k = tt(0.2); f = f0 * (1.2 - 0.6 * k / 0.2)
        s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + 0.3 * rng.standard_normal(len(k))
        add(np.convolve(s, np.ones(6) / 6, "same") * np.sin(np.pi * k / 0.2) ** 0.5, t0, vol)

    def call(t0, vol=0.12):   # 叫名字: 两个音的小提示 (代替人声)
        add(note(mtof(79), 0.35, "sin"), t0, vol); add(note(mtof(84), 0.5, "sin"), t0 + 0.18, vol)

    def click(t0, vol=0.3):
        k = tt(0.06); add(np.sin(2 * np.pi * 1500 * k) * np.exp(-k * 80), t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 112 + 50 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.28)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in [d[0] for d in DURS[1:]]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    S = STARTS
    meow(S["title"] + 0.6, 760); woof(S["title"] + 1.1)
    click(S["leave"] + 0.9); woof(S["leave"] + 1.8, 520, 0.12); woof(S["leave"] + 2.2, 500, 0.12); click(S["leave"] + 3.0)
    call(S["voice"] + 0.35, 0.07); call(S["voice"] + 1.85, 0.13)
    k = tt(0.4); add(np.sin(2 * np.pi * (600 + 900 * k) * k) * np.exp(-k * 6), S["voice"] + 2.1, 0.15)   # ！
    for j in range(4): add(note(mtof(72 + j), 0.25, "sin"), S["name"] + 0.15 + j * 0.45, 0.06)
    call(S["name"] + 2.0, 0.15); meow(S["name"] + 2.4, 820, 0.35)
    call(S["map"] + 0.3, 0.1); call(S["map"] + 1.8, 0.12)
    k = tt(0.5); add(np.sin(2 * np.pi * (300 + 1200 * k) * k) * np.exp(-k * 4), S["map"] + 2.0, 0.18)   # 瞬移 ↑
    for j in range(3): add(note(mtof(84 + 3 * j), 0.3, "sin"), S["scent"] + 0.5 + j * 0.9, 0.06)
    click(S["attach"] + 0.05); meow(S["attach"] + 1.3, 720, 0.45)
    for j in range(4): woof(S["compare"] + 0.3 + j * 0.35, 520, 0.14)
    meow(S["compare"] + 1.2, 680, 0.4, 0.1)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    click(S["back"] + 0.05, 0.2); call(S["back"] + 0.2, 0.12); meow(S["back"] + 2.4, 760, 0.5, 0.13)
    meow(S["end"] + 0.5, 820, 0.4, 0.12); woof(S["end"] + 0.9, 560, 0.12)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
