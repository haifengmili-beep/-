#!/usr/bin/env python3
"""第十集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
音乐全程不断 (不要突然静音), 每句台词有一声小嗓音。"""
import os, wave
import numpy as np

SR = 44100
DURS = [8.6, 11.0, 11.6, 9.4, 13.4, 9.0, 14.6, 15.8, 14.8, 9.8, 4.0, 12.6]
NAMES = ['lie', 'ticket', 'wrap', 'count', 'tower', 'three', 'type', 'photo', 'call', 'bowl', 'card', 'egg']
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
# 过年的五声音阶小调 (自己写的旋律): 弹拨 + 锣鼓
FEST = [(79, 1), (81, 0.5), (84, 0.5), (81, 1), (79, 1), (76, 0.5), (79, 0.5), (81, 1), (79, 2), (76, 1), (74, 0.5), (76, 0.5), (79, 1), (76, 1), (74, 0.5), (72, 0.5), (74, 1), (72, 2), (72, 0.5), (74, 0.5), (76, 0.5), (79, 0.5), (81, 1), (84, 1), (86, 0.5), (84, 0.5), (81, 0.5), (79, 0.5), (81, 2), (84, 1), (81, 0.5), (79, 0.5), (76, 1), (74, 1), (76, 0.5), (74, 0.5), (72, 1), (72, 2)]
FCH = [(48, 64, 67), (45, 60, 64), (43, 62, 67), (48, 64, 67), (41, 60, 65), (45, 60, 64), (43, 62, 67), (48, 64, 67)]
def pluck(m, d, t, v): add(music, note(mtof(m), d, 'tri', 6), t, v); add(music, note(mtof(m) * 2.003, d, 'sin', 9), t, v * 0.5)
def drumB(t, v, f=70): k = tt(0.3); add(music, np.sin(2 * np.pi * np.cumsum(f + 60 * np.exp(-k * 30)) / SR) * np.exp(-k * 12), t, v)
def cym(t, v, d=0.35): k = tt(d); add(music, (noise(d) - noise(d, 5)) * np.exp(-k * 13) + 0.25 * sum(np.sin(2 * np.pi * f * k) for f in (1230, 1870, 2690)) * np.exp(-k * 9), t, v)
def gong(t, v, d=1.6): k = tt(d); add(sfx, sum(np.sin(2 * np.pi * f * (1 + 0.05 * np.exp(-k * 8)) * k) * a for f, a in ((196, 1), (297, 0.7), (411, 0.5), (588, 0.4), (903, 0.25))) * np.exp(-k * 2.8), t, v)
def fest(t0, t1, bpm, v=0.1, tr=0, drums=1.0, start=0):
    bt, t, i = 60 / bpm, t0, start
    while t < t1 - 0.06:
        m, d = FEST[i % len(FEST)]; pluck(m + tr, min(bt * d * 1.4, 1.2), t, v); 
        if d >= 2: [pluck(m + tr, 0.3, t + bt * (0.5 + 0.25 * j), v * 0.45) for j in range(int((d - 0.5) * 4)) if t + bt * (0.5 + 0.25 * j) < t1 - 0.05]
        t += d * bt; i += 1
    t, b = t0, 0
    while t < t1 - 0.05:
        c = FCH[(b // 4) % 8]
        if b % 2 == 0: add(music, note(mtof(c[0] - 12 + tr), bt * 1.6, 'tri', 2.5), t, 0.17)
        for m in c[1:]: add(music, note(mtof(m + tr), 0.3, 'ep', 8), t + bt * 0.5, 0.03)
        if drums:
            drumB(t, 0.26 * drums if b % 2 == 0 else 0.13 * drums); drumB(t + bt * 0.75, 0.09 * drums, 110)
            if b % 2: cym(t, 0.05 * drums)
        t += bt; b += 1
def liondrum(t0, t1, bpm, v=0.3):   # 咚咚锵 咚咚锵 咚锵咚锵 咚咚锵
    bt, t, i = 60 / bpm / 2, t0, 0; P = 'dd.cdd.cd.c.d.c.dd.c'.replace('.', '-') if False else 'ddc-ddc-dcdcddc-'
    while t < t1 - 0.04:
        p = P[i % 16]
        if p == 'd': drumB(t, v, 82)
        if p == 'c': drumB(t, v * 0.8, 60); cym(t, v * 0.36, 0.45)
        if p != '-' and i % 2: drumB(t + bt / 2, v * 0.3, 120)
        t += bt; i += 1
CW = [(53, 57, 60, 65), (55, 59, 62, 67), (52, 55, 60, 67), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67), (60, 64, 67, 72)]
def warmth(t0, d, v=1.0, bt=0.42):   # 最暖的一段: 弦 + 八音盒
    n = int(np.ceil(d / 1.25)); C = (CW * 3)[:n]; pads(t0, C, 1.25, 'ep', 0.06 * v, 0.05); pads(t0, [tuple(m - 12 for m in c[:2]) for c in C], 1.25, 'tri', 0.07 * v, 0.0); shine(t0 + 0.05, d - 0.2, MEL, bt, 0.12 * v)
def lonely(t0, t1, v=0.09, tr=0, bt=0.5):   # 深夜: 一个音一个音
    T = [(76, 2), (74, 1), (72, 3), (69, 2), (72, 1), (67, 3), (69, 2), (72, 1), (74, 3), (76, 1.5), (79, 1.5), (74, 3)]; C = [(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]; t, i = t0, 0
    while t < t1 - 0.15: m, d = T[i % len(T)]; add(music, note(mtof(m + tr), min(bt * d * 1.9, 3), 'ep', 1.1), t, v); t += d * bt; i += 1
    t, i = t0, 0
    while t < t1 - 0.15: c = C[i % 4]; [add(music, note(mtof(m + tr), bt * 8, 'sin', 0.7), t + 0.06 * j, 0.055) for j, m in enumerate(c)]; add(music, note(mtof(c[0] - 12 + tr), bt * 6, 'tri', 0.8), t, 0.09); t += bt * 6; i += 1
q = S['lie']; fest(q, q + 5.4, 122, 0.1, 0, 0.7); lonely(q + 5.4, q + 8.6, 0.1)
q = S['ticket']; bass_pulse(q, q + 3.35, [45, 47, 48, 50, 52, 53], 138, 0.17, 0.05, 0.003); pizz(q + 3.4, [57, 0, 56, 0, 55, 0, 54, 0, 53, 0, 52, 0], 0.17, 0.2); pads(q + 3.35, [(57, 60, 63)], 1.8, 'sin', 0.06, 0.02); pizz(q + 5.4, [60, 0, 64, 0, 67, 0, 64, 0, 60, 0, 57, 0], 0.17, 0.15); lonely(q + 7.3, q + 11.0, 0.09, 0, 0.42); pads(q + 5.4, [(53, 57, 60, 64)], 2.0, 'ep', 0.045, 0.1)
q = S['wrap']; jingle(q, q + 6.2, 112, 'ep', 0.085, 0, 0.6); silent(q + 6.2, q + 8.8, 0.36, 0.1, 0); fest(q + 8.8, q + 11.6, 126, 0.11, 0, 0.8)
q = S['count']; waltz(q, q + 4.9, 0.36, 0.095); pizz(q + 4.9, [48, 0, 52, 0, 55, 0, 59, 0], 0.14, 0.18); lonely(q + 5.9, q + 9.4, 0.1, 0, 0.42)
q = S['tower']; fest(q, q + 8.8, 138, 0.1, 0, 0.9); fest(q + 8.8, q + 10.5, 138, 0.12, 0, 1.0, 18); lonely(q + 10.5, q + 13.4, 0.1, 0, 0.4)
q = S['three']; lonely(q, q + 9.0, 0.09, 0, 0.5)
q = S['type']; pads(q, [(57, 60, 64), (53, 57, 60), (57, 60, 64), (56, 59, 62)], 1.35, 'sin', 0.06, 0.15); silent(q + 0.3, q + 5.4, 0.46, 0.075, -12, False); pads(q + 5.4, [(53, 57, 60, 64)], 1.9, 'sin', 0.06, 0.1); fest(q + 7.4, q + 9.9, 140, 0.085, 0, 0.5); lonely(q + 10.0, q + 14.6, 0.1, -5, 0.44)
q = S['photo']; fest(q, q + 2.9, 112, 0.085, 0, 0.4); waltz(q + 2.9, q + 6.9, 0.33, 0.09); warmth(q + 6.9, 8.9, 0.95)
q = S['call']; bass_pulse(q, q + 1.3, [48, 50], 96, 0.1, 0.02); lonely(q + 1.3, q + 5.6, 0.085, 0, 0.42); silent(q + 5.6, q + 10.1, 0.4, 0.1, 0); warmth(q + 10.1, 4.7, 1.05, 0.38)
q = S['bowl']; waltz(q, q + 5.6, 0.34, 0.1); pizz(q + 5.7, [55, 0, 57, 0, 59, 0, 60, 0], 0.15, 0.16); pads(q + 5.7, [(55, 59, 62, 65)], 1.6, 'ep', 0.05, 0.05); jingle(q + 6.9, q + 9.8, 124, 'ep', 0.1, 0, 0.9)
q = S['card']; warmth(q, 4.0, 1.1, 0.34)
q = S['egg']; waltz(q, q + 7.6, 0.34, 0.095); warmth(q + 6.0, 1.6, 0.4, 0.3); fest(q + 7.6, q + 12.6, 120, 0.11, 0, 0.8)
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

def crackers(t0, d, v=0.2):   # 鞭炮 噼里啪啦
    for i in range(int(d * 30)): k = tt(0.05); add(sfx, noise(0.05, 1 + i % 3) * np.exp(-k * 85), t0 + rng.random() * d, v * (0.35 + 0.65 * rng.random()))
def bubbles(t0, d, v=0.1, r=11): [drop(t0 + rng.random() * d, v * (0.4 + 0.6 * rng.random()), 180 + 320 * rng.random()) for _ in range(int(d * r))]
def splashS(t0, v=0.5): k = tt(0.9); add(sfx, noise(0.9, 3) * np.minimum(1, k / 0.01) * np.exp(-k * 5), t0, v * 0.7); add(sfx, sweep(260, 60, 0.4, 7), t0, v); bubbles(t0 + 0.15, 0.7, 0.16, 16)
def printer(t0, d=0.3, v=0.07): k = tt(d); add(sfx, (np.sign(np.sin(2 * np.pi * 640 * k)) * 0.35 + noise(d, 2) * 0.6) * (np.sin(2 * np.pi * 42 * k) > -0.2) * np.minimum(1, (d - k) / 0.02), t0, v)
def ring(t0, v=0.1): [add(sfx, note(mtof(m), 0.35, 'sin', 7), t0 + 0.11 * j, v) for j, m in enumerate((88, 91, 95, 91, 88, 91, 95))]
MA, NAI, YE, BAO = 560, 460, 300, 1050
q = S['lie']; say(q, 1.3, CAT, 0.2); crowdbed(q + 0.2, 5.2, 0.008); whoosh(q + 1.7, 0.45, 0.4); say(q + 2.35, 0.3, MA * 1.3, 0.2); thump(q + 2.45, 0.3); say(q + 3.5, 1.7, MA, 0.2); [beep(q + 5.4 + 0.26 * j, 0.15, 0.08, 480) for j in range(3)]; whoosh(q + 5.9, 0.9, 0.12); thump(q + 6.45, 0.35); scribble(q + 7.0, 0.45)
q = S['ticket']; hum(q, 5.4, 0.015); [(ding(q + 0.27 + 0.42 * j, 0.06 + 0.012 * j), add(sfx, note(mtof(72 + 2 * j), 0.3, 'sin', 9), q + 0.27 + 0.42 * j, 0.13), thump(q + 0.27 + 0.42 * j, 0.12 + 0.03 * j)) for j in range(8)]; slam(q + 3.3, 0.7); [boing(q + 3.75 + 0.42 * j, 0.12) for j in range(4)]; thump(q + 3.9, 0.45); [clink(q + 5.55 + 0.09 * j, 0.07) for j in range(18)]; [clink(q + 5.4 + T + 0.3, 0.13) for T in (0.5, 0.8, 1.1)]; pop_(q + 7.1, 0.12); crunch(q + 7.45, 0.2); say(q + 7.75, 0.9, CAT * 1.05, 0.13)
q = S['wrap']; [pop_(q + 0.4 + 0.7 * j, 0.06) for j in range(8)]; say(q + 0.4, 0.5, BALD, 0.18); say(q + 1.65, 0.5, 380, 0.18); say(q + 2.85, 1.0, KAN, 0.18); say(q + 4.35, 1.2, CAT, 0.19); [(shush(q + 6.2 + 0.12 * j, 0.22, 0.16), mew(q + 6.25 + 0.12 * j, 500 + 70 * j, 0.22, 0.03)) for j in range(7)]; [shush(q + 7.2 + 0.5 * j, 0.2, 0.09) for j in range(4)]; say(q + 7.55, 0.8, MAINE, 0.18); whoosh(q + 8.7, 0.8, 0.35); thump(q + 9.7, 0.6)
q = S['count']; [pop_(q + T + 0.05 * j, 0.06) for T, n in ((0.3, 6), (0.85, 8), (1.4, 6), (1.95, 10)) for j in range(n)]; say(q + 0.2, 2.6, CAT * 0.95, 0.1); say(q + 3.55, 0.7, MAINE, 0.18); heart(q + 4.2, 0.28); scrub(q + 4.9, 0.9, 8, 0.14); [pop_(q + 4.95 + 0.07 * j, 0.05) for j in range(12)]; say(q + 6.15, 0.8, MAINE, 0.18); mew(q + 7.2, 420, 0.5, 0.05)
q = S['tower']; [mew(q + 0.1 + 0.13 * j, 420 + 90 * (j * 5 % 8), 0.3, 0.03) for j in range(13)]; say(q + 2.05, 0.8, BUN, 0.19); say(q + 2.8, 0.7, GOLD, 0.17); whoosh(q + 3.75, 0.35, 0.3); say(q + 4.35, 0.8, BUN * 1.1, 0.19); add(sfx, sweep(900, 200, 0.4, 4), q + 5.45, 0.09); slam(q + 5.88, 0.35); shatter(q + 6.65, 1.9); steam(q + 6.6, 2.2, 0.03); say(q + 6.65, 1.2, KID, 0.18); [mew(q + 8.85 + 0.03 * j, f, 0.9, 0.05) for j, f in enumerate((420, 520, 640, 760, 880, 330, 990))]; cheer(q + 8.8, 1.7, 0.03, 10); [tick(q + 11.15 + 0.095 * j, 0.32) for j in range(24)]; wind(q + 11.2, 2.1, 0.12)
q = S['three']; [boom(q + T, 0.1) for T in (0.3, 1.4, 2.3, 3.4, 4.6, 5.7, 6.8, 7.9)]; snore(q + 0.9, 0.2); snore(q + 6.2, 0.13); [step_(q + 3.0 + 0.24 * j, 0.09) for j in range(7)]; say(q + 3.75, 0.8, CAT * 0.95, 0.17); mew(q + 5.45, 900, 0.3, 0.07); [step_(q + 7.95 + 0.2 * j, 0.09) for j in range(5)]
q = S['type']; [tick(q + 0.5 + 0.55 * j, 0.45) for j in range(4)]; [heart(q + 2.95 + 0.59 * j, 0.4 + 0.04 * j) for j in range(4)]; [(tick(q + 5.5 + 0.42 * j, 0.4), blip(q + 5.52 + 0.42 * j, False)) for j in range(4)]; [tick(q + 7.5 + 0.09 * j, 0.25) for j in range(19)]; tick(q + 9.55, 0.4); whoosh(q + 9.6, 0.4, 0.5); add(sfx, sweep(600, 1900, 0.25, 5), q + 9.62, 0.12); hum(q + 10.6, 4.0, 0.13)
q = S['photo']; ding(q + 0.1, 0.1); say(q + 0.4, 0.9, MA, 0.19); crackers(q + 0.2, 2.4, 0.03); [whoosh(q + T, 0.4, 0.2) for T in (2.9, 4.2, 5.4, 6.7)]; [pop_(q + T, 0.08) for T in (3.5, 4.7, 5.9)]; thump(q + 8.0, 0.3); ding(q + 8.05, 0.05); say(q + 10.2, 0.0, CAT, 0.0); mew(q + 13.2, 460, 0.6, 0.05); shush(q + 14.4, 0.25, 0.06)
q = S['call']; ring(q + 0.1, 0.08); blip(q + 1.3); thump(q + 1.3, 0.35); say(q + 2.6, 0.35, CAT * 0.95, 0.17); say(q + 3.5, 0.6, CAT * 0.85, 0.15); [mew(q + 4.6 + 0.4 * j, 420 - 25 * j, 0.25, 0.04) for j in range(3)]; say(q + 5.75, 0.9, MA, 0.2); say(q + 7.7, 0.7, CAT * 0.85, 0.15); shush(q + 8.4, 0.2, 0.08); say(q + 8.75, 1.9, MA, 0.19); shush(q + 10.9, 0.22, 0.06)
q = S['bowl']; step_(q + 0.1, 0.2); [shush(q + 0.25 + 0.45 * j, 0.18, 0.07) for j in range(4)]; say(q + 0.55, 1.5, MAINE, 0.18); [(pop_(q + 2.5 + 0.4 * j, 0.1), clink(q + 2.65 + 0.4 * j, 0.09)) for j in range(6)]; say(q + 4.95, 0.5, BALD, 0.18); [crunch(q + 5.7 + 0.35 * j, 0.14) for j in range(3)]; say(q + 6.95, 1.0, CAT, 0.19); thump(q + 8.2, 0.55); cheer(q + 8.25, 1.6, 0.035, 11); [mew(q + 8.3 + 0.1 * j, 500 + 110 * (j % 5), 0.3, 0.035) for j in range(9)]
q = S['card']; ding(q + 0.1, 0.07); sparkle(q + 0.6); steam(q, 4, 0.01)
q = S['egg']; blip(q + 0.3); say(q + 1.65, 1.0, NAI, 0.18); say(q + 3.15, 0.8, MA, 0.19); pop_(q + 4.55, 0.12); ding(q + 4.55, 0.08); clink(q + 4.95, 0.09); [(scribble(q + 6.0 + 0.5 * j, 0.16), ding(q + 6.45 + 0.5 * j, 0.07)) for j in range(3)]; thump(q + 7.7, 0.45); clink(q + 8.15, 0.12); purr(q + 8.0, 1.6, 0.12); ding(q + 9.75, 0.08); [pop_(q + 10.7 + 0.08 * j, 0.08) for j in range(6)]

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
