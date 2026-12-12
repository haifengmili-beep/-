#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 俏皮夜曲 → 越来越快, 切场景 叮, 脚步/落地/蹬墙/惊叫/嗖嗖音效, 解释段转温柔和弦, 结尾呼噜声."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("dash", 3.2), ("sofa", 3.2), ("tree", 3.0), ("bed", 3.2), ("ghost", 2.8),
        ("wall", 3.6), ("why", 5.0), ("fix", 4.8), ("end", 3.4)]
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

    def whoosh(d, smooth=14):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    def thump(f=80, d=0.18):
        k = tt(d); return np.sin(2 * np.pi * (f * np.exp(-k * 18)) * k * 6) * np.exp(-k * 22)

    def tap():
        k = tt(0.03); return rng.standard_normal(len(k)) * np.exp(-k * 160)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    # 俏皮的小调夜曲 (A 小调), 越往后越快
    melody = [69, 72, 76, 72, 74, 77, 76, 72, 69, 71, 72, 76, 79, 76, 74, 71]
    chords = [(45, 52, 60), (41, 48, 57), (43, 50, 59), (40, 47, 56)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 112 + 70 * (t / calm) ** 1.3; beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        if t > STARTS["dash"]: add(note(mtof(melody[(step + 2) % 16] + 12), beat * 1.1, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 4 == 0: add(thump(90, 0.12), t, 0.3)
        if step % 2 == 0: add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["dash", "sofa", "tree", "bed", "ghost", "wall", "why", "fix"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    # 脚步哒哒哒
    for name, a, b, rate in [("dash", 0.35, 3.2, 14), ("sofa", 0.0, 0.55, 14), ("sofa", 2.35, 3.2, 14), ("tree", 0.0, 0.55, 15),
                             ("bed", 0.0, 0.45, 15), ("bed", 0.8, 1.3, 15), ("bed", 1.75, 3.2, 16), ("ghost", 0.0, 2.8, 20)]:
        for k in np.arange(a, b, 1 / rate): add(tap(), STARTS[name] + k, 0.12)
    k = tt(0.4); add(np.sin(2 * np.pi * (300 + 900 * k) * k) * np.exp(-k * 6), STARTS["dash"] + 0.05, 0.25)  # ！
    for t0 in [0.6, 1.5, 2.4]: add(whoosh(0.5), STARTS["dash"] + t0, 0.5)
    for t0 in [0.95, 1.3]: add(thump(110), STARTS["sofa"] + t0, 0.5)
    add(thump(70, 0.25), STARTS["sofa"] + 1.65, 0.7); add(whoosh(0.6), STARTS["sofa"] + 1.7, 0.5)
    add(thump(55, 0.3), STARTS["sofa"] + 2.35, 0.8)
    for j, t0 in enumerate([0.95, 1.35, 1.75]): add(thump(100 + j * 30), STARTS["tree"] + t0, 0.6)
    k = tt(0.7); add(np.sin(2 * np.pi * (200 + 30 * np.sin(k * 40)) * k) * np.exp(-k * 4), STARTS["tree"] + 1.8, 0.2)  # 晃晃
    add(thump(55, 0.3), STARTS["tree"] + 3.0, 0.6)
    k = tt(0.7)  # 主人惊叫: 下滑 + 颤音
    add(np.sin(2 * np.pi * np.cumsum(900 - 500 * k + 40 * np.sin(k * 50)) / SR) * np.exp(-k * 2.5), STARTS["bed"] + 1.15, 0.28)
    for t0 in np.arange(0.2, 2.8, 0.45): add(whoosh(0.4, 10), STARTS["ghost"] + t0, 0.35)
    k = tt(3.4)  # 跑墙: 上升的风声 + 低频轰隆
    add(np.convolve(rng.standard_normal(len(k)), np.ones(8) / 8, "same") * (0.3 + 0.7 * k / 3.4) * np.minimum(1, (3.4 - k) / 0.2), STARTS["wall"] + 0.1, 0.35)
    add(np.sin(2 * np.pi * 45 * k) * 0.6 * np.minimum(1, (3.4 - k) / 0.3), STARTS["wall"] + 0.1, 0.35)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72), (65, 69, 72, 77)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.65 + jj * 0.12, 0.09)
    k = tt(4.0)  # 呼噜声
    purr = np.convolve(rng.standard_normal(len(k)), np.ones(60) / 60, "same") * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * k)) * np.sin(np.pi * k / 4.0)
    add(purr, STARTS["fix"] + 3.0, 1.6)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
