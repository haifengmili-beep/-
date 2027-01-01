import os, sys, wave
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../毛发引擎')); import sea_time; at = sea_time.at   # at(段, 老时间) -> 成片秒数
import numpy as np
SR, TOTAL, BT = 44100, sea_time.DUR, .5
N = int(TOTAL * SR); music, sfx = np.zeros(N + 2 * SR), np.zeros(N + 2 * SR)
rng = np.random.default_rng(8); K = sea_time.START[5]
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
# ---- 海边段: G 大调尤克里里扫弦, 约 129 BPM (12 小节, 正好到夕阳)
B = K / 48; ORD = (0, 1, 2, 3, 4, 1, 2, 3, 4, 5, 2, 6); CH = [(43, 67, 71, 74), (40, 64, 67, 71), (48, 64, 67, 72), (50, 66, 69, 74), (43, 67, 71, 74), (48, 64, 67, 72), (50, 66, 69, 74)]
MEL = [[83, 0, 86, 83, 79, 0, 81, 83], [79, 0, 76, 0, 79, 83, 86, 0], [88, 0, 86, 84, 0, 79, 84, 0], [81, 0, 86, 0, 90, 86, 81, 0], [83, 0, 86, 83, 79, 0, 81, 83], [84, 86, 88, 0, 84, 86, 88, 0], [90, 0, 86, 0, 81, 0, 0, 0]]
for k, o_ in enumerate(ORD):
    ch = CH[o_]
    q = k * 4 * B; add(music, pluck(ch[0], .9), q, .28); add(music, pluck(ch[0] + 7, .9), q + 2 * B, .24)
    for u in (0, 1, 1.5, 2.5, 3, 3.5): [add(music, pluck(n + 0, .35), q + u * B + j * .012, .075) for j, n in enumerate(ch[1:])]
    for i, m in enumerate(MEL[o_]):
        if m: add(music, box(m, .9), q + i * B / 2, .10); add(music, pluck(m, .5), q + i * B / 2, .13)
    for i in range(8): k_ = tt(.05); add(music, rng.standard_normal(len(k_)) * np.exp(-k_ * 90), q + i * B / 2, .026 if i % 2 else .012)
# ---- 夕阳牵手: 每个和弦 1.3 秒
C2 = [(48, 60, 64, 67), (43, 59, 62, 67)]; M2 = [[(79, 0), (84, .33), (83, .66)], [(86, 0), (91, .4)]]
for k, ch in enumerate(C2):
    q = K + k * 1.3; [add(music, strings(m, 1.9), q - .15, .050) for m in (ch[0] + 12, *ch[1:], ch[2] + 12)]; add(music, piano(ch[0], 2.2), q, .15)
    for i in range(1, 4): add(music, piano(ch[i], 1.4), q + i * .25, .09)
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
[step(at(0, .45 + i * .62), .07) for i in range(2)]; pop(at(0, 1.1)); meow(at(0, 1.2), 300, 340, 260, .4, .045); meow(at(0, .3), 520, 480, 380, .5, .025); meow(at(0, 1.9), 500, 460, 360, .5, .022); whoosh(at(0, 2.75), .6, .2); pop(at(0, 3.4)); pop(at(0, 3.6)); whoosh(at(0, 3.85), .5, .22); thump(at(0, 4.5), .34); thump(at(0, 4.92), .2); pop(at(0, 5.35)); meow(at(0, 5.4), 680, 900, 760, .4, .045)   # 停下 -> 拎包 -> 背上颠一颠 -> 不累
def creak(t, d, f, v): k = tt(d); add(sfx, np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .25 * np.sin(np.pi * k / d))) / SR)) * (.5 + .5 * np.sin(2 * np.pi * 31 * k)) * np.sin(np.pi * k / d), t, v)
def cork(t, v): k = tt(.12); add(sfx, np.sin(2 * np.pi * np.cumsum(260 + 900 * k / .12) / SR) * np.exp(-k * 34), t, v); k = tt(.7); add(sfx, lp(rng.standard_normal(len(k)), 2) * np.exp(-k * 7), t + .06, v * .1)
def shutter(t): [add(sfx, rng.standard_normal(int(.03 * SR)) * np.exp(-tt(.03) * 160), t + o, .22) for o in (0, .07)]; beep(t - .12, 1900, .05, .02)
def jog(t, n, v=.05): [step(t + i * .085, v) for i in range(n)]
whoosh(at(1, 2.330), .35, .12); [creak(sea_time.START[1] + .05 + i * .48, .36, 170 + 28 * i, .022 + .005 * i) for i in range(4)]; meow(at(1, 2.750), 480, 760, 920, .8, .05); whoosh(at(1, 3.800), .4, .14); cork(at(1, 4.620), .5); ding(at(1, 4.750), .05); meow(at(1, 4.780), 700, 980, 860, .3, .04)   # 拧瓶盖
whoosh(at(2, 5.150), .3, .12); k = tt(2.1); add(sfx, (np.sin(2 * np.pi * 190 * k) * .25 + lp(rng.standard_normal(len(k)), 8)) * np.minimum(1, k / .2) * np.minimum(1, (2.1 - k) / .1), at(2, 5.45), .06); meow(at(2, 5.800), 760, 940, 700, .6, .035)   # 风扇
whoosh(at(3, 6.650), .3, .12); shutter(at(3, 7.420)); shutter(at(3, 8.040)); meow(at(3, 7.750), 760, 1080, 900, .3, .04)   # 拍照
x = tt(sea_time.START[5] - sea_time.START[4] + .05); [add(sfx, lp(rng.standard_normal(len(x)), 14) * (.6 + .4 * np.sin(2 * np.pi * f * x + p)) * np.minimum(1, x / .15) * np.minimum(1, (x[-1] - x) / .2), sea_time.START[4] - .03, .05) for f, p in ((1.7, 0), (2.9, 2))]; [meow(sea_time.START[4] + .1 + i * .5, f, f * 1.2, f * .9, .22, .008) for i, f in enumerate((420, 610, 350, 700, 480, 390, 640, 530, 360, 690, 450, 580))]   # 人群嘈杂
pop(at(4, 8.48)); meow(at(4, 8.52), 320, 540, 430, .42, .065); [step(at(4, 9.05 + i * .15), .06) for i in range(2)]; meow(at(4, 9.5), 760, 1000, 860, .25, .03); pop(at(4, 9.88)); meow(at(4, 9.92), 330, 560, 400, .5, .065); meow(at(4, 10.2), 820, 1040, 900, .22, .025)   # 到处找, 妈妈在人堆里冒头
beep(at(4, 10.46), 1180, .07, .05); beep(at(4, 10.54), 1570, .12, .05); [step(at(4, 10.76 + i * .14), .08) for i in range(4)]; whoosh(at(4, 11.3), .3, .14); whoosh(at(4, 11.58), .45, .22); meow(at(4, 11.62), 960, 640, 500, .4, .05); pop(at(4, 11.62)); thump(at(4, 12.06), .22); jog(at(4, 12.12), 9, .035); meow(at(4, 12.35), 300, 270, 220, .45, .045)   # 看见了 -> 走过去 -> 拽出来
ding(K, .05); [step(K + .1 + i * .32, .07) for i in range(9)]; meow(K + 1., 700, 900, 780, .4, .035)
mix = (music * 1.0 + sfx)[:N]; f = int(.8 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .8; mix = np.tanh(mix * 1.25); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
