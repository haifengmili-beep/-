#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, 无旁白、无音效): 俏皮的木琴 + 拨弦, 108 拍; 狗一屁股坐住玩具时停一拍, 留心 / 看医生的段落放轻, 结尾换成温暖的钢琴并淡出. 时间读 timeline.json."""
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


# C 大调俏皮小调子 (踮着脚藏东西): A 偷偷摸摸, B 得意, C 安静 (留心 / 看医生)
A = [(36, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [57, 60, 65]), (36, [60, 64, 67]), (40, [59, 64, 67]), (38, [57, 62, 65]), (43, [59, 62, 65])]
B = [(41, [57, 60, 65]), (43, [59, 62, 67]), (40, [59, 64, 67]), (45, [60, 64, 69]), (41, [57, 60, 65]), (38, [57, 62, 65]), (43, [59, 62, 67]), (36, [60, 64, 67])]
C = [(45, [60, 64, 69]), (41, [57, 60, 65]), (36, [60, 64, 67]), (43, [59, 62, 67])] * 2
MA = [[(0, 79), (0.5, 76), (1.5, 72), (2, 74), (2.5, 76)], [(0, 74), (1, 71), (1.5, 74), (3, 79)], [(0, 76), (0.5, 72), (1.5, 69), (2, 72), (3, 76)], [(0.5, 77), (1, 76), (2, 72), (2.5, 69)], [(0, 79), (0.5, 76), (1.5, 72), (2, 79), (3, 84)], [(0, 83), (1, 79), (1.5, 76), (2.5, 79)], [(0, 81), (1, 77), (1.5, 74), (3, 77)], [(0, 74), (1, 71), (2, 67)]]
MB = [[(0, 81), (0.5, 84), (1.5, 81), (2, 77)], [(0, 79), (0.5, 83), (1.5, 79), (2, 74)], [(0, 76), (1, 79), (2, 83), (3, 79)], [(0, 76), (0.5, 72), (1, 76), (2, 81)], [(0, 84), (1, 81), (1.5, 77), (3, 81)], [(0, 77), (1, 74), (2, 77), (2.5, 81)], [(0, 79), (0.5, 77), (1, 74), (2, 71), (3, 74)], [(0, 72), (2, 79), (2.5, 84)]]
MC = [[(0, 76), (2, 72)], [(0, 77), (3, 76)], [(0, 72), (2, 76)], [(0, 74), (2, 71)], [(0, 81), (2, 76)], [(0, 77), (2, 81)], [(0, 79), (2, 76)], [(0, 74), (2, 79)]]
beat = 60 / 108; bar = beat * 4; t, k = 0.0, 0; sw = 0.06 * beat   # 108 拍, 踮脚走路的感觉
inn = lambda t, a, b: SH[a] - 0.8 <= t < SH[b] - 0.8
while t < TOTAL - 0.3:
    calm = t >= SH["pop"] + 2.6; soft = inn(t, "lift", "tips"); fast = inn(t, "pile", "rival") or inn(t, "chase", "find") or inn(t, "gap", "push")
    s = 2 if soft else [0, 1][(k // 8) % 2]; root, ch = (A, B, C)[s][k % 8]; mel = (MA, MB, MC)[s][k % 8]; g = 0.85 if calm or soft else 1.0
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
# 旋律手势 (都在调里): 装无辜时一声轻铃; 一屁股坐住玩具时音乐停一拍; 沙发缝弹出三样东西 = 三个往上跳的音
x = np.arange(n) / SR; B1 = {s[1]: s[2] for s in TL["shots"]}
e0 = SH["rival"] + B1["rival"][1] + 0.35; out *= (1 - 0.95 * np.clip((x - e0) / 0.08, 0, 1) * np.clip((e0 + 0.85 - x) / 0.15, 0, 1))[:, None]
add(bell(mtof(88), 1.8), SH["stash"] + B1["stash"][1] + 0.9, 0.12, 0.15)
for d_, m in zip((0.45, 1.0, 1.55), (72, 76, 79)): add(marimba(mtof(m), 0.7), SH["pop"] + 0.55 + d_, 0.24, 0.2); add(bell(mtof(m + 12), 0.8), SH["pop"] + 0.55 + d_, 0.05, 0.2)
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.8 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.8
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
sec = np.sqrt((wet[: len(wet) // SR * SR].reshape(-1, SR, 2) ** 2).mean((1, 2))); print("audio ok", TOTAL, "rms", sec.mean().round(3), "最安静的一秒 (不算结尾)", sec[:-4].min().round(3))
