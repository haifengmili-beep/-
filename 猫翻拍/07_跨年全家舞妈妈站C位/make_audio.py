#!/usr/bin/env python3
"""《跨年全家舞 妈妈非要站C位》原创配乐: 95.4 拍/分, 20.8 秒, 拍点和两次定格的停顿与原片一致, 旋律和编曲是自己写的.
因为时间对得上, 发布时也可以在抖音里直接换成原视频的原声. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT, OFF = 44100, 20.8, .6290, .24
N = int(TOTAL * SR); dance, soft, sfx = (np.zeros(N + 2 * SR) for _ in range(3)); rng = np.random.default_rng(27)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(b, s, t0, v=1.):
    i = max(0, int(t0 * SR)); e = min(len(b), i + len(s)); b[i:e] += s[:e - i] * v
def lp(x, n): c = np.cumsum(np.insert(x, 0, 0)); return np.r_[(c[n:] - c[:-n]) / n, np.zeros(n - 1)]
def hp(x, n): return x - lp(x, n)
def pluck(m, d=.4): t, f = tt(d), mtof(m); return sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (7 + 4 * n)) / n ** 1.1 for n in range(1, 7)) * np.minimum(1, t / .002)
def box(m, d=1.6): t, f = tt(d), mtof(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + .35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9) + .12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 20)) * np.minimum(1, t / .002)
def piano(m, d): t, f = tt(d), mtof(m); return sum(a * np.sin(2 * np.pi * f * n * (1 + .0003 * n * n) * t) * np.exp(-t * (1.6 + .9 * n)) for n, a in ((1, 1), (2, .5), (3, .26), (4, .14), (5, .07))) * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .08)
def strings(m, d):
    t, f = tt(d), mtof(m); s = 0
    for c in (-.4, 0, .37): w = 2 * np.pi * f * (1 + c * .004) * t + .10 * np.sin(2 * np.pi * 5.1 * t + c * 9); s = s + sum(np.sin(n * w) / n ** 1.7 for n in range(1, 6))
    return s / 3 * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .4)
def brass(m, d): t, f = tt(d), mtof(m); w = 2 * np.pi * f * t; b = np.minimum(1, t / .03) * np.exp(-t * 2.2); return sum(np.sin(n * w) / n * np.minimum(1, 1.4 * b) ** (n * .35) for n in range(1, 9)) * b * np.minimum(1, (d - t) / .03)
def bass(m, d): t, f = tt(d), mtof(m); return np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 3.5) * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .02)
def kick(): k = tt(.26); return np.sin(2 * np.pi * np.cumsum(48 + 130 * np.exp(-k * 38)) / SR) * np.exp(-k * 13)
def clap(): k = tt(.18); n = hp(lp(rng.standard_normal(len(k)), 3), 22); e = sum(np.exp(-np.maximum(k - o, 0) * (90 if o < .02 else 24)) * (k >= o) for o in (0, .010, .021)); return n * e * .6
def hat(d=.05): k = tt(d); return hp(rng.standard_normal(len(k)), 4) * np.exp(-k * (70 if d < .1 else 18))
# ------------------------------------------------ 原创舞曲 (旋律是自己写的, 只有速度和停顿跟原片一致): D 大调, 摇摆十六分
T = lambda b: OFF + b * BT
def on(q): return not (1.75 < q < 3.6 or 4.35 < q < 5.5)      # 定格的时候鼓停下来
CH = [(38, (62, 66, 69)), (43, (62, 67, 71)), (45, (61, 64, 69)), (47, (62, 66, 71))]
HOOK = [[(0, 78), (.5, 81), (.75, 78), (1.5, 76), (2, 74), (2.75, 76), (3.25, 78)], [(0, 83), (.75, 81), (1.25, 79), (2, 78), (2.5, 74), (3, 79)], [(0, 76), (.5, 73), (1, 76), (1.75, 81), (2.5, 85), (3.25, 81)], [(0, 83), (.5, 86), (1.25, 83), (2, 81), (2.75, 78), (3.5, 74)]]
def lvl(b): return 1 if b < 9 else 2 if b < 16 else 3
for b in range(34):
    q = T(b); r, ch = CH[(b // 4) % 4]; v = lvl(b); up = 0
    if q > 20.6: break
    if on(q):
        if q > 5.5: add(dance, kick(), q, .56); (b % 2) and add(dance, clap(), q, .36)
        if v > 1 and on(q + .47): add(dance, kick(), q + BT * .78, .28)
        for h, o, g in ((0, 0, .34), (.375, 0, .22), (.5, 12, .28), (.78, 7, .24)): add(dance, bass(r - 0 + o - (12 if r > 43 else 0), .24), q + h * BT, g)
        for h in range(4): add(dance, hat(.05), q + (h + (.14 if h % 2 else 0)) * BT / 4, (.05, .025, .085, .035)[h])
        for h in (.5, .78): [add(dance, pluck(n, .18), q + h * BT, .13) for n in ch]
        if v > 2: [add(dance, brass(n + 12, .15), q + .5 * BT, .028) for n in ch]
for bar in range(9):
    for o, m in HOOK[bar % 4]:
        q = T(bar * 4 + o); v = lvl(bar * 4 + o)
        if q > 20.3 or not on(q): continue
        add(dance, pluck(m, .4), q, .17); add(dance, box(m, .7), q, .12)
        if v > 1: add(dance, brass(m - 12, .22), q, .055)
        if v > 2: add(dance, box(m + 12, .5), q, .05); add(dance, brass(m, .24), q, .06)
# 两次定格: 一记重音, 然后俏皮的小旋律 + 滴答
for i, a in enumerate((.80, 1.16, 1.50, 3.66, 3.95, 4.20)): add(dance, kick(), a, .55); add(dance, clap(), a, (.18, .22, .34)[i % 3])      # 前两段: 鼓直接跟着脚
for a, ms in ((1.83, ((2.23, 74), (2.39, 78), (2.55, 81), (2.86, 78), (3.02, 81), (3.18, 86))), (4.42, ((4.74, 76), (4.90, 79), (5.05, 83), (5.27, 88)))):
    [add(dance, brass(m, .45), a, .10) for m in (50, 62, 66, 69, 74)]; add(dance, kick(), a, .6); add(dance, hat(.5), a, .10)
    for o, m in ms: add(dance, box(m, .7), o, .17); add(dance, pluck(m - 12, .3), o, .12)
for i in range(6): add(dance, clap(), 5.42 + i * .078, .08 + .03 * i); add(dance, clap(), 3.28 + i * .06, .05 + .02 * i)
for a in (5.92, 13.42, 15.94, 19.72): add(dance, hat(.6), a, .13); [add(dance, brass(m, .3), a, .06) for m in (62, 66, 69, 74)]
for i in range(16): add(dance, clap(), 18.95 + i * .0415, .04 + .012 * i)
[add(dance, brass(m, .55), 20.22, .08) for m in (50, 62, 66, 69, 74, 78)]; [add(dance, box(m, 1.), 20.22 + i * .05, .11) for i, m in enumerate((86, 90, 93, 98))]; add(dance, kick(), 20.22, .5)
r = np.zeros(len(dance))
for d, g in ((.031, .20), (.047, .16), (.071, .12), (.113, .08), (.179, .05)): n = int(d * SR); r[n:] += dance[:-n] * g
dance += lp(r, 5) * .6
# ------------------------------------------------ 音效
def meow(t, f0, f1, f2, d, v):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .012 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR; br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); add(sfx, sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .6), (3, .35), (4, .15))) * np.sin(np.pi * x) ** .6, t, v)
def whoosh(t, d=.5, v=.2): k = tt(d); add(sfx, lp(rng.standard_normal(len(k)), 11) * np.sin(np.pi * k / d) ** 2, t, v * 2)
def boing(t, v=.2): k = tt(.45); add(sfx, np.sin(2 * np.pi * np.cumsum(190 + 160 * np.exp(-k * 5) * np.sin(2 * np.pi * 13 * k) + 120 * np.exp(-k * 14)) / SR) * np.exp(-k * 7), t, v)
def thump(t, v=.3): k = tt(.22); add(sfx, np.sin(2 * np.pi * np.cumsum(60 + 120 * np.exp(-k * 40)) / SR) * np.exp(-k * 18), t, v)
def ding(t, v=.06): [add(sfx, box(m, 1.6), t + i * .05, v) for i, m in enumerate((89, 93, 96, 101))]
def boom(t, v): k = tt(1.1); add(sfx, lp(rng.standard_normal(len(k)), 26) * np.exp(-k * 5) * 2.2 + hp(rng.standard_normal(len(k)), 3) * np.exp(-k * 3.5) * (rng.random(len(k)) > .985) * .5, t, v)
def step(t, v=.1): k = tt(.10); add(sfx, (lp(rng.standard_normal(len(k)), 7) + .5 * np.sin(2 * np.pi * 130 * k)) * np.exp(-k * 45), t, v)
for a in (.80, 3.66, 5.92, 7.83, 9.08, 10.32): whoosh(a - .22, .34, .12)
for a in (13.77, 14.43, 15.05, 16.10, 17.28, 19.72): whoosh(a - .25, .42, .14)
meow(1.88, 620, 820, 700, .42, .07); meow(4.47, 660, 880, 740, .42, .07); meow(7.35, 330, 310, 230, .5, .06); meow(10.95, 340, 350, 240, .5, .06); meow(13.35, 700, 1000, 860, .5, .10); meow(14.1, 760, 1100, 940, .55, .11); meow(17.25, 340, 380, 280, .5, .07)
[step(a, .16) for a in (.80, 1.16, 1.50, 1.83, 3.66, 3.95, 4.42, 5.92, 6.50, 7.10, 7.43, 7.83, 8.45, 9.08, 9.68, 9.96, 10.32, 10.93, 11.56, 12.17, 12.80, 13.42, 14.06, 14.68, 15.31, 15.94, 16.54, 17.20, 17.79, 18.42, 18.80, 19.72, 20.12)]; ding(20.18, .10); meow(20.3, 680, 920, 800, .45, .08); [boom(19.7 + i * .34, .10) for i in range(4)]; [boom(i * .72, .03) for i in range(1, 27)]
mix = (dance * .85 + soft * 1.05 + sfx)[:N]; f = int(.35 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .8; mix = np.tanh(mix * 1.15); mix *= .8 / np.abs(mix).max(); os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
