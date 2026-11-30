#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 喵/心碎/啪啪/打呼的音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("greet", 3.2), ("food", 3.2), ("rub", 3.2), ("blink", 3.0), ("tail", 3.0),
        ("bed", 3.2), ("climax", 3.6), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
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
        night = STARTS["bed"] + 0.2 <= t < STARTS["climax"]
        add(note(mtof(melody[step % 16] - (12 if night else 0)), beat * 1.8, "sin"), t, 0.10)
        if not night: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 2 == 0 and step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["greet", "food", "rub", "blink", "tail", "bed", "climax", "why", "back"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

    def meow(t0, vol=0.25, f0=620):   # 喵: 上扬再下滑的滑音 + 一点泛音
        k = tt(0.45); f = f0 + 260 * np.sin(np.pi * k / 0.45) - 120 * k
        ph = 2 * np.pi * np.cumsum(f) / SR
        add((np.sin(ph) + 0.35 * np.sin(2 * ph)) * np.sin(np.pi * k / 0.45) ** 0.7, t0, vol)

    def sad(t0):                      # 心碎: 下行 wah-wah
        for j, m in enumerate([67, 66, 65]):
            add(note(mtof(m), 0.35, "sq"), t0 + j * 0.3, 0.10)
        k = tt(0.8); add(np.sign(np.sin(2 * np.pi * (mtof(64) - 30 * k) * k)) * 0.5 * np.exp(-k * 2.5), t0 + 0.9, 0.08)

    meow(STARTS["greet"] + 1.6); sad(STARTS["greet"] + 2.2)
    for j in range(10):               # 猫粮 哗啦啦
        k = tt(0.05); add(np.sin(2 * np.pi * (2200 + 300 * (j % 3)) * k) * np.exp(-k * 90), STARTS["food"] + 0.05 + j * 0.06, 0.12)
    add(noise_sweep(0.5), STARTS["food"] + 1.7, 0.3); sad(STARTS["food"] + 2.2)
    meow(STARTS["rub"] + 0.4, 0.2, 700); meow(STARTS["rub"] + 1.6, 0.2, 760)
    k = tt(1.0); add(np.sin(2 * np.pi * 520 * k) * np.exp(-k * 1.5) * np.sin(2 * np.pi * 6 * k), STARTS["blink"] + 0.5, 0.15)   # 眨眼 bling
    for j in range(4):                # 盯—— 的低音
        add(note(mtof(43), 0.25, "sq"), STARTS["blink"] + 1.6 + j * 0.25, 0.10)
    meow(STARTS["tail"] + 0.5, 0.2, 680)
    for j in range(4):                # 尾巴 啪啪
        k = tt(0.06); add(rng.standard_normal(len(k)) * np.exp(-k * 70), STARTS["tail"] + 1.9 + j * 0.22, 0.5)
    for j in range(3):                # 打呼噜
        k = tt(0.9); add(np.convolve(rng.standard_normal(len(k)), np.ones(60) / 60, "same") * np.sin(np.pi * k / 0.9) ** 2 * (1 + np.sin(2 * np.pi * 25 * k)), STARTS["bed"] + 0.4 + j * 1.0, 1.2)
    add(noise_sweep(1.0, 8), STARTS["bed"] + 1.8, 0.25)   # 冷风 嗖
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["climax"] + 1.9, 0.35)   # boing
    k = tt(0.3); add(np.sin(2 * np.pi * 60 * k) * np.exp(-k * 12), STARTS["climax"] + 1.9, 0.5)
    meow(STARTS["back"] + 3.2, 0.22, 650)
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
