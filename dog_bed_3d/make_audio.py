#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, 无旁白、无音效): F 大调 3/4 拍小夜曲. 八音盒 + 拨弦 + 钢琴, 96 拍; 三条线索处轻铃, 夜里放轻, 结尾温暖钢琴并淡出. 时间读 timeline.json."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
SH = {s[1]: s[0] for s in TL["shots"]}; order = [s[1] for s in TL["shots"]]
END = {n: (SH[order[i + 1]] if i + 1 < len(order) else TOTAL) for i, n in enumerate(order)}
K = lambda n, i: [c[0] for c in TL["caps"] if SH[n] - 0.01 <= c[0] < END[n] - 0.01][i]
n = int(TOTAL * SR) + 3 * SR; out = np.zeros((n, 2)); rng = np.random.default_rng(5)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def add(sig, t0, vol=1.0, pan=0.0):
    i0 = int(max(t0, 0) * SR); e = min(n, i0 + len(sig))
    if e > i0: out[i0:e, 0] += sig[:e - i0] * vol * (1 - max(pan, 0)); out[i0:e, 1] += sig[:e - i0] * vol * (1 + min(pan, 0))
def box(f, d=2.0):    # 八音盒
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 7) + 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * np.minimum(1, t / 0.004) * np.exp(-t * 2.6)
def pluck(f, d=0.7):
    t = tt(d); return sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 * np.exp(-t * (3.5 + 2 * k)) for k in range(1, 6)) * np.minimum(1, t / 0.003)
def pad(f, d):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t)) * np.minimum(1, t / 0.6) * np.clip((d - t) / 0.8, 0, 1)
def shaker():
    x = tt(0.06); z = rng.standard_normal(len(x)); return (z - np.convolve(z, np.ones(12) / 12, "same")) * np.exp(-x * 70)


def piano(f, d=2.4):
    t = tt(d); return sum(np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * w * np.exp(-t * (1.1 + 0.9 * k)) for k, w in enumerate([1, 0.5, 0.25, 0.14, 0.07], 1)) * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.2, 0, 1)



def bell(f, d=1.6):   # 小雪铃
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.minimum(1, t / 0.003) * np.exp(-t * 4)


def marimba(f, d=1.0):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 16) + 0.1 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 40)) * np.minimum(1, t / 0.002) * np.exp(-t * 5.5)


# F 大调 3/4 摇篮小圆舞曲: A 蹑手蹑脚, B 往上飘, C 安静 (夜里)
A = [(41, [57, 60, 65]), (38, [57, 62, 65]), (46, [58, 62, 65]), (36, [58, 60, 64]), (41, [57, 60, 65]), (45, [57, 60, 64]), (43, [58, 62, 67]), (36, [58, 60, 64])]
B = [(46, [58, 62, 65]), (48, [58, 60, 64]), (45, [57, 60, 64]), (38, [57, 62, 65]), (43, [58, 62, 65]), (36, [58, 60, 64]), (41, [57, 60, 65]), (41, [57, 60, 63])]
C = [(41, [57, 60, 64]), (46, [58, 62, 65]), (41, [57, 60, 64]), (46, [58, 62, 65]), (38, [57, 60, 65]), (43, [58, 62, 65]), (36, [58, 60, 65]), (36, [58, 60, 64])]
MA = [[(0, 72), (2, 69)], [(0, 74), (1, 72), (2, 69)], [(0, 70), (1, 74), (2, 77)], [(0, 76)], [(0, 77), (2, 72)], [(0, 76), (1, 72), (2, 69)], [(0, 70), (1, 69), (2, 67)], [(0, 72), (2, 64)]]
MB = [[(0, 74), (1, 77), (2, 82)], [(0, 81), (2, 79)], [(0, 76), (1, 79), (2, 81)], [(0, 77), (2, 74)], [(0, 79), (1, 77), (2, 74)], [(0, 76), (1, 74), (2, 72)], [(0, 77)], [(0, 75), (2, 72)]]
MC = [[(0, 76), (2, 77)], [(0, 74)], [(0, 72), (2, 76)], [(0, 77)], [(0, 81), (2, 79)], [(0, 77), (2, 74)], [(0, 72), (1, 74), (2, 77)], [(0, 76)]]
beat = 60 / 96; bar = beat * 3; t, k = 0.0, 0
SOFT = [("cuddle", "pos1"), ("near", "end")]
while t < TOTAL - 0.3:
    calm = t >= SH["nights"] - 1.0; soft = any(SH[a] - 1 <= t < SH[b] - 1 for a, b in SOFT)
    s = 2 if soft and not calm else [0, 1][(k // 8) % 2]; root, ch = (A, B, C)[s][k % 8]; mel = (MA, MB, MC)[s][k % 8]; g = 0.85 if soft else 1.0
    for m in ch: add(pad(mtof(m), bar * 1.25), t, 0.026 if soft else 0.014)
    add(piano(mtof(root), 2.6), t, 0.13 * g)
    for j in (1, 2):
        for q, m in enumerate(ch): add(piano(mtof(m), 1.2) if soft else pluck(mtof(m), 0.55), t + j * beat + 0.012 * q, (0.035 if soft else 0.055) * (1.0 if j == 1 else 0.8), 0.25 * (q - 1))
        if k >= 2 and not soft: add(shaker(), t + j * beat, 0.022, -0.3)
    if soft:
        for j in range(6): add(piano(mtof((ch + [ch[0] + 12, ch[2], ch[1]])[j]), 1.4), t + j * beat / 2, 0.035, 0.2 * (-1) ** j)
    for p, m in mel:
        u = t + p * beat
        if calm: add(piano(mtof(m), 2.8), u, 0.15, 0.08); add(box(mtof(m + 12), 1.8), u, 0.035, -0.1)
        elif soft: add(box(mtof(m), 2.2), u, 0.1, 0.05); add(piano(mtof(m), 2.2), u, 0.06)
        else: add(marimba(mtof(m), 1.2), u, 0.15, 0.08); add(box(mtof(m + 12), 1.4), u, 0.035, -0.08); add(piano(mtof(m), 1.6), u, 0.05)
    t += bar; k += 1
# 开场两只耳朵冒出来: 两个往上的小音; 每条线索一声轻铃, 都在调里
for i, m in enumerate([72, 77]): add(pluck(mtof(m), 0.6), K("peek", 1) + i * 0.16, 0.12)
for n_ in ("smell", "pups", "wake"): add(bell(mtof(84), 1.8), SH[n_] + 0.1, 0.08, 0.15); add(bell(mtof(89), 1.8), SH[n_] + 0.28, 0.07, -0.15)
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.8 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.8
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
sec = np.sqrt((wet[: len(wet) // SR * SR].reshape(-1, SR, 2) ** 2).mean((1, 2))); print("audio ok", TOTAL, "rms", sec.mean().round(3), "最安静的一秒 (不算结尾)", sec[:-4].min().round(3))
