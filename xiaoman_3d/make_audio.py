#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, G 大调 / e 小调, 钢琴 + 弦乐 + 八音盒) -> output/_audio.wav.  没有旁白.
“喊小名”是两个往下落的音 (G-E); 前半段一直没人应, 58.6 秒他应声时才接上往上走的回答."""
import functools, json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(HERE, "timeline.json")))
SR = 44100; TOTAL = TL["dur"]; S = {n: t for t, n in TL["shots"]}; N = int((TOTAL + 6) * SR); rng = np.random.default_rng(7); pi2 = 2 * np.pi
mtof = lambda m: 440 * 2 ** ((m - 69) / 12); tt = lambda d: np.arange(int(d * SR)) / SR
wet, dry = np.zeros((2, N)), np.zeros((2, N)); fxw, fxd = np.zeros((2, N)), np.zeros((2, N))
def add(x, t, g=1.0, pan=0.0, rev=0.5, fx=False):
    i = int(max(0, t) * SR); x = x[: max(0, N - i)]; l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2); D, Wt = (fxd, fxw) if fx else (dry, wet)
    for c, k in ((0, l), (1, r)): D[c, i:i + len(x)] += x * g * k; Wt[c, i:i + len(x)] += x * g * k * rev
FX = lambda x, t, g=1.0, pan=0.0, rev=0.3: add(x, t, g, pan, rev, True)
def band(x, lo, hi): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / max(lo, 1)) ** 4)); return np.fft.irfft(X, len(x))
noise = lambda d, lo, hi: (lambda z: z / (np.std(z) + 1e-9))(band(rng.standard_normal(int(d * SR)), lo, hi))
def env(x, at, rl): t = np.arange(len(x)) / SR; return x * np.clip(np.minimum(t / at, (len(x) / SR - t) / rl), 0, 1)
@functools.lru_cache(None)
def piano(m, d=5.0, vel=0.8):
    f, t = mtof(m), tt(d); s = 0
    for k in range(1, 9): s = s + np.sin(pi2 * f * k * np.sqrt(1 + 0.0004 * k * k) * t) * (0.52 ** (k - 1)) * vel ** (k * 0.5) * np.exp(-t * (0.5 + 0.32 * k) * (f / 262) ** 0.4)
    return (s + 0.02 * noise(d, 200, 1800) * np.exp(-t * 60)) * np.minimum(1, t / 0.007) * np.minimum(1, (d - t) / 0.4)
@functools.lru_cache(None)
def strings(m, d, at=1.2, rl=1.6):
    f, t = mtof(m), tt(d); vib = 0.0022 * np.sin(pi2 * 5.0 * t) * np.minimum(1, t / 1.5); s = 0
    for dt in (-0.0025, 0.0, 0.003):
        ph = pi2 * np.cumsum(f * (1 + dt + vib)) / SR
        for k in range(1, 6): s = s + np.sin(k * ph + k * dt * 900) / k ** 1.8
    return s / 3 * np.clip(np.minimum(t / at, (d - t) / rl), 0, 1)

def box(m, d=2.4):   # 八音盒
    f, t = mtof(m), tt(d); return (np.sin(pi2 * f * t) * np.exp(-t * 2.4) + .35 * np.sin(pi2 * f * 3.01 * t) * np.exp(-t * 6)) * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .3)
# ------------------------------------------------ 音乐
MA = [((43, 55, 59, 62), [(0, 71, 1.5), (1.5, 74, .5), (2, 79, 2)]), ((42, 54, 57, 62), [(0, 78, 1), (1, 76, 1), (2, 74, 2)]),
      ((40, 55, 59, 64), [(0, 76, 1.5), (1.5, 74, .5), (2, 71, 2)]), ((48, 55, 60, 64), [(0, 72, 1), (1, 74, 1), (2, 76, 2)]),
      ((47, 55, 59, 62), [(0, 74, 1), (1, 79, 1), (2, 83, 2)]), ((48, 55, 60, 64), [(0, 81, 1.5), (1.5, 79, .5), (2, 76, 2)]),
      ((50, 57, 60, 66), [(0, 74, 1), (1, 76, 1), (2, 78, 1), (3, 81, 1)]), ((43, 55, 59, 62), [(0, 79, 4)])]
MI = [((40, 55, 59, 64), [(0, 71, 1), (1, 76, 1), (2, 79, 2)]), ((48, 55, 60, 64), [(0, 79, 1), (1, 74, 1), (2, 76, 2)]),
      ((45, 57, 60, 64), [(0, 76, 1), (1, 72, 1), (2, 69, 2)]), ((47, 54, 57, 63), [(0, 71, 2), (2, 75, 2)])]
def sect(t0, t1, seq, mel=1.0, arp=1.0, st=0.0, mb=0.0):   # 把几个小节正好铺满 t0..t1, 和切镜对齐
    bar = (t1 - t0) / len(seq); B = bar / 4
    for i, (c, ml) in enumerate(seq):
        t = t0 + i * bar
        for b, m, d in ml:
            h = rng.uniform(0, .012)
            if mel: add(piano(m, 4.6, .9), t + b * B + h, .19 * mel, .1, .8)
            if mb: add(box(m + 12), t + b * B + h, .07 * mb, .3, 1)
        if arp:
            for j, k in enumerate((0, 1, 2, 3, 2, 3, 2, 1)):
                add(piano(c[k] + (12 if k else 0), 3.2, .65), t + j * B / 2 + rng.uniform(0, .01), (.085 if j == 0 else .05) * arp, -.25 + .1 * k, .7)
        if st:
            for m in c: add(strings(m + (12 if m < 50 else 0), bar + 1.4), t - .1, .026 * st, .12 * ((m % 3) - 1), 1)
            if st > 1: add(strings(c[3] + 12, bar + 1.4), t - .1, .022 * st, .2, 1)
def call(t, g=1.0, up=0): add(piano(79 + up, 5, .8), t, .16 * g, .15, 1.4); add(piano(76 + up, 5, .8), t + .62, .17 * g, .15, 1.4)
def answer(t, g=1.0): add(piano(74, 5, .9), t, .17 * g, -.15, 1); add(piano(79, 6, .9), t + .55, .19 * g, -.15, 1)
def pad(ms, t, d, g): [add(strings(m, d, 1.0, 1.6), t, .026 * g, .1 * ((m % 3) - 1), 1) for m in ms]
sect(.08, S["call"], MI[:2], .95, .85, .5)
call(S["call"] + .1, .7); call(S["call"] + 1.75, .55); pad((52, 59, 64), S["call"], 4, .8)
sect(S["wide"], S["rise"], MI[2:], .8, .8, .6)
sect(S["rise"], S["iam"], MI[:1], .75, .9, .9)
call(S["iam"] + 1.0, .7); pad((48, 55, 60, 64), S["iam"], 3.4, .9)              # “我是”: 只留弦乐
sect(S["name"], S["shut"], [MA[3], MA[0]], .85, .85, .9)
sect(S["shut"], S["lost"], [MI[0], MI[1], MI[3]], .85, 1.0, .9)
sect(S["lost"], S["hear"], [MA[0], MA[1], MA[2], MA[3]], .65, .9, .5, mb=1.0)    # 小时候: 八音盒
call(S["hear"] + .35, .9); pad((52, 59, 64), S["hear"], 5.4, .6)
add(piano(60, 5), S["palm"] + .1, .12, 0, 1); add(piano(66, 5), S["palm"] + 1.3, .12, 0, 1)
answer(S["answer"] + .05, 1.25); sect(S["answer"], S["stop"], [MA[4]], .9, 1.1, 1.7)  # “哎——”: 全部打开
add(piano(79, 6, .6), S["stop"] + .9, .10, 0, 1.2); add(piano(74, 6, .6), S["stop"] + 2.0, .10, 0, 1.2)   # 喊声停了
sect(S["doctor"], S["hold"], [MA[6]], .6, .7, .6)
sect(S["hold"], S["night"], MA[:6], 1.0, .9, 1.2)
for t in (S["night"] + .2, S["here"] + .1): call(t, .75); answer(t + 1.75, .8)          # 一声喊, 一声应
pad((48, 55, 60, 64), S["night"], 5, .8); pad((55, 59, 62, 67), S["here"], 3.4, .8)
sect(S["field1"], S["dawn"], [MA[0], MA[1]], .85, 1.0, 1.0, mb=.9)
sect(S["dawn"], S["end"], [MA[5], MA[6]], 1.0, 1.0, 1.4)
E = S["end"]
for j, m in enumerate((43, 55, 62, 67, 71, 79)): add(piano(m, 6), E + j * .09, .12, 0, 1)
pad((55, 59, 62, 67), E, 5.6, 1.1); call(E + 1.9, .6); answer(E + 3.2, .7)
# ------------------------------------------------ 混响 + 母带
T = np.arange(N) / SR; L = int(2.6 * SR); t = np.arange(L) / SR; n = 1 << int(np.ceil(np.log2(N + L))); mix = np.zeros((2, N))
for c in range(2):
    ir = band(rng.standard_normal(L), 180, 5500) * np.exp(-t * 2.6) * np.minimum(1, t / .012); ir /= np.sqrt(np.sum(ir ** 2))
    mix[c] = dry[c] + .42 * np.fft.irfft(np.fft.rfft(wet[c], n) * np.fft.rfft(ir, n), n)[:N]
mix = (mix * np.interp(T, [0, TOTAL - 1.6, TOTAL], [1, 1, 0]))[:, : round(TOTAL * SR)]
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.9) * .62) * 1.0
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes())
m = mix.mean(0); P = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); print("300Hz 以上能量 %.0f%%" % (100 * P[f > 300].sum() / P.sum()))
ts = [s for s, _ in TL["shots"]] + [TOTAL]; print({n: round(float(20 * np.log10(np.sqrt(np.mean(mix[:, int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1) for (a, n), b in zip(TL["shots"], ts[1:])})
