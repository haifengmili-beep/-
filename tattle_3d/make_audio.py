#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 俏皮木琴 + 拨弦, 每告一次状就更快一点 → 高潮满屏喵喵叫 + 震动
→ 科普段轻快放慢 → 难过段: 温柔钢琴和弦 + 呼噜 → 结尾温暖大调, 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("snack", 3.8), ("bowl", 3.2), ("bed", 3.2), ("look", 3.0), ("phone", 3.4), ("late", 3.2),
        ("storm", 3.8), ("why", 4.6), ("calm", 4.6), ("end", 4.0)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def bell(f, d, decay=2.5):
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6)) * np.minimum(1, t / 0.004) * np.exp(-t * decay)

    def marimba(f, d=0.5):
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)) * np.minimum(1, t / 0.002) * np.exp(-t * 9)

    def pluck(f, d=0.35):
        t = tt(d); return sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, 0.5), (3, 0.25)]) * np.minimum(1, t / 0.002) * np.exp(-t * 14)

    def piano(f, d, decay=1.6):
        t = tt(d)
        s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * decay * k ** 0.6) for k, a in [(1, 1), (2, 0.45), (3, 0.2), (4, 0.08)])
        return s * np.minimum(1, t / 0.006)

    def pad(f, d):
        t = tt(d); s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t)
        return s * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)

    def noise(d, smooth=20):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(smooth) / smooth, "same")

    def kick(t0, vol=0.3):
        k = tt(0.18); add(np.sin(2 * np.pi * (50 + 90 * np.exp(-k * 30)) * k) * np.exp(-k * 14), t0, vol)

    def snare(t0, vol=0.08):
        k = tt(0.12); add(noise(0.12, 3) * np.exp(-k * 30), t0, vol)

    def meow(t0, vol=0.25, f0=820, d=0.45, angry=False):   # 喵: 音高先升后降 + 谐波; angry 更尖更短
        k = tt(d); f = f0 * (1 + (0.5 if angry else 0.35) * np.sin(np.pi * k / d) ** 0.7 - 0.2 * k / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = sum(np.sin(ph * h) / h ** (0.7 if angry else 0.9) for h in range(1, 8)) * (0.6 + 0.4 * np.sin(np.pi * k / d))
        add(s * np.sin(np.pi * k / d) ** 1.2, t0, vol)

    def whistle(t0, up=True, vol=0.12, d=0.35):
        k = tt(d); f = (500 + 1400 * k / d) if up else (1900 - 1400 * k / d)
        add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * k / d), t0, vol)

    # ---- 1) 俏皮主题 (title → storm), 每段加速
    mel = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 83, 79, 76, 74]
    bass = [48, 43, 45, 41]
    t, step = 0.0, 0
    while t < S["why"]:
        name = max((k for k in S if S[k] <= t), key=lambda k: S[k])
        prog = min(1, t / S["why"])
        bpm = 112 + 44 * prog ** 1.4; beat = 60 / bpm / 2
        add(marimba(mtof(mel[step % 16])), t, 0.15)
        if step % 2 == 0: add(pluck(mtof(bass[(step // 8) % 4])), t, 0.22)
        if step % 4 == 0: kick(t, 0.18 + 0.12 * prog)
        if step % 4 == 2 and t > S["snack"]: snare(t, 0.05 + 0.06 * prog)
        if name == "storm" and step % 2 == 1: add(bell(mtof(mel[(step + 5) % 16] + 12), 0.3), t, 0.06)
        t += beat; step += 1
    # ---- 2) 科普段: 慢一点的木琴 + 拨弦
    t, step = S["why"], 0
    mel2 = [76, 74, 72, 74, 76, 79, 76, None]
    while t < S["calm"] - 0.2:
        m = mel2[step % 8]
        if m: add(marimba(mtof(m), 0.7), t, 0.12)
        if step % 2 == 0: add(pluck(mtof([48, 45, 41, 43][(step // 4) % 4])), t, 0.15)
        t += 60 / 100 / 2; step += 1
    # ---- 3) 难过段: 温柔钢琴和弦 + 呼噜 → 笑了以后转暖
    prog = [(45, 57, 60, 64), (41, 53, 57, 60), (48, 55, 60, 64), (43, 55, 59, 62)]
    for j, chd in enumerate(prog):
        for q, m in enumerate(chd): add(piano(mtof(m), 3.0, 0.8), S["calm"] + j * 1.15 + q * 0.06, 0.07)
        add(pad(mtof(chd[0] + 12), 1.5), S["calm"] + j * 1.15, 0.04)
    for dt, m in [(0, 76), (0.6, 74), (1.2, 72), (2.3, 74), (2.9, 76), (3.5, 79), (4.0, 81)]: add(piano(mtof(m), 2.2, 1.0), S["calm"] + dt, 0.12)
    k = tt(2.6); purr = noise(2.6, 60) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * k)) * np.sin(np.pi * k / 2.6)
    add(purr / (np.abs(purr).max() + 1e-9), S["calm"] + 2.0, 0.16)
    # ---- 4) 结尾: 温暖大调
    prog = [(48, 55, 64, 67), (43, 50, 59, 62), (45, 52, 60, 64), (41, 48, 57, 60)]
    mel4 = [72, 76, 79, 76, 74, 79, 74, 71, 72, 76, 81, 79, 77, 76, 74, 72]
    t, step = S["end"], 0
    while t < TOTAL:
        beat = 60 / 96 / 2
        if step % 4 == 0:
            for q, m in enumerate(prog[(step // 4) % 4]): add(piano(mtof(m), 2.4, 1.0), t + q * 0.03, 0.055)
        add(bell(mtof(mel4[step % 16]), 1.0), t, 0.12)
        t += beat; step += 1
    meow(S["end"] + 0.6, 0.12, 950, 0.35)
    # 切场景: 叮
    for name in [d[0] for d in DURS[1:]]:
        if name == "calm": add(piano(mtof(84), 1.0, 2.5), S[name], 0.05); continue
        add(bell(mtof(96), 0.5), S[name], 0.1); add(bell(mtof(103), 0.5), S[name] + 0.07, 0.08)
    # ---- 音效: 每次告状的喵
    kick(S["title"] + 0.6, 0.4)                                                  # 落地
    for d in (0.0, 0.18, 0.36, 0.54, 0.72): add(noise(0.05, 3) * 0.5, S["snack"] + 0.2 + d, 0.08)   # 嘎吱嘎吱
    whistle(S["snack"] + 0.6, True)
    for j in range(4): meow(S["snack"] + 1.95 + j * 0.42, 0.22, 860 + 40 * j, 0.36)
    kick(S["bowl"] + 0.5, 0.35)
    for j in range(5): meow(S["bowl"] + 0.95 + j * 0.42, 0.24, 900 + 60 * (j % 2), 0.36, angry=True)
    for j in range(3): meow(S["bed"] + 1.35 + j * 0.5, 0.26, 980, 0.42, angry=True)
    whistle(S["look"] + 0.35, False, 0.08, 0.5)
    for j in range(3): meow(S["look"] + 1.3 + j * 0.45, 0.22, 1000, 0.35)
    whistle(S["phone"] + 0.7, True, 0.14)
    for j in range(3): meow(S["phone"] + 1.95 + j * 0.45, 0.22, 880, 0.38)
    k = tt(0.5); add(noise(0.5, 30) * np.exp(-k * 6), S["late"] + 0.05, 0.25)   # 开门
    for j in range(8): meow(S["late"] + 0.6 + j * 0.32, 0.2, 850 + 90 * (j % 3), 0.28, angry=j % 2 == 1)
    for j in range(16): meow(S["storm"] + 0.1 + j * 0.22, 0.16 + 0.04 * (j % 2), 760 + 70 * (j % 5), 0.24, angry=True)
    for j in range(4): meow(S["why"] + 0.8 + j * 1.4, 0.13, 880, 0.4)
    fade, end = int(2.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = np.convolve(out, np.r_[1, np.zeros(int(0.09 * SR)), 0.2], "full")[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
