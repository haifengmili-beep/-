#!/usr/bin/env python3
"""程序合成配乐 + 环境声 -> output/_audio.wav. 没有旁白和配音.
70 BPM 慢钢琴 (原创旋律, D 大调). 开头和结尾是同一段旋律; 两次安静: “你爷爷不会用” 之后 / “第一天就知道” 之后."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(HERE, "timeline.json")))
SR = 44100; S = {}; a = 0.0
for s in TL["scenes"]: S[s["n"]] = a; a += s["d"]
TOTAL = a; N = int((TOTAL + 6) * SR); rng = np.random.default_rng(3); pi2 = 2 * np.pi
mtof = lambda m: 440 * 2 ** ((m - 69) / 12); tt = lambda d: np.arange(int(d * SR)) / SR
wet, dry = np.zeros((2, N)), np.zeros((2, N)); fxw, fxd = np.zeros((2, N)), np.zeros((2, N))
def add(x, t, g=1.0, pan=0.0, rev=0.5, fx=False):
    i = int(max(0, t) * SR); x = x[: max(0, N - i)]; l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2); D, Wt = (fxd, fxw) if fx else (dry, wet)
    for c, k in ((0, l), (1, r)): D[c, i:i + len(x)] += x * g * k; Wt[c, i:i + len(x)] += x * g * k * rev
FX = lambda x, t, g=1.0, pan=0.0, rev=0.3: add(x, t, g, pan, rev, True)
def band(x, lo, hi): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / max(lo, 1)) ** 4)); return np.fft.irfft(X, len(x))
noise = lambda d, lo, hi: (lambda z: z / (np.std(z) + 1e-9))(band(rng.standard_normal(int(d * SR)), lo, hi))
def env(x, at, rl): t = np.arange(len(x)) / SR; return x * np.clip(np.minimum(t / at, (len(x) / SR - t) / rl), 0, 1)
def piano(m, d=5.0, vel=0.8):
    f, t = mtof(m), tt(d); s = 0
    for k in range(1, 9): s = s + np.sin(pi2 * f * k * np.sqrt(1 + 0.0004 * k * k) * t) * (0.52 ** (k - 1)) * vel ** (k * 0.5) * np.exp(-t * (0.5 + 0.32 * k) * (f / 262) ** 0.4)
    return (s + 0.02 * noise(d, 200, 1800) * np.exp(-t * 60)) * np.minimum(1, t / 0.007) * np.minimum(1, (d - t) / 0.4)
def strings(m, d, at=1.2, rl=1.6):
    f, t = mtof(m), tt(d); vib = 0.0022 * np.sin(pi2 * 5.0 * t) * np.minimum(1, t / 1.5); s = 0
    for dt in (-0.0025, 0.0, 0.003):
        ph = pi2 * np.cumsum(f * (1 + dt + vib)) / SR
        for k in range(1, 6): s = s + np.sin(k * ph + k * dt * 900) / k ** 1.8
    return s / 3 * np.clip(np.minimum(t / at, (d - t) / rl), 0, 1)
# ------------------------------------------------ 音乐
B = 60 / 70; BAR = 4 * B
MEL = [[(0, 78, 1.5), (1.5, 76, .5), (2, 74, 2)], [(0, 76, 1), (1, 73, 1), (2, 69, 2)], [(0, 74, 1.5), (1.5, 73, .5), (2, 71, 1), (3, 74, 1)], [(0, 71, 1), (1, 69, 1), (2, 67, 2)],
       [(0, 69, 1), (1, 74, 1), (2, 78, 2)], [(0, 79, 1.5), (1.5, 78, .5), (2, 76, 2)], [(0, 73, 1), (1, 76, 1), (2, 74, 1), (3, 73, 1)], [(0, 74, 4)]]
CH = [(50, 57, 62, 66), (49, 57, 61, 64), (47, 54, 59, 62), (43, 55, 59, 62), (42, 54, 57, 62), (40, 55, 59, 64), (45, 55, 61, 64), (50, 57, 62, 66)]
MN = [(47, 54, 59, 62), (43, 55, 59, 62), (50, 57, 62, 66), (45, 57, 61, 64), (47, 54, 59, 62), (40, 55, 59, 64), (43, 55, 59, 62), (42, 54, 58, 61)]
MMEL = [[(0, 66, 2), (2, 71, 2)], [(0, 74, 3), (3, 73, 1)], [(0, 69, 4)], [(0, 73, 2), (2, 71, 2)], [(0, 71, 2), (2, 74, 2)], [(0, 76, 2), (2, 74, 2)], [(0, 71, 3), (3, 74, 1)], [(0, 73, 4)]]
def bar(t, i, mel=1.0, arp=1.0, st=0.0, minor=False, hi=0, stop=1e9):
    c, ml = (MN if minor else CH)[i % 8], (MMEL if minor else MEL)[i % 8]
    for b, m, d in ml:
        if mel and t + b * B < stop: h = rng.uniform(0, 0.012); add(piano(m + hi, 4.8, 0.85), t + b * B + h, 0.15 * mel, 0.12, 0.8)
    if arp:
        for j, k in enumerate((0, 1, 2, 3, 2, 1, 2, 1)):
            if t + j * B / 2 < stop: add(piano(c[k], 3.6, 0.6), t + j * B / 2 + rng.uniform(0, 0.01), (0.105 if j == 0 else 0.055) * arp, -0.2 + 0.08 * k, 0.7)
    if st and t < stop:
        for m in c: add(strings(m, BAR + 1.6), t - 0.1, 0.024 * st, 0.1 * ((m % 3) - 1), 1)
        if st > 1.1: add(strings(c[3] + 12, BAR + 1.6), t - 0.1, 0.016 * st, 0.2, 1)
def run(t0, t1, i0=0, **k):   # 从 t0 铺到 t1, 返回下一个小节的时间
    i = 0
    while t0 + i * BAR < t1 - 0.5: bar(t0 + i * BAR, i0 + i, stop=t1, **k); i += 1
    return t0 + i * BAR
H = S["hook"]; T0 = 1.75
for b, m, _ in MEL[0]: add(piano(m, 5), T0 + b * B, 0.17, 0, 1)           # 开头: 钢琴单音
run(T0 + BAR, S["oldvoice"] + 0.2, 1, mel=0.9, arp=0.75)
O = S["oldvoice"]; run(O + 0.3, O + 3.4, 2, mel=0, arp=0.6)
for dt, m in ((3.6, 86), (4.5, 81), (5.4, 78), (6.4, 81)): add(piano(m, 4, 0.4), O + dt, 0.06, 0.2, 1.2)       # 旧语音: 很高很轻
for m in (50, 57, 62): add(strings(m, 5, 1.5, 2), O + 3.2, 0.022, 0, 1)
WH = S["who"]
for dt, m in ((0.3, 59), (1.4, 62), (2.5, 66), (3.6, 64), (4.7, 62)): add(piano(m, 4), WH + dt, 0.11, 0, 0.9); add(piano(m - 12, 4), WH + dt, 0.07, 0, 0.9)
run(S["bed"] - 0.6, S["clues"] + 0.1, 0, mel=0.95, arp=0.8, st=0.9)
C = S["clues"]
for i in range(int(9.4 / (B / 2))):                                       # 破绽: 轻轻的断音, 有点好奇
    c = CH[(2, 5, 6, 0)[(i // 8) % 4]]; x = piano(c[(0, 2, 1, 3, 2, 3, 1, 2)[i % 8]] + 12, 0.55, 0.6); add(x, C + 0.1 + i * B / 2, 0.075, 0.1, 0.6)
    if i % 8 == 0: add(piano(c[0], 3, .6), C + 0.1 + i * B / 2, 0.11, 0, 0.6)
R = S["rental"]; n = run(R + 0.3, R + 7.1, 0, mel=0.55, arp=0.6, minor=True); n = run(n, S["send"] + 5.6, 2, mel=0.95, arp=0.85, st=1.2, minor=True); run(n, S["stairs"] - 0.6, 6, mel=0.8, arp=0.7, st=0.9, minor=True)
n = run(S["stairs"] + 0.5, S["visit"] - 0.2, 0, mel=1.0, arp=0.85, st=0.9); run(max(n, S["visit"]), S["thumb"] - 0.1, 2, mel=0.9, arp=0.9)
Q0 = S["thumb"] + 5.7; run(S["thumb"] + 0.2, Q0, 5, mel=0.5, arp=0.7)      # 第一次安静: 从 Q0 开始
add(piano(38, 6, .6), S["thumb"] + 8.7, 0.16, 0, 1); add(piano(62, 5, .5), S["thumb"] + 9.4, 0.07, 0, 1)
K = S["known"]
for dt, m in ((0.3, 59), (1.7, 57), (3.2, 55), (4.6, 54)): add(piano(m, 4), K + dt, 0.11, 0, 0.9); add(piano(m + 7, 4, .5), K + dt + B / 2, 0.06, 0.1, 0.9)
n = run(K + 8.3, S["balcony"] - 0.2, 0, mel=1.0, arp=0.9, st=1.3)          # 第二次安静: 6..8.3
Y = S["balcony"]; run(Y + 0.2, Y + 0.2 + 3 * BAR, 0, mel=1.05, arp=0.55, st=0.5)   # 结尾: 回到开头那段旋律
E0 = Y + 0.2 + 3 * BAR
for b, m in ((0, 71), (1, 69), (2, 73), (3, 76)): add(piano(m, 5), E0 + b * B * 1.1, 0.13, 0, 1)
for j, m in enumerate((38, 50, 57, 62, 66, 74)): add(piano(m, 7), E0 + 4.6 * B + j * 0.13, 0.12, 0, 1)
for m in (50, 57, 62, 66): add(strings(m, 5.5, 1.5, 3), E0 + 4.4 * B, 0.016, 0, 1)
# ------------------------------------------------ 环境声
def ding(t0, g=0.16): t = tt(1.5); FX((np.sin(pi2 * 1175 * t) * np.exp(-t * 6) + 0.5 * np.sin(pi2 * 2350 * t) * np.exp(-t * 9)), t0, g, 0, 0.6); FX(np.sin(pi2 * 1568 * t) * np.exp(-t * 4.5), t0 + 0.09, g, 0, 0.6)
def tick(t0, g, f=1500): t = tt(0.05); FX((np.sin(pi2 * f * t) + noise(0.05, 1500, 7000) * 0.3) * np.exp(-t * 130), t0, g, 0.1, 0.2)
def cloth(t0, d, g): t = tt(d); FX(noise(d, 500, 4000) * np.sin(np.pi * t / d) ** 2, t0, g)
def clink(t0, g=0.03): t = tt(0.5); FX(sum(np.sin(pi2 * f * t) * np.exp(-t * q) for f, q in ((3100, 22), (4720, 30), (6900, 45))), t0, g, rng.uniform(-.3, .3), 0.5)
def bed(n, d, lo, hi, g, wob=0): x = noise(d, lo, hi); FX(env(x * (1 + wob * np.interp(tt(d), np.linspace(0, d, 14), rng.uniform(-1, 1, 14))), 0.4, 0.4), n, g, 0, 0.1)
ding(0.75, 0.22)
bed(S["tea"], 6.6, 500, 3200, 0.010, 0.4); [FX(env(np.sin(pi2 * f * tt(1.7)) * noise(1.7, 5, 40) * 0.3, .1, .2), S["tea"] + 0.5, 0.012) for f in (520, 760)]; clink(S["tea"] + 3.3, 0.04); clink(S["tea"] + 5.0, 0.04)
bed(S["voice"], 10.2, 120, 900, 0.017, 0.7); tick(S["voice"] + 0.35, 0.06, 900); tick(S["voice"] + 8.05, 0.06, 1200)
for i in range(5): cloth(O + 0.05 + i * 0.5, 0.25, 0.02)
tick(O + 2.95, 0.08, 1100); x = noise(3.0, 400, 3000); cr = (rng.random(len(x)) > 0.9996) * rng.uniform(1, 6, len(x)); FX(env(x * 0.6 + band(cr * 30, 600, 5000), 0.05, 0.1), O + 3.1, 0.016); tick(O + 6.15, 0.05, 800); tick(O + 6.95, 0.08, 1100)
cloth(WH + 0.8, 0.5, 0.03)
for q in (0.52, 1.17, 1.82): tick(WH + 3.1 + q, 0.09)
tick(WH + 3.1 + 2.65, 0.1, 900); ding(WH + 3.1 + 3.35)
ding(S["bed"] + 3.2, 0.10); cloth(S["bed"] + 5.4, 0.8, 0.03)
ding(C + 0.15, 0.09); ding(C + 3.55, 0.09); [tick(C + 6.2 + q, 0.09, 2100) for q in (0.2, 1.0, 1.8)]
AC = 11.0 + 11.4; x = noise(AC, 70, 380) * 0.8 + 0.6 * np.sin(pi2 * 100 * tt(AC)); FX(env(x, .4, .4), R, 0.017, -.2, .1)
t = tt(0.4); FX(np.sin(pi2 * 90 * t) * np.exp(-t * 16) + noise(.4, 200, 1500) * .3 * np.exp(-t * 30), R + 1.85, 0.16, .3, .5); [FX(np.sin(pi2 * 75 * tt(.2)) * np.exp(-tt(.2) * 30), R + .25 + i * .58, 0.10) for i in range(4)]; tick(R + 4.9, 0.07, 1100)
SE = S["send"]; [cloth(SE + 0.05 + i * 0.48, 0.22, 0.016) for i in range(4)]; [tick(SE + 3.95 + i / 5.3, 0.06, 1500 + 90 * (i % 3)) for i in range(8)]; tick(SE + 5.75, 0.1, 900); ding(SE + 5.9, 0.07)
[FX(np.sin(pi2 * 82 * tt(.22)) * np.exp(-tt(.22) * 26), S["stairs"] + .3 + i * .667, 0.13, 0, .9) for i in range(6)]
VI = S["visit"]; FX(np.sin(pi2 * 90 * t) * np.exp(-t * 14), VI + 0.1, 0.14); cloth(VI + 1.8, .7, .03); x = np.sign(np.sin(pi2 * 155 * tt(.9))) * (np.sin(pi2 * 1.1 * tt(.9)) > -.2); FX(env(band(x, 80, 700), .03, .08), VI + 4.7 + 2.7, 0.06)
for q in (5.6, 6.6, 9.4): clink(VI + q)
TH = S["thumb"]; bed(TH, 25.8, 100, 700, 0.006); [clink(TH + q, .035) for q in (0.9, 1.9, 5.3)]; clink(TH + 6.15, .05); [clink(K + q, .03) for q in (1.5, 12.1, 13.75)]
bed(Y, 10.4, 120, 800, 0.013, 0.7); tick(Y + 0.6, .05, 900); tick(Y + 5.1, .05, 1200)
# ------------------------------------------------ 安静 + 混响 + 母带
T = np.arange(N) / SR; gate = np.interp(T, [0, Q0 - 0.1, Q0 + 0.25, TH + 8.6, TH + 8.7, K + 6.2, K + 7.4, K + 8.2, K + 8.3, TOTAL], [1, 1, 0, 0, 1, 1, .1, .1, 1, 1]); dry *= gate; wet *= gate
L = int(2.8 * SR); t = np.arange(L) / SR; n = 1 << int(np.ceil(np.log2(N + L))); mix = np.zeros((2, N))
for c in range(2):
    ir = band(rng.standard_normal(L), 150, 5000) * np.exp(-t * 2.4) * np.minimum(1, t / 0.012); ir /= np.sqrt(np.sum(ir ** 2)); conv = lambda q: np.fft.irfft(np.fft.rfft(q, n) * np.fft.rfft(ir, n), n)[:N]
    mix[c] = dry[c] + 0.5 * conv(wet[c]) + fxd[c] + 0.4 * conv(fxw[c])
mix = (mix * np.interp(T, [0, TOTAL - 2.2, TOTAL], [1, 1, 0]))[:, : int(TOTAL * SR)]; mix = np.tanh(mix / np.percentile(np.abs(mix), 99.9) * 0.8) * 0.92
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes())
r = lambda a, d: round(float(20 * np.log10(np.sqrt(np.mean(mix[:, int(a * SR):int((a + d) * SR)] ** 2)) + 1e-9)), 1)
print("audio", round(TOTAL, 2), {n: r(S[n], s["d"]) for n, s in zip(S, TL["scenes"])}, "quiet", r(Q0 + .6, 2), r(K + 7.4, .7)); print([r(i, 2) for i in range(0, int(TOTAL) - 1, 2)])
