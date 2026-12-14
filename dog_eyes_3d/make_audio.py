#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 白天轻快拨弦 → 晚上温柔和弦; 每幕叮, 翻译卡弹出音, 咔嚓/嗷呜/低音笑点/抖毛/玻璃罐/心跳."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = [("0a", 2.4), ("0b", 3.0), ("1a", 2.0), ("1b", 2.6), ("2a", 1.6), ("2b", 2.4), ("2c", 1.6), ("3a", 1.8), ("3b", 1.4), ("3c", 2.6),
         ("4a", 1.6), ("4b", 2.6), ("4c", 1.4), ("5a", 1.8), ("5b", 2.6), ("6a", 2.2), ("6b", 1.8), ("6c", 1.6), ("6d", 3.4), ("7", 3.6)]
T, acc = {}, 0.0
for n, d in SHOTS:
    T[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(3)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", dec=3.5):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * dec)

    def sweep(f0, f1, d, dec=3.0):
        t = tt(d); f = f0 + (f1 - f0) * t / d
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.02) * np.exp(-t * dec)

    def noise(d, smooth=8, dec=30):
        k = tt(d); return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.exp(-k * dec)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # 冷开场: 八音盒两句
    for i, m in enumerate([76, 79, 84, 83, 79, 76]):
        add(note(mtof(m), 1.2, "sin", 2.5), 0.15 + i * 0.36, 0.10)
    # 白天: 轻快拨弦 (2.4 → 31.4), 越往后稍快
    day0, day1 = T["0b"], T["6a"]
    melody = [72, 76, 79, 81, 79, 76, 74, 76, 72, 74, 76, 79, 77, 76, 74, 71]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = day0, 0
    while t < day1 - 0.2:
        bpm = 112 + 20 * (t - day0) / (day1 - day0); beat = 60 / bpm / 2
        tense = T["4b"] <= t < T["4c"]
        if not tense:
            add(note(mtof(melody[step % 16]), beat * 1.6, "sin", 5), t, 0.08)
            if step % 2 == 0: add(note(mtof(melody[step % 16] + 12), beat, "sq", 8), t, 0.015)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m - (1 if tense else 0)), beat * 4, "tri", 2.5), t, 0.06)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.22)
        if step % 2 == 1: add(noise(0.04, 2, 80), t, 0.03)
        t += beat; step += 1
    # 换幕 叮
    for s in ["0b", "1a", "2a", "3a", "4a", "5a", "6a", "7"]:
        add(note(mtof(96), 0.5, "sin"), T[s], 0.10); add(note(mtof(103), 0.5, "sin"), T[s] + 0.07, 0.08)
    # 翻译卡弹出: 啵 + 打字声
    for s, c in [("1b", 0.35), ("2b", 0.8), ("3c", 0.6), ("4b", 0.5), ("5b", 0.7), ("6d", 0.9)]:
        add(sweep(500, 1100, 0.12, 20), T[s] + c + 0.12, 0.35)
        for j in range(6): add(noise(0.02, 1, 120), T[s] + c + 0.4 + j * 0.08, 0.05)
    # 早上: 慢眨眼 小铃铛
    for j in range(3): add(note(mtof(91 + j * 2), 0.6, "sin", 4), T["1b"] + 0.9 + j * 0.25, 0.05)
    # 下午: 咔嚓 / 狗狗眼 嗷呜上滑 / 心软 闪闪
    for j in range(3): add(noise(0.07, 3, 40), T["2a"] + 0.45 + j * 0.06, 0.25)
    add(sweep(380, 900, 1.0, 1.5), T["2b"] + 0.3, 0.12)
    for j, m in enumerate([84, 88, 91, 96]): add(note(mtof(m), 0.5, "sin", 4), T["2c"] + 0.4 + j * 0.08, 0.07)
    # 傍晚: 当当当 + 训话低音 + 认怂 滑下去
    for j, m in enumerate([40, 40, 36]): add(note(mtof(m), 0.6, "sq", 3), T["3a"] + 0.2 + j * 0.22, 0.10)
    add(noise(0.8, 40, 3), T["3a"] + 0.1, 0.25)
    add(note(mtof(38), 0.5, "sq", 4), T["3b"] + 0.15, 0.14); add(note(mtof(37), 0.5, "sq", 4), T["3b"] + 0.45, 0.14)
    for j, (a, b) in enumerate([(392, 370), (370, 349), (349, 262)]):
        add(sweep(a, b, 0.45 if j < 2 else 0.9, 2), T["3c"] + 0.3 + j * 0.45, 0.10)
    # 抱太紧: 冲过去 呼 + 紧张颤音 + 抖毛
    add(noise(0.5, 30, 5), T["4a"], 0.3); add(sweep(300, 200, 0.2, 10), T["4a"] + 0.5, 0.2)
    k = tt(2.4); add(np.sin(2 * np.pi * 660 * k) * (0.5 + 0.5 * np.sin(2 * np.pi * 12 * k)) * np.minimum(1, k / 0.3) * np.exp(-k * 0.4), T["4b"] + 0.1, 0.04)
    k = tt(0.6); add(np.convolve(rng.standard_normal(len(k)), np.ones(6) / 6, "same") * np.abs(np.sin(2 * np.pi * 18 * k)) * np.exp(-k * 4), T["4c"], 0.3)
    # 晚饭前: 玻璃罐叮叮 + 问号 boing
    for j in range(5): add(note(2200 + 150 * (j % 2), 0.25, "sin", 25), T["5a"] + 0.3 + j * 0.3, 0.12)
    add(sweep(250, 700, 0.5, 4), T["5b"] + 0.3, 0.2)
    # 晚上: 温柔和弦 + 心跳
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72), (64, 67, 72, 76), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.2, "sin", 1.0), T["6a"] + kk * 1.55 + jj * 0.1, 0.08)
    for j, m in enumerate([79, 76, 74, 76, 79, 81, 79]): add(note(mtof(m), 1.4, "sin", 2.0), T["6c"] + j * 0.5, 0.06)
    for j in range(5):
        for dd, v in [(0, 0.35), (0.22, 0.22)]:
            k = tt(0.15); add(np.sin(2 * np.pi * 55 * k) * np.exp(-k * 25), T["6d"] + 0.4 + j * 0.62 + dd, v)
    for j, m in enumerate([72, 76, 79, 84]):
        add(note(mtof(m), 2.6, "sin", 1.2), T["7"] + j * 0.15, 0.08); add(note(mtof(m - 12), 2.6, "tri", 1.2), T["7"] + j * 0.15, 0.05)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
