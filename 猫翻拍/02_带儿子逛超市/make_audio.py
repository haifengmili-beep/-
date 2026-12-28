#!/usr/bin/env python3
"""《带儿子逛超市》原创配乐 + 音效: 120 BPM, 9 小节 = 18 秒. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 18.0, 0.5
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
# F 大调, 逛超市的轻快小调: 0-6.5 逛货架, 6.5-13 得意, 13-18 出门 (最满)
CH = [(53, 57, 60, 64), (50, 53, 57, 60), (55, 58, 62, 65), (48, 55, 58, 64), (53, 57, 60, 64), (46, 53, 58, 62), (48, 55, 58, 64), (53, 57, 60, 64), (53, 57, 60, 65)]
MEL = [[(72, .5), (77, .5), (76, .5), (77, .5), (81, 1), (77, 1)], [(74, .5), (77, .5), (76, .5), (74, .5), (72, 1), (69, 1)], [(70, .5), (74, .5), (77, .5), (79, .5), (77, .75), (74, .25), (70, 1)], [(72, .5), (76, .5), (79, .5), (82, .5), (81, .5), (79, .5), (76, 1)],
       [(81, .5), (81, .5), (84, .5), (81, .5), (77, 1), (72, 1)], [(82, .5), (81, .5), (79, .5), (77, .5), (74, 1), (77, 1)], [(79, .5), (76, .5), (79, .5), (82, .5), (84, 1), (88, 1)], [(81, .5), (84, .5), (89, .5), (84, .5), (81, 1), (84, 1)], [(89, .5), (84, .5), (81, .5), (84, .5), (89, 2)]]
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
[thump(.12 + i * .43, .07) for i in range(3)]; pop(.02, .06)                    # 走进来
pop(1.55); slide(1.5, 300, 620, .3, .05); meow(1.65, 760, 980, 820, .3, .028); thump(2.42, .16)       # 踮脚第一下
slide(2.5, 320, 760, .4, .055); pop(2.55); [slide(2.95 + i * .17, 700, 780, .1, .03) for i in range(5)]; meow(3.1, 820, 1050, 860, .35, .026)     # 第二下, 够得直抖
meow(2.85, 330, 300, 200, .55, .045); pop(2.75, .07); [thump(3.3 + i * .19, .1) for i in range(4)]; thump(4.02, .14)                     # 儿子叹气走过来
whoosh(3.8, .4, .14); pop(4.2, .1); whoosh(4.4, .5, .15); pop(4.45); ding(5.0); meow(5.05, 720, 1020, 820, .4, .032); slide(5.5, 330, 760, .28, .05); slide(5.8, 760, 300, .3, .05)
whoosh(6.35, .3); ding(6.5); pop(6.6); meow(7.0, 700, 950, 780, .4, .028); slide(7.55, 330, 760, .28, .06); slide(7.85, 760, 300, .3, .06)
whoosh(8.55, .3); [thump(8.8 + i * .317, .24) for i in range(6)]; [slide(8.75 + i * .634, 260, 200, .25, .04) for i in range(3)]; meow(9.3, 760, 640, 480, .6, .035); pop(9.3, .08); thump(10.42, .42); meow(10.5, 620, 540, 420, .4, .028)     # 一步一挪, 咚地放下
pop(10.95); meow(10.98, 330, 380, 280, .26, .05); whoosh(11.08, .35, .26); slide(11.1, 240, 760, .28, .08); thump(11.4, .36); ding(11.45, .06); meow(11.75, 740, 1040, 860, .34, .03); slide(11.95, 330, 700, .25, .045)
whoosh(12.85, .3); ding(13.0); [add(sfx, tone(m, .7, 4, 'ep'), 13.05 + i * .16, .06) for i, m in enumerate((88, 84, 77))]     # 门铃
[thump(13.2 + i * .604, .07) for i in range(8)]; pop(13.4, .08)
for t, a in ((13.45, 330), (13.7, 360), (13.95, 320), (14.2, 370), (14.5, 310)): meow(t, a, a * 1.12, a * .85, .2, .04)
whoosh(14.95, .4, .15); thump(15.35, .3); pop(15.1); meow(15.5, 700, 1000, 820, .5, .034); slide(15.5, 330, 760, .3, .055); slide(15.85, 760, 300, .35, .055)
# 结尾半秒收尾
mix = music + sfx; mix = mix[:N]; f = int(.35 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .7; mix = np.tanh(mix * 1.15); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
