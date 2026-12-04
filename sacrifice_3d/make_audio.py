#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 温柔钢琴感旋律 → 越来越快 (高潮), 切场景 叮, 手机点按/盖章/写字/喵/挠沙发音效,
科普段起转温柔和弦, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.2), ("milktea", 4.8), ("sleep", 4.6), ("trip", 4.6), ("sofa", 4.6), ("never", 4.0),
        ("why", 5.2), ("found", 5.2), ("gift", 5.0), ("end", 4.6)]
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
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def noise(d, smooth=20, env=None):
        k = tt(d); x = np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")
        return x * (np.sin(np.pi * k / d) ** 2 if env is None else env(k))

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    # C - G - Am - F, 旋律温柔但越来越快
    melody = [76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 72, 69, 67, 69]
    chords = [(48, 55, 64), (43, 50, 59), (45, 52, 60), (41, 48, 57)]
    t, step = 0.0, 0
    while t < calm - 0.15:
        bpm = 96 + 70 * (t / calm) ** 1.4; beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 2.2, "sin"), t, 0.10)
        if t > STARTS["trip"]: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
        if t > STARTS["milktea"] and step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.28)
        if t > STARTS["sleep"] and step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.035)
        t += beat; step += 1
    for name in ["milktea", "sleep", "trip", "sofa", "never", "why", "found", "gift", "end"]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.10); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.08)
    click = lambda t0: add(np.sin(2 * np.pi * 2200 * tt(0.03)) * np.exp(-tt(0.03) * 120), t0, 0.35)
    click(STARTS["milktea"] + 1.5 + 0.7); click(STARTS["trip"] + 1.4 + 0.55)          # 手机点按
    for j in range(8):                                                                      # 奶茶杯一个个弹出 (嘟嘟)
        add(note(mtof(84 + (j % 4) * 2), 0.12, "sin"), STARTS["milktea"] + 1.5 + 0.75 + j * 0.03 * 3, 0.05)
    k = tt(0.25); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 18) + noise(0.25, 6) * 0.5, STARTS["trip"] + 1.4 + 0.78, 0.6)  # 盖章 咚
    for nm, a in [("milktea", 3.8), ("sleep", 3.6), ("trip", 3.6), ("sofa", 3.6)]:          # 写字 沙沙
        for j in range(6):
            add(noise(0.09, 4), STARTS[nm] + a + 0.12 + j * 0.13, 0.25)
    for j in range(2):                                                                      # 喵 (滑音)
        k = tt(0.35); f = 600 + 350 * np.sin(np.pi * k / 0.35); ph = 2 * np.pi * np.cumsum(f) / SR
        add((np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.sin(np.pi * k / 0.35) ** 2, STARTS["sleep"] + 1.6 + j * 0.5, 0.18)
    for j in range(5):                                                                      # 挠沙发 嚓
        add(noise(0.12, 3), STARTS["sofa"] + 0.15 + j * 0.2, 0.35)
    for j in range(4):                                                                      # 高潮打叉 咚咚
        k = tt(0.2); add(np.sin(2 * np.pi * (180 - 100 * k) * k) * np.exp(-k * 14), STARTS["never"] + 0.7 + j * 0.45, 0.4)
    # 温柔和弦段: 科普 → 发现 → 回礼 → 结尾
    soft = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60), (60, 64, 67), (55, 59, 62, 67), (53, 57, 60, 65),
            (55, 59, 62), (60, 64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.2, "sin"), calm + kk * 2.0 + jj * 0.14, 0.085)
        add(note(mtof(ch[-1] + 12), 1.6, "sin"), calm + kk * 2.0 + 1.0, 0.04)
    for j in range(5):                                                                      # 回礼: 上行琶音
        add(note(mtof([72, 76, 79, 84, 88][j]), 1.2, "sin"), STARTS["gift"] + 1.7 + 0.8 + j * 0.09, 0.07)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
