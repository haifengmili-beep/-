#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, 无旁白、无音效): 慵懒的木琴 + 拨弦 + 钢琴, 90 拍; 说到眼睛前停一拍, 满足 / 看医生的段落放轻, 结尾换成温暖的钢琴并淡出. 时间读 timeline.json."""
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


# G 大调慵懒小调子: A 懒洋洋地晃, B 往上探一探, C 安静 (雨天 / 看医生)
A = [(43, [59, 62, 66]), (40, [59, 62, 67]), (36, [60, 64, 71]), (38, [60, 62, 66]), (43, [59, 62, 67]), (40, [59, 64, 67]), (45, [60, 64, 67]), (38, [57, 60, 66])]
B = [(36, [60, 64, 67]), (38, [57, 62, 66]), (47, [59, 62, 66]), (40, [59, 64, 67]), (45, [57, 60, 64]), (38, [57, 60, 66]), (43, [59, 62, 67]), (43, [59, 62, 65])]
C = [(40, [59, 64, 67]), (36, [60, 64, 67]), (43, [59, 62, 67]), (38, [57, 62, 66]), (40, [59, 64, 67]), (36, [60, 64, 67]), (45, [60, 64, 67]), (38, [57, 62, 66])]
MA = [[(0, 74), (1.5, 71), (2, 67)], [(1, 71), (1.5, 74), (2, 76), (3.5, 74)], [(0, 71), (1.5, 67), (2, 64)], [(1, 66), (1.5, 69), (2, 72), (3, 69)], [(0, 74), (1.5, 79), (2, 78), (3, 74)], [(1, 76), (1.5, 74), (2, 71)], [(0, 72), (1, 76), (2, 74), (3.5, 72)], [(0, 71), (1, 69), (2, 66)]]
MB = [[(0, 76), (1, 79), (2, 83)], [(0, 81), (1.5, 78), (2, 74)], [(0, 78), (1, 74), (2, 71), (3, 74)], [(0, 76), (2, 79)], [(0, 72), (1, 76), (2, 81), (3.5, 79)], [(0, 78), (1.5, 76), (2, 74)], [(0, 79), (1, 74), (2, 71)], [(0, 74), (2, 77)]]
MC = [[(0, 79), (2, 76)], [(0, 76), (3, 74)], [(0, 71), (2, 74)], [(0, 69), (2, 66)], [(0, 79), (2, 83)], [(0, 81), (2, 76)], [(0, 72), (2, 76)], [(0, 74), (2, 78)]]
beat = 60 / 90; bar = beat * 4; t, k = 0.0, 0; sw = 0.09 * beat   # 90 拍, 后半拍略拖 (慵懒的摇摆)
SOFT = [("cozy", "mess"), ("vet", "sum")]
while t < TOTAL - 0.3:
    calm = t >= SH["door"] - 1.0; vet = SH["vet"] - 1 <= t < SH["sum"] - 1; soft = any(SH[a] - 1 <= t < SH[b] - 1 for a, b in SOFT)
    s = 2 if vet or SH["rain"] - 1.5 <= t < SH["mess"] - 1 else [0, 1][(k // 8) % 2]; root, ch = (A, B, C)[s][k % 8]; mel = (MA, MB, MC)[s][k % 8]; g = 0.85 if calm or soft else 1.0
    for m in ch: add(pad(mtof(m), bar * 1.25), t, 0.026 if calm or soft else 0.015)
    add(piano(mtof(root), 2.8), t, 0.13 * g); add(piano(mtof(root + 7), 1.8), t + 2 * beat, 0.08 * g)
    for j in range(8):
        u = t + j * beat / 2 + (sw if j % 2 else 0)
        if calm or vet: add(piano(mtof([ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[2], ch[1]][j]), 1.4), u, 0.05, 0.2 * (-1) ** j); continue
        if j in (2, 3, 6, 7): [add(pluck(mtof(m), 0.5), u + 0.012 * q, (0.05 if j % 2 == 0 else 0.03) * g, 0.25 * (q - 1)) for q, m in enumerate(ch)]
        if k >= 2 and not soft: add(shaker(), u, 0.028 if j % 4 == 2 else 0.012, -0.3)
    for p, m in mel:
        u = t + p * beat + (sw if p % 1 else 0)
        if calm: add(piano(mtof(m), 2.8), u, 0.14, 0.08); add(box(mtof(m + 12), 1.6), u, 0.03, -0.1)
        elif soft: add(piano(mtof(m), 2.4), u, 0.11, 0.08); add(box(mtof(m), 1.6), u, 0.04, -0.1)
        else: add(marimba(mtof(m), 1.2), u, 0.16, 0.08); add(piano(mtof(m), 1.8), u, 0.07); add(box(mtof(m + 12), 1.2), u, 0.012)
    t += bar; k += 1
# 旋律手势: 说到眼睛之前停一拍; 开场 "唉——" 三个往下滑的钢琴音; 狗偷偷睁一只眼时一声轻铃, 都在调里
x = np.arange(n) / SR; dip = lambda a, b, lo: 1 - (1 - lo) * np.clip((x - a) / 0.12, 0, 1) * np.clip((b - x) / 0.3, 0, 1)
e0 = SH["eyes"]; out *= np.where((x > e0 - 0.9) & (x < e0 + 0.2), dip(e0 - 0.85, e0 + 0.15, 0.06), 1)[:, None]; add(box(mtof(83), 2.2), e0 + 0.05, 0.1); add(box(mtof(79), 2.2), e0 + 0.05, 0.08)
for i, m in enumerate([79, 74, 71]): add(piano(mtof(m), 2.4), K("sigh", 2) + 0.75 + i * 0.3, 0.12 - 0.02 * i, 0.1)
add(bell(mtof(86), 1.8), K("learn", 2) - 0.2, 0.1, 0.15)
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.8 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.8
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
sec = np.sqrt((wet[: len(wet) // SR * SR].reshape(-1, SR, 2) ** 2).mean((1, 2))); print("audio ok", TOTAL, "rms", sec.mean().round(3), "最安静的一秒 (不算结尾)", sec[:-4].min().round(3))
