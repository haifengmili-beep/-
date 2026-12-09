#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 落地/哈气/嗅嗅/啪/吧唧/汪汪/梳毛/冲刺音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("arrive", 3.4), ("sniff", 3.4), ("tail", 3.6), ("food", 3.4), ("guard", 3.4),
        ("shed", 3.4), ("zoom", 3.8), ("why", 4.6), ("back", 4.8), ("end", 3.6)]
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
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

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
    for name in ["arrive", "sniff", "tail", "food", "guard", "shed", "zoom", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

    def woof(t0, vol=0.4, f0=260):   # 合成的“汪”
        k = tt(0.22); env = np.minimum(1, k / 0.015) * np.exp(-k * 14)
        sig = np.sin(2 * np.pi * (f0 * (1 + 0.6 * np.exp(-k * 20))) * k) + 0.5 * np.sin(4 * np.pi * f0 * k)
        add((sig + 0.3 * rng.standard_normal(len(k))) * env, t0, vol)
    k = tt(0.5); add(np.sin(2 * np.pi * (300 - 220 * k) * k) * np.exp(-k * 4), STARTS["arrive"] + 0.45, 0.35)   # 落地 咚
    add(noise_sweep(0.45, 3), STARTS["arrive"] + 0.65, 0.35)                                                     # 猫 哈——
    woof(STARTS["arrive"] + 1.0, 0.3, 320)
    for j in range(3):   # 嗅嗅
        for q in range(3): add(noise_sweep(0.07, 4), STARTS["sniff"] + 0.3 + j * 0.45 + q * 0.11, 0.3)
    add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 70), STARTS["sniff"] + 1.75, 0.5)              # 啪
    k = tt(0.4); add(np.sin(2 * np.pi * (900 - 500 * k) * k) * np.exp(-k * 6), STARTS["sniff"] + 1.8, 0.2)
    for j in range(3): add(note(mtof(76 - j * 2), 0.3, "sin"), STARTS["tail"] + 2.2 + j * 0.12, 0.12)            # ？？？
    for j in range(8): add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), STARTS["food"] + 1.1 + j * 0.17, 0.2)  # 吧唧
    k = tt(0.5); add(np.sin(2 * np.pi * (400 + 500 * k) * k) * np.exp(-k * 5), STARTS["food"] + 2.45, 0.3)     # 没收
    for j in range(5): woof(STARTS["guard"] + 0.45 + j * 0.28, 0.4, 330 + 30 * (j % 2))
    k = tt(0.6); add(np.sin(2 * np.pi * (300 + 900 * k) * k) * np.exp(-k * 4), STARTS["guard"] + 0.7, 0.25)     # 猫跳上架子
    for j in range(8): add(noise_sweep(0.15, 30), STARTS["shed"] + 0.3 + j * 0.3, 0.3)                          # 梳毛 刷刷
    k = tt(0.5); add(np.sin(2 * np.pi * (300 + 300 * k) * k) * np.exp(-k * 5), STARTS["shed"] + 1.2, 0.25)
    for j in range(8): add(noise_sweep(0.25, 10), STARTS["zoom"] + 0.2 + j * 0.42, 0.3)                        # 冲刺 呼呼
    woof(STARTS["zoom"] + 0.4, 0.4, 320); woof(STARTS["end"] + 0.6, 0.3, 340)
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
