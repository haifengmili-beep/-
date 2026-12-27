#!/usr/bin/env python3
"""第八集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
音乐全程不断 (不要突然静音), 每句台词有一声小嗓音。"""
import os, wave
import numpy as np

SR = 44100
DURS = [8.0, 10.2, 8.8, 8.4, 9.8, 9.4, 9.4, 12.0, 12.4, 11.6, 13.0, 9.4, 9.4]
NAMES = ['last', 'dawn', 'melt', 'pocket', 'peas', 'fridge', 'soldout', 'granny', 'boom', 'plug', 'ice', 'drip', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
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

# ---------------------------------------------------------------- 配乐 (原创旋律)
prog = [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)]
JB = [(72, 0.5), (76, 0.5), (79, 1), (76, 0.5), (79, 0.5), (81, 1), (79, 0.5), (76, 0.5), (72, 0.5), (74, 0.5), (76, 2), (77, 0.5), (81, 0.5), (84, 1), (81, 0.5), (77, 0.5), (76, 1), (74, 0.5), (76, 0.5), (74, 0.5), (71, 0.5), (74, 2)]
JBCH = [0, 1, 2, 3, 0, 1, 2, 3]
def bell(t, v): k = tt(0.09); add(music, (noise(0.09) - noise(0.09, 4)) * np.exp(-k * 42), t, v)   # 沙铃
def jingle(t0, t1, bpm, kind='ep', v=0.1, tr=0, drums=1.0, sag=0.0):
    """sag: 每拍越来越慢 (热到没电)"""
    t, b, i, left = t0, 0, 0, 0.0; bt = 60 / bpm
    while t < t1 - 0.05:
        if left <= 1e-6: m, d = JB[i % len(JB)]; add(music, note(mtof(m + tr), bt * d * 1.1, kind, 2.4), t, v); left = d; i += 1
        sub = min(left, 0.5); half = round(b * 2)
        if half % 8 == 0:
            ch = prog[JBCH[(half // 8) % 8]]
            for m in ch[:3]: add(music, note(mtof(m + tr), bt * 4, 'tri', 1.2), t, 0.04)
        if half % 2 == 0: add(music, note(mtof(prog[JBCH[(half // 8) % 8]][0 if half % 4 == 0 else 2] - 24 + tr), bt, 'sin', 3), t, 0.17)
        if drums:
            bell(t, 0.05 * drums if half % 2 == 0 else 0.028 * drums)
            if half % 4 == 0: k = tt(0.15); add(music, np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t, 0.24 * drums)
            if half % 4 == 2: k = tt(0.12); add(music, noise(0.12, 3) * np.exp(-k * 35), t, 0.05 * drums)
        t += sub * bt; b += sub; left -= sub; bt *= 1 + sag * sub
def pads(t0, chords, dt, kind='sin', v=0.06, arp=0.12):
    for k, ch in enumerate(chords):
        for j, m in enumerate(ch): add(music, note(mtof(m), dt * 1.5, kind, 0.9), t0 + k * dt + j * arp, v)
def pizz(t0, notes, dt, v=0.18):
    for i, m in enumerate(notes):
        if m: add(music, note(mtof(m), 0.2, 'tri', 13), t0 + i * dt, v)
SN = [(76, 1.5), (79, 1.5), (84, 2), (83, 1), (81, 1.5), (79, 1.5), (76, 3), (77, 1.5), (81, 1.5), (79, 2), (76, 1), (74, 1.5), (76, 1.5), (72, 3)]
def silent(t0, t1, bt=0.42, v=0.1, tr=0, chords=True):
    t, b = t0, 0.0
    for m, d in SN:
        if t > t1 - 0.2: break
        add(music, note(mtof(m + tr), bt * d * 1.6, 'ep', 1.5), t, v); t += d * bt
    if chords:
        for i, ch in enumerate([(60, 64, 67), (57, 60, 64), (57, 60, 64), (60, 64, 67), (53, 57, 60), (60, 64, 67), (55, 59, 62), (60, 64, 67)]):
            q = t0 + i * 3 * bt
            if q < t1 - 0.3:
                for j, m in enumerate(ch): add(music, note(mtof(m + tr), 3 * bt * 1.3, 'tri', 0.9), q + j * bt, 0.05)
                add(music, note(mtof(ch[0] - 24 + tr), 3 * bt, 'sin', 0.9), q, 0.14)

# ---- 音乐: 从第一秒到最后一秒不断
def bass_pulse(t0, t1, roots, bpm, v=0.2, hat=0.05, acc=0.0):   # 着急的脉冲
    t, i, bt = t0, 0, 60 / bpm / 2
    while t < t1 - 0.02:
        m = roots[int((t - t0) / ((t1 - t0) / len(roots))) % len(roots)]
        add(music, note(mtof(m - 12 + (12 if i % 4 == 3 else 0)), bt * 1.2, 'tri', 6), t, v); add(music, note(mtof(m + [12, 15, 19, 15][i % 4]), bt, 'ep', 7), t, v * 0.28)
        k = tt(0.05); add(music, noise(0.05) * np.exp(-k * 80), t, hat * (1.4 if i % 2 else 0.8))
        if i % 4 == 0: k = tt(0.15); add(music, np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t, 0.26)
        t += bt; i += 1; bt *= 1 - acc
def shine(t0, d, notes, bt, v):   # 高潮主旋律: 八音盒 + 弦
    t = t0
    for m, b in notes:
        if t > t0 + d - 0.1: break
        add(music, note(mtof(m), bt * b * 1.9, 'ep', 1.3), t, v); add(music, note(mtof(m + 12), bt * b * 1.6, 'sin', 2.2), t + 0.02, v * 0.45); t += b * bt
MEL = [(76, 1.5), (77, 0.5), (79, 2), (84, 1.5), (83, 0.5), (79, 2), (81, 1.5), (79, 0.5), (76, 1), (72, 1), (74, 3), (76, 1), (77, 1.5), (79, 0.5), (81, 1), (84, 1), (86, 1), (88, 3)]

WZ = [(53, 57, 60, 64), (55, 59, 62, 67), (57, 60, 64, 69), (52, 55, 59, 64)]
def lazy(t0, t1, bpm, v=0.085, tr=0):   # 热得走不动: 拨弦贝斯 + 懒洋洋的反拍
    bt, t, i = 60 / bpm, t0, 0
    while t < t1 - 0.05:
        ch = [(57, 60, 64, 67), (50, 57, 60, 65), (53, 57, 60, 64), (52, 56, 59, 62)][(i // 4) % 4]
        if i % 2 == 0: add(music, note(mtof(ch[(i // 2) % 2 * 2] - 24 + tr), bt * 1.6, 'tri', 2.6), t, 0.2)
        for m in ch: add(music, note(mtof(m + tr), 0.3, 'ep', 9), t + bt * 0.5, v * 0.55)
        if i % 4 in (0, 2, 3): add(music, note(mtof(ch[[3, 0, 2, 1][(i + i // 4) % 4]] + 12 + tr), bt * 1.5, 'ep', 2.6), t + (0.1 if i % 4 == 3 else 0), v)
        bell(t + bt * 0.5, 0.035); t += bt; i += 1
def waltz(t0, t1, bt, v=0.1, tr=0):      # 考拉奶奶的老华尔兹 (音乐盒)
    T = [(67, 1), (72, 1), (76, 1), (79, 2), (76, 1), (77, 1), (74, 1), (71, 1), (72, 3), (69, 1), (72, 1), (77, 1), (76, 2), (72, 1), (74, 1), (76, 1), (74, 1), (72, 3)]
    CH = [(48, 64, 67), (48, 64, 67), (43, 59, 65), (45, 60, 64), (41, 60, 65), (48, 64, 67), (43, 59, 65), (48, 64, 67)]; t = t0; i = 0
    while t < t1 - 0.1: m, d = T[i % len(T)]; add(music, note(mtof(m + tr), bt * d * 1.8, 'ep', 1.7), t, v); add(music, note(mtof(m + 12 + tr), bt * d, 'sin', 3), t + 0.015, v * 0.35); t += d * bt; i += 1
    t, i = t0, 0
    while t < t1 - 0.1:
        c = CH[(i // 3) % 8]
        if i % 3 == 0: add(music, note(mtof(c[0] - 12 + tr), bt * 2.6, 'tri', 1.4), t, 0.17)
        else: [add(music, note(mtof(m + tr), bt * 0.9, 'tri', 5), t, 0.045) for m in c[1:]]
        t += bt; i += 1
q = S['last']; pizz(q, [45, 0, 52, 0, 48, 0, 52, 0], 0.17, 0.22); pads(q, [(57, 60, 64)], 1.4, 'sin', 0.06, 0.02); shine(q + 1.36, 1.6, MEL[:3], 0.3, 0.11); pads(q + 1.36, [(60, 64, 67, 71), (57, 60, 64, 67)], 1.8, 'sin', 0.07, 0.06); pizz(q + 3.0, [57, 0, 60, 0, 64, 0, 60, 0], 0.25, 0.18); bass_pulse(q + 5.42, q + 8.0, [45, 46], 112, 0.2, 0.05); pads(q + 5.42, [(57, 60, 63, 66)], 2.0, 'sin', 0.07, 0.0)
q = S['dawn']; jingle(q, q + 5.8, 122, 'ep', 0.085, 0, 0.8); pizz(q + 5.8, [57, 0, 60, 0, 59, 0, 56, 0, 57, 0], 0.25, 0.2); pads(q + 5.8, [(57, 60, 64), (53, 57, 60)], 1.25, 'sin', 0.06, 0.03); jingle(q + 8.2, q + 10.2, 122, 'ep', 0.085, 0, 0.7)
q = S['melt']; lazy(q, q + 5.4, 84, 0.09); bass_pulse(q + 5.4, q + 8.8, [45, 48, 50, 52], 138, 0.2, 0.06, 0.001)
q = S['pocket']; pads(q, WZ[:2], 1.55, 'ep', 0.055, 0.1); silent(q, q + 3.1, 0.34, 0.09, 0, False); pizz(q + 3.1, [45, 0, 48, 0, 51, 0, 48, 0], 0.2, 0.24); jingle(q + 4.7, q + 8.4, 118, 'tri', 0.08, 0, 0.8)
q = S['peas']; jingle(q, q + 3.0, 128, 'ep', 0.085, 2, 1.0); jingle(q + 3.0, q + 5.3, 108, 'tri', 0.07, 0, 0.5); pizz(q + 5.3, [60, 0, 0, 63, 0, 0, 66, 0, 0, 63], 0.2, 0.2); pads(q + 5.3, [(57, 60, 63, 66)], 2.0, 'sin', 0.06, 0.1); jingle(q + 7.3, q + 9.8, 140, 'ep', 0.09, 5, 1.0)
q = S['fridge']; jingle(q, q + 2.7, 124, 'tri', 0.08, 0, 0.8); pads(q + 2.7, [(60, 64, 67, 71), (65, 69, 72, 76), (60, 64, 67, 71)], 1.4, 'sin', 0.065, 0.1); silent(q + 2.7, q + 6.7, 0.36, 0.1, 5, False); jingle(q + 6.7, q + 9.4, 132, 'ep', 0.09, 0, 1.0)
q = S['soldout']; silent(q, q + 3.0, 0.4, 0.1, -5); pizz(q + 3.0, [45, 0, 0, 44, 0, 0, 43, 0, 0, 40], 0.24, 0.22); pads(q + 3.0, [(57, 60, 64)], 2.2, 'sin', 0.06, 0.05); waltz(q + 5.2, q + 9.4, 0.34, 0.1)
q = S['granny']; waltz(q, q + 12.0, 0.333, 0.115); pads(q + 6.4, [(53, 60, 65, 69), (52, 59, 64, 67)], 1.9, 'sin', 0.05, 0.1)
q = S['boom']; pads(q + 0.5, [(60, 64, 67, 72)], 1.5, 'ep', 0.07, 0.04); shine(q + 0.5, 2.6, MEL, 0.27, 0.11); jingle(q, q + 3.2, 138, 'tri', 0.05, 0, 0.8); jingle(q + 3.2, q + 8.0, 156, 'ep', 0.09, 2, 1.1); bass_pulse(q + 8.0, q + 11.0, [50, 52, 53], 144, 0.2, 0.07, 0.001); jingle(q + 11.0, q + 12.4, 150, 'ep', 0.09, 5, 1.0)
q = S['plug']; jingle(q, q + 2.35, 132, 'ep', 0.09, 0, 1.0); silent(q + 2.35, q + 5.0, 0.36, 0.1, -5); pizz(q + 5.0, [52, 0, 51, 0, 50, 0, 49, 0], 0.225, 0.22); bass_pulse(q + 6.8, q + 9.0, [45, 46], 96, 0.2, 0.04); pads(q + 6.8, [(57, 60, 63, 66), (56, 59, 62, 65), (57, 60, 64, 72)], 1.6, 'sin', 0.075, 0.0); shine(q + 9.05, 2.4, MEL[3:8], 0.34, 0.08)
q = S['ice']; pizz(q, [45, 0, 0, 44, 0, 0, 45, 0, 0, 46, 0, 0], 0.25, 0.24); pads(q, [(57, 60, 63), (56, 60, 63)], 1.5, 'sin', 0.055, 0.02); bass_pulse(q + 3.05, q + 5.75, [40, 41, 43, 45], 160, 0.22, 0.08, 0.002); jingle(q + 5.75, q + 8.7, 116, 'tri', 0.085, 0, 0.9); jingle(q + 8.7, q + 13.0, 104, 'ep', 0.09, 0, 0.6); pads(q + 9.6, WZ[:2], 1.7, 'sin', 0.055, 0.1)
q = S['drip']; silent(q, q + 9.3, 0.46, 0.12, 0); pads(q + 6.9, WZ[:1], 2.0, 'ep', 0.05, 0.13)
q = S['end']; pads(q, [(60, 64, 67, 71), (65, 69, 72, 76)], 1.7, 'sin', 0.07); silent(q + 0.1, q + 3.4, 0.3, 0.09, 0, False); jingle(q + 3.4, q + 9.4, 112, 'ep', 0.095, 0, 0.8)
def thump(t0, v=0.45):   # 盖章 砰
    k = tt(0.25); add(sfx, np.sin(2 * np.pi * (120 * np.exp(-k * 12)) * k * 4) * np.exp(-k * 14), t0, v); add(sfx, noise(0.06) * np.exp(-tt(0.06) * 60), t0, 0.15)
def ding(t0, v=0.10): add(sfx, note(mtof(96), 0.5, 'sin', 5), t0, v); add(sfx, note(mtof(103), 0.5, 'sin', 5), t0 + 0.07, v * 0.8)
def blip(t0, up=True): add(sfx, sweep(500 if up else 900, 900 if up else 400, 0.18, 8), t0, 0.12)
def dundun(t0):      # 咚咚咚 (伏笔)
    for j, m in enumerate((43, 42, 38)):
        add(sfx, note(mtof(m), 0.6 if j < 2 else 1.6, 'saw', 3 if j < 2 else 1.2) * 0.6 + note(mtof(m - 12), 0.6 if j < 2 else 1.6, 'sin', 2), t0 + j * 0.32, 0.22)
def trombone(t0):    # 伤心长号 wah wah wah waaah
    for j, m in enumerate((58, 57, 56, 55)):
        d = 0.42 if j < 3 else 1.3; k = tt(d)
        s = (2 * ((np.cumsum(mtof(m) * (1 + 0.012 * np.sin(2 * np.pi * 6 * k) * (j == 3))) / SR) % 1) - 1)
        s = np.convolve(s, np.ones(6) / 6, 'same') * np.minimum(1, k / 0.04) * np.minimum(1, (d - k) / 0.08)
        add(sfx, s, t0 + j * 0.45, 0.16)

def hiss(t0, d, v): k = tt(d); add(sfx, noise(d) * np.minimum(1, k / 0.03) * np.minimum(1, (d - k) / 0.12) * (0.8 + 0.2 * np.sin(2 * np.pi * 23 * k)), t0, v)
def bonk(t0, m): add(sfx, note(mtof(m), 0.35, 'tri', 9), t0, 0.3); thump(t0, 0.4)
def bark(t0, f=1.0):
    k = tt(0.16); add(sfx, np.convolve(2 * ((np.cumsum(f * (520 - 1500 * k)) / SR) % 1) - 1, np.ones(8) / 8, 'same') * np.sin(np.pi * k / 0.16) + noise(0.16, 6) * np.exp(-k * 25), t0, 0.3)
def clink(t0, v=0.1): f = 1800 + rng.random() * 2200; add(sfx, note(f, 0.25, 'sin', 16) + 0.5 * note(f * 1.51, 0.25, 'sin', 22), t0, v)
def meow_hiss(t0): k = tt(1.0); add(sfx, noise(1.0) * np.minimum(1, k / 0.05) * np.exp(-k * 1.6), t0, 0.22); add(sfx, sweep(900, 500, 0.9, 1.5) * np.sin(2 * np.pi * 31 * tt(0.9)), t0, 0.07)
def sparkle(t0): [add(sfx, note(mtof(m), 0.8, 'sin', 4), t0 + j * 0.08, 0.055) for j, m in enumerate((84, 88, 91, 96))]

def tick(t0, v=0.1): add(sfx, noise(0.03) * np.exp(-tt(0.03) * 80), t0, v)
def whoosh(t0, d, v=0.4): add(sfx, noise(d, 9) * np.sin(np.pi * tt(d) / d) ** 2, t0, v)
def slam(t0, v=0.4): thump(t0, v); add(sfx, noise(0.07, 2) * np.exp(-tt(0.07) * 45), t0, v)
def scribble(t0, d=0.28): add(sfx, noise(d, 2) * np.abs(np.sin(2 * np.pi * 21 * tt(d))), t0, 0.16)
def mew(t0, f=700, d=0.4, v=0.14):
    k = tt(d); q = f * (1 + 0.45 * np.sin(np.pi * k / d)); add(sfx, np.convolve(2 * ((np.cumsum(q) / SR) % 1) - 1, np.ones(14) / 14, 'same') * np.sin(np.pi * k / d) ** 0.7, t0, v)
def squawk(t0, v=0.2):
    k = tt(0.32); q = 1250 + 500 * np.sin(2 * np.pi * 27 * k) - 900 * k; add(sfx, (np.sign(np.sin(2 * np.pi * np.cumsum(q) / SR)) * 0.5 + noise(0.32, 2) * 0.5) * np.sin(np.pi * k / 0.32) ** 0.6, t0, v)
def step_(t0, v=0.3): k = tt(0.14); add(sfx, np.sin(2 * np.pi * 75 * k) * np.exp(-k * 26) + noise(0.14, 12) * np.exp(-k * 40), t0, v)
for s0 in STARTS[1:]:
    ding(s0, 0.07)
def snore(t0, v=0.55):
    k = tt(1.1); add(sfx, noise(1.1, 20) * (0.5 + 0.5 * np.sin(2 * np.pi * 27 * k)) * np.sin(np.pi * k / 1.1), t0, v * 1.6); k = tt(0.7); add(sfx, np.sin(2 * np.pi * np.cumsum(560 - 260 * k) / SR) * np.sin(np.pi * k / 0.7), t0 + 1.15, v * 0.12)
def tape(t0, d=0.9, v=0.35): k = tt(d); add(sfx, noise(d, 2) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 46 * k))) * np.minimum(1, k / 0.03) * np.minimum(1, (d - k) / 0.05), t0, v)
def washer(t0, d, v=0.5):
    k = tt(d); f = 34 + 22 * np.minimum(1, k / 0.8); ph = 2 * np.pi * np.cumsum(f) / SR
    add(sfx, (np.sin(ph) * 0.7 + np.sin(2 * ph) * 0.5 + noise(d, 9) * (0.5 + 0.5 * np.sin(ph / 4)) * 0.9) * np.minimum(1, k / 0.12) * np.minimum(1, (d - k) / 0.25), t0, v)
def crunch(t0, v=0.4):
    for i in range(3): k = tt(0.07); add(sfx, noise(0.07, 2) * np.exp(-k * 45), t0 + i * 0.045, v * (1 - i * 0.25))
def hum(t0, d, v=0.05): k = tt(d); add(sfx, (np.sin(2 * np.pi * 100 * k) * 0.6 + np.sin(2 * np.pi * 200 * k) * 0.35 + np.sin(2 * np.pi * 50 * k) * 0.5) * np.minimum(1, k / 0.05) * np.minimum(1, (d - k) / 0.1), t0, v)
# 1 冰块掉头上 → 滋———— → 定格 (全静)
def sizzle(t0, d, v): k = tt(d); s = noise(d) - noise(d, 5) * 0.6; add(sfx, s * np.minimum(1, k / 0.02) * np.exp(-k * 2.2 / d) * (0.7 + 0.3 * rng.random(len(k))), t0, v)
def drop(t0, v=0.16, f=900): add(sfx, sweep(f, f * 1.9, 0.09, 12), t0, v)
def wind(t0, d, v=0.5, f=1.0):
    k = tt(d); s = noise(d, 26) * (0.65 + 0.35 * np.sin(2 * np.pi * 0.55 * k + 1)) + noise(d, 9) * 0.2; add(sfx, s * np.minimum(1, k / 0.35) * np.minimum(1, (d - k) / 0.4), t0, v * 1.7)
    add(sfx, np.sin(2 * np.pi * np.cumsum(f * (420 + 120 * np.sin(2 * np.pi * 0.5 * k) + 40 * np.sin(2 * np.pi * 1.7 * k))) / SR) * np.minimum(1, k / 0.6) * np.minimum(1, (d - k) / 0.4), t0, v * 0.05)
def hailfx(t0, d, v=0.12, rate=26):
    for i in range(int(d * rate)): q = t0 + rng.random() * d; add(sfx, note(900 + rng.random() * 2600, 0.06, 'sin', 60) + noise(int(0.06 * SR) / SR) [:int(0.06 * SR)] * np.exp(-tt(0.06) * 90) * 0.7, q, v * (0.4 + rng.random()))
def shatter(t0, d): k = tt(d); add(sfx, noise(d, 2) * (np.sin(2 * np.pi * 19 * k) > 0.2) * np.minimum(1, k / 0.02) * np.minimum(1, (d - k) / 0.05), t0, 0.2)   # 牙齿打架 咯咯咯
def creak(t0): k = tt(0.24); add(sfx, np.convolve(2 * ((np.cumsum(150 + 260 * k + 40 * np.sin(2 * np.pi * 33 * k)) / SR) % 1) - 1, np.ones(8) / 8, 'same') * np.sin(np.pi * k / 0.24), t0, 0.2); step_(t0 + 0.2, 0.35)
def steam(t0, d, v): k = tt(d); add(sfx, (noise(d) - 0.5 * noise(d, 3)) * np.minimum(1, k / 0.04) * np.minimum(1, (d - k) / 0.25) * (0.8 + 0.2 * np.sin(2 * np.pi * 31 * k)), t0, v)
def shutter(t0): tick(t0, 0.6); tick(t0 + 0.07, 0.5); add(sfx, sweep(2500, 5200, 0.5, 5), t0 + 0.02, 0.03)

# ---- 台词小嗓音: say(时刻, 时长, 音高) = 一串叽里咕噜
def say(t0, d, f, v=0.13):
    v *= 0.45   # 用户要求: 小嗓音小一点
    n = max(1, int(d / 0.15))
    for i in range(n): mew(t0 + i * d / n, f * (1 + 0.16 * np.sin(i * 2.1) + (0.12 if i == n - 1 else 0)), 0.14, v)
KID, CAT, BOSS, GOLD, BALD, MAINE, BUN, KAN = 980, 640, 210, 330, 820, 280, 900, 760
def rumble(t0, d, v=0.4): k = tt(d); add(sfx, noise(d, 60) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * k)) * np.minimum(1, k / 0.08) * np.minimum(1, (d - k) / 0.4), t0, v * 5)
def roller(t0, d, v=0.16):   # 卷帘门 哗啦啦
    for i in range(int(d * 26)): k = tt(0.05); add(sfx, noise(0.05, 2) * np.exp(-k * 60) + note(820 + 90 * (i % 3), 0.05, 'sq', 50) * 0.4, t0 + i / 26, v)
def crest(t0): add(sfx, sweep(500, 2600, 0.12, 5), t0, 0.16)
def shout(t0, d, v=0.19):   # 鹦鹉喊: 旧喇叭失真
    n = max(1, int(d / 0.17))
    for i in range(n): k = tt(0.15); f = 900 * (1 + 0.25 * np.sin(i * 2.3)); s = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.3 * np.sin(np.pi * k / 0.15))) / SR) + 0.8 * noise(0.15, 3)); add(sfx, np.convolve(s, np.ones(7) / 7, 'same') * np.sin(np.pi * k / 0.15) ** 0.5, t0 + i * 0.17, v)
def beep(t0, d=0.16, v=0.16, f=1760): k = tt(d); add(sfx, np.sin(2 * np.pi * f * k) * np.minimum(1, k / 0.005) * np.minimum(1, (d - k) / 0.02), t0, v)
def screech(t0, d=0.7, v=0.1): k = tt(d); add(sfx, (np.sin(2 * np.pi * np.cumsum(1900 - 900 * k / d + 60 * np.sin(2 * np.pi * 31 * k)) / SR) * 0.5 + noise(d, 2) * 0.4) * np.minimum(1, k / 0.03) * (1 - k / d), t0, v)
def quack(t0, v=0.2): k = tt(0.17); f = 760 - 1500 * k; add(sfx, np.convolve(2 * ((np.cumsum(f) / SR) % 1) - 1, np.ones(6) / 6, 'same') * np.sin(np.pi * k / 0.17), t0, v)
def fanhum(t0, d, v=0.05): k = tt(d); add(sfx, (noise(d, 14) * 1.6 * (0.8 + 0.2 * np.sin(2 * np.pi * 11 * k)) + 0.3 * np.sin(2 * np.pi * 98 * k)) * np.minimum(1, k / 0.4) * np.minimum(1, (d - k) / 0.4), t0, v)
def boom(t0, v=0.5):   # 远处烟花: 闷响 + 噼里啪啦
    k = tt(1.1); add(sfx, np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-k * 14)) / SR) * np.exp(-k * 4.5) + noise(1.1, 40) * np.exp(-k * 6) * 2.2, t0, v * 0.8)
    for i in range(26): p = t0 + 0.18 + rng.random() * 0.9; add(sfx, noise(0.03) * np.exp(-tt(0.03) * 130), p, v * 0.1 * (1 - (p - t0 - 0.18)))
def cheer(t0, d, v=0.2, muff=5):   # 人群欢呼
    k = tt(d); add(sfx, noise(d, muff) * (0.7 + 0.3 * np.sin(2 * np.pi * 3.1 * k)) * np.minimum(1, k / 0.15) * np.minimum(1, (d - k) / 0.4), t0, v * muff ** 0.5)
    for i in range(int(d * 7)): mew(t0 + rng.random() * max(0.1, d - 0.4), 380 + 700 * rng.random(), 0.35, v * 0.14)
def clap(t0, d, v=0.2):
    for i in range(int(d * 22)): k = tt(0.05); add(sfx, noise(0.05, 2) * np.exp(-k * 90), t0 + rng.random() * d, v * (0.4 + 0.6 * rng.random()))
def scrub(t0, d, r=5, v=0.1):
    for i in range(int(d * r)): k = tt(0.12); add(sfx, noise(0.12, 2) * np.sin(np.pi * k / 0.12), t0 + i / r, v)
def pop_(t0, v=0.08): add(sfx, sweep(500 + 500 * rng.random(), 1500, 0.06, 20), t0, v)
def cough(t0, v=0.5): rumble(t0, 0.4, v * 0.35); [add(sfx, note(mtof(m), 0.2, 'saw', 14), t0, 0.12) for m in (31, 38)]; thump(t0, v); [tick(t0 + 0.08 * j, 0.2) for j in range(3)]
def fizz(t0, d, v=0.06): steam(t0, d, v)
def carhum(t0, d, v=0.12):   # 皮卡: 突突突 → 开走
    k = tt(d); f = 34 + 26 * np.clip((k - 3.4) / 1.6, 0, 1); ph = np.cumsum(f) / SR
    add(sfx, np.convolve(2 * (ph % 1) - 1, np.ones(18) / 18, 'same') * np.minimum(1, k / 0.1) * np.clip((d - k) / 1.4, 0, 1), t0, v)
def purr(t0, d, v=0.25): k = tt(d); add(sfx, noise(d, 26) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * k)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * k)) * np.minimum(1, k / 0.2) * np.minimum(1, (d - k) / 0.2), t0, v * 3)
def slosh(t0, d=0.7, v=0.3): k = tt(d); add(sfx, noise(d, 14) * np.abs(np.sin(2 * np.pi * 2.6 * k)) * np.sin(np.pi * k / d), t0, v * 2.4); [drop(t0 + 0.12 * j, 0.09, 300 + 130 * j) for j in range(5)]
def crackle(t0, d, v=0.05): add(sfx, noise(d, 4) * 0.10, t0, v); [add(sfx, noise(0.01) * np.exp(-tt(0.01) * 400), t0 + rng.random() * d, v * (0.5 + rng.random() * 2)) for _ in range(int(d * 14))]
def rain(t0, d, v=0.05): k = tt(d); add(sfx, (noise(d, 3) * 0.9 + noise(d, 12)) * np.minimum(1, k / 0.5) * np.minimum(1, (d - k) / 0.3), t0, v); [drop(t0 + rng.random() * d, 0.02, 900 + 900 * rng.random()) for _ in range(int(d * 5))]
def plugin_(t0): tick(t0, 0.55); tick(t0 + 0.05, 0.4); thump(t0 + 0.03, 0.25)
q = S['last']; hum(q, 5.0, 0.03); cough(q + 0.12, 0.45); cough(q + 0.72, 0.5); ding(q + 1.36, 0.16); whoosh(q + 1.4, 0.5, 0.25); clink(q + 1.95, 0.14); clink(q + 2.05, 0.08); sparkle(q + 2.5); blip(q + 3.3); whoosh(q + 5.4, 0.3, 0.7); thump(q + 5.5, 0.3); drop(q + 7.05, 0.2, 700)
q = S['dawn']; carhum(q, 5.8); hum(q + 0.2, 6.7, 0.045)   # 制冰机的嗡嗡声, 拔插头那一下就没了
blip(q + 0.4); say(q + 1.3, 1.9, BOSS, 0.16); [mew(q + 3.2 + 0.25 * j, 260, 0.18, 0.05) for j in range(2)]; blip(q + 2.3, False); whoosh(q + 3.7, 1.9, 0.6); wind(q + 3.8, 1.9, 0.22); plugin_(q + 6.85); pop_(q + 6.87, 0.12); plugin_(q + 8.15); add(sfx, sweep(600, 1200, 0.25, 5), q + 8.25, 0.1); say(q + 8.35, 0.9, CAT, 0.13)
q = S['melt']; add(sfx, sweep(300, 900, 0.5, 2), q + 0.05, 0.12); thump(q + 0.5, 0.4); fizz(q + 0.5, 1.6, 0.04); say(q + 2.65, 0.9, CAT * 0.85, 0.13); [tick(q + 3.2 + 0.2 * j, 0.15) for j in range(4)]; tape(q + 4.0, 0.6, 0.5); drop(q + 4.6, 0.15, 400); step_(q + 4.85, 0.3); [say(q + 5.5 + 0.42 * j, 0.3, f, 0.14) for j, f in enumerate((GOLD, BUN, MAINE, KAN))]; cheer(q + 7.2, 1.5, 0.06, 6)
q = S['pocket']; say(q + 0.65, 0.4, GOLD, 0.15); say(q + 1.35, 0.8, BUN, 0.14); [blip(q + 3.4 + 0.5 * j, j % 2 == 0) for j in range(3)]; whoosh(q + 4.8, 0.45, 0.3); clink(q + 5.25, 0.12); slam(q + 5.5, 0.4); [thump(q + 5.9 + 0.48 * j, 0.16) for j in range(4)]; sparkle(q + 6.2)
q = S['peas']; crunch(q + 0.5, 0.2); [pop_(q + 1.0 + 0.07 * j, 0.1) for j in range(20)]; [clink(q + 1.3 + 0.1 * j, 0.05) for j in range(12)]; [add(sfx, noise(0.35, 5) * np.abs(np.sin(2 * np.pi * 15 * tt(0.35))), q + 3.05 + 0.72 * j, 0.22) for j in range(3)]; drop(q + 4.95, 0.22, 420); blip(q + 5.6); drop(q + 5.95, 0.08, 700); drop(q + 6.15, 0.08, 800); thump(q + 7.3, 0.25); say(q + 7.35, 1.9, BUN * 1.1, 0.15); ding(q + 7.6, 0.08)
q = S['fridge']; hum(q, 9.4, 0.03); clink(q + 0.9, 0.08); [clink(q + 1.15 + 0.18 * j, 0.08) for j in range(3)]; slam(q + 2.25, 0.4); ding(q + 2.75, 0.06); tick(q + 3.3, 0.3); steam(q + 3.35, 1.4, 0.07); purr(q + 3.6, 3.0); [blip(q + 4.7 + 0.5 * j) for j in range(3)]; whoosh(q + 6.7, 0.35, 0.4); clink(q + 6.85, 0.09); bark(q + 6.95); bark(q + 7.2); [thump(q + 7.3 + 0.2 * j, 0.16) for j in range(10)]
q = S['soldout']; creak(q + 0.15); slam(q + 0.6, 0.35); cheer(q + 0.95, 1.4, 0.07, 14); [mew(q + 1.0 + 0.04 * j, f * 0.8, 0.9, 0.05) for j, f in enumerate((330, 420, 520, 280))]; [step_(q + 1.5 + 0.13 * j, 0.13) for j in range(11)]; [(thump(q + T, 0.55), add(sfx, note(330, 0.12, 'tri', 40), q + T, 0.2)) for T in (3.7, 4.15, 4.6)]; say(q + 5.25, 1.9, 420, 0.15); blip(q + 7.3); say(q + 7.55, 1.2, CAT * 1.1, 0.13)
q = S['granny']; slosh(q + 0.1, 0.8, 0.12); blip(q + 0.3); slosh(q + 1.9, 1.1, 0.16); blip(q + 2.0); drop(q + 3.6, 0.2, 320); thump(q + 3.75, 0.3); sparkle(q + 3.85); blip(q + 4.1); whoosh(q + 4.85, 0.35, 0.3); tick(q + 5.2, 0.3); whoosh(q + 6.2, 1.1, 0.25); crackle(q + 6.6, 3.2, 0.07); ding(q + 7.5, 0.07); blip(q + 8.2); say(q + 10.25, 1.5, 420, 0.15)
q = S['boom']; creak(q + 0.4); steam(q + 0.55, 1.7, 0.13); wind(q + 0.5, 2.0, 0.3); say(q + 1.0, 0.6, CAT * 1.2, 0.13); sparkle(q + 1.95); cheer(q + 3.2, 4.8, 0.07, 10); [clink(q + 3.4 + 0.24 * j, 0.06) for j in range(19)]; [ding(q + 3.6 + 0.7 * j, 0.045) for j in range(6)]; crest(q + 7.0); shout(q + 7.02, 1.2, 0.17); bark(q + 6.1); bark(q + 6.35); blip(q + 8.05); [(tick(q + 9.1 + 0.63 * j, 0.5), beep(q + 9.1 + 0.63 * j, 0.09, 0.08, 1320 + 200 * j)) for j in range(3)]; whoosh(q + 11.0, 0.35, 0.7); clink(q + 11.05, 0.12); slam(q + 11.35, 0.4)
q = S['plug']; [step_(q + 0.1 + 0.29 * j, 0.3) for j in range(5)]; say(q + 0.35, 0.8, CAT * 1.2, 0.14); thump(q + 1.65, 0.5); creak(q + 2.25); slosh(q + 2.45, 1.0, 0.35); blip(q + 3.2, False); say(q + 3.5, 0.8, BOSS * 0.8, 0.13); slosh(q + 4.0, 0.7, 0.12); [step_(q + 5.0 + 0.25 * j, 0.25) for j in range(4)]; say(q + 5.95, 0.4, BOSS * 1.15, 0.15); whoosh(q + 6.6, 0.3, 0.3); slam(q + 7.2, 0.5); ding(q + 9.0, 0.16); add(sfx, sweep(600, 1200, 0.25, 5), q + 9.15, 0.06)
q = S['ice']; add(sfx, np.convolve(2 * ((np.cumsum(170 + 90 * tt(1.4) + 25 * np.sin(2 * np.pi * 19 * tt(1.4))) / SR) % 1) - 1, np.ones(10) / 10, 'same') * np.sin(np.pi * tt(1.4) / 1.4), q + 0.3, 0.09); say(q + 1.6, 0.7, CAT * 1.15, 0.12); plugin_(q + 3.02); hum(q + 3.1, 9.9, 0.04); cough(q + 3.3, 0.4); cough(q + 3.6, 0.5); ding(q + 3.88, 0.12); rumble(q + 3.9, 3.0, 0.4); slam(q + 3.92, 0.6); [clink(q + 3.95 + 0.028 * j, 0.1 * (1 - j / 125)) for j in range(100)]; crunch(q + 4.6, 0.3); crunch(q + 5.4, 0.3); tick(q + 6.5, 0.6); tick(q + 6.57, 0.4); clink(q + 7.6, 0.08); clink(q + 8.1, 0.05); whoosh(q + 9.1, 0.4, 0.3); thump(q + 9.55, 0.5); slosh(q + 9.55, 1.1, 0.5); steam(q + 9.6, 1.5, 0.1); mew(q + 10.0, 190, 0.8, 0.12); say(q + 10.85, 1.4, BOSS, 0.16)
q = S['drip']; [clink(q + 0.2 + 0.16 * j, 0.06) for j in range(7)]; say(q + 0.25, 0.8, CAT, 0.12); blip(q + 2.3); [drop(q + 5.0 + 0.45 * j, 0.13, 620 + 90 * (j % 3)) for j in range(9)]; slosh(q + 6.4, 0.5, 0.15); slam(q + 7.1, 0.35); say(q + 8.0, 0.6, CAT * 0.95, 0.1)
q = S['end']; ding(q + 0.15, 0.06); [thump(q + 1.2 + 0.36 * j, 0.1) for j in range(5)]; [tick(q + 1.2 + 0.36 * j, 0.2) for j in range(5)]; rain(q + 3.3, 6.0, 0.05); hum(q + 3.5, 5.8, 0.03); ding(q + 3.7, 0.06); [say(q + 4.3 + 0.36 * j, 0.28, f, 0.13) for j, f in enumerate((GOLD, BUN, MAINE, KAN, CAT, BALD))]; ding(q + 6.6, 0.09); clink(q + 7.4, 0.12); clink(q + 7.6, 0.07); drop(q + 8.25, 0.1, 500)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
