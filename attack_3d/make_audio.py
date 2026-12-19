#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 扑/咬/啪/哈气音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("feet", 3.6), ("pet", 3.6), ("belly", 3.4), ("window", 3.6), ("scare", 3.2),
        ("pain", 3.4), ("energy", 3.8), ("why", 4.8), ("back", 4.8), ("end", 3.6)]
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

    def noise(d, smooth=20, decay=0.0):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2 * np.exp(-k * decay)

    def whoosh(t0, vol=0.5): add(noise(0.35, 12), t0 - 0.2, vol)
    def smack(t0, vol=0.6):
        k = tt(0.15); add(rng.standard_normal(len(k)) * np.exp(-k * 40), t0, vol * 0.5)
        add(np.sin(2 * np.pi * (180 * np.exp(-k * 12)) * k * 4) * np.exp(-k * 20), t0, vol)
    def hiss(t0, d=0.7, vol=0.35):
        k = tt(d); s = np.diff(rng.standard_normal(len(k) + 1)); add(s * np.minimum(1, k / 0.05) * np.exp(-k * 2.5), t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 116 + 60 * (t / calm); beat = 60 / bpm / 2
        night = STARTS["energy"] <= t
        add(note(mtof(melody[step % 16] - (12 if night else 0)), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["feet", "pet", "belly", "window", "scare", "pain", "energy", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    S = STARTS
    whoosh(S["feet"] + 2.0); smack(S["feet"] + 2.25)
    smack(S["pet"] + 2.35, 0.5)
    for j in range(5): smack(S["belly"] + 1.7 + j * 0.12, 0.25)
    hiss(S["window"] + 1.1); smack(S["window"] + 2.3)
    smack(S["scare"] + 0.8, 0.8); hiss(S["scare"] + 1.3, 0.8, 0.4)
    k = tt(0.3); add(np.sin(2 * np.pi * (900 - 500 * k) * k) * np.exp(-k * 6), S["pain"] + 1.65, 0.25)  # 嗷
    smack(S["pain"] + 1.7, 0.5)
    for j in range(8): add(noise(0.06, 6), S["energy"] + 0.4 + j * 0.22, 0.25)  # 跑酷 嗒嗒
    whoosh(S["energy"] + 2.45); smack(S["energy"] + 2.6)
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
