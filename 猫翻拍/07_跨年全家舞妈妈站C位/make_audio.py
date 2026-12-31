#!/usr/bin/env python3
"""《跨年全家舞 妈妈非要站C位》原创配乐 (120 拍/分, 每拍 0.5 秒, 跟舞步对齐):
0-10.5 欢快舞曲越来越满 -> 冲镜头鼓点滚奏 -> 13 秒唱片刹车 -> 八音盒和钢琴 -> 16.9 皇冠 -> 舞曲回来, 更亮. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 20., .5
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
# ------------------------------------------------ 舞曲: C G Am F
CH = [(48, (60, 64, 67)), (43, (59, 62, 67)), (45, (60, 64, 69)), (41, (60, 65, 69))]
RIFF = [[(0, 79), (.5, 76), (1, 79), (1.5, 81), (2, 84), (3, 81), (3.5, 79)], [(0, 74), (.5, 79), (1, 83), (2, 81), (2.5, 79), (3, 74)], [(0, 76), (.5, 72), (1, 76), (1.5, 79), (2, 81), (3, 79), (3.5, 76)], [(0, 77), (.5, 81), (1, 84), (2, 83), (2.5, 81), (3, 79)]]
def groove(b0, b1, lv, up=0, st=0):
    for b in range(b0, b1):
        r, ch = CH[((b + st) // 4) % 4]; q = b * BT; add(dance, kick(), q, .50); (b % 2) and add(dance, clap(), q, .34); [add(dance, hat(), q + h * BT / 4, (.035, .02, .07, .02)[h]) for h in range(4)]
        for h, o in ((0, 0), (.5, 12), (.75, 7)): add(dance, bass(r - 12 + o + up, .22), q + h * BT, .30)
        [add(dance, pluck(n + up, .22), q + BT / 2, .15) for n in ch]
        if lv > 1: [add(dance, brass(n + up, .16), q + h * BT, .035) for n in ch for h in (.5,)]
        if (b + st) % 4 == 0 or b == b0:
            for o, m in RIFF[((b + st) // 4) % 4]:
                if b + o - (b + st) % 4 * 0 < b1: add(dance, box(m + up, .6), q + o * BT, .13); add(dance, pluck(m + up, .35), q + o * BT, .15); lv > 1 and add(dance, brass(m + up, .24), q + o * BT, .06); lv > 2 and add(dance, box(m + 12 + up, .5), q + o * BT, .05)
groove(0, 8, 1); groove(8, 14, 2); groove(14, 21, 3, 2, 2); groove(21, 26, 3, 4, 3)
for i in range(16): z = 2 ** 0; add(dance, clap(), 12.0 + i * .0625, .06 + .016 * i)
for i in range(24): add(dance, hat(), 11.0 + i * .0833, .02 + .004 * i)
# 13 秒: 唱片刹车 -> 后面整段舞曲被切断
i0, i1 = int(12.95 * SR), int(13.40 * SR); seg = dance[int(12.5 * SR):int(12.95 * SR)].copy(); n = i1 - i0; ph = np.cumsum(np.linspace(1, .02, n) ** 1.3); dance[i0:] = 0; dance[i0:i1] = np.interp(ph, np.arange(len(seg)), seg) * np.linspace(1, .5, n)
# ------------------------------------------------ 13.6-17 安静
for o, m in ((13.65, 76), (14.05, 72), (14.45, 69), (14.95, 67), (15.35, 64)): add(soft, box(m, 2.), o, .20); add(soft, piano(m - 12, 1.8), o, .10)
[add(soft, strings(m, 2.6), 13.9, .035) for m in (57, 60, 64)]
for o, r, ch, ml in ((15.75, 41, (57, 60, 65), ((72, 0), (77, .3), (81, .6))), (16.45, 43, (59, 62, 67), ((79, 0), (83, .25), (86, .45)))): [add(soft, strings(m, 1.3), o - .1, .06) for m in (r + 12, *ch)]; add(soft, piano(r, 1.6), o, .22); [add(soft, piano(m, 1.3), o + a, .24) for m, a in ml]
b1 = len(dance); groove(34, 40, 3, 0, 2)
for o in (17., 19.5): [add(soft, strings(m, 1.6 if o < 18 else .5), o, .04) for m in (60, 64, 67, 72)]
[add(dance, brass(m, .5), 19.5, .07) for m in (60, 64, 67, 72, 76)]; [add(dance, box(m, 1.), 19.5 + i * .04, .10) for i, m in enumerate((84, 88, 91, 96))]
r = np.zeros(len(soft))
for d, g in ((.031, .30), (.047, .24), (.071, .19), (.113, .13), (.179, .09)): n = int(d * SR); r[n:] += (soft + .35 * dance)[:-n] * g
soft += lp(r, 5) * .8
# ------------------------------------------------ 音效
def meow(t, f0, f1, f2, d, v):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .012 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR; br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); add(sfx, sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .6), (3, .35), (4, .15))) * np.sin(np.pi * x) ** .6, t, v)
def whoosh(t, d=.5, v=.2): k = tt(d); add(sfx, lp(rng.standard_normal(len(k)), 11) * np.sin(np.pi * k / d) ** 2, t, v * 2)
def boing(t, v=.2): k = tt(.45); add(sfx, np.sin(2 * np.pi * np.cumsum(190 + 160 * np.exp(-k * 5) * np.sin(2 * np.pi * 13 * k) + 120 * np.exp(-k * 14)) / SR) * np.exp(-k * 7), t, v)
def thump(t, v=.3): k = tt(.22); add(sfx, np.sin(2 * np.pi * np.cumsum(60 + 120 * np.exp(-k * 40)) / SR) * np.exp(-k * 18), t, v)
def ding(t, v=.06): [add(sfx, box(m, 1.6), t + i * .05, v) for i, m in enumerate((89, 93, 96, 101))]
def boom(t, v): k = tt(1.1); add(sfx, lp(rng.standard_normal(len(k)), 26) * np.exp(-k * 5) * 2.2 + hp(rng.standard_normal(len(k)), 3) * np.exp(-k * 3.5) * (rng.random(len(k)) > .985) * .5, t, v)
def step(t, v=.1): k = tt(.10); add(sfx, (lp(rng.standard_normal(len(k)), 7) + .5 * np.sin(2 * np.pi * 130 * k)) * np.exp(-k * 45), t, v)
for a, f in ((5.0, 1.), (6.0, .8)): whoosh(a - .25, .35, .16); boing(a, .26); thump(a, .5); meow(a + .06, 420 * f, 560 * f, 330 * f, .45, .12)
meow(4.25, 640, 860, 700, .4, .06); meow(5.45, 680, 900, 740, .4, .06); whoosh(6.85, 1.05, .16); [whoosh(a, .3, .10) for a in (8.3, 9.3, 9.8, 10.3)]; meow(8.4, 330, 310, 230, .5, .06)
[step(10.6 + i * .2, .18) for i in range(9)]; meow(10.8, 700, 1000, 860, .5, .11); meow(11.55, 760, 1100, 940, .55, .13); meow(12.1, 340, 380, 280, .5, .08)
meow(13.3, 560, 600, 470, .5, .06); [step(14.1 + i * .17, .12) for i in range(6)]; meow(14.55, 560, 540, 420, .55, .045); meow(15.78, 380, 430, 350, .45, .08); [step(16. + i * .17, .12) for i in range(5)]
whoosh(16.7, .35, .10); ding(17.0, .11); thump(17.0, .4); meow(17.15, 680, 920, 800, .6, .08); [boom(17.28 + i * .34, .10 + .05 * (i % 3 == 0)) for i in range(8)]; [boom(i * .72, .035) for i in range(1, 17)]
mix = (dance * .85 + soft * 1.05 + sfx)[:N]; f = int(.35 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .8; mix = np.tanh(mix * 1.15); mix *= .8 / np.abs(mix).max(); os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
