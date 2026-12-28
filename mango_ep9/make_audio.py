#!/usr/bin/env python3
"""第九集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
音乐全程不断 (不要突然静音), 每句台词有一声小嗓音。"""
import os, wave
import numpy as np

SR = 44100
DURS = [9.2, 9.4, 11.4, 11.4, 9.6, 11.4, 10.4, 11.2, 13.6, 11.6, 13.6, 10.4, 8.8]
NAMES = ['hit', 'night', 'train', 'roll', 'heat', 'towel', 'rain', 'point', 'award', 'signout', 'cafe', 'bed', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
N = int(TOTAL * SR) + SR
music, sfx = np.zeros(N), np.zeros(N)
rng = np.random.default_rng(9)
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
q = S['hit']; pads(q, [(57, 60, 64)], 1.7, 'sin', 0.05, 0.02); pizz(q, [45, 0, 45, 0, 48, 0, 50, 0], 0.21, 0.22); bass_pulse(q + 1.72, q + 4.35, [45, 46, 47, 48], 120, 0.2, 0.05, 0.002); pads(q + 2.15, [(57, 60, 63, 66)], 2.2, 'sin', 0.07, 0.0); shine(q + 4.38, 1.6, [(84, 1), (83, 1), (81, 1), (79, 1), (76, 2)], 0.2, 0.09); jingle(q + 5.7, q + 9.2, 128, 'ep', 0.09, 0, 0.9)
q = S['night']; silent(q, q + 4.6, 0.4, 0.1, -5); bass_pulse(q + 1.3, q + 4.6, [45, 48, 50, 52], 132, 0.14, 0.05, 0.002); shine(q + 4.6, 1.8, MEL[:6], 0.22, 0.1); jingle(q + 5.4, q + 9.4, 116, 'tri', 0.075, 0, 0.7)
q = S['train']; jingle(q, q + 7.2, 126, 'tri', 0.08, 0, 1.0); pizz(q + 7.2, [57, 0, 60, 0, 59, 0, 56, 0], 0.2, 0.2); jingle(q + 8.8, q + 11.4, 108, 'ep', 0.085, 0, 0.7)
q = S['roll']; pads(q, [(57, 60, 64), (56, 60, 64)], 1.1, 'sin', 0.065, 0.03); pizz(q, [57, 0, 0, 56, 0, 0, 57, 0, 0, 60, 0], 0.2, 0.18); bass_pulse(q + 2.2, q + 8.6, [45, 45, 46, 47, 48, 49], 104, 0.16, 0.05, 0.004); pads(q + 2.2, [(57, 60, 63), (58, 61, 64), (59, 62, 65), (60, 63, 66)], 1.6, 'sin', 0.055, 0.0); pads(q + 8.6, [(60, 64, 67, 72)], 1.4, 'ep', 0.06, 0.06); jingle(q + 9.6, q + 11.4, 150, 'ep', 0.09, 5, 1.0)
q = S['heat']; lazy(q, q + 3.0, 78, 0.095); jingle(q + 3.0, q + 6.0, 118, 'ep', 0.085, 5, 0.6); lazy(q + 6.0, q + 9.6, 74, 0.1, -2); pads(q + 6.0, [(55, 58, 62), (55, 58, 63)], 1.8, 'sin', 0.055, 0.1); pads(q, [(57, 60, 64)], 3.0, 'sin', 0.05, 0.1)
q = S['towel']; jingle(q, q + 11.4, 134, 'ep', 0.085, 2, 1.0)
q = S['rain']; pads(q, [(57, 60, 64), (53, 57, 60), (52, 56, 59)], 1.75, 'sin', 0.065, 0.06); silent(q + 0.4, q + 5.4, 0.42, 0.1, -5, False); pizz(q + 4.15, [45, 0, 48, 0, 44, 0], 0.22, 0.2); shine(q + 5.45, 1.5, MEL[:4], 0.24, 0.1); jingle(q + 5.45, q + 10.4, 138, 'ep', 0.085, 0, 1.0)
q = S['point']; bass_pulse(q, q + 3.45, [45, 47, 48, 50], 146, 0.2, 0.07, 0.002); pads(q, [(57, 60, 64, 67), (58, 62, 65, 69)], 1.7, 'sin', 0.06, 0.0); shine(q + 3.45, 2.5, MEL, 0.24, 0.11); jingle(q + 3.45, q + 11.2, 150, 'ep', 0.085, 2, 1.1)
q = S['award']; jingle(q, q + 3.1, 120, 'ep', 0.09, 5, 0.9); bass_pulse(q + 3.1, q + 6.05, [45, 47, 48, 47], 100, 0.15, 0.04); pads(q + 6.05, [(57, 60, 64, 67)], 1.8, 'sin', 0.065, 0.1); silent(q + 6.3, q + 9.2, 0.38, 0.11, 0, False); pads(q + 7.7, [(53, 60, 65, 69), (55, 62, 67, 71), (57, 64, 69, 72), (60, 67, 72, 76)], 1.45, 'ep', 0.06, 0.05); shine(q + 9.3, 4.2, MEL, 0.33, 0.12)
q = S['signout']; jingle(q, q + 2.75, 128, 'tri', 0.08, 0, 0.9); pizz(q + 2.75, [57, 0, 56, 0, 55, 0, 54, 0, 53, 0, 52, 0], 0.22, 0.2); pads(q + 4.4, [(56, 59, 62, 65)], 1.6, 'sin', 0.06, 0.05); pads(q + 2.75, [(57, 60, 63, 66)], 2.4, 'sin', 0.055, 0.05); bass_pulse(q + 5.4, q + 7.55, [45, 46, 48], 126, 0.18, 0.05, 0.002); jingle(q + 7.55, q + 11.6, 144, 'ep', 0.09, 5, 1.1)
q = S['cafe']; bass_pulse(q, q + 3.0, [45, 48, 50, 52], 168, 0.2, 0.08); pads(q + 3.0, [(57, 60, 64, 67), (53, 57, 60, 65)], 1.5, 'sin', 0.06, 0.06); pizz(q + 3.0, [57, 0, 60, 0, 64, 0, 60, 0, 57, 0, 60, 0], 0.25, 0.17); jingle(q + 5.95, q + 9.0, 140, 'ep', 0.085, 0, 1.0); waltz(q + 9.0, q + 13.6, 0.36, 0.105)
q = S['bed']; silent(q, q + 10.3, 0.47, 0.12, 0); pads(q + 5.6, WZ[:3], 1.7, 'ep', 0.045, 0.13)
q = S['end']; pads(q, [(60, 64, 67, 71), (65, 69, 72, 76)], 1.7, 'sin', 0.07); shine(q + 0.3, 3.0, [(79, 1), (76, 1), (79, 1), (81, 2), (79, 1), (76, 1), (74, 1), (72, 2)], 0.3, 0.09); silent(q + 3.4, q + 6.0, 0.4, 0.1, -5); jingle(q + 5.9, q + 8.8, 118, 'ep', 0.095, 0, 0.8)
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
def shush(t0, d=0.9, v=0.1): k = tt(d); s = noise(d) - noise(d, 4); add(sfx, s * np.minimum(1, k / 0.08) * np.minimum(1, (d - k) / 0.3), t0, v)
def racket(t0, v=0.5): add(sfx, sweep(420, 180, 0.13, 26), t0, v); add(sfx, note(620, 0.12, 'tri', 34), t0, v * 0.5); tick(t0, v)
def heart(t0, v=0.45): [add(sfx, np.sin(2 * np.pi * (62 * np.exp(-tt(0.2) * 6)) * tt(0.2) * 3) * np.exp(-tt(0.2) * 17), t0 + j, v * (1 - 1.6 * j)) for j in (0, 0.19)]
def cicada(t0, d, v=0.022): k = tt(d); add(sfx, np.sin(2 * np.pi * 4300 * k) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 38 * k))) * (0.65 + 0.35 * np.sin(2 * np.pi * 0.8 * k)) * np.minimum(1, k / 0.2) * np.minimum(1, (d - k) / 0.2), t0, v)
def buzz(t0): [add(sfx, np.sign(np.sin(2 * np.pi * 155 * tt(0.16))) * np.sin(np.pi * tt(0.16) / 0.16), t0 + j, 0.07) for j in (0, 0.22)]; ding(t0 + 0.02, 0.09)
def crowdbed(t0, d, v=0.012): k = tt(d); add(sfx, noise(d, 16) * np.minimum(1, k / 0.3) * np.minimum(1, (d - k) / 0.3), t0, v * 4)
def boing(t0, v=0.14): k = tt(0.5); add(sfx, np.sin(2 * np.pi * np.cumsum(230 + 130 * np.sin(2 * np.pi * 9 * k) * np.exp(-k * 4)) / SR) * np.exp(-k * 6), t0, v)
q = S['hit']; crowdbed(q, 9.2); [shush(q + d, 0.9, 0.07) for d in (0.0, 0.2, 0.42)]; step_(q + 1.4, 0.2); racket(q + 1.72, 0.6); whoosh(q + 1.75, 0.4, 0.5); whoosh(q + 2.2, 2.1, 0.45); [heart(q + 2.4 + 0.6 * j, 0.3) for j in range(3)]; racket(q + 4.35, 0.55); thump(q + 4.35, 0.6); boing(q + 4.4); cheer(q + 4.6, 1.2, 0.05, 10); [whoosh(q + 4.75 + 0.27 * j, 0.22, 0.35) for j in range(3)]; sparkle(q + 4.95); thump(q + 5.6, 0.25); say(q + 6.4, 0.6, CAT * 1.15, 0.15); clap(q + 6.5, 2.4, 0.08); cheer(q + 6.5, 2.4, 0.04, 12); blip(q + 7.05)
q = S['night']; fanhum(q, 9.4, 0.04); snore(q + 0.3, 0.4); snore(q + 2.5, 0.35); buzz(q + 0.35); [pop_(q + 1.3 + 3.2 * (1 - (1 - j / 34) ** 1.6), 0.05) for j in range(34)]; whoosh(q + 4.3, 0.3, 0.4); slam(q + 4.6, 0.5); ding(q + 4.75, 0.14); thump(q + 4.95, 0.35); blip(q + 5.2); snore(q + 5.7, 0.35); blip(q + 6.8); blip(q + 7.4); snore(q + 7.9, 0.35)
q = S['train']; crest(q + 0.45); shout(q + 0.5, 1.1, 0.14); whoosh(q + 1.1, 0.6, 0.3); [clink(q + 1.7 + 0.2 * j, 0.06) for j in range(3)]; [(crest(q + T - 0.05), thump(q + T, 0.35), scribble(q + T + 0.05, 0.35), shout(q + T + 0.05, 0.55, 0.12)) for T in (3.5, 4.9, 6.0)]; whoosh(q + 7.95, 0.25, 0.5); thump(q + 8.15, 0.3); blip(q + 8.4, False); mew(q + 8.7, 620, 0.35, 0.07); add(sfx, sweep(300, 700, 0.3, 4), q + 9.2, 0.09); thump(q + 9.75, 0.45); add(sfx, sweep(700, 300, 0.2, 5), q + 10.35, 0.08)
q = S['roll']; blip(q + 0.2); crowdbed(q, 11.4, 0.008); rumble(q + 2.1, 6.5, 0.07); [tick(q + 2.4 + 0.42 * j, 0.16) for j in range(15)]; [heart(q + 4.0 + 0.75 * j, 0.32) for j in range(6)]; [whoosh(q + 4.6 + 0.42 * j, 0.2, 0.12) for j in range(9)]; pop_(q + 4.4, 0.12); ding(q + 8.6, 0.18); k_ = 0.9; hiss(q + 8.85, 0.8, 0.05); whoosh(q + 9.72, 0.4, 0.5); slam(q + 10.17, 0.4); say(q + 10.2, 0.5, CAT * 1.3, 0.15); sparkle(q + 10.3); purr(q + 10.4, 1.0, 0.2)
q = S['heat']; cicada(q, 3.1); steam(q + 0.2, 2.6, 0.03); drop(q + 1.0, 0.1, 500); drop(q + 2.0, 0.1, 460); blip(q + 0.2); whoosh(q + 3.0, 0.4, 0.6); sparkle(q + 3.3); [whoosh(q + 3.4 + 0.45 * j, 0.3, 0.16) for j in range(6)]; clink(q + 3.8, 0.1); clink(q + 4.6, 0.08); purr(q + 4.0, 1.6, 0.15); whoosh(q + 6.0, 0.4, 0.6); cicada(q + 6.1, 3.5); blip(q + 6.6, False); thump(q + 7.48, 0.4); mew(q + 7.7, 520, 0.5, 0.08); steam(q + 7.9, 1.5, 0.03)
q = S['towel']; crowdbed(q, 11.4); tick(q + 0.5, 0.8); clink(q + 0.5, 0.08); [step_(q + 0.9 + 0.18 * j, 0.22) for j in range(4)]; scrub(q + 1.9, 1.1, 6, 0.12); whoosh(q + 3.1, 0.5, 0.45); slam(q + 3.65, 0.4); drop(q + 3.68, 0.12, 300); blip(q + 3.9); crunch(q + 4.3, 0.2); crunch(q + 4.7, 0.2); whoosh(q + 5.15, 0.3, 0.25); drop(q + 5.6, 0.16, 380); blip(q + 5.75); slosh(q + 6.0, 0.6, 0.12); whoosh(q + 6.75, 0.4, 0.25); thump(q + 7.3, 0.45); clink(q + 7.32, 0.12); blip(q + 7.5); [clink(q + 8.2 + 0.6 * j, 0.03) for j in range(5)]; mew(q + 9.4, 560, 0.45, 0.07)
q = S['rain']; rain(q, 5.4, 0.08); boom(q + 0.62, 0.55); rumble(q + 0.7, 2.0, 0.4); rumble(q + 1.2, 4.0, 0.1); buzz(q + 2.0); mew(q + 3.1, 480, 0.55, 0.08); step_(q + 4.4, 0.35); step_(q + 4.85, 0.35); sparkle(q + 5.45); add(sfx, sweep(300, 1100, 0.6, 2), q + 5.4, 0.1); say(q + 5.7, 0.5, CAT * 1.2, 0.13); buzz(q + 7.0); buzz(q + 7.5); [tick(q + 7.2 + 0.05 * j, 0.1) for j in range(9)]; thump(q + 8.65, 0.45); [step_(q + 8.7 + 0.2 * j, 0.15) for j in range(3)]
q = S['point']; [racket(q + 0.62 * j, 0.32 if j % 2 else 0.42) for j in range(4)]; [heart(q + 0.12 + 0.827 * j, 0.4) for j in range(3)]; whoosh(q + 2.6, 0.8, 0.5); racket(q + 3.45, 0.7); thump(q + 3.45, 0.6); cheer(q + 3.6, 7.4, 0.085, 9); clap(q + 3.8, 7.2, 0.1); whoosh(q + 5.5, 0.45, 0.4); [beep(q + 6.3 + 0.8 * j, 0.12, 0.1, 900 + 150 * j) for j in range(3)]; whoosh(q + 8.6, 0.22, 0.8); add(sfx, sweep(700, 2400, 0.16, 6), q + 8.62, 0.16); thump(q + 9.2, 0.45); ding(q + 9.25, 0.08)
q = S['award']; clap(q, 1.2, 0.08); cheer(q, 3.1, 0.035, 14); [say(q + 0.4, 1.3, 300, 0.17), say(q + 1.8, 1.0, 300, 0.16)]; [beep(q + 3.35 + 0.55 * j, 0.1, 0.11, 1320) for j in range(5)]; add(sfx, note(mtof(88), 0.7, 'sin', 4), q + 6.05, 0.14); add(sfx, note(mtof(95), 0.9, 'sin', 4), q + 6.15, 0.12); crowdbed(q + 6, 7.6, 0.012); [mew(q + 6.3 + 0.13 * j, 420 + 90 * (j % 4), 0.35, 0.03) for j in range(6)]; mew(q + 8.0, 660, 0.4, 0.08); [clap(q + 9.3 + 0.45 * j, 0.5, 0.03 + 0.017 * j) for j in range(9)]; cheer(q + 10.2, 3.4, 0.09, 9); step_(q + 9.4, 0.2); rumble(q + 9.4, 1.4, 0.15); sparkle(q + 11.3); say(q + 11.8, 0.5, CAT * 1.2, 0.12)
q = S['signout']; [scribble(q + 0.3 + 0.42 * i - 0.02 * i * i, 0.2) for i in range(6)]; [scribble(q + 2.5 + 0.13 * i, 0.09) for i in range(3)]; thump(q + 2.75, 0.5); say(q + 3.1, 0.6, 850, 0.11); mew(q + 3.8, 520, 0.6, 0.08); whoosh(q + 6.5, 0.5, 0.3); racket(q + 6.95, 0.3); boing(q + 7.0, 0.09); crest(q + 7.55); crest(q + 7.62); squawk(q + 7.6, 0.12); shout(q + 7.95, 0.9, 0.15); [thump(q + 8.1 + 0.4 * j, 0.15) for j in range(3)]; scribble(q + 9.1, 0.3); thump(q + 9.4, 0.5); ding(q + 9.45, 0.12); sparkle(q + 9.8)
q = S['cafe']; [step_(q + 0.05 + 0.147 * j, 0.24) for j in range(20)]; [hiss(q + 0.5 + 0.8 * j, 0.25, 0.03) for j in range(3)]; tick(q + 3.0, 0.3); hum(q + 3.0, 3.0, 0.02); cheer(q + 3.1, 2.8, 0.025, 16); whoosh(q + 4.2, 0.9, 0.25); add(sfx, sweep(260, 90, 0.8, 3), q + 5.1, 0.25); ding(q + 6.25, 0.14); ding(q + 6.42, 0.1); [step_(q + 6.3 + 0.2 * j, 0.22) for j in range(4)]; whoosh(q + 7.0, 0.25, 0.7); say(q + 7.6, 0.5, BUN, 0.15); say(q + 8.1, 0.7, 420, 0.15); bark(q + 7.3); [clink(q + 9.05 + 0.07 * j, 0.08) for j in range(9)]; hum(q + 9.0, 4.6, 0.025); [clink(q + 10.42 + 0.05 * j, 0.08) for j in range(6)]; drop(q + 10.45, 0.16, 360); hiss(q + 10.5, 0.6, 0.04); mew(q + 10.7, 700, 0.5, 0.08); say(q + 11.05, 1.4, BOSS, 0.17); purr(q + 11.8, 1.8, 0.16)
q = S['bed']; fanhum(q, 10.3, 0.045); clink(q + 0.6, 0.05); clink(q + 2.6, 0.04); clink(q + 4.4, 0.04); purr(q + 1.0, 9.0, 0.13); pop_(q + 5.7, 0.08); [ding(q + 6.4, 0.04)]; mew(q + 7.9, 680, 0.45, 0.07)
q = S['end']; ding(q + 0.15, 0.06); [pop_(q + 1.2 + 0.12 * j, 0.08) for j in range(6)]; fanhum(q + 3.4, 5.4, 0.04); buzz(q + 3.8); snore(q + 4.2, 0.35); whoosh(q + 5.7, 0.3, 0.4); slam(q + 6.0, 0.5); ding(q + 6.15, 0.14); thump(q + 6.35, 0.35); snore(q + 6.9, 0.4)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
