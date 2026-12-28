#!/usr/bin/env python3
"""《带儿子逛超市》原创配乐 + 音效: 120 BPM, 8 小节 = 16 秒. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 16.0, 0.5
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
# F 大调, 逛超市的轻快小调: 0-6 逛货架, 6-11.5 得意, 11.5-16 出门 (最满)
CH = [(53, 57, 60, 64), (50, 53, 57, 60), (55, 58, 62, 65), (48, 55, 58, 64), (53, 57, 60, 64), (46, 53, 58, 62), (48, 55, 58, 64), (53, 57, 60, 65)]
MEL = [[(72, .5), (77, .5), (76, .5), (77, .5), (81, 1), (77, 1)], [(74, .5), (77, .5), (76, .5), (74, .5), (72, 1), (69, 1)], [(70, .5), (74, .5), (77, .5), (79, .5), (77, .75), (74, .25), (70, 1)], [(72, .5), (76, .5), (79, .5), (82, .5), (81, .5), (79, .5), (76, 1)],
       [(81, .5), (81, .5), (84, .5), (81, .5), (77, 1), (72, 1)], [(82, .5), (81, .5), (79, .5), (77, .5), (74, 1), (77, 1)], [(79, .5), (76, .5), (79, .5), (82, .5), (84, 1), (88, 1)], [(89, .5), (84, .5), (81, .5), (84, .5), (89, 2)]]
sw = lambda b: b + (0.08 if abs(b % 1 - .5) < 1e-6 else 0)     # 八分音符带一点摇摆
for k, ch in enumerate(CH):
    q = k * 4 * BT; sigh = False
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
pop(.02, .06); pop(1.5); [whoosh(1.72 + i * .4, .22, .1) for i in range(4)]; [thump(2.08 + i * .4, .2) for i in range(4)]     # 蹦着够
for t, a in ((.6, 700), (1.55, 820), (1.95, 760), (2.6, 840)): meow(t, a, a * 1.3, a * 1.05, .26, .026)
meow(2.35, 330, 300, 200, .6, .045); pop(2.35, .07)                 # 儿子叹气
slide(3.15, 300, 620, .3, .06); thump(3.6, .28); whoosh(3.72, .5, .16)          # 轻松拿下
pop(4.1); ding(4.75); meow(4.8, 720, 1020, 820, .4, .032)
whoosh(5.85, .3); ding(6.0); pop(6.1); meow(6.5, 700, 950, 780, .4, .028); slide(7.05, 330, 760, .28, .06); slide(7.35, 760, 300, .3, .06)
whoosh(8.35, .3); ding(8.5); pop(8.8, .08); meow(8.75, 760, 640, 480, .6, .035); [thump(8.7 + i * .33, .2) for i in range(4)]
pop(9.8); meow(9.85, 330, 360, 270, .28, .045); slide(10.0, 260, 540, .2, .07); thump(10.28, .32); meow(10.6, 740, 1040, 860, .34, .03); slide(10.65, 330, 700, .25, .045)
whoosh(11.35, .3); ding(11.5); [add(sfx, tone(m, .7, 4, 'ep'), 11.55 + i * .16, .06) for i, m in enumerate((88, 84, 77))]     # 门铃
pop(11.95, .08)
for t, a in ((12.0, 330), (12.25, 360), (12.5, 320), (12.75, 370), (13.0, 310)): meow(t, a, a * 1.12, a * .85, .2, .04)
whoosh(13.3, .4, .15); thump(13.72, .3); pop(13.45); meow(13.85, 700, 1000, 820, .5, .034); slide(13.8, 330, 760, .3, .055); slide(14.15, 760, 300, .35, .055)
# 结尾半秒收尾
mix = music + sfx; mix = mix[:N]; f = int(.35 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .7; mix = np.tanh(mix * 1.15); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
