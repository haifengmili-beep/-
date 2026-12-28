#!/usr/bin/env python3
"""《高傲的儿子 掉价的妈》原创配乐 + 音效: 120 BPM, 7 小节 = 14 秒. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 14.0, 0.5
N = int(TOTAL * SR); music, sfx = np.zeros(N + SR), np.zeros(N + SR)
rng = np.random.default_rng(3)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(b, s, t0, v=1.0):
    i = int(t0 * SR); e = min(len(b), i + len(s))
    if e > i: b[i:e] += s[:e - i] * v
def tone(m, d, k=3.0, kind='ep'):
    t, f = tt(d), mtof(m); w = 2 * np.pi * f * t
    s = {'ep': lambda: np.sin(w + 0.9 * np.sin(w) * np.exp(-t * 5)), 'tri': lambda: 2 * np.abs(2 * ((t * f) % 1) - 1) - 1, 'bass': lambda: np.sin(w) + 0.35 * np.sin(2 * w) + 0.12 * np.sin(3 * w), 'mar': lambda: np.sin(w) + 0.4 * np.sin(4 * w) * np.exp(-t * 18)}[kind]()
    return s * np.minimum(1, t / 0.006) * np.exp(-t * k) * np.minimum(1, (d - t) / 0.02)
def noise(d, sm=1):
    s = rng.standard_normal(int(d * SR)); return np.convolve(s, np.ones(sm) / sm, 'same') if sm > 1 else s
def kick(t, v=.42): k = tt(.2); add(music, np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-k * 32)) / SR) * np.exp(-k * 17), t, v)
def clap(t, v=.12): k = tt(.14); add(music, (noise(.14, 2) - noise(.14, 9)) * np.exp(-k * 28), t, v)
def hat(t, v=.035): k = tt(.05); add(music, (noise(.05) - noise(.05, 4)) * np.exp(-k * 80), t, v)
# G 大调, 摇摆走路感; 第 5 小节 (8-10 秒) 起更满, 第 5.5 小节切全景
CH = [(55, 59, 62, 66), (52, 55, 59, 62), (57, 60, 64, 67), (50, 57, 60, 66), (55, 59, 62, 66), (52, 55, 59, 62), (50, 57, 60, 66)]
MEL = [[(74, .5), (71, .5), (74, .5), (79, .5), (78, .75), (76, .25), (74, 1)], [(76, .5), (74, .5), (71, .5), (67, .5), (71, 1.5), (74, .5)], [(76, .5), (76, .5), (79, .5), (76, .5), (72, .5), (76, .5), (81, 1)], [(78, 1), (76, .5), (74, .5), (69, 2)],
       [(74, .5), (79, .5), (83, .5), (79, .5), (78, .5), (79, .5), (81, .5), (83, .5)], [(83, .5), (81, .5), (79, 1), (74, .5), (79, .5), (83, .5), (86, .5)], [(84, .5), (81, .5), (78, .5), (81, .5), (79, 2)]]
sw = lambda b: b + (0.08 if abs(b % 1 - .5) < 1e-6 else 0)     # 八分音符带一点摇摆
for k, ch in enumerate(CH):
    q = k * 4 * BT; sigh = k == 3
    for b in range(4):
        if not (sigh and b > 1): kick(q + b * BT, .42 if b % 2 == 0 else .28)
        if b % 2: clap(q + b * BT, .12)
        for h in (0, .5): hat(q + sw(b + h) * BT, .025 if h == 0 else .045)
        add(music, tone((ch[0] if b % 2 == 0 else ch[2]) - 12, .42, 5, 'bass'), q + b * BT, .2)
        for m in ch[1:]: add(music, tone(m + 12, .2, 13, 'tri'), q + sw(b + .5) * BT, .035)
    for m in ch: add(music, tone(m, 1.95, 1.2, 'tri'), q, .022)
    b = 0
    for m, d in MEL[k]:
        add(music, tone(m, max(.3, d * BT * 1.3), 4, 'mar'), q + sw(b) * BT, .15); add(music, tone(m + 12, .25, 9, 'ep'), q + sw(b) * BT, .035); b += d
# ------------------------------------------------ 音效 (小猫叫都很轻)
def meow(t, f0, f1, f2, d, v):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .012 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR
    br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); s = sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .65), (3, .4), (4, .2), (5, .1)))
    add(sfx, s * np.sin(np.pi * x) ** .6, t, v)
def pop(t, v=.12): k = tt(.09); add(sfx, np.sin(2 * np.pi * np.cumsum(420 + 700 * k / .09) / SR) * np.exp(-k * 30), t, v)
def whoosh(t, d=.4, v=.22): k = tt(d); add(sfx, noise(d, 11) * np.sin(np.pi * k / d) ** 2, t, v * 2)
def ding(t, v=.07): [add(sfx, tone(m, 1.0, 5, 'ep'), t, v * a) for m, a in ((91, 1), (98, .5))]
def slide(t, a, b, d, v): k = tt(d); add(sfx, np.sin(2 * np.pi * np.cumsum(a + (b - a) * k / d) / SR) * np.sin(np.pi * k / d) ** .5, t, v)
def thump(t, v=.2): k = tt(.14); add(sfx, np.sin(2 * np.pi * 105 * k) * np.exp(-k * 24), t, v)
meow(.55, 620, 900, 720, .42, .035); pop(2.0, .08)
slide(3.05, 380, 560, .2, .06)                                        # 斜眼
pop(5.05); [thump(5.4 + i * .224, .16) for i in range(6)]             # 搭爪子拍拍
for t, a in ((5.15, 700), (5.5, 760), (5.85, 690), (6.25, 800), (6.6, 720), (7.4, 760), (8.1, 700)): meow(t, a, a * 1.3, a * 1.05, .24, .024)
pop(7.35, .08); meow(7.2, 330, 300, 190, 1.15, .05)                   # 儿子长叹
whoosh(8.7, .8); thump(9.45, .4); slide(9.42, 260, 520, .16, .07); pop(9.7); meow(9.75, 700, 1000, 780, .45, .032)
whoosh(10.85, .3); ding(11.0); meow(11.5, 720, 980, 800, .34, .028); slide(12.3, 420, 330, .18, .06); slide(12.95, 330, 760, .28, .06); slide(13.23, 760, 300, .3, .06); pop(13.0, .08); meow(13.5, 330, 300, 230, .3, .04)
# 结尾半秒收尾
mix = music + sfx; mix = mix[:N]; f = int(.35 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .7; mix = np.tanh(mix * 1.15); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
