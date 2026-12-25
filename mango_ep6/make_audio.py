#!/usr/bin/env python3
"""第六集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
音乐全程不断 (不要突然静音), 每句台词有一声小嗓音。"""
import os, wave
import numpy as np

SR = 44100
DURS = [6.4, 8.8, 8.2, 7.2, 8.4, 8.4, 8.4, 8.4, 9.0, 8.4, 9.6, 8.4, 7.4]
NAMES = ['rush', 'cafe', 'boss', 'glass', 'sold', 'returns', 'ask', 'steve', 'form', 'close', 'home', 'sleep', 'end']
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
q = S['rush']; bass_pulse(q, q + 6.4, [45, 48, 50, 52], 152, 0.22, 0.08); [add(music, note(mtof(m), 1.6, 'saw', 1.6), q + 4.1, 0.03) for m in (57, 64, 69, 76)]
q = S['cafe']; pads(q, [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)], 1.1, 'sin', 0.07); silent(q, q + 4.4, 0.36, 0.09, 0, False); jingle(q + 4.4, q + 8.8, 118, 'ep', 0.085, 0, 0.8)
q = S['boss']; pizz(q, [48, 0, 55, 0, 51, 0, 55, 0] * 4, 0.25, 0.25); pads(q, [(48, 55, 60), (51, 55, 60), (50, 55, 59), (48, 55, 60)], 2.05, 'sin', 0.06, 0.02)
q = S['glass']; pizz(q, [52, 0, 55, 0, 59, 0, 58], 0.27, 0.24); pads(q, [(52, 55, 59)], 1.9, 'sin', 0.06, 0.02); jingle(q + 1.9, q + 7.2, 130, 'tri', 0.085, 2, 1.0)
q = S['sold']; bass_pulse(q, q + 3.3, [52, 55], 160, 0.22, 0.08); pads(q + 3.3, [(57, 60, 64), (53, 57, 60), (55, 59, 62)], 1.7, 'sin', 0.08, 0.1); pizz(q + 3.4, [64, 0, 60, 0, 57, 0, 53, 0, 52, 0, 50, 0, 48], 0.36, 0.22)
q = S['returns']; jingle(q, q + 8.4, 124, 'ep', 0.085, -3, 1.0)
q = S['ask']; bass_pulse(q, q + 5.0, [48, 50, 51, 53], 132, 0.18, 0.06, 0.004); bass_pulse(q + 5.0, q + 8.4, [55, 56, 57], 176, 0.21, 0.08)
q = S['steve']; pizz(q, [48, 0, 51, 0, 54, 0, 53, 0] * 3, 0.27, 0.24); pads(q, [(48, 51, 55), (50, 53, 56), (51, 54, 57), (48, 54, 60)], 1.65, 'sin', 0.065, 0.02); pads(q + 6.65, [(53, 57, 60, 65)], 1.6, 'sin', 0.08, 0.05)
q = S['form']; jingle(q, q + 9.0, 104, 'ep', 0.08, -5, 0.55)
q = S['close']; pads(q, [(57, 60, 64), (53, 57, 60)], 2.6, 'sin', 0.075); pizz(q, [57, 0, 60, 0, 64, 0, 60, 0] * 2, 0.32, 0.13); silent(q + 5.2, q + 8.4, 0.38, 0.12, 0)
q = S['home']; pads(q, [(57, 60, 64, 67), (55, 59, 62)], 1.35, 'sin', 0.075); silent(q + 2.6, q + 9.6, 0.4, 0.12, 0)
q = S['sleep']; silent(q, q + 8.4, 0.5, 0.1, -5)
q = S['end']; pads(q, [(60, 64, 67, 71), (65, 69, 72, 76)], 1.7, 'sin', 0.07); silent(q + 0.1, q + 3.3, 0.3, 0.09, 0, False); jingle(q + 3.5, q + 7.4, 122, 'ep', 0.095, 0, 0.9)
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
q = S['rush']; roller(q, 1.5); rumble(q, 6.3, 0.35); [step_(q + 0.1 + i * 0.09 + 0.02 * rng.random(), 0.2) for i in range(66)]; [say(q + T, 0.7, f, 0.08) for T, f in ((0.6, GOLD), (1.0, BUN), (2.4, GOLD), (2.6, KAN), (3.1, BUN), (3.4, GOLD))]; whoosh(q + 2.2, 0.5, 0.5); bark(q + 2.7); bark(q + 3.3, 1.2); thump(q + 4.35, 0.5)
q = S['cafe']; whoosh(q + 0.5, 0.45, 0.35); tick(q + 1.0, 0.4); say(q + 1.25, 1.2, BOSS, 0.16); [step_(q + 2.95 + i * 0.29, 0.25) for i in range(5)]; say(q + 3.3, 0.7, CAT, 0.12); blip(q + 4.7); [tick(q + 5.0 + i * 0.22, 0.2) for i in range(3)]; slam(q + 5.7, 0.4)
q = S['boss']
for T, d in ((0.55, 1.2), (2.75, 1.2), (4.95, 1.7)): crest(q + T - 0.03); shout(q + T, d); whoosh(q + T, 0.8, 0.35)
say(q + 7.05, 0.5, CAT * 0.9, 0.12)
q = S['glass']; blip(q + 1.2); whoosh(q + 1.75, 0.35, 0.4); [screech(q + T, 0.3, 0.05) for T in (2.1, 2.5, 3.0)]; [thump(q + 1.95 + i * 0.09, 0.2) for i in range(6)]; say(q + 4.1, 0.9, BALD, 0.15); say(q + 5.6, 0.6, MAINE, 0.16)
q = S['sold']; [step_(q + i * 0.14, 0.25) for i in range(6)]; rumble(q, 1.0, 0.3); say(q + 0.65, 0.6, MAINE, 0.15); screech(q + 0.9, 0.75); beep(q + 1.4, 0.3); ding(q + 1.72, 0.09); whoosh(q + 2.2, 0.4, 0.3); [step_(q + 3.5 + i * 0.29, 0.22) for i in range(4)]; add(sfx, sweep(620, 250, 1.6, 1.0), q + 5.1, 0.07); say(q + 7.1, 0.8, CAT * 0.9, 0.12)
q = S['returns']; crest(q + 0.25); shout(q + 0.3, 1.2, 0.17); whoosh(q + 0.05, 0.45, 0.35)
for T, f in ((1.7, KID), (3.95, KAN), (6.15, GOLD)): whoosh(q + T, 0.3, 0.3); say(q + T + 0.45, 0.6, f, 0.14); slam(q + T + 1.0, 0.35)
[quack(q + 6.5 + i * 0.393) for i in range(5)]
q = S['ask']
for T, f in ((0, BUN), (1.05, GOLD), (2.75, KID), (3.45, BALD)): say(q + T + 0.05, 0.6, f, 0.14)
say(q + 2.05, 0.4, CAT, 0.12); say(q + 4.25, 0.5, CAT * 0.85, 0.12)
a = q + 0.15
while a < q + 6.4: ding(a, 0.035 + 0.02 * (a > q + 5)); a += 0.33 if a < q + 4.9 else 0.09
[say(q + T, 0.14, f, 0.12) for T, f in ((5.0, BUN), (5.22, KID), (5.44, GOLD), (5.62, KAN), (5.8, BALD), (5.98, BUN))]; [say(q + 6.45, 0.9, f, 0.09) for f in (BUN, GOLD, KID, BALD)]; thump(q + 6.4, 0.4)
q = S['steve']; [step_(q + 0.1 + i * 0.2, 0.25) for i in range(3)]; slam(q + 1.22, 0.5); say(q + 1.35, 0.4, BOSS, 0.16); drop(q + 2.6); sparkle(q + 2.75); beep(q + 5.1, 0.85, 0.05, 1180); say(q + 6.0, 0.4, BOSS, 0.15); thump(q + 6.7, 0.35); say(q + 6.8, 0.7, CAT * 1.15, 0.16)
q = S['form']; whoosh(q + 0.05, 0.3, 0.3); scribble(q + 0.55, 0.35); slam(q + 0.92, 0.35); whoosh(q + 4.1, 0.3, 0.25); [thump(q + 5.1 + i * 0.785, 0.22) for i in range(4)]; say(q + 6.5, 1.2, BOSS, 0.16); [step_(q + 7.95 + i * 0.3, 0.22) for i in range(3)]
q = S['close']; roller(q, 2.1, 0.08); crest(q + 1.9); shout(q + 1.95, 1.2, 0.16); whoosh(q + 3.35, 0.5, 0.35); drop(q + 3.9, 0.14, 500); crest(q + 3.92); shout(q + 3.95, 0.9, 0.16); sparkle(q + 5.35); [step_(q + 5.65, 0.2)]
q = S['home']; [step_(q + 0.1 + i * 0.45, 0.2) for i in range(3)]; blip(q + 1.45); fanhum(q, 9.6, 0.07); whoosh(q + 2.95, 0.35, 0.3); ding(q + 3.2, 0.08); [drop(q + 5.4 + i * 0.12, 0.1, 500 + 110 * i) for i in range(6)]; say(q + 6.35, 0.9, MAINE, 0.15); say(q + 8.05, 0.8, BALD, 0.14)
q = S['sleep']; fanhum(q, 8.4, 0.13); snore(q + 5.9, 0.16)
q = S['end']; [add(sfx, noise(0.6, 8) * np.exp(-tt(0.6) * 6), q + 0.5 + b * 0.55, 0.3) for b in range(4)]; fanhum(q + 3.3, 4.1, 0.08); whoosh(q + 3.9, 0.35, 0.3); scribble(q + 4.8, 0.5); ding(q + 5.6, 0.1); sparkle(q + 5.7)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
