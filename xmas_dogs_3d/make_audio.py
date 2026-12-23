#!/usr/bin/env python3
"""全部程序合成: 每只狗用"声带脉冲 + 会动的共振峰"唱出旋律音高, 不用任何现成录音; 伴奏 = 雪橇铃 + 钢琴 + 拨弦 + 低音 + 钟琴."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
N = int(TOTAL * SR) + 3 * SR; rng = np.random.default_rng(5)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2)); voc = np.zeros((N, 2))
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(sig, t0, vol=1.0, pan=0.0, rev=0.25, bus=None):
    i0 = int(max(t0, 0) * SR); e = min(N, i0 + len(sig)); s = sig[:e - i0]; L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    for b, g in ((dry if bus is None else bus, 1), (wet, rev)): b[i0:e, 0] += s * vol * L * g; b[i0:e, 1] += s * vol * R * g
def fnoise(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X *= np.exp(-np.maximum(0, lo - f) / (lo * .25 + 1)) * np.exp(-np.maximum(0, f - hi) / (hi * .25)); x = np.fft.irfft(X, n); return x / (np.std(x) + 1e-9)

# ------------------------------------------------------------------ 狗叫歌手
#          八度  共振峰缩放 粗糙度 气声  长度  尾音(半音) 音量 声像  亮度
DOG = {"lead": (0, 1.22, .10, .10, .80, -2.0, .95, 0.0, 1.5), "cn": (0, 1.12, .20, .12, .78, -2.5, 1.0, -.1, 1.35), "jp": (0, 1.20, .06, .10, .62, 1.0, 1.0, .1, 1.5),
       "gb": (0, 1.32, .08, .10, .55, -1.5, 1.0, .1, 1.45), "fr": (0, 1.42, .03, .08, .70, 3.5, .95, -.1, 1.7), "de": (-12, .98, .16, .14, .82, -3.0, 1.15, -.1, 1.2),
       "us": (0, 1.18, .10, .14, .78, -2.0, .8, 0.0, 1.5), "mx": (12, 1.62, .02, .06, .50, 2.0, .62, .1, 2.0), "au": (0, 1.28, .10, .10, .75, -1.0, 1.0, .1, 1.4)}
def bark(f0, dur, sc, rough, air, tail, tilt, kind="wang"):
    """一声"汪": u -> a -> u 的口型; 音高很快滑到目标音, 保持住, 最后甩尾"""
    t = tt(dur + .05); n = len(t); u = t / dur
    semi = -5 * np.exp(-t / .016) + tail * np.clip((u - .72) / .28, 0, 1) ** 1.6; f = f0 * 2 ** (semi / 12); ph = 2 * np.pi * np.cumsum(f) / SR
    op = np.clip(t / .055, 0, 1) ** .8 * (1 - .65 * np.clip((u - .55) / .45, 0, 1)); F = [(420 + 560 * op) * sc, (820 + 820 * op) * sc, 3000 * sc, 4300 * sc]; BW = [150 * sc, 190 * sc, 330 * sc, 450 * sc]; G = [1, .75, .32, .14]
    x = np.zeros(n); K = max(4, min(30, int(11000 / f0)))
    for k in range(1, K + 1):
        fk = f * k; a = sum(g / (1 + ((fk - Fi) / b) ** 2) for g, Fi, b in zip(G, F, BW)) + (.35 if k == 1 else .02); x += a * k ** (-tilt * .45) * np.sin(ph * k + k * .7)
    x *= 1 + rough * np.sin(ph * .5) + rough * .6 * np.convolve(rng.standard_normal(n), np.ones(60) / 8, "same") * .2
    x += fnoise(n, 700 * sc, 2600 * sc) * air * (np.exp(-t / .03) * 1.0 + .18)
    env = np.clip(t / .014, 0, 1) * np.where(u < .6, 1 - .25 * u, .85 * np.exp(-(u - .6) * 5.5)) * np.clip((dur + .05 - t) / .03, 0, 1); x *= env; return x / (np.max(np.abs(x)) + 1e-9)
def awoo(f0, dur, sc=1.05):
    """哈士奇: 从下面滑上去, 颤音, 最后掉下来"""
    t = tt(dur); n = len(t); u = t / dur; semi = -9 * np.exp(-t / .16) + .45 * np.sin(2 * np.pi * 5.6 * t) * np.clip(t - .5, 0, 1) - 7 * np.clip((u - .86) / .14, 0, 1) ** 1.5; f = f0 * 2 ** (semi / 12); ph = 2 * np.pi * np.cumsum(f) / SR
    op = np.exp(-t / .22); F = [(400 + 420 * op) * sc, (760 + 500 * op) * sc, 2700]; x = np.zeros(n)
    for k in range(1, 18): x += (sum(g / (1 + ((f * k - Fi) / b) ** 2) for g, Fi, b in zip([1, .55, .12], F, [170, 200, 400])) + (.4 if k == 1 else .01)) * k ** -.5 * np.sin(ph * k)
    x += fnoise(n, 500, 1500) * .05; x *= np.clip(t / .09, 0, 1) * np.clip((dur - t) / .16, 0, 1); return x / np.max(np.abs(x))
def ho(dur, f0=118):
    t = tt(dur + .12); n = len(t); f = f0 * 2 ** ((2.5 * np.exp(-t / .05) - 3 * t / dur) / 12); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(n)
    for k in range(1, 26): x += sum(g / (1 + ((f * k - Fi) / b) ** 2) for g, Fi, b in zip([1, .6, .12, .05], [430, 800, 2400, 3200], [110, 130, 250, 300])) * k ** -.35 * np.sin(ph * k + k * .5)
    x *= np.clip((t - .045) / .03, 0, 1) * np.exp(-np.maximum(0, t - dur * .5) / (dur * .3)); x /= np.max(np.abs(x)); h = fnoise(n, 400, 1800) * np.exp(-((t - .035) / .03) ** 2) * .2; return x + h
prev = {}
for q in TL["notes"]:
    t, d, m, w, k = q["t"], q["d"], q["m"], q["who"], q["k"]
    if k == "ho": add(ho(d), t, .55 if t < 75 else .4, .15, .3, voc); continue
    if k == "awoo": add(awoo(mtof(m), d), t, .24 if t < 52 else (.12 if t < 65 else .36), 0, .5, voc); continue
    who = [w] if w != "all" else ["cn", "jp", "gb", "fr", "de", "us", "mx", "au"]
    for j, wn in enumerate(who):
        o, sc, ro, air, ln, tail, vol, pan, tilt = DOG[wn]; mm = m + o - (0 if wn != "mx" else 0); D = min(d * ln, .95); D = max(D, .17); v = .42 * vol * (1 if len(who) == 1 else .34)
        if len(who) > 1: pan = (j - 3.5) / 4.2
        if k == "hey": tail += 3; D = .3; mm = m + o + 5
        dt = 0 if len(who) == 1 else rng.uniform(-.012, .012); s = bark(mtof(mm) * 2 ** (rng.uniform(-.08, .08) / 12), D, sc, ro, air, tail, tilt); add(s, t + dt, v, pan, .22, voc)
        if wn == "us" and len(who) == 1:      # 三只金毛: 第二只低八度叠着, 最小的慢半拍
            add(bark(mtof(mm - 12), D, 1.0, .14, .12, -2, 1.3), t + .015, v * .75, -.4, .22, voc); add(bark(mtof(mm) * 1.004, D * .8, 1.42, .04, .1, 2, 1.7), t + .25, v * .6, .5, .25, voc)

# ------------------------------------------------------------------ 伴奏
def piano(m, d, v=1):
    f = mtof(m); t = tt(d + .5); x = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * t) * k ** -1.35 * np.exp(-t * (1.6 + .55 * k + f / 900)) for k in range(1, 9)); return x * np.clip(t / .003, 0, 1) * np.where(t > d, np.exp(-(t - d) * 14), 1) * v
def pizz(m): t = tt(.5); f = mtof(m); return sum(np.sin(2 * np.pi * f * k * t) / k ** 1.4 * np.exp(-t * (7 + 3.5 * k)) for k in range(1, 7)) * np.clip(t / .002, 0, 1)
def bell(m, d=1.6): t = tt(d); f = mtof(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + .15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * np.clip(t / .002, 0, 1) * np.exp(-t * 3.2)
def bass(m, d): t = tt(d); f = mtof(m); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t) + .15 * np.sin(6 * np.pi * f * t)) * np.clip(t / .008, 0, 1) * np.exp(-t * 2.6) * np.clip((d - t) / .04, 0, 1)
JF = [(3150, 1), (4420, .8), (5330, .9), (6710, .6), (7900, .5), (9300, .35)]
def jingle(d=.22, bright=1):
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f * rng.uniform(.985, 1.015) * t + rng.uniform(0, 6)) for f, a in JF for _ in range(2)); return x * np.clip(t / .004, 0, 1) * np.exp(-t * (16 / bright)) * .2 + fnoise(len(t), 6000, 11000) * np.exp(-t * 40) * .04
def kick(): t = tt(.2); return np.sin(2 * np.pi * (52 * t + 3.2 * (1 - np.exp(-t * 32)))) * np.exp(-t * 16)
CH = {"C": (48, [60, 64, 67]), "C7": (48, [58, 64, 67]), "F": (41, [60, 65, 69]), "D7": (50, [60, 62, 66]), "G": (43, [59, 62, 67]), "G7": (43, [59, 65, 67]), "Am": (45, [60, 64, 69]), "Fm": (41, [60, 65, 68])}
def bar(t, ch, lv):      # 一小节 4 拍; lv = 力度 / 编制
    ro, tr = CH[ch]
    for b in range(4):
        x = t + b * .5; add(jingle(), x, .20 * lv, .3, .2); add(jingle(.12), x + .25, .11 * lv, .35, .2)
        if b % 2 == 0: add(bass(ro if b == 0 else (ro + 7 if ro < 46 else ro - 5), .46), x, .34, 0, .05); add(kick(), x, .26 * lv, 0, .03)
        else:
            for i, m in enumerate(tr): add(piano(m, .22), x + i * .004, .085, -.25, .2)
        for h in (0, .25): add(pizz(tr[(b * 2 + (h > 0)) % 3] + 12), x + h, .075 * lv, -.45 + .3 * (h > 0), .25)
form = [["C", "C", "C", "C7", "F", "C", "D7", "G7"], ["C", "C", "C", "C7", "F", "C", "G7", "C"]]
for r, (t0, f) in enumerate([(15, form[0]), (31, form[1]), (55, form[1])]):
    for i, c in enumerate(f):
        if t0 + i * 2 >= 69 and r == 2: ro, tr = CH["C"]; [add(piano(m, 1.0), 69, .16, -.1, .4) for m in [36, 48] + tr + [72]]; add(bass(36, .9), 69, .4); add(jingle(.5, 2), 69, .35); break
        bar(t0 + i * 2, c, [.85, 1, 1.15][r])
for q in TL["notes"]:                                      # 钟琴轻轻托着旋律, 保证听得出是哪首歌
    if q["k"] == "wang" and 15 <= q["t"] < 71: add(bell(q["m"] + 12, 1.1), q["t"], .05 if q["who"] != "all" else .075, .25, .4); add(piano(q["m"], q["d"] * .8), q["t"], .05, .1, .25)
# 前奏 (镜1-3): 八音盒碎片; 间奏: Am F / F G7 渐强
for t, m in [(.5, 88), (1.0, 84), (1.5, 79), (3.8, 75), (4.3, 72)]: add(bell(m, 2), t, .10, .2, .6)
for t, c in [(0, "C"), (3.2, "Fm"), (5, "F"), (7, "G"), (9, "Am")]: [add(piano(m, 1.9), t + i * .09, .07, -.1, .5) for i, m in enumerate([CH[c][0]] + CH[c][1])]
for i, m in enumerate([72, 76, 79, 84, 83, 79, 86, 91]): add(bell(m, 1.4), 7.0 + i * .25, .06 + .006 * i, .3 * (-1) ** i, .6)
for i in range(8): add(jingle(.35, 1.6), 10.6 + i * .5, .24 + .012 * i, .2, .4)
for i, (m, d) in enumerate(zip([60, 64, 67, 72, 67, 64], [1.5] * 6)): add(piano(m, d), 10.1 + i * .5, .09, -.1, .5)
for i, m in enumerate([60, 64, 67, 71, 74, 77]): add(pizz(m), 13.0 + i * .125, .11, -.2, .3)
for i in range(4): t = tt(.05); add(np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 90), 13 + i * .5, .0 if i == 2 else .10)
for i, m in enumerate([67, 71, 74, 77, 79, 83]): add(pizz(m), 14.25 + i * .125, .11, .2, .3)
for t, c in [(47, "Am"), (49, "F"), (51, "F"), (53, "G7")]:
    ro, tr = CH[c]; add(bass(ro, 1.9), t, .3)
    for i in range(8): add(pizz(tr[i % 3] + (12 if i % 2 else 0)), t + i * .25, .07 + .004 * (t - 47), .3 * (-1) ** i, .4); add(jingle(), t + i * .25, (.03 if t < 51 else .05 + .02 * (t + i * .25 - 51)), .3, .3)
    for i, m in enumerate(tr): add(piano(m, 1.8), t + i * .03, .09, -.1, .5)
for i in range(14): add(bell([84, 86, 88, 91, 93, 96][i % 6] , 1.0), 49.4 + i * .11, .035, .5 * np.sin(i), .6)
# 结尾 (镜16): 温柔慢版
T0 = 74.0; b = .625
for i, (bt, d, m) in enumerate([(0, 1, 76), (1, 1, 76), (2, 2, 76), (4, 1, 76), (5, 1, 76), (6, 2, 76), (8, 1, 76), (9, 1, 79), (10, 1.5, 72), (11.5, .5, 74), (12, 3, 76)]): add(bell(m + 12, 2.2), T0 + bt * b * .82, .09, .15, .6)
for i, c in enumerate(["C", "F", "C", "G7", "C"]):
    t = T0 + i * 2.05
    for j, m in enumerate([CH[c][0]] + CH[c][1] + [CH[c][1][1] + 12]): add(piano(m, 2.0), t + j * .13, .10, -.1, .5)
for i, m in enumerate([60, 64, 67, 72, 76, 79, 84, 88]): add(bell(m + 12, 2.4), 82.2 + i * .1, .07, .1, .7)
for i in range(3): add(jingle(.6, 2.4), 82.2 + i * .45, .16 - .03 * i, .1, .6)
# ------------------------------------------------------------------ 音效
def whoosh(d, f0, f1, v, t0, pan=0):
    n = int(d * SR); t = tt(d)[:n]; x = np.zeros(n); u = t / d
    for i in range(12): f = (f0 * (f1 / f0) ** u) * (1 + .05 * i); x += np.sin(2 * np.pi * np.cumsum(f) / SR + rng.uniform(0, 6) + 3 * np.convolve(rng.standard_normal(n), np.ones(300) / 17, "same"))
    add(x / 12 * np.sin(np.pi * u) ** 1.4, t0, v, pan, .4)
def tick(t0, v=.05): add(bell(96, .9), t0, v, 0, .5); add(bell(103, .9), t0 + .05, v * .7, 0, .5)
s0 = tt(.5); add(fnoise(len(s0), 1200, 3500) * (s0 / .5) ** 2 * np.clip((.5 - s0) / .04, 0, 1), 1.95, .05, .2); a = bark(520, .22, 1.35, .05, .2, 4, 1.6); add(a, 2.0, .16, .2, .3); a = tt(.42)      # 阿——
add(fnoise(len(a), 1800, 7000) * np.exp(-a / .09) * np.clip(a / .008, 0, 1), 2.55, .20, .2, .35); add(bark(700, .28, 1.4, .2, .3, -7, 1.4), 2.56, .30, .2, .3)      # 嚏!
add(bark(330, .4, 1.1, .02, .2, -5, 1.6), 3.7, .10, .2, .4)
for i, m in enumerate([84, 88, 91, 96]): add(bell(m, 2.4), 6.0 + i * .06, .11, 0, .7)
whoosh(1.6, 300, 1800, .30, 7.6); whoosh(.35, 500, 1100, .2, 12.35); whoosh(.45, 300, 900, .25, 13.05); add(kick(), 13.5, .3)
for t0, n in TL["shots"][3:15]: tick(t0, .035)
whoosh(.5, 700, 1500, .16, 29.9)                                  # 贵宾转圈
def wave_(t0, d, v): x = tt(d); add(fnoise(len(x), 500, 3500) * np.sin(np.pi * x / d) ** 2, t0, v, .1, .2)
wave_(42.5, 2.0, .035); wave_(44.8, 2.2, .035)
for i in range(6): add(bell(91 + [0, 2, 4, 7, 9, 12][i], 1.2), 51.2 + i * .1, .06, .3 * (-1) ** i, .6)
for i, m in enumerate([88, 95, 100]): add(bell(m, 2), 52.0 + i * .05, .16, 0, .6)                 # 红鼻子亮
whoosh(1.5, 180, 1500, .45, 52.7, -.2); whoosh(2.2, 400, 1300, .22, 57.2); whoosh(2.4, 350, 1200, .20, 64.0)
for i in range(3): add(jingle(.5, 2), 64.4 + i * .5, .12, .3)
t = tt(.1); add(np.sin(2 * np.pi * (700 * t - 1800 * t * t)) * np.exp(-t * 22), 72.75, .16)       # 捂嘴 "噗"
whoosh(.7, 900, 250, .22, 73.6); add(kick(), 74.5, .45); add(kick(), 76.9, .25)
for i in range(9): x = tt(.07); add(fnoise(len(x), 2500, 9000) * np.exp(-x * 45), 78.0 + i * .085 + rng.uniform(0, .03), .06 + .03 * rng.random(), .1, .15)       # 拆纸
for i, m in enumerate([84, 88, 91, 96, 100]): add(bell(m, 1.6), 78.85 + i * .05, .08, 0, .6)
for i in range(5): x = tt(.12); add(np.sin(2 * np.pi * (380 * x + 1500 * x * x)) * np.exp(-x * 24) + fnoise(len(x), 1500, 4000) * np.exp(-x * 40) * .15, 80.65 + i * .36, .09, -.1, .15)      # 舔舔

# ------------------------------------------------------------------ 混音: 简单混响 + 人声(狗声)压伴奏 + 限幅
L = int(1.3 * SR); ir = np.stack([rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 5.2) for _ in range(2)], 1); ir[:400] *= np.linspace(0, 1, 400)[:, None]; M = 1 << int(np.ceil(np.log2(N + L)))
f = np.fft.rfftfreq(M, 1 / SR); lp = 1 / (1 + (f / 5200) ** 2) * (f / (f + 180)); rv = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], M) * np.fft.rfft(ir[:, c], M) * lp, M)[:N] for c in (0, 1)], 1) * .045
e = np.abs(voc).max(1); k = int(.05 * SR); e = np.convolve(e, np.ones(k) / k, "same"); duck = 1 - .28 * np.clip(e / .25, 0, 1)
mixd = dry * duck[:, None] + voc + rv; T = np.arange(N) / SR; stop = np.interp(T, [70.0, 70.12, 73.3, 73.5], [1, 0, 0, 1]); keep = voc + rv * .8      # 哈士奇拖长音: 音乐全停
mixd = mixd * stop[:, None] + (keep + 0) * (1 - stop[:, None]) * (np.interp(T, [72.3, 72.7], [1, 1]))[:, None]
mixd *= np.interp(T, [0, .05, TOTAL - 1.6, TOTAL - .05], [0, 1, 1, 0])[:, None]; mixd = mixd[:int(TOTAL * SR)]; mixd = np.tanh(mixd * 1.25); mixd *= .89 / np.abs(mixd).max()
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mixd * 32767).astype("<i2").tobytes())
V_ = voc[:int(TOTAL * SR)].mean(1); np.save(os.path.join(HERE, "output", "_voc.npy"), V_.astype("f4"))
