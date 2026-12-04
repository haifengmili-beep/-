#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 五声音阶小调 → 越来越快; 切场景叮; 推碗/挠树/打呼/拍地球音效; 反转段温柔和弦 + 呼噜声; 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
# (名字, 实际时长, 设计时长): 每段放慢, 音效时间点按 实际/设计 缩放
DURS = [("title", 4.5, 3.0), ("fly", 5.4, 3.6), ("pound", 5.6, 3.6), ("tree", 5.2, 3.4), ("sleep", 5.4, 3.6), ("zoom", 5.0, 3.6),
        ("earth", 6.4, 4.2), ("why", 7.4, 4.8), ("twist", 9.0, 6.0), ("end", 5.5, 3.8)]
STARTS, F, acc = {}, {}, 0.0
for n, d, d0 in DURS:
    STARTS[n] = acc; F[n] = d / d0; acc += d
T = lambda name, x: STARTS[name] + x * F[name]
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "pluck": s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dk = decay if decay is not None else (5.0 if kind == "pluck" else 3.5 if kind != "sin" else 2.2)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * dk)

    def noise(d, smooth=20):
        k = tt(d); return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")

    def sweep(f0, f1, d, decay=2.0):
        k = tt(d); f = f0 + (f1 - f0) * k / d; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * decay)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["twist"]
    # 五声音阶 (C 宫: C D E G A) 小旋律, 古筝式拨弦 + 方波点缀
    melody = [72, 74, 76, 79, 81, 79, 76, 74, 76, 79, 84, 81, 79, 76, 74, 72]
    chords = [(48, 55, 64), (45, 52, 60), (43, 50, 59), (48, 55, 64)]
    t, step = 0.0, 0
    while t < calm - 0.15:
        bpm = 100 + 56 * (t / calm); beat = 60 / bpm / 2
        night = STARTS["sleep"] <= t < STARTS["zoom"]
        add(note(mtof(melody[step % 16] - (12 if night else 0)), beat * 2.2, "pluck"), t, 0.11 if not night else 0.07)
        if not night and step % 2 == 0: add(note(mtof(melody[(step + 2) % 16] + 12), beat, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0 and not night:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 1 and not night:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t, 0.04)
        t += beat; step += 1
    for name in ["fly", "pound", "tree", "sleep", "zoom", "earth", "why", "twist"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    s = STARTS
    # 奔月: 往上飞的嗖 + 猫跳到头顶 boing
    add(noise(1.4) * np.sin(np.pi * tt(1.4) / 1.4) ** 2, T("fly", 0.1), 0.5)
    add(sweep(300, 900, 0.5, 4), T("fly", 0.9), 0.3)
    # 推药碗: 推一下 (嚓) → 慢慢下落的下滑音 → 咚
    add(noise(0.15, 6) * np.exp(-tt(0.15) * 20), T("pound", 0.9), 0.5)
    add(sweep(1200, 300, 1.3, 0.6), T("pound", 1.35), 0.12)
    k = tt(0.4); add(np.sin(2 * np.pi * (140 * np.exp(-k * 6)) * k) * np.exp(-k * 9), T("pound", 2.63), 0.6)
    # 挠树: 一串刺啦刺啦
    for j in range(14):
        add(noise(0.09, 3) * np.exp(-tt(0.09) * 25), T("tree", 0.4 + j * 0.17), 0.35)
    # 睡觉: 两声轻轻的呼噜
    for j in range(2):
        k = tt(1.2); add(noise(1.2, 60) * np.sin(np.pi * k / 1.2) ** 2 * (1 + np.sin(2 * np.pi * 28 * k)), T("sleep", 0.6 + j * 1.5), 0.5)
    for j in range(3):
        for q in range(3):
            k = tt(0.12); add(np.sin(2 * np.pi * (160 * np.exp(-k * 10)) * k) * np.exp(-k * 25), T("zoom", 0.4 + j * 0.9 + q * 0.09), 0.4)
    for j in range(6):
        add(note(mtof(91 + (j % 3) * 2), 0.4, "sin"), T("zoom", 0.2 + j * 0.55), 0.05)
    # 拍地球: 啪! 越来越密 + 警报
    for p in [0.7, 1.4, 2.0, 2.45, 2.8, 3.1, 3.35]:
        k = tt(0.25); add(np.sin(2 * np.pi * (220 * np.exp(-k * 8)) * k) * np.exp(-k * 14) + noise(0.25, 4) * np.exp(-k * 40) * 0.6, T("earth", p), 0.45)
    for j in range(4):
        add(note(mtof(88 if j % 2 else 84), 0.18, "sq", 6), T("earth", 2.9 + j * 0.2), 0.08)
    # 反转: 温柔和弦 (五声音阶) + 猫跳进怀里的轻 boing + 呼噜声
    add(sweep(400, 800, 0.4, 5), T("twist", 1.7), 0.15)
    soft = [(60, 64, 67), (57, 60, 64), (55, 60, 64), (60, 64, 67, 72), (62, 67, 69), (60, 64, 67, 72), (55, 60, 64, 67)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.8, "sin"), calm + kk * 2.2 + jj * 0.14, 0.08)
    for kk, m in enumerate([76, 79, 81, 84, 81, 79, 76, 79, 72, 76, 79, 76, 72]):
        add(note(mtof(m), 1.8, "pluck", 2.2), calm + 0.3 + kk * 1.1, 0.07)
    k = tt(TOTAL - T("twist", 2.6))
    add(noise(len(k) / SR, 80) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * k)) * np.minimum(1, k / 0.5), T("twist", 2.6), 0.25)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
