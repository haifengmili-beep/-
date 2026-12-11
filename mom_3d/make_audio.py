#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 催泪钢琴: C-G-Am-F 琶音从稀疏慢慢铺满, 22岁段到高潮;
每次时间倒流 = 倒放的嗖声 + 叮; 算天数那段只剩单音; 回家拥抱段温暖饱满, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.2), ("a58", 4.0), ("a50", 4.2), ("a46", 4.0), ("a35", 4.2), ("a28", 4.0),
        ("a22", 4.8), ("why", 5.2), ("back", 5.8), ("end", 4.4)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def main(path):
    n = int(TOTAL * SR) + 3 * SR
    dry = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); dry[i0:e] += sig[: e - i0] * vol

    def piano(f, d=2.5, bright=1.0):
        t = tt(d)
        s = sum(a * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.2 + 0.9 * k))
                for k, a in [(1, 1.0), (2, 0.45 * bright), (3, 0.22 * bright), (4, 0.1 * bright)])
        return s * np.minimum(1, t / 0.004)

    def pad(f, d):
        t = tt(d)
        env = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
        return sum(np.sin(2 * np.pi * f * (1 + det) * t) for det in (-0.003, 0, 0.003)) / 3 * env

    def swoosh(d, rising=True):
        k = tt(d)
        s = np.convolve(rng.standard_normal(len(k)), np.ones(12) / 12, "same")
        env = (k / d) ** 2 if rising else (1 - k / d) ** 2
        return s * env

    # 和弦 (I-V-vi-IV, C 大调), 每小节 4 拍, 72 bpm
    beat = 60 / 72
    bar = 4 * beat
    chords = [(48, [60, 64, 67, 72]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72])]
    mel = [[(76, 1.5), (74, .5), (72, 1), (67, 1)], [(74, 1.5), (72, .5), (71, 1), (67, 1)],
           [(72, 1.5), (71, .5), (69, 1), (76, 1)], [(77, 1.5), (76, .5), (74, 1), (72, 1)]]
    calm0, calm1 = STARTS["why"] + 0.2, STARTS["back"]

    def intensity(t):   # 0..1 越往后越满
        if calm0 <= t < calm1: return -1
        if t < STARTS["a50"]: return 0.0
        if t < STARTS["a22"]: return 0.25 + 0.5 * (t - STARTS["a50"]) / (STARTS["a22"] - STARTS["a50"])
        if t < calm0: return 1.0
        return 0.9

    t, b = 0.0, 0
    while t < TOTAL - 0.5:
        root, ch = chords[b % 4]
        lv = intensity(t)
        if lv < 0:   # 算天数: 只剩稀疏的单音 + 低音
            add(piano(mtof(root), 4, 0.5), t, 0.16)
            for j, m in enumerate([ch[2], ch[0]]):
                add(piano(mtof(m + 12), 3, 0.6), t + j * 2 * beat, 0.09)
        else:
            # 八分音符琶音
            pat = [0, 1, 2, 3, 2, 1, 2, 1]
            for j in range(8):
                tj = t + j * beat / 2
                if tj >= TOTAL - 0.3: break
                add(piano(mtof(ch[pat[j]]), 2.2, 0.8), tj, 0.07 + 0.03 * lv)
            add(piano(mtof(root), 4.0, 0.6), t, 0.12 + 0.08 * lv)
            if lv >= 0.25:   # 旋律
                tm = t
                for m, d in mel[b % 4]:
                    add(piano(mtof(m + (12 if lv >= 1.0 and t > STARTS["a22"] else 0)), 2.5 + d, 1.0), tm, 0.10 + 0.05 * lv)
                    tm += d * beat
            if lv >= 0.5:    # 弦乐铺底
                for m in ch[:3]:
                    add(pad(mtof(m - 12), bar + 0.6), t, 0.03 * lv)
            if lv >= 0.9:
                add(pad(mtof(root + 12), bar + 0.6), t, 0.04)
        t += bar; b += 1
    # 结尾: 主和弦长音
    for j, m in enumerate([48, 60, 64, 67, 72, 76]):
        add(piano(mtof(m), 5, 0.7), STARTS["end"] + 1.0 + j * 0.09, 0.1)
    # 时间倒流: 倒放嗖声 + 倒放琴音 + 叮
    for name in ["a50", "a46", "a35", "a28", "a22"]:
        s0 = STARTS[name]
        add(swoosh(0.7, True), s0 - 0.35, 0.22)
        rev = piano(mtof(84), 0.9)[::-1]; add(rev, s0 - 0.9, 0.12)
        add(piano(mtof(96), 0.8), s0, 0.10); add(piano(mtof(103), 0.8), s0 + 0.07, 0.08)
    add(piano(mtof(96), 0.8), STARTS["a58"], 0.10); add(piano(mtof(103), 0.8), STARTS["a58"] + 0.07, 0.08)
    for name in ["why", "back"]:   # 时间往前走 / 回家: 柔和的叮
        add(piano(mtof(91), 1.2), STARTS[name], 0.09); add(piano(mtof(96), 1.2), STARTS[name] + 0.1, 0.07)
    add(swoosh(1.6, False), STARTS["why"] + 0.3, 0.12)
    # 开场: 钟表滴答
    for j in range(int(STARTS["a58"] / 0.5)):
        k = tt(0.05); add(np.sin(2 * np.pi * (2400 if j % 2 else 1800) * k) * np.exp(-k * 120), 0.2 + j * 0.5, 0.12)
    # 混响: 指数衰减噪声卷积
    ir_t = tt(2.2)
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 2.6)
    ir = np.convolve(ir, np.ones(8) / 8, "same"); ir /= np.abs(ir).sum() / 6
    L = len(dry) + len(ir)
    N = 1 << (L - 1).bit_length()
    wet = np.fft.irfft(np.fft.rfft(dry, N) * np.fft.rfft(ir, N), N)[:len(dry)]
    out = dry + 0.35 * wet / (np.abs(wet).max() + 1e-9) * np.abs(dry).max()
    fade, end = int(1.6 * SR), int(TOTAL * SR)
    out = out[:end]; out[-fade:] *= np.linspace(1, 0, fade) ** 1.5
    out[: int(0.05 * SR)] *= np.linspace(0, 1, int(0.05 * SR))
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
