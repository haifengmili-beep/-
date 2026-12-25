#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, 无旁白、无音效): 冬日钢琴 + 八音盒铃声, 90 拍; hypo 镜头变安静, 结尾更暖并淡出. 时间读 timeline.json."""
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


# G 大调, 两段旋律轮换
A = [(43, [59, 62, 67]), (38, [57, 62, 66]), (40, [59, 64, 67]), (36, [60, 64, 67]), (43, [59, 62, 67]), (47, [59, 62, 66]), (36, [60, 64, 69]), (38, [57, 62, 66])]
B = [(36, [60, 64, 67]), (38, [57, 62, 66]), (47, [59, 62, 66]), (40, [59, 64, 67]), (45, [60, 64, 69]), (38, [57, 62, 66]), (43, [59, 62, 67]), (43, [59, 62, 67])]
MA = [[(0, 79), (1, 83), (1.5, 81), (2, 79)], [(0, 78), (1, 81), (2, 74)], [(0, 76), (1, 79), (1.5, 78), (2, 76)], [(0, 76), (1, 79), (2, 84)], [(0, 83), (1, 86), (1.5, 84), (2, 83)], [(0, 81), (1, 78), (2, 83)], [(0, 81), (.5, 79), (1, 76), (2, 81)], [(0, 78), (2, 74)]]
MB = [[(0, 84), (1.5, 83), (2, 79)], [(0, 81), (1.5, 79), (2, 78)], [(0, 83), (1.5, 81), (2, 78)], [(0, 79), (2, 76)], [(0, 76), (.5, 79), (1, 81), (2, 84)], [(0, 81), (1, 78), (2, 81)], [(0, 79), (1, 83), (2, 86)], [(0, 83), (2, 79)]]
beat = 60 / 90; bar = beat * 4; t, k = 0.0, 0
while t < TOTAL - 0.3:
    sec = (k // 8) % 2; root, ch = (A, B)[sec][k % 8]; mel = (MA, MB)[sec][k % 8]
    calm = SH["hypo"] - 0.6 <= t < END["hypo"] - 0.8; last = t >= SH["end"] - 1; g = 0.62 if calm else 1.0
    for m in ch: add(pad(mtof(m), bar * 1.25), t, 0.026 if calm or last else 0.018)
    add(piano(mtof(root), 3), t, 0.12 * g); add(piano(mtof(root + 7 if root < 45 else root), 2), t + 2 * beat, 0.06 * g)
    for j in range(8):
        if calm and j % 2: continue
        add((piano if calm or last else pluck)(mtof([ch[0], ch[2], ch[1] + 12, ch[2]][j % 4]), 1.2 if calm or last else 0.5), t + j * beat / 2, 0.05 * g, 0.22 * (-1) ** j)
        if not calm and not last and k >= 2: add(shaker(), t + j * beat / 2, 0.035 if j % 2 else 0.018, -0.3)
    for p, m in mel:
        if calm and p % 1: continue
        add(piano(mtof(m - (12 if calm else 0)), 2.6), t + p * beat, 0.13 * g, 0.08)
        if not calm: add(box(mtof(m + 12), 1.4), t + p * beat, 0.02)
    if not calm:
        for j in (1, 3): add(bell(mtof(ch[2] + 24 if ch[2] < 67 else ch[1] + 24)), t + j * beat, 0.016, 0.35)
    t += bar; k += 1
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.8 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.8
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
sec = np.sqrt((wet[: len(wet) // SR * SR].reshape(-1, SR, 2) ** 2).mean((1, 2))); print("audio ok", TOTAL, "rms", sec.mean().round(3), "最安静的一秒 (不算结尾)", sec[:-4].min().round(3))
