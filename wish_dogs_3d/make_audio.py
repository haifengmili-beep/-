#!/usr/bin/env python3
"""只有配乐 (不要说话声, 不要音效): 八音盒版 We Wish You a Merry Christmas (传统民歌, 公有领域), 全部程序合成. 依赖: numpy"""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
N = int(TOTAL * SR) + 3 * SR; rng = np.random.default_rng(5)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(sig, t0, vol=1.0, pan=0.0, rev=0.25, bus=None):
    i0 = int(max(t0, 0) * SR); e = min(N, i0 + len(sig)); s = sig[:e - i0]; L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    for b, g in ((dry if bus is None else bus, 1), (wet, rev)): b[i0:e, 0] += s * vol * L * g; b[i0:e, 1] += s * vol * R * g
def fnoise(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X *= np.exp(-np.maximum(0, lo - f) / (lo * .25 + 1)) * np.exp(-np.maximum(0, f - hi) / (hi * .25)); x = np.fft.irfft(X, n); return x / (np.std(x) + 1e-9)


T0 = {n: t for t, n in TL["shots"]}; FZ = TL["freeze"]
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
for i, m in enumerate([72, 76, 79, 84, 79, 76, 74, 71, 67, 71]): add(mbox(m + 12, 2), .03 + i * B, .10, .15, .45)     # 镜1
for i, (ro, tr) in enumerate([CH["C"], CH["C"], CH["G"]]): add(bass(ro, .9), .03 + i * 3 * B, .16, 0, .1); [add(pizz(m), .03 + (i * 3 + 1 + j % 2) * B, .06, -.3 + .3 * j, .3) for j, m in enumerate(tr)]
loop(4.1 + B, 0, .9); loop(4.1 + B + 48 * B, 2, 1.0, "both"); loop(4.1 + B + 96 * B, 5, 1.0, "both", 63.1); loop(4.1 + B + 144 * B, 5, 1.0, "both", 63.1)
# 镜11 叹气: 慢速小调; 镜12: 只有几个钢琴音; 镜13: 八音盒回来, 定格"咔"
for i, c in enumerate(["Am", "Dm", "Fm", "G"]):
    x = 63.5 + i * 1.75; ro, tr = CH[c]; add(bass(ro, 1.4), x, .16, 0, .15); [add(pizz(m), x + .44 * (j + 1), .09, -.3 + .3 * j, .4) for j, m in enumerate(tr)]
for i, m in enumerate([76, 74, 72, 71, 69]): add(mbox(m, 2), 63.5 + i * .875, .05, .2, .5)
for i, (m, d) in enumerate([(67, 1), (72, 1), (74, .5), (72, .5), (71, .5), (69, 1), (69, 1.4), (74, 1), (76, .5), (74, .5), (72, 1.2)]): add(piano(m, 1.6), T0["last"] + .05 + sum(q for _, q in [(67, 1), (72, 1), (74, .5), (72, .5), (71, .5), (69, 1), (69, 1.4), (74, 1), (76, .5), (74, .5), (72, 1.2)][:i]) * .7, .17, .05, .6)
for i, c in enumerate(["C", "F", "G", "C"]): add(piano(CH[c][0], 1.9), T0["last"] + .75 + i * 1.5, .10, -.1, .5); add(piano(CH[c][1][1], 1.7), T0["last"] + 1.1 + i * 1.5, .06, .1, .5)
loop(T0["mine"] + B * .6, 0, .85, "box", FZ)
# ------------------------------------------------------------------ 混音
L = int(1.3 * SR); ir = np.stack([rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 5.2) for _ in range(2)], 1); ir[:400] *= np.linspace(0, 1, 400)[:, None]; MM = 1 << int(np.ceil(np.log2(N + L)))
f = np.fft.rfftfreq(MM, 1 / SR); lp = 1 / (1 + (f / 5200) ** 2) * (f / (f + 180)); rv = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], MM) * np.fft.rfft(ir[:, c], MM) * lp, MM)[:N] for c in (0, 1)], 1) * .045
T = np.arange(N) / SR; gate = np.ones(N)
for a, b in [(19.85, 20.75), (53.05, 54.05)]: gate *= np.interp(T, [a - .03, a + .05, b, b + .12], [1, 0, 0, 1])     # 补刀前音乐停一拍 (没有人声, 停久了像坏了)
gate *= (T < FZ); lift = np.interp(T, [0, 63.0, 63.5, 70.4, 70.6, 77.4, 77.7], [1, 1, 1.5, 1.5, 1.25, 1.25, 1.1]); mix = dry * (gate * lift)[:, None] + rv * (.35 + .65 * gate)[:, None]
mix[int(FZ * SR):] = 0; t = tt(.09); ck = (fnoise(len(t), 900, 5000) * np.exp(-t * 90) + np.sin(2 * np.pi * 210 * t) * np.exp(-t * 60)) * .3; i0 = int(FZ * SR); mix[i0:i0 + len(ck)] += ck[:, None]     # 咔
for i, m in enumerate([84, 88, 91, 96]): b = bell(m, 2.0); i0 = int((FZ + .5 + i * .07) * SR); q = b[:N - i0]; mix[i0:i0 + len(q)] += (q * .07)[:, None]
mix *= np.interp(T, [0, .04, TOTAL - .8, TOTAL - .05], [0, 1, 1, 0])[:, None]; mix = mix[:int(TOTAL * SR)]; mix *= 10 ** (-17 / 20) / np.sqrt(np.mean(mix ** 2)); mix = np.tanh(mix * 1.1) / 1.1; mix *= min(1, .89 / np.abs(mix).max())
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
r = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)
sh = TL["shots"] + [[TOTAL, "end"]]
for (a, n), (b, _) in zip(sh, sh[1:]): print(f"{n:6} {r(a, b):6.1f} dB")
