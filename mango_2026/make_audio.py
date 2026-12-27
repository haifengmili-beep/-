#!/usr/bin/env python3
"""《芒果的2026年终总结》配乐 + 音效: 96 BPM, 一小节 = 2.5 秒 = 一个月, 每次换月都在重拍上. 输出 output/_audio.wav"""
import os, wave
import numpy as np

SR = 44100
TOTAL = 36.0
N = int(TOTAL * SR) + SR
music, sfx = np.zeros(N), np.zeros(N)
rng = np.random.default_rng(8)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def add(buf, sig, t0, vol=1.0):
    i0 = int(t0 * SR); e = min(N, i0 + len(sig))
    if e > i0: buf[i0:e] += sig[:e - i0] * vol


def note(f, d, kind='sin', decay=2.5):
    t = tt(d)
    if kind == 'tri': s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
    elif kind == 'sq': s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
    elif kind == 'saw': s = 2 * ((t * f) % 1) - 1
    elif kind == 'ep': s = np.sin(2 * np.pi * f * t + 0.8 * np.sin(2 * np.pi * f * t) * np.exp(-t * 4))
    else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return s * np.minimum(1, t / 0.01) * np.exp(-t * decay)


def noise(d, smooth=1):
    s = rng.standard_normal(int(d * SR))
    return np.convolve(s, np.ones(smooth) / smooth, 'same') if smooth > 1 else s


def sweep(f0, f1, d, decay=3.0):
    t = tt(d); f = f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay)


BT = 0.625                       # 一拍
M0 = 3.0                         # 1 月从第 3 秒开始
mon = lambda k: M0 + (k - 1) * 2.5
def shaker(t, v): k = tt(0.07); add(music, (noise(0.07) - noise(0.07, 4)) * np.exp(-k * 55), t, v)
def kick(t, v=0.26): k = tt(0.16); add(music, np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 26), t, v)
def clap(t, v=0.05): k = tt(0.12); add(music, noise(0.12, 3) * np.exp(-k * 34), t, v)
def pluck(m, d, t, v): add(music, note(mtof(m), d, 'ep', 3.0), t, v)
# 和弦 (F 大调, 原创): 每月一小节
CH = {1: (53, 57, 60, 64), 2: (55, 58, 62, 65), 3: (57, 60, 64, 67), 4: (58, 62, 65, 69), 5: (55, 58, 62, 65), 6: (48, 55, 58, 64), 7: (53, 57, 60, 64), 8: (50, 57, 60, 65), 9: (55, 58, 62, 65), 10: (57, 60, 64, 67), 11: (58, 62, 65, 69), 12: (48, 55, 58, 64)}
# 旋律: (音高, 拍数) 每小节 4 拍, 换月第一拍都有音
MEL = {1: [(81, .5), (84, .5), (81, .5), (79, .5), (77, 1), (72, 1)], 2: [(79, .5), (82, .5), (79, .5), (77, .5), (74, 1.5), (77, .5)], 3: [(76, 1.5), (79, .5), (76, 1), (72, 1)], 4: [(74, .5), (77, .5), (81, .5), (82, .5), (86, 1), (84, 1)],
       5: [(82, .5), (79, .5), (82, .5), (79, .5), (77, 1), (74, 1)], 6: [(76, .5), (79, .5), (76, .5), (79, .5), (82, 1), (84, 1)], 7: [(81, 1.5), (79, .5), (77, 1.5), (76, .5)], 8: [(77, 1), (81, 1), (84, 1.5), (81, .5)],
       9: [(82, .5), (86, .5), (82, .5), (79, .5), (81, 1), (82, 1)], 10: [(84, .5), (79, .5), (81, .5), (76, .5), (79, .5), (72, .5), (76, 1)], 11: [(77, 1), (81, 1), (86, 1.5), (84, .5)], 12: [(82, .5), (84, .5), (82, .5), (79, .5), (76, .5), (79, .5), (84, 1)]}
# 开头 3 秒: 半拍前奏 + 一小节 "领导进场"
for i, m in enumerate((53, 60, 57, 60)): add(music, note(mtof(m), 0.4, 'tri', 7), 0.5 + i * BT, 0.17)
for t, m in ((0.0, 72), (0.17, 77), (0.34, 81), (0.5, 84), (1.125, 81), (1.4375, 82), (1.75, 84), (2.375, 79), (2.6875, 82)): pluck(m, 1.0, t, 0.12)
for m in (53, 60, 65, 69): add(music, note(mtof(m), 2.8, 'tri', 1.0), 0.0, 0.045)
for i in range(6): shaker(0.5 + i * BT / 1.5, 0.03)
for k in range(1, 13):
    q, ch = mon(k), CH[k]; soft = k in (3, 8, 11); full = 0.55 if soft else 1.0; tr = 12 if k == 9 else 0
    for m in ch: add(music, note(mtof(m), 2.7, 'tri', 1.1), q, 0.036)
    for b in range(4):
        add(music, note(mtof(ch[0 if b % 2 == 0 else 2] - 12), 0.55, 'sin', 4), q + b * BT, 0.2)
        for m in ch[1:]: add(music, note(mtof(m + 12), 0.22, 'ep', 11), q + (b + 0.5) * BT, 0.028)
        if b % 2 == 0: kick(q + b * BT, 0.26 * full)
        else: clap(q + b * BT, 0.055 * full)
        for h in range(2): shaker(q + (b + h / 2) * BT, (0.028 if h == 0 else 0.045) * full)
        if k in (10, 12):
            for h in range(4): shaker(q + (b + h / 4) * BT, 0.022)
    t = q
    for m, d in MEL[k]: pluck(m, BT * d * 1.5, t, 0.125 if not soft else 0.11); add(music, note(mtof(m + 12), BT * d, 'sin', 5), t, 0.028); t += d * BT
# 结尾: 温柔地落回主和弦
q = mon(13)
for j, m in enumerate((53, 60, 65, 69, 72, 77)): add(music, note(mtof(m), 3.0, 'ep', 0.75), q + j * 0.07, 0.085)
for t, m in ((0.0, 81), (0.625, 84), (1.25, 86), (1.875, 89)): pluck(m, 2.0, q + t, 0.12)
add(music, note(mtof(41), 3.0, 'sin', 0.9), q, 0.22)
# ---------------------------------------------------------------- 音效
def ding(t, v=0.09): [add(sfx, note(f, 1.0, 'sin', 5), t, v * a) for f, a in ((1568, 1), (2349, 0.5))]
def thump(t, v=0.4): k = tt(0.2); add(sfx, np.sin(2 * np.pi * (120 * np.exp(-k * 14)) * k * 5) * np.exp(-k * 18), t, v)
def whoosh(t, d=0.3, v=0.2): k = tt(d); add(sfx, noise(d, 9) * np.sin(np.pi * k / d) ** 2, t, v * 3)
def rip(t, v=0.22): k = tt(0.24); add(sfx, (noise(0.24) - noise(0.24, 3)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 46 * k))) * np.exp(-k * 7), t, v)
def boing(t, v=0.12, f=260): k = tt(0.4); add(sfx, np.sin(2 * np.pi * np.cumsum(f + 170 * np.exp(-k * 5) * np.sin(2 * np.pi * 11 * k)) / SR) * np.exp(-k * 8), t, v)
def clink(t, v=0.08, f=2600): add(sfx, note(f, 0.3, 'sin', 18), t, v)
def pop(t, v=0.12): add(sfx, sweep(420, 980, 0.09, 12), t, v)
def meow(t, f=520, d=0.45, v=0.09):   # 短短一声不耐烦的喵
    k = tt(d); fr = f * (1 + 0.32 * np.sin(np.pi * np.minimum(1, k / d * 1.15)) - 0.12 * k / d); ph = 2 * np.pi * np.cumsum(fr) / SR
    add(sfx, (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.28 * np.sin(3 * ph)) * np.sin(np.pi * np.minimum(1, k / d)) ** 0.7, t, v)
for k in range(1, 14): ding(mon(k), 0.07)
thump(0.12, 0.25); [add(sfx, noise(0.09, 2) * np.exp(-tt(0.09) * 30), 0.9 + 0.7 * j, 0.1) for j in range(2)]; meow(2.05, 430, 0.4, 0.07)
q = mon(1); add(sfx, noise(0.2, 2) * np.exp(-tt(0.2) * 18), q + 0.7, 0.3); boing(q + 0.86, 0.12, 420); meow(q + 0.9, 640, 0.35)
q = mon(2); [(rip(q + a + 0.16), thump(q + a + 0.14, 0.2)) for a in (0.25, 0.8, 1.35)]
q = mon(3); [add(sfx, noise(0.7, 14) * np.sin(np.pi * tt(0.7) / 0.7) ** 2, q + a, 0.5) for a in (0.1, 0.8)]; pop(q + 1.4)
q = mon(4); [whoosh(q + 0.14 * j, 0.1, 0.035) for j in range(7)]; clink(q + 0.96, 0.08, 2900); whoosh(q + 2.0, 0.35, 0.08)
q = mon(5); thump(q + 0.3, 0.35); pop(q + 0.56); meow(q + 0.62, 400, 0.5)
q = mon(6); [add(sfx, noise(0.09, 5) * np.sin(np.pi * tt(0.09) / 0.09), q + 0.1 + 0.39 * j, 0.25) for j in range(3)]; boing(q + 1.08, 0.13, 520); add(sfx, noise(0.05) * np.exp(-tt(0.05) * 90), q + 1.1, 0.2)
q = mon(7); add(sfx, noise(2.4, 22) * np.minimum(1, tt(2.4) / 0.3) * np.minimum(1, (2.4 - tt(2.4)) / 0.4), q, 0.55); meow(q + 0.95, 330, 0.6, 0.07)
q = mon(8); whoosh(q + 0.45, 0.25, 0.15); meow(q + 0.7, 470, 0.3); [clink(q + 0.95 + 0.18 * j, 0.06, 2100 - 250 * j) for j in range(3)]
q = mon(9); thump(q + 0.58, 0.5); whoosh(q + 0.6, 0.4, 0.15); [thump(q + 0.95 + 0.35 * j, 0.2 / (j + 1)) for j in range(3)]
q = mon(10); [add(sfx, (noise(0.12) - noise(0.12, 3)) * np.exp(-tt(0.12) * 25), q + a, 0.12) for a in (0.25, 0.5, 0.75, 0.95, 1.2, 1.95)]; boing(q + 1.45, 0.09, 330)
q = mon(11); k = tt(2.3); add(sfx, noise(2.3, 6) * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * k)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * k)) * np.sin(np.pi * k / 2.3), q + 0.1, 0.3)
q = mon(12); [clink(q + 0.08 + 0.12 * j, 0.05, 2400 + 200 * (j % 3)) for j in range(5)]; whoosh(q + 0.7, 0.45, 0.25); thump(q + 1.17, 0.7); add(sfx, noise(0.35, 3) * np.exp(-tt(0.35) * 11), q + 1.17, 0.3); [clink(q + 1.2 + 0.075 * j, 0.09 * 0.87 ** j, 1900 + 370 * (j % 4)) for j in range(12)]; pop(q + 1.6)
q = mon(13); [clink(q + 0.9 + 0.22 * j, 0.03, 2100 + 260 * (j % 4)) for j in range(8)]; meow(q + 1.35, 560, 0.5, 0.07)

out = music + sfx
fade = int(0.6 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
