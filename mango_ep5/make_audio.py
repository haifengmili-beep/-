#!/usr/bin/env python3
"""第五集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
音乐全程不断 (不要突然静音), 每句台词有一声小嗓音。"""
import os, wave
import numpy as np

SR = 44100
DURS = [6.6, 6.4, 8.2, 6.6, 7.4, 7.4, 4.8, 8.8, 7.8, 7.6, 8.4, 9.6, 12]
NAMES = ['hook', 'fake', 'guess', 'street', 'bench', 'front', 'lost', 'search', 'wrap', 'signal', 'mum', 'reveal', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
N = int(TOTAL * SR) + SR
music, sfx = np.zeros(N), np.zeros(N)
rng = np.random.default_rng(7)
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

# ---------------------------------------------------------------- 配乐 (旋律: 铃儿响叮当 / 平安夜, 都是公有领域老曲子)
prog = [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)]
JB = [(76, 1), (76, 1), (76, 2), (76, 1), (76, 1), (76, 2), (76, 1), (79, 1), (72, 1.5), (74, 0.5), (76, 4), (77, 1), (77, 1), (77, 1.5), (77, 0.5), (77, 1), (76, 1), (76, 1), (76, 0.5), (76, 0.5), (76, 1), (74, 1), (74, 1), (76, 1), (74, 2), (79, 2)]
JBCH = [0, 0, 0, 0, 2, 0, 3, 3]
def bell(t, v): k = tt(0.09); add(music, (noise(0.09) - noise(0.09, 4)) * np.exp(-k * 42), t, v)   # 雪橇铃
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
SN = [(79, 1.5), (81, 0.5), (79, 1), (76, 3), (79, 1.5), (81, 0.5), (79, 1), (76, 3), (86, 2), (86, 1), (83, 3), (84, 2), (84, 1), (79, 3)]
def silent(t0, t1, bt=0.42, v=0.1, tr=0, chords=True):
    t, b = t0, 0.0
    for m, d in SN:
        if t > t1 - 0.2: break
        add(music, note(mtof(m + tr), bt * d * 1.6, 'ep', 1.5), t, v); t += d * bt
    if chords:
        for i, ch in enumerate([(60, 64, 67)] * 4 + [(55, 59, 62)] * 2 + [(60, 64, 67)] * 2):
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
q = S['hook']; jingle(q, q + 2.9, 112, 'ep', 0.09, 0, 0.8); pads(q + 2.9, [(57, 60, 64, 67)], 1.8, 'sin', 0.07, 0.1); pizz(q + 4.7, [55, 0, 58, 0, 54, 0, 50], 0.26, 0.26)
q = S['fake']; pizz(q, [48, 0, 55, 0, 51, 0, 55, 0, 48, 0, 54, 0, 60, 58, 55, 51], 0.24, 0.24); pads(q + 4.0, [(53, 57, 60, 64), (55, 59, 62, 67)], 1.2, 'sin', 0.08, 0.08)
pads(S['hook'] + 4.7, [(55, 58, 62), (54, 58, 61)], 1.0, 'sin', 0.06, 0.02); pads(S['fake'], [(48, 55, 60), (51, 55, 60)], 2.0, 'sin', 0.06, 0.02); pads(S['end'] + 8.4, [(48, 55, 60), (55, 59, 62)], 1.7, 'sin', 0.06, 0.02)
q = S['guess']; jingle(q, q + 8.2, 132, 'ep', 0.085, -3, 1.0)
q = S['street']; jingle(q, q + 6.6, 126, 'tri', 0.08, 2, 1.0)
q = S['bench']; silent(q, q + 7.4, 0.42, 0.11, -5)
q = S['front']; bass_pulse(q, q + 4.8, [45, 46], 108, 0.17, 0.04, 0.004); bass_pulse(q + 4.8, q + 7.4, [47, 48], 126, 0.2, 0.05)
for j, m in enumerate((38, 45, 51)): k = tt(7.4); add(music, np.sin(2 * np.pi * mtof(m) * k + 0.4 * np.sin(2 * np.pi * 5 * k)) * np.minimum(1, k / 1.6) * np.minimum(1, (7.4 - k) / 0.4), q, 0.07)
q = S['lost']; bass_pulse(q, q + 4.8, [45, 48, 50, 51], 150, 0.21, 0.07)
q = S['search']; bass_pulse(q, q + 2.8, [52, 53], 166, 0.22, 0.08); silent(q + 2.8, q + 8.8, 0.46, 0.1, -3)
q = S['wrap']; silent(q, q + 3.4, 0.4, 0.1, 0); pizz(q + 3.4, [60, 0, 61, 0, 60, 0, 61], 0.27, 0.22); jingle(q + 5.3, q + 7.8, 124, 'ep', 0.1, 0, 1.0)
q = S['signal']; jingle(q, q + 7.6, 138, 'ep', 0.1, 2, 1.3)
for i, ch in enumerate([(62, 66, 69), (67, 71, 74), (69, 73, 76), (69, 73, 76, 81)]):
    for m in ch: add(music, note(mtof(m), 2.0, 'saw', 1.0), q + i * 1.9, 0.022)
q = S['mum']; bass_pulse(q, q + 3.0, [50, 55, 57], 144, 0.18, 0.06)
for i, ch in enumerate([(60, 64, 67, 72), (65, 69, 72, 77), (67, 71, 74, 79), (60, 67, 72, 76)]):
    for j, m in enumerate(ch): add(music, note(mtof(m), 2.4, 'saw', 1.0) * np.minimum(1, tt(2.4) / 0.12), q + 3.0 + i * 1.35, 0.02); add(music, note(mtof(m), 2.4, 'sin', 0.9), q + 3.0 + i * 1.35 + j * 0.05, 0.075)
    add(music, note(mtof(ch[0] - 24), 1.8, 'sin', 0.9), q + 3.0 + i * 1.35, 0.2)
silent(q + 3.0, q + 8.4, 0.36, 0.12, 0, False)
q = S['reveal']; pizz(q, [60, 64, 67, 64, 57, 60, 64, 60, 53, 57, 60, 57, 55, 59, 62, 59], 0.28, 0.12); pads(q, [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)], 1.55, 'sin', 0.055); silent(q + 6.2, q + 9.6, 0.38, 0.13)
q = S['end']; pads(q, [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)], 1.4, 'sin', 0.07); silent(q + 0.1, q + 5.5, 0.4, 0.1, 0, False); jingle(q + 5.5, q + 8.4, 116, 'ep', 0.09, 0, 0.8); pizz(q + 8.4, [48, 0, 55, 0, 51, 0, 55, 0], 0.24, 0.24); pizz(q + 10.35, [67, 64, 60, 0, 72], 0.2, 0.2)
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
KID, CAT, BOSS, GOLD, BALD = 980, 640, 210, 330, 820
q = S['hook']; say(q + 0.15, 1.3, KID); say(q + 1.95, 0.5, CAT); say(q + 2.95, 0.7, KID * 0.9, 0.16); say(q + 4.8, 1.2, CAT * 0.85); drop(q + 3.6); drop(q + 4.4, 0.12, 700); blip(q + 2.9, False); [step_(q + 0.2 + i * 0.45, 0.08) for i in range(4)]
q = S['fake']; creak(q + 0.75); add(sfx, sweep(260, 900, 0.3, 7), q + 1.25, 0.3); thump(q + 1.5, 0.25); whoosh(q + 2.6, 1.2, 0.4); sparkle(q + 3.7); say(q + 4.95, 0.2, CAT, 0.18); ding(q + 4.95, 0.12); [step_(q + 5.4 + i * 0.33, 0.2) for i in range(3)]
q = S['guess']; say(q + 0.15, 1.6, KID); whoosh(q + 2.0, 0.35, 0.4); bark(q + 2.25); bark(q + 2.5, 1.1); say(q + 2.98, 0.8, KID); whoosh(q + 4.0, 0.35, 0.4); say(q + 4.4, 0.35, BALD, 0.09); shatter(q + 4.2, 0.7); say(q + 4.98, 0.8, KID * 1.15, 0.17); whoosh(q + 6.0, 0.35, 0.4); say(q + 6.15, 0.6, KID * 1.1, 0.17); say(q + 7.02, 0.9, BOSS, 0.17); [slam(q + T, 0.5) for T in (3.15, 5.15, 7.35)]
q = S['street']; [step_(q + 0.1 + i / 2.8, 0.26) for i in range(18)]; [step_(q + 0.25 + i / 2.8, 0.14) for i in range(18)]; say(q + 0.3, 1.5, CAT, 0.1); bark(q + 2.3); bark(q + 2.55, 1.15); say(q + 2.75, 0.6, GOLD, 0.15); ding(q + 4.6, 0.1)
q = S['bench']; [drop(q + T, 0.1, 760) for T in (1.4, 2.3, 3.1, 3.9)]; say(q + 1.7, 1.4, KID * 0.85, 0.09); say(q + 4.02, 1.1, CAT * 0.9, 0.12); whoosh(q + 4.6, 0.7, 0.25); sparkle(q + 5.3); sparkle(q + 6.1)
q = S['front']; wind(q + 0.3, 7.0, 0.5); whoosh(q + 0.75, 0.7, 0.6); say(q + 0.95, 0.4, KID * 1.1, 0.18); [step_(q + 1.4 + i * 0.2, 0.2) for i in range(6)]; a = q + 2.6; d = 0.16
while a < q + 4.35: tick(a, 0.32); add(sfx, note(1500 - 420 * (a - q - 2.6), 0.05, 'sq', 40), a, 0.05); a += d; d = max(0.045, d * 0.9)
slam(q + 4.4, 0.5); hailfx(q + 4.4, 3.0, 0.09, 26); [clink(q + 4.8 + i * 0.13, 0.12) for i in range(5)]; say(q + 5.95, 0.7, CAT * 1.1, 0.16)
q = S['lost']; wind(q, 4.8, 0.45); hailfx(q, 4.8, 0.09, 28); say(q + 0.4, 1.3, CAT * 1.2, 0.18); say(q + 2.6, 1.3, CAT * 1.25, 0.18); [step_(q + i * 0.13, 0.13) for i in range(36)]
q = S['search']; wind(q, 8.8, 0.3); hailfx(q, 2.8, 0.09, 30); hailfx(q + 2.8, 6.0, 0.045, 14); [step_(q + 0.05 + i / 5.2, 0.4) for i in range(14)]; whoosh(q + 1.0, 0.5, 0.4); whoosh(q + 3.3, 0.35, 0.35); ding(q + 3.6, 0.1); say(q + 4.72, 1.1, KID * 0.92, 0.12); say(q + 6.42, 1.5, KID * 0.88, 0.12); drop(q + 7.4, 0.12, 760); drop(q + 8.2, 0.12, 700)
q = S['wrap']; wind(q, 7.8, 0.2); hailfx(q, 7.8, 0.04, 14); whoosh(q + 0.65, 0.9, 0.5); sparkle(q + 1.5); say(q + 2.42, 0.5, KID, 0.13); [say(q + 3.62 + i * 0.2, 0.16, CAT * (1 + 0.1 * (i % 2)), 0.13) for i in range(5)]; shatter(q + 1.9, 0.6); shatter(q + 3.6, 1.1); slam(q + 4.3, 0.45); add(sfx, sweep(200, 1400, 0.5, 1), q + 4.8, 0.1); thump(q + 5.3, 0.8); add(sfx, noise(0.35, 5) * np.exp(-tt(0.35) * 9), q + 5.3, 0.9); sparkle(q + 5.45)
q = S['signal']; wind(q, 7.6, 0.2); hailfx(q, 7.6, 0.05, 18); whoosh(q + 0.25, 0.35, 0.5); bonk(q + 0.62, 50); whoosh(q + 0.95, 0.35, 0.5); bonk(q + 1.32, 57)
for T, n in ((1.7, 2), (4.0, 5), (6.0, 7)):
    for i in range(n): say(q + T + 0.03 * i, 1.4, [CAT * 1.2, KID * 1.1, GOLD, 860, 520, 740, BOSS * 1.3][i], 0.17 / n ** 0.5)
[step_(q + T, 0.35) for T in (2.8, 3.1, 3.4, 3.6, 3.8, 4.0)]; say(q + 4.35, 1.2, GOLD, 0.14)
q = S['mum']; hailfx(q, 3.0, 0.06, 20); wind(q, 3.2, 0.3); [step_(q + 0.05 + i / 4.4, 0.25 + 0.03 * i) for i in range(13)]; say(q + 1.55, 1.1, KID * 1.2, 0.2); thump(q + 3.1, 0.6); sparkle(q + 3.2); sparkle(q + 5.4); add(sfx, noise(0.5, 5) * np.sin(np.pi * tt(0.5) / 0.5), q + 6.6, 0.25)
q = S['reveal']; say(q + 0.25, 1.3, KID, 0.12); add(sfx, sweep(400, 1300, 0.25, 5), q + 0.7, 0.12); say(q + 2.42, 1.2, KID, 0.12); say(q + 4.55, 1.1, CAT, 0.12); say(q + 6.42, 1.2, KID * 0.95, 0.12); whoosh(q + 7.9, 0.4, 0.3); thump(q + 8.25, 0.3); sparkle(q + 8.3)
q = S['end']; whoosh(q + 2.35, 0.4, 0.35); ding(q + 2.6, 0.1); sparkle(q + 5.7); ding(q + 8.4, 0.08); [tick(q + 8.5 + i * 0.09, 0.2) for i in range(5)]; say(q + 9.02, 0.9, BOSS, 0.18); blip(q + 10.0); say(q + 10.32, 1.0, CAT, 0.14)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
