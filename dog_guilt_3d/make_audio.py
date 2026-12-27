#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, 无旁白、无音效): 俏皮的木琴 + 钢琴 + 拨弦, 104 拍; 黑白定格停一拍, "没吃却挨骂"加一句委屈的下行旋律, "说清楚"那镜放慢放轻, 结尾换成温暖的钢琴并淡出. 时间读 timeline.json."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
SH = {s[1]: s[0] for s in TL["shots"]}; order = [s[1] for s in TL["shots"]]
END = {n: (SH[order[i + 1]] if i + 1 < len(order) else TOTAL) for i, n in enumerate(order)}
K = lambda n, i: [c[0] for c in TL["caps"] if SH[n] - 0.01 <= c[0] < END[n] - 0.01][i]
n = int(TOTAL * SR) + 3 * SR; out = np.zeros((n, 2)); rng = np.random.default_rng(5)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69 + 2) / 12)   # 整体升到 D 大调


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


# C 大调, 三段旋律轮换: A 好奇地蹦跳, B 流动, C 问答式
A = [(36, [60, 64, 67]), (45, [60, 64, 69]), (41, [60, 65, 69]), (43, [59, 62, 67]), (36, [60, 64, 67]), (40, [59, 64, 67]), (41, [60, 65, 69]), (43, [59, 65, 67])]
B = [(41, [60, 65, 69]), (43, [59, 62, 67]), (40, [59, 64, 67]), (45, [60, 64, 69]), (38, [60, 65, 69]), (43, [59, 62, 67]), (36, [60, 64, 67]), (36, [58, 64, 67])]
C = [(45, [60, 64, 69]), (41, [60, 65, 69]), (36, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69]), (38, [57, 62, 65]), (43, [59, 62, 67])]
MA = [[(0, 76), (.5, 79), (1.5, 76), (2, 72), (3, 74)], [(0, 76), (1, 72), (1.5, 74), (2, 69)], [(0, 72), (.5, 74), (1.5, 77), (2, 76), (3, 72)], [(0, 74), (1, 79), (2, 74)], [(0, 76), (.5, 79), (1.5, 84), (2, 83), (3, 79)], [(0, 79), (1, 76), (1.5, 74), (2, 71)], [(0, 72), (.5, 77), (1.5, 81), (2, 79), (3, 77)], [(0, 74), (1, 77), (2, 79), (3, 71)]]
MB = [[(0, 81), (1, 77), (2, 84)], [(0, 83), (1, 79), (2, 74), (3, 79)], [(0, 79), (1, 76), (2, 83)], [(0, 81), (1, 76), (2, 72), (3, 76)], [(0, 77), (1, 74), (2, 81)], [(0, 79), (.5, 77), (1, 74), (2, 71)], [(0, 72), (1, 76), (2, 79)], [(0, 76), (2, 70)]]
MC = [[(0, 84), (.5, 81), (2, 76)], [(0, 81), (.5, 77), (2, 72)], [(0, 79), (.5, 76), (2, 72), (3, 76)], [(0, 74), (1, 71), (2, 74), (3, 79)], [(0, 84), (.5, 81), (2, 76), (3, 81)], [(0, 81), (.5, 77), (2, 84)], [(0, 81), (1, 77), (2, 74)], [(0, 79), (1, 83), (2, 86)]]
beat = 60 / 104; bar = beat * 4; t, k = 0.0, 0
while t < TOTAL - 0.3:
    sec = [2, 0, 1, 0][(k // 8) % 4]; root, ch = (A, B, C)[sec][k % 8]; mel = (MA, MB, MC)[sec][k % 8]
    calm = t >= SH["end"] - 1.0; soft = SH["calm"] - 0.8 <= t < SH["after"] - 0.8; g = 0.75 if calm else 0.85 if soft else 1.0
    for m in ch: add(pad(mtof(m), bar * 1.25), t, 0.026 if calm or soft else 0.014)
    add(piano(mtof(root + 12 if root < 40 else root), 2.6), t, 0.12 * g); add(piano(mtof(root + 7), 1.6), t + 2 * beat, 0.08 * g)
    for j in range(8):
        if calm: add(piano(mtof([ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[2], ch[1]][j]), 1.3), t + j * beat / 2, 0.05, 0.2 * (-1) ** j); continue
        if j % 2: add(pluck(mtof(ch[1]), 0.35), t + j * beat / 2, 0.045 * g, -0.25); add(pluck(mtof(ch[2]), 0.35), t + j * beat / 2, 0.045 * g, 0.25)
        if k >= 2 and not soft: add(shaker(), t + j * beat / 2, 0.03 if j % 2 else 0.015, -0.3)
    for p, m in mel:
        if calm: add(piano(mtof(m), 2.6), t + p * beat, 0.13, 0.08); add(box(mtof(m + 12), 1.6), t + p * beat, 0.03, -0.1)
        else: add(marimba(mtof(m)), t + p * beat, 0.2 * g, 0.08); add(piano(mtof(m), 1.6), t + p * beat, 0.05 * g); add(box(mtof(m + 12), 1.2), t + p * beat, 0.03 if soft else 0.012)
    if not calm and k % 4 == 3: add(bell(mtof(ch[0] + 24)), t + 3.5 * beat, 0.03, 0.35)
    t += bar; k += 1
# 停一拍 (黑白定格) 和让位 (委屈旋律)
x = np.arange(n) / SR; dip = lambda a, b, lo: 1 - (1 - lo) * np.clip((x - a) / 0.08, 0, 1) * np.clip((b - x) / 0.25, 0, 1)
f0, w0 = SH["freeze"], K("wrong", 1); out *= (dip(f0, f0 + 1.45, 0.06) * dip(w0 - 0.05, w0 + 2.5, 0.3))[:, None]
add(bell(mtof(72), 2.0), f0 + 0.05, 0.1)
def sigh(f, d, bend=0.0):   # 闷闷的 "呜~"
    t = tt(d); p = 2 * np.pi * np.cumsum(f * 2 ** ((bend * (t / d) ** 2 + 0.25 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / d, 0, 1)) / 12)) / SR
    return (np.sin(p) + 0.42 * np.sin(2 * p) + 0.2 * np.sin(3 * p)) * np.minimum(1, t / 0.05) * np.clip((d - t) / 0.12, 0, 1)
for i, (m, dd, bd) in enumerate([(67, 0.42, 0), (66, 0.42, 0), (65, 0.42, 0), (64, 1.05, -1.5)]): add(sigh(mtof(m), dd, bd), w0 + i * 0.45, 0.15, 0.1)
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.8 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.8
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
sec = np.sqrt((wet[: len(wet) // SR * SR].reshape(-1, SR, 2) ** 2).mean((1, 2))); print("audio ok", TOTAL, "rms", sec.mean().round(3), "最安静的一秒 (不算结尾)", sec[:-4].min().round(3))
