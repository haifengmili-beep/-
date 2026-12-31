import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 15., .5
N = int(TOTAL * SR); music, sfx = np.zeros(N + 2 * SR), np.zeros(N + 2 * SR)
rng = np.random.default_rng(8); K = 7.2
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
# ---- 海边段: G 大调尤克里里扫弦, 133 BPM 左右 (每拍 .45 秒, 16 拍 = 7.2 秒)
B = .45; CH = [(43, 67, 71, 74), (40, 64, 67, 71), (48, 64, 67, 72), (50, 66, 69, 74)]
MEL = [[83, 0, 86, 83, 79, 0, 81, 83], [79, 0, 76, 0, 79, 83, 86, 0], [88, 0, 86, 84, 0, 79, 84, 0], [81, 0, 86, 0, 90, 86, 81, 0]]
for k, ch in enumerate(CH):
    q = k * 4 * B; add(music, pluck(ch[0], .9), q, .28); add(music, pluck(ch[0] + 7, .9), q + 2 * B, .24)
    for u in (0, 1, 1.5, 2.5, 3, 3.5): [add(music, pluck(n + 0, .35), q + u * B + j * .012, .075) for j, n in enumerate(ch[1:])]
    for i, m in enumerate(MEL[k]):
        if m: add(music, box(m, .9), q + i * B / 2, .10); add(music, pluck(m, .5), q + i * B / 2, .13)
    for i in range(8): k_ = tt(.05); add(music, rng.standard_normal(len(k_)) * np.exp(-k_ * 90), q + i * B / 2, .026 if i % 2 else .012)
# ---- 回忆 + 夕阳段: 每个和弦 1.3 秒
C2 = [(43, 59, 62, 67), (47, 59, 62, 66), (40, 55, 59, 64), (48, 60, 64, 67), (50, 57, 62, 66), (43, 59, 62, 67)]; M2 = [[(79, 0), (83, .65)], [(81, 0), (78, .65), (74, .98)], [(83, 0), (81, .33), (79, .65), (83, .98)], [(86, 0), (81, .65), (78, .98)], [(79, 0), (84, .33), (83, .65), (81, .98)], [(83, 0), (86, .5), (91, .85)]]
for k, ch in enumerate(C2):
    q = K + k * 1.3; [add(music, strings(m, 1.9), q - .15, .050) for m in (ch[0] + 12, *ch[1:], ch[2] + 12)]; add(music, piano(ch[0], 2.2), q, .15)
    for i in range(1, 4): add(music, piano(ch[i], 1.4), q + i * .325, .09)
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
x = np.arange(N + 2 * SR) / SR; w = lp(rng.standard_normal(N + 2 * SR), 9) - lp(rng.standard_normal(N + 2 * SR), 60) * .5; sfx += w * (.035 + .075 * np.sin(np.pi * x / 4.1) ** 4)   # 海浪一阵一阵
def gull(t, v): [meow(t + i * .22, 1500, 1750, 1250, .18, v) for i in range(3)]
[step(i * .33 / .52 + .15, .07) for i in range(5)]; pop(.2); meow(.3, 300, 340, 260, .3, .04); pop(1.35); meow(1.4, 680, 900, 760, .35, .04); meow(2.0, 760, 980, 700, .4, .035); gull(2.5, .010)
def creak(t, d, f, v): k = tt(d); add(sfx, np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .25 * np.sin(np.pi * k / d))) / SR)) * (.5 + .5 * np.sin(2 * np.pi * 31 * k)) * np.sin(np.pi * k / d), t, v)
def creak(t, d, f, v): k = tt(d); add(sfx, np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .25 * np.sin(np.pi * k / d))) / SR)) * (.5 + .5 * np.sin(2 * np.pi * 31 * k)) * np.sin(np.pi * k / d), t, v)
def cork(t, v): k = tt(.12); add(sfx, np.sin(2 * np.pi * np.cumsum(260 + 900 * k / .12) / SR) * np.exp(-k * 34), t, v); k = tt(.7); add(sfx, lp(rng.standard_normal(len(k)), 2) * np.exp(-k * 7), t + .06, v * .1)
whoosh(2.85, .4, .12); [creak(3.02 + i * .48, .36, 150 + 28 * i, .020 + .005 * i) for i in range(4)]; meow(3.55, 520, 640, 560, .3, .035); meow(4.25, 480, 760, 920, .75, .05); whoosh(5.05, .4, .14); cork(5.87, .5); ding(5.98, .05); meow(6.0, 700, 980, 860, .3, .04); whoosh(6.2, .3, .08)
ding(7.15, .05); [creak(7.22 + i * .42, .3, 260 + 30 * i, .012) for i in range(3)]; meow(7.9, 900, 1250, 1400, .45, .035); meow(8.6, 1000, 1400, 1150, .4, .04); cork(9.66, .4); meow(9.8, 1100, 1550, 1300, .3, .04); ding(10.35, .045)
pop(11.25); meow(11.3, 640, 780, 860, .4, .04); [thump(12.86 + i * .952, .06) for i in range(2)]; meow(12.75, 700, 860, 740, .5, .03); ding(13.15, .055); gull(14.0, .006)
mix = (music * 1.0 + sfx)[:N]; f = int(.55 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .8; mix = np.tanh(mix * 1.25); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
