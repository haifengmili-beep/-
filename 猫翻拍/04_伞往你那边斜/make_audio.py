#!/usr/bin/env python3
"""《伞往你那边斜》原创配乐 + 雨声: 96 BPM, 6 小节 = 15 秒. 现在 = 轻快钢琴, 那年 = 八音盒, 回来 = 钢琴 + 弦乐. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 15.0, 60 / 96
N = int(TOTAL * SR); music, sfx = np.zeros(N + 2 * SR), np.zeros(N + 2 * SR)
rng = np.random.default_rng(8); K1, K2 = 5.2, 9.2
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
# F 大调: F C/E Dm | Bbmaj7 C | F ... 最后落在 F
BAR = 4 * BT
CH = [(41, 57, 60, 65), (40, 55, 60, 64), (38, 57, 62, 65), (46, 58, 62, 65), (43, 58, 62, 67), (41, 57, 60, 65)]
MEL = [[(77, 1), (76, .5), (77, .5), (81, 1), (79, 1)], [(76, 1), (72, .5), (74, .5), (76, 1), (72, 1)], [(77, .5), (76, .5), (74, 1), (81, 1), (79, .5), (77, .5)], [(74, .5), (77, .5), (82, 1.5), (81, .5), (79, 1)], [(82, 1), (81, .5), (79, .5), (77, .5), (79, .5), (84, 1)], [(81, 1.5), (79, .5), (77, 2)]]
for k, ch in enumerate(CH):
    q = k * BAR
    for i in range(8):
        t = q + i * BT / 2; past = K1 - .1 <= t < K2 - .1; n = (ch[0] + 12 if i == 0 else ch[1 + (i - 1) % 3]) + (12 if past else 0)
        if past: add(music, box(n + 12, 1.2), t, .040)
        else: add(music, piano(n, 1.5), t + rng.uniform(0, .008), .075 if t < K1 else .085)
        if i % 4 == 0 and not past: add(music, piano(ch[0], 2.2), t, .11)
    b = 0
    for m, d in MEL[k]:
        t = q + b * BT; past = K1 - .1 <= t < K2 - .1
        if past: add(music, box(m + 12, 2.), t, .13)
        else: add(music, piano(m, max(1., d * BT * 1.8)), t + .004, .20 if t < K1 else .22); t > K2 and add(music, piano(m + 12, 1.2), t + .006, .05)
        b += d
    if (k + 1) * BAR > K2:
        t0 = max(q, K2 - .3); [add(music, strings(m, (k + 1) * BAR - t0 + .5), t0, .040) for m in (ch[0] + 12, *ch[1:], ch[2] + 12)]
for i in range(int(TOTAL / BT)):   # 极轻的刷子鼓
    t = i * BT
    if K1 - .1 <= t < K2 - .1 or t > 13.7: continue
    k = tt(.10); add(music, rng.standard_normal(len(k)) * np.exp(-k * 42), t + BT / 2, .016 if i % 2 else .009)
    if t > K2 and i % 2 == 0: k = tt(.22); add(music, np.sin(2 * np.pi * np.cumsum(46 + 60 * np.exp(-k * 30)) / SR) * np.exp(-k * 14), t, .24)
r = np.zeros(len(music)); 
for d, g in ((.031, .30), (.047, .24), (.071, .19), (.113, .13), (.179, .09)): n = int(d * SR); r[n:] += music[:-n] * g
music += lp(r, 5) * .9
# ------------------------------------------------ 雨声 + 音效
n = rng.standard_normal(N + 2 * SR); hiss = (n - lp(n, 6)) * .5 + lp(n, 14) * .9; tm = np.arange(len(hiss)) / SR; pst = np.clip((tm - K1) / .15, 0, 1) * np.clip((K2 - tm) / .15, 0, 1); rain = (1 - pst) * hiss + pst * lp(hiss, 9) * 1.7; sfx += rain * .022 * (1 + .12 * np.sin(tm * 1.3))
for _ in range(210):   # 雨点落在伞上
    t = rng.uniform(0, TOTAL - .1); k = tt(.045); f = rng.uniform(260, 620); add(sfx, (np.sin(2 * np.pi * f * k) + .5 * rng.standard_normal(len(k))) * np.exp(-k * 130), t, rng.uniform(.015, .055))
def step(t, v=.10): k = tt(.13); add(sfx, (lp(rng.standard_normal(len(k)), 5) * 1.6 + .5 * np.sin(2 * np.pi * (420 + 900 * k) * k) * np.exp(-k * 30)) * np.exp(-k * 34) * np.minimum(1, k / .008), t, v)
def meow(t, f0, f1, f2, d, v):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .012 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR; br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); add(sfx, sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .6), (3, .35), (4, .15))) * np.sin(np.pi * x) ** .6, t, v)
def pop(t, v=.08): k = tt(.09); add(sfx, np.sin(2 * np.pi * np.cumsum(420 + 700 * k / .09) / SR) * np.exp(-k * 30), t, v)
def whoosh(t, d=.5, v=.2): k = tt(d); add(sfx, lp(rng.standard_normal(len(k)), 11) * np.sin(np.pi * k / d) ** 2, t, v * 2)
def ding(t, v=.05): [add(sfx, box(m, 1.6), t + i * .05, v) for i, m in enumerate((89, 93, 96, 101))]
[step(.12 + i * .29, .09) for i in range(9)]; whoosh(.95, .7, .10)
pop(2.15); meow(2.2, 640, 760, 700, .34, .035); meow(2.62, 700, 820, 610, .42, .035); pop(3.65); meow(3.68, 300, 320, 255, .34, .05)
whoosh(4.85, .7, .16); ding(5.2, .05); step(5.62, .26); pop(6.0); meow(6.05, 880, 1040, 960, .3, .03); meow(6.45, 940, 1100, 1220, .42, .03); pop(7.5); meow(7.55, 620, 700, 560, .5, .032); meow(8.1, 600, 660, 500, .4, .026)
whoosh(8.85, .7, .16); pop(11.75); meow(11.78, 290, 300, 240, .4, .05); whoosh(12.9, .55, .13); pop(12.95, .1); meow(13.0, 700, 860, 940, .3, .04); ding(13.45, .07); [step(13.55 + i * .3, .06) for i in range(4)]
mix = (music * 1.0 + sfx)[:N]; f = int(.55 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .8; mix = np.tanh(mix * 1.25); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
