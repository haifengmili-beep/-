#!/usr/bin/env python3
"""《儿子带我坐飞机》原创配乐: 前 14.1 秒俏皮拨弦 (120 BPM), 牵手远行转成钢琴 + 弦乐. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 20.5, .5
N = int(TOTAL * SR); music, sfx = np.zeros(N + 2 * SR), np.zeros(N + 2 * SR)
rng = np.random.default_rng(8); K = 14.1
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(b, s, t0, v=1.0):
    i = int(t0 * SR); e = min(len(b), i + len(s))
    if e > i: b[i:e] += s[:e - i] * v
def piano(m, d, v=1.):
    t, f = tt(d), mtof(m); s = sum(a * np.sin(2 * np.pi * f * n * (1 + .0003 * n * n) * t) * np.exp(-t * (1.6 + .9 * n)) for n, a in ((1, 1), (2, .5), (3, .26), (4, .14), (5, .07), (6, .04))); return v * s * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .08)
def box(m, d=1.6): t, f = tt(d), mtof(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + .35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9) + .12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 20)) * np.minimum(1, t / .002)
def strings(m, d):
    t, f = tt(d), mtof(m); s = 0
    for c in (-.4, 0, .37): w = 2 * np.pi * f * (1 + c * .004) * t + .10 * np.sin(2 * np.pi * 5.1 * t + c * 9); s = s + sum(np.sin(n * w) / n ** 1.7 for n in range(1, 6))
    return s / 3 * np.minimum(1, t / .5) * np.minimum(1, (d - t) / .5)
def lp(x, n): c = np.cumsum(np.insert(x, 0, 0)); return np.r_[(c[n:] - c[:-n]) / n, np.zeros(n - 1)]

def pluck(m, d=.5): t, f = tt(d), mtof(m); return sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (7 + 4 * n)) / n ** 1.1 for n in range(1, 7)) * np.minimum(1, t / .002)
# ---- 俏皮段: C 大调, 7 小节 x 2 秒
CH = [(48, 64, 67, 72), (45, 64, 69, 72), (50, 65, 69, 74), (43, 62, 67, 71), (48, 64, 67, 72), (41, 65, 69, 72), (43, 62, 67, 71)]
MEL = [[79, 0, 76, 79, 84, 0, 83, 79], [81, 0, 76, 0, 81, 83, 84, 0], [81, 0, 77, 81, 86, 0, 84, 81], [79, 0, 83, 0, 86, 83, 79, 0], [84, 0, 79, 76, 84, 0, 88, 84], [81, 84, 81, 77, 81, 0, 77, 0], [79, 0, 77, 0, 74, 0, 79, 0]]
for k, ch in enumerate(CH):
    q = k * 2.
    for i in range(4): add(music, pluck(ch[0] + (0 if i % 2 == 0 else 7), .6), q + i * .5, .26); [add(music, pluck(n, .3), q + i * .5 + .25, .075) for n in ch[1:]]
    for i, m in enumerate(MEL[k]):
        if m: add(music, pluck(m, .5), q + i * .25, .20); add(music, box(m, .8), q + i * .25, .035)
    for i in range(8): k_ = tt(.05); add(music, rng.standard_normal(len(k_)) * np.exp(-k_ * 90), q + i * .25, .030 if i % 2 else .014)
# ---- 牵手段: F 大调, 每个和弦 1.6 秒
C2 = [(41, 57, 60, 65), (40, 55, 60, 64), (46, 58, 62, 65), (41, 57, 60, 65)]; M2 = [[(81, 0), (79, .4), (77, .8), (81, 1.2)], [(84, 0), (79, .8), (76, 1.2)], [(77, 0), (82, .4), (81, .8), (79, 1.2)], [(81, 0), (84, .6), (89, 1.0)]]
for k, ch in enumerate(C2):
    q = K + k * 1.6; [add(music, strings(m, 2.2), q - .15, .050) for m in (ch[0] + 12, *ch[1:], ch[2] + 12)]; add(music, piano(ch[0], 2.4), q, .15)
    for i in range(1, 4): add(music, piano(ch[i], 1.5), q + i * .4, .09)
    for m, o in M2[k]: add(music, piano(m, 1.6), q + o, .23); add(music, piano(m + 12, 1.2), q + o + .006, .05)
r = np.zeros(len(music)); 
for d, g in ((.031, .30), (.047, .24), (.071, .19), (.113, .13), (.179, .09)): n = int(d * SR); r[n:] += music[:-n] * g
music += lp(r, 5) * .9
# ------------------------------------------------ 音效
def step(t, v=.05): k = tt(.10); add(sfx, (lp(rng.standard_normal(len(k)), 7) + .5 * np.sin(2 * np.pi * 130 * k)) * np.exp(-k * 45), t, v)
def beep(t, f, d, v): k = tt(d); add(sfx, (np.sin(2 * np.pi * f * k) + .25 * np.sin(6 * np.pi * f * k)) * np.minimum(1, k / .004) * np.minimum(1, (d - k) / .01), t, v)
def thump(t, v=.3): k = tt(.22); add(sfx, np.sin(2 * np.pi * np.cumsum(60 + 120 * np.exp(-k * 40)) / SR) * np.exp(-k * 18) + .3 * lp(rng.standard_normal(len(k)), 4) * np.exp(-k * 60), t, v)
def gulp(t, v=.16): k = tt(.13); add(sfx, np.sin(2 * np.pi * np.cumsum(180 + 260 * np.sin(np.pi * k / .13)) / SR) * np.sin(np.pi * k / .13), t, v)
def meow(t, f0, f1, f2, d, v):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .012 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR; br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); add(sfx, sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .6), (3, .35), (4, .15))) * np.sin(np.pi * x) ** .6, t, v)
def pop(t, v=.08): k = tt(.09); add(sfx, np.sin(2 * np.pi * np.cumsum(420 + 700 * k / .09) / SR) * np.exp(-k * 30), t, v)
def whoosh(t, d=.5, v=.2): k = tt(d); add(sfx, lp(rng.standard_normal(len(k)), 11) * np.sin(np.pi * k / d) ** 2, t, v * 2)
def ding(t, v=.05): [add(sfx, box(m, 1.6), t + i * .05, v) for i, m in enumerate((89, 93, 96, 101))]
n = lp(rng.standard_normal(N + 2 * SR), 40); sfx += n * .035   # 大厅的底噪
pop(.4); meow(.55, 640, 900, 760, .4, .04); pop(2.6); whoosh(2.4, .6, .12); [gulp(2.98 + i * .19) for i in range(7)]; meow(4.47, 420, 380, 260, .3, .05); k = tt(.30); add(sfx, np.sign(np.sin(2 * np.pi * np.cumsum(95 - 60 * k) / SR)) * np.sin(np.pi * k / .3) * .5, 4.45, .06)
whoosh(5.05, .5, .10); thump(5.58, .34); whoosh(5.7, .5, .10); thump(6.22, .16); thump(7.2, .10); beep(7.62, 3300, .05, .02); beep(7.70, 4100, .06, .02); thump(7.6, .16); ding(7.8, .04); meow(6.9, 700, 820, 760, .35, .03)
k = tt(2.7); add(sfx, (lp(rng.standard_normal(len(k)), 20) * 2 + .12 * np.sin(2 * np.pi * 90 * k)) * np.minimum(1, k / .1) * np.minimum(1, (2.7 - k) / .2), 8.6, .06); beep(9.2, 1250, .10, .05); whoosh(9.3, .5, .14); ding(9.98, .07); pop(9.95, .1)
pop(11.35); [beep(12.18 + i * .16, 1900, .10, .09) for i in range(4)]; meow(12.2, 760, 1040, 900, .35, .045); pop(12.5); pop(13.28); meow(13.3, 640, 720, 560, .5, .035)
[step(14.1 + (i + .3) * .30 / .46, .07) for i in range(10)]; pop(14.45); meow(14.5, 620, 760, 700, .35, .03); meow(14.95, 700, 780, 580, .45, .03); pop(16.05); meow(16.08, 300, 320, 250, .4, .05); ding(18.3, .05)
mix = (music * 1.0 + sfx)[:N]; f = int(.55 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .8; mix = np.tanh(mix * 1.25); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
