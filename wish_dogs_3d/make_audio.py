#!/usr/bin/env python3
"""全部程序合成, 不用任何现成录音: "小狗语"配音 (照台词拼音和声调合成的奶声奶气咕哝) + 八音盒版 We Wish You a Merry Christmas (传统民歌, 公有领域) + 音效.
依赖: numpy, pypinyin"""
import json, os, wave
import numpy as np
from pypinyin import pinyin, Style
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


T0 = {n: t for t, n in TL["shots"]}; FZ = TL["freeze"]
# ------------------------------------------------------------------ 小狗语
#        基频 共振峰缩放 声调幅度 气声 音量 声像
VO = {"lead": (400, 1.26, .8, .10, 1.0, 0), "santa": (128, .86, .7, .12, 1.15, 0), "gb": (440, 1.32, 1.0, .10, .95, .05), "cn": (370, 1.18, 1.45, .12, 1.1, 0), "rel": (235, 1.0, 1.1, .10, .6, -.35),
      "mx": (590, 1.55, 1.0, .06, .8, 0), "jp": (300, 1.14, .45, .16, 1.0, 0), "de": (232, 1.0, .8, .16, 1.15, .05), "us": (400, 1.22, .9, .12, .7, 0), "us2": (560, 1.48, .9, .08, .85, -.3)}
VW = {"a": (900, 1400), "e": (560, 1250), "E": (500, 2050), "i": (320, 2500), "o": (540, 960), "u": (370, 800), "v": (320, 2100), "z": (400, 1500), "N": (280, 1150)}
FN = {"a": "a", "o": "o", "e": "e", "i": "i", "u": "u", "v": "v", "ai": "ai", "ei": "Ei", "ao": "ao", "ou": "ou", "an": "aN", "en": "eN", "ang": "aN", "eng": "eN", "ong": "oN", "er": "e", "ia": "ia", "ie": "iE", "iao": "iao", "iou": "iou", "iu": "iou", "ian": "iEN", "in": "iN", "iang": "iaN", "ing": "iN", "iong": "ioN", "ua": "ua", "uo": "uo", "uai": "uai", "uei": "uEi", "ui": "uEi", "uan": "uaN", "uen": "ueN", "un": "ueN", "uang": "uaN", "ueng": "ueN", "ve": "vE", "van": "vEN", "vn": "vN"}
TONE = {"1": [3, 3, 3], "2": [-1, .5, 3.5], "3": [-2.5, -5, -2], "4": [4.5, 1, -4.5], "5": [0, -1, -2.5]}
NOI = {"b": (.012, 300, 1500), "d": (.012, 2000, 5000), "g": (.018, 1200, 2600), "p": (.05, 500, 2500), "t": (.05, 2500, 6000), "k": (.055, 1200, 3000), "f": (.07, 1500, 7000), "h": (.06, 700, 2400), "x": (.085, 4000, 8000), "s": (.085, 5000, 10000), "sh": (.085, 2500, 6000), "z": (.04, 5000, 10000), "c": (.08, 5000, 10000), "zh": (.04, 2500, 6000), "ch": (.08, 2500, 6000), "j": (.04, 3500, 7500), "q": (.08, 3500, 7500)}
def syl(c, dur, who, mono=1.0):
    f0, sc, rg, air, _, _ = VO[who]; ini = pinyin(c, style=Style.INITIALS, strict=False)[0][0]; fin = pinyin(c, style=Style.FINALS_TONE3, strict=False, neutral_tone_with_five=True)[0][0]; tn = fin[-1] if fin[-1] in TONE else "5"; fin = fin.rstrip("12345").replace("ü", "v")
    vs = FN.get(fin, "a"); vs = "z" if fin == "i" and ini in ("z", "c", "s", "zh", "ch", "sh", "r") else vs; D = dur * 1.04; t = tt(D); n = len(t); u = t / D
    semi = np.interp(u, [0, .5, 1], TONE[tn]) * rg * mono; f = f0 * 2 ** (semi / 12) * (1 + .006 * np.sin(2 * np.pi * 6 * t)); ph = 2 * np.pi * np.cumsum(f) / SR; xs = np.linspace(.12, .88, len(vs)) if len(vs) > 1 else [0.5]
    F1 = np.interp(u, xs, [VW[v][0] for v in vs]) * sc; F2 = np.interp(u, xs, [VW[v][1] for v in vs]) * sc; F3 = 2900 * sc; x = np.zeros(n)
    for k in range(1, max(6, min(34, int(9500 / f0))) + 1): fk = f * k; x += (1 / (1 + ((fk - F1) / (110 * sc)) ** 2) + .6 / (1 + ((fk - F2) / (150 * sc)) ** 2) + .18 / (1 + ((fk - F3) / 300) ** 2) + (.3 if k == 1 else .015)) * k ** -.45 * np.sin(ph * k + .6 * k)
    x += fnoise(n, 800 * sc, 3200 * sc) * air * .5; nas = np.interp(u, xs, [.45 if v == "N" else 1 for v in vs]); on = .03 if ini in NOI else .045; env = np.clip(t / on, 0, 1) * np.clip((D - t) / (.07 if D > .16 else .04), 0, 1) * nas; x = x * env / (np.max(np.abs(x)) + 1e-9)
    if ini in ("m", "n", "l", "r"): x *= np.interp(t, [0, .035, .07], [.4, .5, 1])
    if ini in NOI: d, lo, hi = NOI[ini]; k = min(int(d * SR), n); z = fnoise(k, lo, min(hi, 11000)) * np.hanning(k * 2)[k // 2:k // 2 + k]; x[k // 2:] = x[:n - k // 2] if k // 2 else x; x[:k // 2] = 0; x[:k] += z * .10
    return x
def awoo(f0, dur, sc=1.05):
    """哈士奇: 从下面滑上去, 颤音, 最后掉下来"""
    t = tt(dur); n = len(t); u = t / dur; semi = -9 * np.exp(-t / .16) + .45 * np.sin(2 * np.pi * 5.6 * t) * np.clip(t - .5, 0, 1) - 7 * np.clip((u - .86) / .14, 0, 1) ** 1.5; f = f0 * 2 ** (semi / 12); ph = 2 * np.pi * np.cumsum(f) / SR
    op = np.exp(-t / .22); F = [(400 + 420 * op) * sc, (760 + 500 * op) * sc, 2700]; x = np.zeros(n)
    for k in range(1, 18): x += (sum(g / (1 + ((f * k - Fi) / b) ** 2) for g, Fi, b in zip([1, .55, .12], F, [170, 200, 400])) + (.4 if k == 1 else .01)) * k ** -.5 * np.sin(ph * k)
    x += fnoise(n, 500, 1500) * .05; x *= np.clip(t / .09, 0, 1) * np.clip((dur - t) / .16, 0, 1); return x / np.max(np.abs(x))
for l in TL["lines"]:
    w = l["who"]
    if w == "fi": add(awoo(415, l["t1"] - l["t0"]), l["t0"], .34, 0, .5, voc); continue
    if l["zh"].startswith("嘤"): t = tt(.42); f = 1150 * 2 ** ((3 * np.sin(np.pi * t / .42) - 5 * (t / .42) ** 3) / 12); p = 2 * np.pi * np.cumsum(f) / SR; add((np.sin(p) + .25 * np.sin(2 * p)) * np.clip(t / .03, 0, 1) * np.clip((.42 - t) / .1, 0, 1), l["t0"], .085, 0, .5, voc); continue
    mono = .2 if l["sh"] == "mine" else (.55 if l["sh"] in ("last",) else 1); vol = VO[w][4]
    for c, t0, d in l["ch"]:
        if not d: continue
        rv = .75 if l["sh"] == "bath" else .5 if l["sh"] == "last" else .2; loud = 1.25 if l["zh"].startswith("纯") else {"bath": .75, "last": .68}.get(l["sh"], 1); add(syl(c, d, w, mono), t0, .36 * vol * loud, VO[w][5], rv, voc)
        if w == "us": VO["_a"] = (300, 1.08, .8, .14, 1, 0); VO["_b"] = (520, 1.42, .9, .1, 1, 0); add(syl(c, d, "_a"), t0 + .02, .2, .4, .2, voc); add(syl(c, d, "_b"), t0 + .13, .15, -.4, .25, voc)
        if w == "rel": VO["_a"] = (165, .92, .9, .14, 1, 0); add(syl(c, d, "_a"), t0 + .05, .15, .4, .3, voc)
# ------------------------------------------------------------------ 乐器
def piano(m, d, v=1):
    f = mtof(m); t = tt(d + .5); x = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * t) * k ** -1.35 * np.exp(-t * (1.6 + .55 * k + f / 900)) for k in range(1, 9)); return x * np.clip(t / .003, 0, 1) * np.where(t > d, np.exp(-(t - d) * 14), 1) * v
def pizz(m): t = tt(.5); f = mtof(m); return sum(np.sin(2 * np.pi * f * k * t) / k ** 1.4 * np.exp(-t * (7 + 3.5 * k)) for k in range(1, 7)) * np.clip(t / .002, 0, 1)
def bell(m, d=1.6): t = tt(d); f = mtof(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + .15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * np.clip(t / .002, 0, 1) * np.exp(-t * 3.2)
def bass(m, d): t = tt(d); f = mtof(m); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t) + .15 * np.sin(6 * np.pi * f * t)) * np.clip(t / .008, 0, 1) * np.exp(-t * 2.6) * np.clip((d - t) / .04, 0, 1)
JF = [(3150, 1), (4420, .8), (5330, .9), (6710, .6), (7900, .5), (9300, .35)]
def jingle(d=.22, bright=1):
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f * rng.uniform(.985, 1.015) * t + rng.uniform(0, 6)) for f, a in JF for _ in range(2)); return x * np.clip(t / .004, 0, 1) * np.exp(-t * (16 / bright)) * .2 + fnoise(len(t), 6000, 11000) * np.exp(-t * 40) * .04
def kick(): t = tt(.2); return np.sin(2 * np.pi * (52 * t + 3.2 * (1 - np.exp(-t * 32)))) * np.exp(-t * 16)
def mbox(m, d=1.5): t = tt(d); f = mtof(m); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) * np.exp(-t * 5) + .22 * np.sin(2 * np.pi * f * 5.9 * t) * np.exp(-t * 18)) * np.clip(t / .0015, 0, 1) * np.exp(-t * 3.6)
B = .4; M = [(-1, 1, 67), (0, 1, 72), (1, .5, 72), (1.5, .5, 74), (2, .5, 72), (2.5, .5, 71), (3, 1, 69), (4, 1, 69), (5, 1, 69), (6, 1, 74), (7, .5, 74), (7.5, .5, 76), (8, .5, 74), (8.5, .5, 72), (9, 1, 71), (10, 1, 67), (11, 1, 67), (12, 1, 76), (13, .5, 76), (13.5, .5, 77), (14, .5, 76), (14.5, .5, 74), (15, 1, 72), (16, 1, 69), (17, .5, 67), (17.5, .5, 67), (18, 1, 69), (19, 1, 74), (20, 1, 71), (21, 2, 72),
     (23, 1, 67), (24, 1, 72), (25, 1, 72), (26, 1, 72), (27, 2, 71), (29, 1, 71), (30, 1, 72), (31, 1, 71), (32, 1, 69), (33, 2, 67), (35, 1, 74), (36, 1, 76), (37, 1, 74), (38, 1, 72), (39, 1, 79), (40, 1, 67), (41, .5, 67), (41.5, .5, 67), (42, 1, 69), (43, 1, 74), (44, 1, 71), (45, 2, 72)]
CH = {"C": (48, [60, 64, 67]), "F": (41, [60, 65, 69]), "D7": (50, [60, 62, 66]), "G": (43, [59, 62, 67]), "E7": (40, [59, 62, 68]), "Am": (45, [60, 64, 69]), "Fm": (41, [60, 65, 68]), "Dm": (50, [62, 65, 69])}
BAR = ["C", "F", "D7", "G", "E7", "Am", "F", "C", "C", "G", "Am", "G", "C", "G", "F", "C"]
def loop(t0, key, lv, mel="box", end=99, only=16):
    for b, d, m in M:
        if b >= only * 3 or t0 + b * B > end: continue
        x = t0 + b * B; add(mbox(m + 12 + key), x, .105 * lv, .15, .35)
        if mel == "both": add(piano(m + key, d * B), x, .055 * lv, -.2, .25)
    for i, c in enumerate(BAR[:only]):
        ro, tr = CH[c]
        for b in range(3):
            x = t0 + (i * 3 + b) * B
            if x > end: continue
            if b == 0: add(bass(ro + key, .5), x, .24 * lv, 0, .05); add(kick(), x, .10 * lv, 0, .03)
            else:
                for j, m in enumerate(tr): add(pizz(m + key), x + j * .004, .062 * lv, -.35 + .3 * j, .22)
            add(jingle(.16), x, (.12 if b else .17) * lv, .35, .2)
            if mel == "both": add(jingle(.1), x + B / 2, .07 * lv, .4, .2)
for i, m in enumerate([72, 76, 79, 76]): add(mbox(m + 12), .15 + i * .5, .07, .1, .5)                        # 镜1: 乖乖的八音盒
loop(4.1 + B, 0, .9); loop(4.1 + B + 48 * B, 2, 1.0, "both"); loop(4.1 + B + 96 * B, 5, 1.0, "both", 63.1)
# 镜11 叹气: 慢速小调; 镜12: 只有几个钢琴音; 镜13: 八音盒回来, 定格"咔"
for i, c in enumerate(["Am", "Dm", "Fm", "G"]):
    x = 63.5 + i * 1.75; ro, tr = CH[c]; add(bass(ro, 1.4), x, .16, 0, .15); [add(pizz(m), x + .44 * (j + 1), .09, -.3 + .3 * j, .4) for j, m in enumerate(tr)]
for i, m in enumerate([76, 74, 72, 71, 69]): add(mbox(m, 2), 63.5 + i * .875, .05, .2, .5)
for i, (m, d) in enumerate([(67, 1), (72, 1), (74, .5), (72, .5), (71, .5), (69, 1), (69, 1.4), (74, 1), (76, .5), (74, .5), (72, 1.2)]): add(piano(m, 1.6), T0["last"] + .45 + sum(q for _, q in [(67, 1), (72, 1), (74, .5), (72, .5), (71, .5), (69, 1), (69, 1.4), (74, 1), (76, .5), (74, .5), (72, 1.2)][:i]) * .7, .17, .05, .6)
for i, c in enumerate(["C", "F", "G", "C"]): add(piano(CH[c][0], 1.9), T0["last"] + 1.15 + i * 1.5, .10, -.1, .5); add(piano(CH[c][1][1], 1.7), T0["last"] + 1.5 + i * 1.5, .06, .1, .5)
loop(T0["mine"] + B * .6, 0, .85, "box", FZ)
# ------------------------------------------------------------------ 音效
def whoosh(d, f0, f1, v, t0, pan=0):
    n = int(d * SR); t = tt(d)[:n]; x = np.zeros(n); u = t / d
    for i in range(12): f = (f0 * (f1 / f0) ** u) * (1 + .05 * i); x += np.sin(2 * np.pi * np.cumsum(f) / SR + rng.uniform(0, 6) + 3 * np.convolve(rng.standard_normal(n), np.ones(300) / 17, "same"))
    add(x / 12 * np.sin(np.pi * u) ** 1.4, t0, v, pan, .4)

def nz(t0, d, lo, hi, v, shape="exp", pan=0, rev=.15): x = tt(d); e = np.exp(-x / d * 5) * np.clip(x / .003, 0, 1) if shape == "exp" else np.sin(np.pi * np.clip(x / d, 0, 1)) ** (.6 if shape == "flat" else 1.5); add(fnoise(len(x), lo, hi) * e, t0, v, pan, rev, sfx)
def ding(t0, v=.14, m=96): add(bell(m, 1.8), t0, v, 0, .6, sfx); add(bell(m + 7, 1.6), t0 + .05, v * .6, 0, .6, sfx)
def boing(t0, v=.2, f=220, up=1): t = tt(.38); add(np.sin(2 * np.pi * np.cumsum(f * (1 + up * t / .38 + .12 * np.sin(2 * np.pi * 22 * t))) / SR) * np.exp(-t * 8) * np.clip(t / .004, 0, 1), t0, v, 0, .2, sfx)
def pop(t0, v=.2, f=420): t = tt(.12); add(np.sin(2 * np.pi * (f * t + 2600 * t * t)) * np.exp(-t * 30), t0, v, 0, .15, sfx)
sfx = np.zeros((N, 2)); S = T0
for n in list(S)[1:-1]: ding(S[n], .045)
g = S["good"]; whoosh(.6, 400, 1500, .14, 2.2); ding(2.3, .2); pop(2.78, .16)
g = S["mail"]; nz(g + .1, .3, 700, 1800, .035, "s"); add(kick(), g + .46, .5, -.3, .2, sfx); whoosh(1.4, 250, 1100, .3, g + .8, -.2); nz(g + .9, 1.7, 900, 7000, .10, "s", -.1)
for i in range(120): nz(g + .9 + 1.5 * rng.random() ** .8, .05, 1500, 8000, .05 + .04 * rng.random(), pan=rng.uniform(-.6, .5))
boing(g + 2.75, .24, 200); [nz(g + 2.8 + rng.random() * .8, .05, 2000, 8000, .05) for _ in range(26)]; pop(g + 3.02, .1)
g = S["sofa"]; whoosh(.4, 500, 1200, .10, g + 5.1); nz(g + 5.3, .3, 300, 1400, .05, "s", .3)
g = S["post"]; [nz(g + .05 + i * .2, .05, 800, 3500, .06, pan=-.4) for i in range(6)]; [add(kick(), g + 1.45 + i * .16, .22, -.4, .2, sfx) for i in range(3)]
t = tt(1.0); add(np.sin(2 * np.pi * np.cumsum(90 - 45 * t) / SR) * .6 * np.sin(np.pi * t) + fnoise(len(t), 80, 400) * .15 * np.sin(np.pi * t), g + 2.7, .16, .4, .1, sfx); nz(g + 3.35, .22, 2400, 3200, .03, "s", .4)
for x in (3.62, 3.8): t = tt(.12); add((np.sign(np.sin(2 * np.pi * 440 * t)) + np.sign(np.sin(2 * np.pi * 554 * t))) * .3 * np.sin(np.pi * t / .12), g + x, .07, .45, .25, sfx)
for i, m in enumerate([84, 88, 91, 96, 100]): add(bell(m, 1.1), g + 3.7 + i * .05, .05, 0, .5, sfx)
[boing(g + 5.1 + i * .33, .10, 300 + 60 * (i % 2), .4) for i in range(4)]
g = S["yard"]
for x, v in ((4.25, .7), (6.05, 1.0)): add(kick(), g + x, .8 * v, 0, .15, sfx); nz(g + x, .2, 150, 900, .10 * v)
for f, a in ((196, 1), (311, .6), (447, .5), (610, .35), (905, .2)): t = tt(2.0); add(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * 2.4) * np.clip(t / .004, 0, 1), g + 6.05, .07, 0, .5, sfx)
g = S["wolf"]; nz(g, 6, 250, 700, .035, "flat", .1, .3); whoosh(.55, 300, 900, .10, g + 3.35); whoosh(.35, 1300, 400, .10, g + 4.6); pop(g + 5.02, .08, 300)
g = S["bath"]
for x in (.15, 1.0, 1.8, 2.45): t = tt(.12); add(np.sin(2 * np.pi * (900 * t + 5200 * t * t)) * np.exp(-t * 38), g + x, .09, .3, 1.0, sfx)
nz(g + 3.45, 2.6, 1800, 8500, .055, "flat", .2, .4); nz(g + 3.72, .35, 300, 1200, .10); boing(g + 3.72, .12, 180, -.6)
g = S["rain"]; nz(g - .05, 6.1, 1200, 9000, .032, "flat", 0, .1); [nz(g + rng.random() * 5.8, .03, 2500, 7000, .035, pan=rng.uniform(-.8, .8)) for _ in range(70)]
for i in range(12): nz(g + .2 + i * .39, .13, 350, 2200, .13, pan=.1); t = tt(.09); add(np.sin(2 * np.pi * (320 * t + 2600 * t * t)) * np.exp(-t * 42), g + .24 + i * .39, .10, .1, .15, sfx)
g = S["balls"]; [add(kick(), g + .1 + i * .225, .13, -.3 + .3 * (i % 3), .1, sfx) for i in range(13)]; pop(g + 3.12, .28, 300); boing(g + 3.15, .12, 260)
g = S["husky"]; nz(g + .05, .3, 1800, 8000, .07, "s"); nz(g + 4.1, .28, 1800, 8000, .06, "s"); ding(g + 6.0, .13)
g = S["sigh"]; nz(g + .25, .5, 900, 3200, .035, "s", 0, .3); nz(g + .8, 1.15, 350, 1500, .11, "s", 0, .35); [nz(g + 4.35 + i * .17, .05, 500, 1800, .10, pan=.5) for i in range(7)]; [add(jingle(.2), g + 4.35 + i * .34, .14, .4, .2, sfx) for i in range(4)]
for x in (5.85, 6.45): nz(g + x, .12, 200, 900, .16, pan=.2); pop(g + x, .10, 240)
g = S["last"]; nz(g + .25, 1.1, 1800, 6000, .035, "s"); nz(g + 1.85, .35, 2000, 8000, .05, "s"); [add(bell(m, 2.2), g + 5.2 + i * .16, .04, .2, .7, sfx) for i, m in enumerate([84, 88, 91, 96])]
g = S["mine"]; whoosh(.4, 900, 350, .12, g + .55); nz(g + .95, .4, 120, 700, .22); nz(g + 1.2, .75, 400, 1600, .07, "s"); [nz(g + 1.75 + i * .1, .07, 500, 2000, .04, pan=-.3) for i in range(5)]; boing(g + 2.35, .22, 240); whoosh(1.1, 300, 700, .05, g + 3.5)
# ------------------------------------------------------------------ 混音
L = int(1.3 * SR); ir = np.stack([rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 5.2) for _ in range(2)], 1); ir[:400] *= np.linspace(0, 1, 400)[:, None]; MM = 1 << int(np.ceil(np.log2(N + L)))
f = np.fft.rfftfreq(MM, 1 / SR); lp = 1 / (1 + (f / 5200) ** 2) * (f / (f + 180)); rv = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], MM) * np.fft.rfft(ir[:, c], MM) * lp, MM)[:N] for c in (0, 1)], 1) * .045
e = np.abs(voc).max(1); k = int(.08 * SR); e = np.convolve(e, np.ones(k) / k, "same"); duck = 1 - .5 * np.clip(e / .12, 0, 1); T = np.arange(N) / SR; gate = np.ones(N)
for a, b in [(19.5, 20.75), (34.85, 37.2), (52.3, 54.05), (58.25, 60.7)]: gate *= np.interp(T, [a - .03, a + .05, b, b + .12], [1, 0, 0, 1])     # 补刀前: 音乐也跟着停
gate *= (T < FZ); mix = dry * (duck * gate)[:, None] * .95 + voc + sfx + rv * (.35 + .65 * gate)[:, None]
mix[int(FZ * SR):] = 0; t = tt(.09); ck = (fnoise(len(t), 900, 5000) * np.exp(-t * 90) + np.sin(2 * np.pi * 210 * t) * np.exp(-t * 60)) * .3; i0 = int(FZ * SR); mix[i0:i0 + len(ck)] += ck[:, None]     # 咔
for i, m in enumerate([84, 88, 91, 96]): b = bell(m, 2.0); i0 = int((FZ + .5 + i * .07) * SR); q = b[:N - i0]; mix[i0:i0 + len(q)] += (q * .07)[:, None]
mix *= np.interp(T, [0, .04, TOTAL - .8, TOTAL - .05], [0, 1, 1, 0])[:, None]; mix = mix[:int(TOTAL * SR)]; mix = np.tanh(mix * 1.7); mix *= .89 / np.abs(mix).max()
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
r = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)
sh = TL["shots"] + [[TOTAL, "end"]]
for (a, n), (b, _) in zip(sh, sh[1:]): print(f"{n:6} {r(a, b):6.1f} dB")
