#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, 无旁白、无音效): D 大调拨弦 + 木琴, 116 拍; 老电视那段加细碎的沙锤, "科学家也不知道"之前停一拍, 沙发那段换成温柔钢琴, 出门时最欢快, 最后淡出. 时间读 timeline.json."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
SH = {s[1]: s[0] for s in TL["shots"]}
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


# D 大调轻快小调子: A 好奇 (蹑手蹑脚), B 开心 (跑起来), C 温柔 (窝在沙发上)
A = [(38, [57, 62, 66]), (47, [59, 62, 66]), (43, [59, 62, 67]), (45, [57, 61, 64]), (38, [57, 62, 66]), (42, [57, 61, 66]), (43, [59, 62, 67]), (45, [57, 61, 67])]
B = [(43, [59, 62, 67]), (45, [57, 61, 64]), (42, [57, 61, 66]), (47, [59, 62, 66]), (43, [59, 62, 67]), (45, [57, 61, 64]), (38, [57, 62, 66]), (38, [57, 62, 66])]
C = [(38, [57, 62, 66]), (43, [59, 62, 67]), (47, [59, 62, 66]), (45, [57, 61, 64])] * 2
MA = [[(0, 78), (1, 74), (1.5, 76), (2, 78), (3, 81)], [(0.5, 78), (1, 74), (2.5, 71)], [(0, 74), (0.5, 76), (1, 79), (2, 78), (3, 76)], [(0, 73), (1, 76), (2, 81)], [(0, 78), (0.5, 81), (1.5, 78), (2, 74), (3, 76)], [(0.5, 78), (1.5, 73), (2, 78), (3, 81)], [(0, 83), (1, 79), (1.5, 78), (2.5, 74)], [(0, 76), (1, 79), (2, 73)]]
MB = [[(0, 83), (0.5, 83), (1, 86), (2, 83), (3, 79)], [(0, 81), (1, 85), (1.5, 81), (2.5, 76)], [(0, 78), (0.5, 81), (1, 85), (2, 81), (3, 78)], [(0, 83), (1, 78), (2, 74), (3, 78)], [(0, 79), (0.5, 83), (1, 86), (2.5, 88)], [(0, 88), (1, 85), (1.5, 81), (3, 85)], [(0, 86), (1, 81), (2, 78), (3, 81)], [(0, 86), (1, 86), (2, 74)]]
MC = [[(0, 78), (2.5, 76)], [(0, 74), (2, 79)], [(0, 78), (3, 74)], [(0, 76), (2, 73)], [(0, 81), (2.5, 78)], [(0, 79), (2, 83)], [(0, 81), (2, 78)], [(0, 76), (2, 69)]]
beat = 60 / 116; bar = beat * 4; t, k = 0.0, 0; sw = 0.06 * beat   # 116 拍
inn = lambda t, a, b: SH[a] - 0.8 <= t < SH[b] - 0.8
while t < TOTAL - 0.3:
    calm = False; soft = inn(t, "sofa", "calm"); fast = inn(t, "old", "new") or inn(t, "type", "story") or t >= SH["out"] - 0.4; happy = t >= SH["sum"] - 0.4
    s = 2 if soft else 1 if happy else [0, 1][(k // 8) % 2]; root, ch = (A, B, C)[s][k % 8]; mel = (MA, MB, MC)[s][k % 8]; g = 0.85 if calm or soft else 1.0
    for m in ch: add(pad(mtof(m), bar * 1.25), t, 0.026 if calm or soft else 0.012)
    for b_, m in ((0, root), (1, root + 12), (2, root + 7), (3, root + 12)) if not (calm or soft) else ((0, root), (2, root + 7)): add(pluck(mtof(m), 0.6), t + b_ * beat, 0.17 * g); add(piano(mtof(m), 1.2), t + b_ * beat, 0.05 * g)
    for j in range(8):
        u = t + j * beat / 2 + (sw if j % 2 else 0)
        if calm or soft: add(piano(mtof([ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[2], ch[1]][j]), 1.4), u, 0.05, 0.2 * (-1) ** j); continue
        if j % 2: [add(pluck(mtof(m), 0.35), u + 0.01 * q, 0.045 * g, 0.25 * (q - 1)) for q, m in enumerate(ch)]
        if k >= 1: add(shaker(), u, 0.03 if j % 4 == 2 else 0.013, -0.3)
        if fast: add(shaker(), u + beat / 4, 0.014, 0.3); add(marimba(mtof(ch[j % 3] + 12), 0.4), u, 0.035, -0.25)
    for p, m in mel:
        u = t + p * beat + (sw if p % 1 else 0)
        if calm: add(piano(mtof(m), 2.8), u, 0.14, 0.08); add(box(mtof(m + 12), 1.6), u, 0.03, -0.1)
        elif soft: add(piano(mtof(m), 2.4), u, 0.11, 0.08); add(box(mtof(m), 1.6), u, 0.04, -0.1)
        else: add(marimba(mtof(m), 1.0), u, 0.19, 0.08); add(pluck(mtof(m), 0.5), u, 0.045); add(box(mtof(m + 12), 1.0), u, 0.012)
    t += bar; k += 1
# 旋律手势 (都在调里): "科学家也不知道"之前音乐停一拍; 开头小狗出现、四张小卡片、出门各有一小串往上跳的音
x = np.arange(n) / SR; B1 = {s[1]: s[2] for s in TL["shots"]}
e0 = SH["story"] + B1["story"][1] - 0.35; out *= (1 - 0.96 * np.clip((x - e0) / 0.1, 0, 1) * np.clip((e0 + 0.9 - x) / 0.05, 0, 1))[:, None]
for d_, m in zip((0, 0.12), (74, 81)): add(marimba(mtof(m), 0.7), 0.12 + d_, 0.24, -0.2); add(marimba(mtof(m + 5), 0.7), SH["fav"] + B1["fav"][2] + 0.5 + d_, 0.18, 0.2)
for i, b_ in enumerate(B1["sum"]): add(bell(mtof([78, 81, 85, 86][i]), 1.6), SH["sum"] + b_ + 0.03, 0.1, 0.2 * (-1) ** i)
for d_, m in zip((0, 0.1, 0.2, 0.3), (74, 78, 81, 86)): add(marimba(mtof(m), 0.8), SH["out"] + 0.5 + d_, 0.18)
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.8 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.8
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
sec = np.sqrt((wet[: len(wet) // SR * SR].reshape(-1, SR, 2) ** 2).mean((1, 2))); print("audio ok", TOTAL, "rms", sec.mean().round(3), "最安静的一秒 (不算结尾)", sec[:-4].min().round(3))
