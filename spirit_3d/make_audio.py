#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 吱吱/脚步/叫名字/跑酷音效, 解释段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("stare", 3.6), ("door", 3.6), ("name", 3.4), ("mood", 3.6), ("blink", 3.4),
        ("zoom", 3.6), ("full", 3.8), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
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
        quiet = STARTS["blink"] + 0.3 <= t < STARTS["zoom"]
        add(note(mtof(melody[step % 16] + (7 if quiet else 0)), beat * 1.8, "sin"), t, 0.06 if quiet else 0.10)
        if not quiet: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 4 == 0 and not quiet:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["stare", "door", "name", "mood", "blink", "zoom", "full", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    for j in range(4):  # 墙里 吱吱
        k = tt(0.09); add(np.sin(2 * np.pi * (2600 + 900 * np.sin(k * 90)) * k) * np.exp(-k * 25), STARTS["stare"] + 1.1 + j * 0.3, 0.10)
    for j in range(3):  # 脚步 哒哒哒 + 开门
        k = tt(0.15); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 35) + rng.standard_normal(len(k)) * 0.3 * np.exp(-k * 60), STARTS["door"] + 0.3 + j * 0.4, 0.45)
    k = tt(0.5); add(np.sin(2 * np.pi * (300 + 200 * k) * k) * np.exp(-k * 4) * 0.5, STARTS["door"] + 1.9, 0.3)
    for m, dt in [(79, 0.2), (76, 0.45)]:  # 咪咪~
        add(note(mtof(m), 0.4, "sin"), STARTS["name"] + dt, 0.18)
    for j in range(3):  # 耳朵 转动 嗖
        add(noise_sweep(0.25, 6), STARTS["name"] + 0.9 + j * 0.05, 0.12)
    k = tt(1.6); add(np.sin(2 * np.pi * (520 - 120 * k) * k) * np.exp(-k * 1.5), STARTS["blink"] + 0.7, 0.10)  # 慢眨眼 下滑
    for j in range(8):  # 跑酷 嗖嗖
        add(noise_sweep(0.22, 8), STARTS["zoom"] + 0.2 + j * 0.42, 0.35)
    k = tt(1.2); add(np.sin(2 * np.pi * (300 + 900 * k) * k) * np.exp(-k * 1.2), STARTS["full"] + 0.1, 0.18)  # 满格 上升音
    for j, m in enumerate([84, 88, 91, 96]):
        add(note(mtof(m), 0.6, "sin"), STARTS["full"] + 1.2 + j * 0.08, 0.12)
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
