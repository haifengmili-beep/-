#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快、越来越快; 每段 "你以为"嗡 → 翻译 嘀嘀 → "其实" 叮咚;
狗叫/哼唧/低吼音效; 低谷段音乐抽空只剩心跳; 摸头段转温柔和弦, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("bite", 4.2), ("bow", 4.0), ("treat", 4.0), ("pants", 4.0), ("tug", 4.4),
        ("why", 5.0), ("hit", 4.0), ("pat", 4.4), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100
REVEAL = 1.7


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (decay or (3.5 if kind != "sin" else 2.2)))

    def lowpass(x, k=30):
        return np.convolve(x, np.ones(k) / k, "same")

    def growl(d, f0=95):     # 低吼: 低频锯齿 + 颤音调幅 + 噪声
        t = tt(d); f = f0 * (1 + 0.08 * np.sin(2 * np.pi * 3 * t))
        ph = 2 * np.pi * np.cumsum(f) / SR; s = ((ph / (2 * np.pi)) % 1) * 2 - 1
        s = lowpass(s + 0.4 * rng.standard_normal(len(t)), 18) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * t))
        return s * np.sin(np.pi * t / d) ** 0.5

    def whine(d, f0=700):    # 哼唧: 上下滑的高音
        t = tt(d); f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 2.2 * t)) * (1 + 0.15 * t / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2

    def bark(f0=420):        # 汪: 短促下滑 + 噪声
        t = tt(0.16); f = f0 * (1.3 - 0.6 * t / 0.16)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.6 * np.sign(np.sin(2 * np.pi * np.cumsum(f * 2) / SR)) * 0.3
        return lowpass(s + 0.5 * rng.standard_normal(len(t)), 6) * np.exp(-t * 14) * np.minimum(1, t / 0.005)

    def nom():
        t = tt(0.07); return np.sin(2 * np.pi * 260 * t) * np.exp(-t * 60)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    # 欢快段 (标题 → 拔河), 越来越快
    t, step = 0.0, 0
    while t < calm - 0.1:
        bpm = 118 + 50 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    # 科普段: 轻快但收着 (只留和弦 + 轻拍)
    t = calm
    while t < STARTS["hit"] - 0.1:
        for m in chords[int((t - calm) / 1.25) % 4]: add(note(mtof(m + 12), 1.2, "sin"), t, 0.05)
        add(note(mtof(84 + [0, 4, 7, 4][int((t - calm) / 0.625) % 4]), 0.4, "sin"), t, 0.05)
        t += 0.625
    # 切场景 叮
    for name in ["bite", "bow", "treat", "pants", "tug", "why", "end"]:
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    # 每段: 你以为(嗡) → 翻译(嘀嘀) → 其实(叮咚)
    for name in ["bite", "bow", "treat", "pants", "tug"]:
        s0 = STARTS[name]
        k = tt(0.35); add(np.sign(np.sin(2 * np.pi * 140 * k)) * 0.5 * np.exp(-k * 5), s0 + 0.55, 0.12)
        for j in range(3):
            add(note(mtof(88 + j * 2), 0.08, "sq", 30), s0 + REVEAL - 0.42 + j * 0.13, 0.12)
        add(note(mtof(84), 0.8, "sin"), s0 + REVEAL, 0.16); add(note(mtof(91), 0.9, "sin"), s0 + REVEAL + 0.1, 0.16)
    # 行为音效
    for j in range(7): add(nom(), STARTS["bite"] + 0.5 + j * 0.28, 0.35)
    add(bark(), STARTS["bow"] + 0.5, 0.5); add(bark(460), STARTS["bow"] + 2.3, 0.45); add(bark(480), STARTS["bow"] + 2.5, 0.4)
    for j, (a, d) in enumerate([(0.3, 0.6), (0.9, 0.5), (1.6, 0.6), (2.4, 0.5), (3.1, 0.6)]):
        add(whine(d, 650 + 80 * (j % 2)), STARTS["treat"] + a, 0.12)
    add(growl(0.6, 110), STARTS["treat"] + 0.9, 0.25)
    for a in [0.4, 1.0, 2.5]: add(growl(0.45, 120), STARTS["pants"] + a, 0.25)
    for a, d in [(0.3, 0.8), (1.2, 0.9), (2.4, 0.8), (3.3, 0.6)]: add(growl(d, 90), STARTS["tug"] + a, 0.35)
    add(bark(500), STARTS["tug"] + 3.9, 0.3)
    # 低谷: 低沉长音 + 心跳 + 呜咽
    h0 = STARTS["hit"]
    k = tt(0.6); add(np.sin(2 * np.pi * (300 - 200 * k / 0.6) * k) * np.exp(-k * 3), h0, 0.25)  # 音乐抽空的下滑
    for m in (45, 48, 52): add(note(mtof(m), 4.0, "sin", 0.6), h0 + 0.3, 0.07)
    for j in range(6):
        for dt, v in [(0, 0.5), (0.18, 0.35)]:
            kk = tt(0.15); add(np.sin(2 * np.pi * 55 * kk) * np.exp(-kk * 25), h0 + 0.4 + j * 0.62 + dt, v)
    add(whine(0.9, 900), h0 + 1.6, 0.06); add(whine(0.8, 850), h0 + 2.8, 0.05)
    # 反转: 温柔和弦 + 小铃
    p0 = STARTS["pat"]
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), p0 + 0.3 + kk * 1.25 + jj * 0.1, 0.09)
    for j, m in enumerate([84, 88, 91, 96]): add(note(mtof(m), 0.8, "sin"), p0 + 1.6 + j * 0.15, 0.06)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
