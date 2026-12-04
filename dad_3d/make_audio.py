#!/usr/bin/env python3
"""催泪配乐 (程序合成, 无旁白): Am-F-C-G 钢琴, 越往后越快到高潮; “很多年以后”骤停只剩单音;
回礼段吉他拨弦 + 温柔和弦涌起, 最后淡出. 另有: 切场景叮、手机点按、盖章、写字沙沙、哈欠、校铃."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.2), ("lunch", 5.0), ("sleep", 5.0), ("guitar", 5.0), ("shoes", 4.8), ("never", 4.2),
        ("found", 6.0), ("gift", 6.0), ("end", 5.0), ("bill", 5.0)]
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

    def piano(f, d, decay=2.0):
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3) + 0.15 * np.sin(6 * np.pi * f * t) * np.exp(-t * 5)
        return s * np.minimum(1, t / 0.006) * np.exp(-t * decay)

    def pluck(f, d=2.0, bright=0.5):   # Karplus-Strong 吉他弦
        N = max(2, int(SR / f)); buf = rng.uniform(-1, 1, N); out_ = np.zeros(int(d * SR))
        for i in range(len(out_)):
            j = i % N; v = buf[j]; out_[i] = v; buf[j] = 0.5 * (v + buf[(j + 1) % N]) * (0.994 + 0.004 * bright)
        return out_ * np.minimum(1, np.arange(len(out_)) / 40)

    def strum(t0, chord, vol=0.18, down=True):
        ms = chord if down else chord[::-1]
        for k, m in enumerate(ms): add(pluck(mtof(m), 1.8), t0 + k * 0.018, vol)

    def noise(d, smooth=20):
        k = tt(d); x = np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")
        return x * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # Am F C G (vi-IV-I-V)
    prog = [(45, 57, 60, 64), (41, 57, 60, 65), (48, 55, 60, 64), (43, 55, 59, 62)]
    melody = [76, 72, 74, 76, 77, 76, 74, 72, 72, 74, 76, 79, 79, 77, 76, 74]
    climax_end = STARTS["found"]
    t, step = 0.0, 0
    while t < climax_end - 0.1:
        bpm = 78 + 52 * (t / climax_end) ** 1.6; beat = 60 / bpm / 2
        bar = (step // 8) % 4
        if step % 8 == 0:
            for j, m in enumerate(prog[bar]): add(piano(mtof(m), beat * 8, 0.8), t + j * 0.02, 0.10 if j == 0 else 0.06)
        if step % 2 == 0: add(piano(mtof(prog[bar][1 + (step // 2) % 3] + 12), beat * 2, 2.5), t, 0.035)   # 分解和弦
        add(piano(mtof(melody[step % 16]), beat * 2.4, 1.8), t, 0.085 if step % 2 == 0 else 0.05)
        if t > STARTS["guitar"] and step % 4 == 0:   # 低音鼓 (心跳), 越来越强
            k = tt(0.15); add(np.sin(2 * np.pi * (70 * np.exp(-k * 18)) * k * 6) * np.exp(-k * 22), t, 0.12 + 0.2 * (t / climax_end))
        if t > STARTS["shoes"] and step % 2 == 1:
            add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t, 0.03)
        t += beat; step += 1
    # 高潮最后一拍: 渐强的镲
    k = tt(1.2); add(np.convolve(rng.standard_normal(len(k)), np.ones(3) / 3, "same") * (k / 1.2) ** 3, climax_end - 1.2, 0.25)
    for name in ["lunch", "sleep", "guitar", "shoes", "never", "gift", "end"]:   # 切场景 叮
        add(piano(mtof(96), 0.6, 4), STARTS[name], 0.07); add(piano(mtof(103), 0.6, 4), STARTS[name] + 0.07, 0.05)
    click = lambda t0: add(np.sin(2 * np.pi * 2200 * tt(0.03)) * np.exp(-tt(0.03) * 120), t0, 0.3)
    click(STARTS["lunch"] + 1.4 + 0.9); click(STARTS["guitar"] + 1.6 + 0.5)
    k = tt(0.25); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 18) + noise(0.25, 6) * 0.5, STARTS["guitar"] + 1.6 + 0.76, 0.5)   # 盖章
    for nm, a in [("lunch", 3.9), ("sleep", 3.8), ("guitar", 3.9), ("shoes", 3.4)]:                                         # 写字 沙沙
        for j in range(6): add(noise(0.09, 4), STARTS[nm] + a + 0.12 + j * 0.13, 0.2)
    k = tt(0.8); add(np.sin(2 * np.pi * np.cumsum(220 - 90 * k) / SR) * np.sin(np.pi * k / 0.8) ** 2 * 0.6 + noise(0.8, 40) * 0.6, STARTS["sleep"] + 0.55, 0.25)  # 哈欠
    for j in range(4): add(piano(mtof([79, 76, 72, 67][j]), 0.5, 3), STARTS["sleep"] + 2.1 + j * 0.22, 0.06)                # 校铃
    for j in range(6): add(noise(0.12, 5), STARTS["shoes"] + 0.5 + j * 0.2, 0.15)                                         # 挤胶水
    # 他最后一次弹吉他 (伴着旋律轻轻扫弦)
    for j, ch in enumerate([(45, 52, 57, 60, 64), (41, 48, 53, 57, 60), (48, 52, 55, 60, 64)]):
        strum(STARTS["guitar"] + 0.15 + j * 0.5, ch, 0.11, j % 2 == 0)
    # “很多年以后”: 骤停, 只剩单音钢琴
    for j, m in enumerate([69, 72, 76, 74, 72, 71, 72]):
        add(piano(mtof(m), 2.4, 1.2), STARTS["found"] + 0.4 + j * 0.8, 0.10)
    add(piano(mtof(57), 4.0, 0.6), STARTS["found"] + 2.8, 0.06); add(piano(mtof(64), 4.0, 0.6), STARTS["found"] + 2.9, 0.05)
    # 回礼: 爸爸弹起新吉他 → 和弦涌起
    g0 = STARTS["gift"] + 3.6
    pat = [(45, 52, 57, 60, 64), (41, 48, 53, 57, 60), (48, 52, 55, 60, 64), (43, 47, 50, 55, 59)]
    tt0 = g0; j = 0
    while tt0 < STARTS["bill"] + 3.0:
        strum(tt0, pat[(j // 2) % 4], 0.13, j % 2 == 0); tt0 += 0.6; j += 1
    soft = [(57, 60, 64), (53, 57, 60, 65), (48, 55, 60, 64), (55, 59, 62, 67), (57, 60, 64, 69), (53, 57, 60, 65), (48, 55, 60, 64, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(piano(mtof(m), 3.0, 0.9), STARTS["gift"] + 1.2 + kk * 2.4 + jj * 0.06, 0.06)
    melody2 = [76, 74, 72, 74, 76, 76, 76, 74, 74, 74, 76, 79, 79]
    for j, m in enumerate(melody2): add(piano(mtof(m), 1.4, 1.6), STARTS["gift"] + 3.6 + j * 0.6, 0.09)
    fade, end = int(2.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = np.tanh(out * 1.4) / np.tanh(1.4)
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
