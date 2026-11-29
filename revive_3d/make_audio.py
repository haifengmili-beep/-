#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 晕倒 boing / 复活 叮铃 / 喷火 / 跳台 / AED 电击 + 心跳; 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("cold", 2.2), ("title", 2.2), ("trip", 3.2), ("respawn", 3.0), ("spicy", 3.2), ("bungee", 3.6), ("queue", 3.2),
        ("crowd", 4.2), ("why", 5.2), ("back", 5.6), ("end", 3.4)]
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

    def ko(t0):        # 晕倒: 下滑 boing
        k = tt(0.6); add(np.sin(2 * np.pi * np.cumsum(500 - 600 * k + 30 * np.sin(k * 60)) / SR) * np.exp(-k * 3), t0, 0.25)

    def revive(t0, n=4):    # 复活: 上行琶音 (越往后越敷衍: 音越少)
        for j, m in enumerate([84, 88, 91, 96][:n]): add(note(mtof(m), 0.5, "sin"), t0 + j * 0.06, 0.12 * (0.6 + 0.1 * n))

    def thud(t0, v=0.4):
        k = tt(0.25); add(np.sin(2 * np.pi * (70 * np.exp(-k * 8)) * k * 4) * np.exp(-k * 14), t0, v)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.05:
        bpm = 116 + 60 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in [d[0] for d in DURS[2:-1]]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    ko(1.3); thud(1.5)                                     # 冷开场滑倒
    s = STARTS["title"]; thud(s, 0.7); add(noise_sweep(0.25, 3), s, 0.4)   # 标题砸下
    s = STARTS["trip"]; revive(s + 1.5, 4)
    k = tt(0.9); add(np.sin(2 * np.pi * np.cumsum(330 - 120 * k + 8 * np.sin(k * 40)) / SR) * np.exp(-k * 2), s + 2.25, 0.18)   # 猫哭 (下滑颤音)
    s = STARTS["respawn"]; add(noise_sweep(0.9, 6), s + 0.2, 0.15); thud(s + 0.65, 0.5); revive(s + 1.1, 3)
    s = STARTS["spicy"]; add(noise_sweep(0.7, 4), s + 0.9, 0.5); ko(s + 1.45); revive(s + 2.45, 2)
    s = STARTS["bungee"]
    for c in range(3):  # 循环: 起跳 0.35, 落地 0.85, 回到台上 1.7 (相位偏移 1.4)
        base = s - 1.4 + c * 1.7
        if base + 0.35 > s: k = tt(0.5); add(np.sin(2 * np.pi * np.cumsum(1400 - 1800 * k) / SR) * 0.6, base + 0.35, 0.12)
        if base + 0.85 > s: thud(base + 0.85, 0.5)
        if base + 1.7 > s and base + 1.7 < s + 3.6: revive(base + 1.7, 1)
    s = STARTS["queue"]
    for j in range(3): add(note(mtof(79), 0.4, "sin"), s + 0.3 + j * 1.2, 0.12); add(note(mtof(76), 0.5, "sin"), s + 0.45 + j * 1.2, 0.12)
    s = STARTS["crowd"]; add(noise_sweep(4.0, 200), s, 0.6)
    s = STARTS["why"]   # 高潮后静音 0.5s, 然后按压 → 电击 → 心跳
    add(np.sin(2 * np.pi * 1000 * tt(0.6)) * 0.5, s + 0.1, 0.08)   # 心电监护长音
    for j in range(int((2.2 - 0.7) * 1.83)): add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 100), s + 0.7 + j / 1.83, 0.1)
    add(noise_sweep(0.3, 2) + 0.5 * np.sign(np.sin(2 * np.pi * 120 * tt(0.3))) * np.exp(-tt(0.3) * 8), s + 2.2, 0.35)
    for j in range(4): thud(s + 2.3 + j * 0.75, 0.35); thud(s + 2.5 + j * 0.75, 0.2)
    s = STARTS["back"]
    k = tt(0.4); add(np.sin(2 * np.pi * (200 + 500 * k) * k) * np.exp(-k * 6), s + 0.85, 0.25)   # 推开球 boing
    for j in range(4): thud(s + 3.3 + j * 0.8, 0.4); thud(s + 3.48 + j * 0.8, 0.22)        # 胸口心跳 咚咚
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + 0.5 + kk * 1.9 + jj * 0.12, 0.09)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
