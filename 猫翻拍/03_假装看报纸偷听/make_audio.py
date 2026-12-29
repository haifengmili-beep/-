#!/usr/bin/env python3
"""《儿子接电话 妈妈假装看报纸》原创配乐 + 音效: 128 BPM, 8 小节 = 15 秒. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 15.0, 60 / 128
N = int(TOTAL * SR); music, sfx = np.zeros(N + SR), np.zeros(N + SR)
rng = np.random.default_rng(5)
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
# C 小调偷偷摸摸的拨弦小调; 9.3-11.0 被发现时音乐停住只剩钟表, 之后变快变滑稽, 最后大调收尾
sw = lambda b: b + (0.08 if abs(b % 1 - .5) < 1e-6 else 0)
CH = [(48, 55, 60, 64), (45, 52, 57, 60), (48, 55, 60, 63), (44, 51, 56, 60), (43, 50, 55, 59), None, (48, 55, 60, 63), (43, 50, 55, 59)]
MEL = [[(76, .5), (79, .5), (84, 1), (83, .5), (79, .5), (76, 1)], [(72, .5), (76, .5), (81, 1), (79, .5), (76, .5), (72, 1)], [(72, .5), (0, .5), (75, .5), (0, .5), (74, .5), (72, .5), (67, 1)], [(68, .5), (0, .5), (72, .5), (0, .5), (71, .5), (72, .5), (75, 1)], [(74, .5), (0, .5), (74, .5), (75, .5), (77, .5), (79, .5), (83, 1)], None,
       [(84, .5), (79, .5), (75, .5), (79, .5), (84, .5), (87, .5), (86, .5), (84, .5)], [(83, .5), (79, .5), (74, .5), (79, .5), (83, 1), (91, 1)]]
for k, ch in enumerate(CH):
    q = k * 4 * BT
    if ch is None: continue
    sneak = 2 <= k <= 4
    for b in range(4):
        if not sneak or b % 2 == 0: kick(q + b * BT, .36 if b % 2 == 0 else .24)
        if b % 2 and not sneak: clap(q + b * BT, .11)
        for h in (0, .5): hat(q + sw(b + h) * BT, .02 if h == 0 else .04)
        add(music, tone((ch[0] if b % 2 == 0 else ch[1]) - (0 if sneak else 12), .3 if sneak else .42, 9 if sneak else 5, 'bass'), q + b * BT, .24)
        for m in ch[1:]: add(music, tone(m + 12, .16, 16, 'tri'), q + sw(b + .5) * BT, .035)
    b = 0
    for m, d in MEL[k]:
        if m: add(music, tone(m, max(.25, d * BT * 1.2), 7 if sneak else 4, 'mar'), q + sw(b) * BT, .15); add(music, tone(m + 12, .2, 11, 'ep'), q + sw(b) * BT, .03)
        b += d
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
def tick(t, f=1900, v=.07): k = tt(.05); add(sfx, np.sin(2 * np.pi * f * k) * np.exp(-k * 120), t, v)
def paper(t, d=.3, v=.3): k = tt(d); g = np.repeat(rng.random(int(d * 90) + 1), SR // 90 + 1)[:len(k)] ** 2; add(sfx, (noise(d) - noise(d, 5)) * g * np.sin(np.pi * k / d) ** .5, t, v)
def talk(t0, t1, f, v=.03):
    t = t0
    while t < t1: a = f * rng.uniform(.9, 1.15); meow(t, a, a * 1.1, a * .85, .17, v); t += rng.uniform(.2, .3)
pop(.02, .06); paper(.12, .3, .16); talk(.55, 2.3, 340); slide(2.35, 500, 720, .15, .03)
talk(3.4, 5.1, 340); [(slide(t, 300, 520, .22, .05), thump(t + .33, .2)) for t in (3.35, 4.35)]      # 屁股挪两下
talk(5.35, 6.4, 820, .02)                                                      # 电话那头的声音
whoosh(5.5, .9, .1); ding(6.45, .1); slide(6.4, 400, 1100, .3, .06); talk(6.8, 8.5, 340); [thump(6.6 + i * .62 + j * .16, .14) for i in range(4) for j in (0, 1)]   # 心跳
k_ = tt(.35); add(sfx, noise(.35, 3) * np.sin(2 * np.pi * np.cumsum(900 - 2000 * k_) / SR) * np.sin(np.pi * k_ / .35), 9.22, .5)   # 唱片一刮
[tick(9.7 + i * .33, 1900 if i % 2 else 1500) for i in range(4)]; meow(9.98, 300, 340, 400, .35, .05)
whoosh(10.7, .3, .3); paper(10.74, .32, .5); pop(11.0); talk(11.05, 11.85, 720, .024); paper(11.3, .5, .1)
[meow(12.04 + i * .2, 320 - i * 12, 330 - i * 12, 290 - i * 14, .18, .045) for i in range(5)]; add(sfx, tone(43, .9, 4, 'bass'), 12.5, .22); slide(12.52, 900, 300, .4, .05)
whoosh(13.1, .45, .28); paper(13.12, .5, .5); ding(13.6, .08); talk(13.98, 14.6, 740, .026); slide(14.0, 330, 760, .28, .05); slide(14.3, 760, 300, .3, .05)
# 结尾半秒收尾
mix = music + sfx; mix = mix[:N]; f = int(.35 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .7; mix = np.tanh(mix * 1.15); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
