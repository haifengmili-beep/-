#!/usr/bin/env python3
"""《我妈真的太唠叨了》原创配乐: 唠叨段越来越快的拨弦 -> 爸爸开口低音 -> 只剩心跳 -> 护妈妈转成钢琴弦乐 -> 秋裤又跳回俏皮. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 21.5, .5
N = int(TOTAL * SR); music, sfx = np.zeros(N + 2 * SR), np.zeros(N + 2 * SR)
rng = np.random.default_rng(8)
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
# ---- 0-5.7 唠叨段: 每个和弦重复, 越来越快越来越高
q, k, beat = 0., 0, .46
while q < 5.55:
    up = min(k // 4, 5); ch = [(48, 64, 67, 72), (45, 64, 69, 72), (50, 65, 69, 74), (43, 62, 67, 71)][(k // 2) % 4]; add(music, pluck(ch[0] + (7 if k % 2 else 0), .6), q, .26); [add(music, pluck(n + up, .3), q + beat / 2, .08) for n in ch[1:]]
    for h, m in enumerate(((79, 76), (79, 84), (81, 77), (83, 86))[k % 4]): add(music, pluck(m + up, .45), q + h * beat / 2, .20); add(music, box(m + up, .7), q + h * beat / 2, .04)
    for h in range(4): z = tt(.05); add(music, rng.standard_normal(len(z)) * np.exp(-z * 90), q + h * beat / 4, .018)
    q += beat; k += 1; beat = max(.27, beat * .965)
# ---- 7.0-9 妈妈小声; 9-11.4 爸爸: 大管一样的低音
for i, m in enumerate((67, 64, 60, 62)): add(music, pluck(m, .6), 7.1 + i * .42, .16)
for i, m in enumerate((38, 41, 38, 36, 38, 41, 43, 36)): add(music, pluck(m, .7), 8.9 + i * .31, .34); add(music, strings(m, .5), 8.9 + i * .31, .07)
# ---- 11.3-13.6 妈妈抱回白菜: 几个孤零零的八音盒音, 然后只剩心跳
for o, m in ((11.3, 76), (11.75, 72), (12.2, 69), (12.75, 64)): add(music, box(m, 2.0), o, .20); add(music, piano(m - 12, 1.8), o, .10)
[add(music, strings(m, 2.4), 11.3, .035) for m in (57, 60, 64)]
# ---- 13.75 站出来: F 大调, 钢琴 + 弦乐
C2 = [(41, 57, 60, 65), (43, 59, 62, 67), (45, 57, 60, 64), (41, 57, 60, 65)]; M2 = [[(81, 0), (84, .45), (86, .9)], [(86, 0), (83, .45), (79, .9)], [(84, 0), (81, .45), (76, .9)], [(77, 0), (81, .45), (84, .9)]]
for k, ch in enumerate(C2):
    q = 13.95 + k * 1.38; [add(music, strings(m, 1.9), q - .12, .058) for m in (ch[0] + 12, *ch[1:], ch[2] + 12)]; add(music, piano(ch[0], 2.2), q, .20)
    for i in range(1, 4): add(music, piano(ch[i], 1.4), q + i * .345, .10)
    for m, o in M2[k]: add(music, piano(m, 1.5), q + o, .23); add(music, piano(m + 12, 1.1), q + o + .006, .05)
# ---- 19.45 秋裤: 跳回俏皮
for i, (b_, m) in enumerate(((48, 79), (55, 84), (48, 83), (43, 79), (48, 84), (48, 0))): q = 19.5 + i * .30; add(music, pluck(b_, .6), q, .28); m and (add(music, pluck(m, .5), q, .22), add(music, box(m, .8), q, .04))
[add(music, pluck(m, .9), 21.05, .13) for m in (60, 64, 67, 72)]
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
for i, a in enumerate((0., .85, 1.65, 2.4, 3.1, 3.85)):   # 一样样往包里扔
    whoosh(max(0, a - .1), .45, .12); thump(a + .41, .22 + .05 * i); pop(a + .06, .07); meow(a + .10, 620 + 30 * i, 820 + 35 * i, 700 + 30 * i, .34, .045)
k = tt(.85); add(sfx, lp(rng.standard_normal(len(k)), 5) * (k / .85) ** 2, 4.95, .22)   # 憋气
meow(5.74, 430, 620, 380, 1.10, .20); thump(5.74, .5); k = tt(.6); add(sfx, lp(rng.standard_normal(len(k)), 3) * np.exp(-k * 6), 5.74, .10)
meow(7.35, 600, 660, 520, .5, .035); meow(8.0, 580, 600, 480, .5, .03)
[step(7.75 + i * .21, .12) for i in range(7)]; meow(9.05, 260, 330, 230, .5, .10); meow(9.6, 270, 320, 220, .5, .10); meow(10.32, 280, 350, 210, .85, .11); pop(9.0); pop(10.3)
meow(11.5, 520, 500, 380, .5, .035); whoosh(11.4, .6, .06)
for h in (12.45, 12.95, 13.40): thump(h, .42); thump(h + .16, .28)
whoosh(13.55, .4, .28); thump(13.80, .45); step(13.98, .2); meow(13.98, 420, 640, 400, 1.05, .20); ding(14.0, .05); k = tt(.35); add(sfx, np.sin(2 * np.pi * np.cumsum(500 + 900 * k / .35) / SR) * np.sin(np.pi * k / .35), 14.05, .05)
meow(15.47, 380, 420, 360, .5, .07); thump(16.05, .35); meow(16.06, 420, 500, 320, .55, .12); meow(17.02, 330, 300, 250, .3, .06); meow(17.42, 340, 310, 240, .4, .06); ding(17.5, .06)
pop(19.45, .14); whoosh(19.4, .5, .16); meow(19.55, 760, 980, 880, .7, .07); meow(20.65, 340, 330, 240, .45, .07); [meow(20.4 + i * .17, 300, 340, 280, .12, .035) for i in range(4)]
mix = (music * 1.0 + sfx)[:N]; f = int(.55 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .8; mix = np.tanh(mix * 1.25); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
