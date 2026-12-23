#!/usr/bin/env python3
"""程序合成配乐 + 音效 -> output/_audio.wav (立体声). 无旁白.
声音设计: 前段拨弦轻快 + 炒菜声; 盘子落地 = 音乐全停; 客厅只剩钟声和稀疏钢琴; 三句话各灭一盏灯 (开关声 / 关门声);
"妈还能干" 前全静, 旋律第一次出现; 四十多年前 = 八音盒; 之后同一条旋律由钢琴 + 弦乐接住, 淡出."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(HERE, "timeline.json")))
SR = 44100; S = {}; a = 0.0
for s in TL["scenes"]: S[s["n"]] = a; a += s["d"]
TOTAL = a; N = int((TOTAL + 5) * SR); rng = np.random.default_rng(3)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12); tt = lambda d: np.arange(int(d * SR)) / SR
wet, dry = np.zeros((2, N)), np.zeros((2, N))
def add(x, t, g=1.0, pan=0.0, rev=0.5):
    i = int(max(0, t) * SR); x = x[: max(0, N - i)]; l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    for c, k in ((0, l), (1, r)): dry[c, i:i + len(x)] += x * g * k; wet[c, i:i + len(x)] += x * g * k * rev
def band(x, lo, hi):   # FFT 带通
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / max(lo, 1)) ** 4)); return np.fft.irfft(X, len(x))
noise = lambda d, lo, hi: (lambda z: z / (np.std(z) + 1e-9))(band(rng.standard_normal(int(d * SR)), lo, hi))
def piano(m, d=4.5, vel=1.0):
    f, t = mtof(m), tt(d); s = 0
    for k in range(1, 8): s = s + np.sin(2 * np.pi * f * k * np.sqrt(1 + 0.0004 * k * k) * t) * (0.55 ** (k - 1)) * vel ** (k * 0.35) * np.exp(-t * (0.55 + 0.35 * k) * (f / 262) ** 0.4)
    return s * np.minimum(1, t / 0.006) * np.minimum(1, (d - t) / 0.3)
def box(m, d=2.6): f, t = mtof(m), tt(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.4) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * f * 6.2 * t) * np.exp(-t * 14)) * np.minimum(1, t / 0.002)
def strings(m, d, at=1.2, rl=1.6):
    f, t = mtof(m), tt(d); vib = 0.0025 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / 1.5); s = 0
    for dt in (-0.0025, 0.0, 0.003):
        ph = 2 * np.pi * np.cumsum(f * (1 + dt + vib)) / SR
        for k in range(1, 7): s = s + np.sin(k * ph + k * dt * 900) / k ** 1.6
    return s / 3 * np.clip(np.minimum(t / at, (d - t) / rl), 0, 1)
def cloth(d, g): t = tt(d); e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.8 * (0.55 + 0.45 * np.abs(np.interp(t, np.linspace(0, d, 24), rng.random(24)))); return noise(d, 500, 4200) * e * g
def pat(): t = tt(0.3); return (np.sin(2 * np.pi * 95 * t) * 0.8 + noise(0.3, 150, 900) * 0.4) * np.exp(-t * 22)
def breath(d, g): t = tt(d); return noise(d, 300, 1500) * np.sin(np.pi * t / d) ** 2 * g

# 主旋律 (原创摇篮曲, F 大调, 3/4): (拍, 音, 时值)
MEL = [(0, 72, 2), (2, 69, 1), (3, 70, 2), (5, 67, 1), (6, 69, 2), (8, 65, 1), (9, 67, 3), (12, 65, 2), (14, 69, 1), (15, 72, 2), (17, 74, 1), (18, 72, 1), (19, 70, 1), (20, 67, 1), (21, 65, 3)]
CH = [(53, 60, 69), (46, 58, 65), (50, 57, 65), (48, 55, 64), (50, 57, 65), (46, 58, 65), (48, 55, 64), (53, 60, 65)]
def lullaby(t0, beat, inst, g, t1=1e9, oct=0, chords=None, cg=0.0):
    for b, m, _ in MEL:
        if t0 + b * beat < t1: add(inst(m + oct), t0 + b * beat, g, 0.12 * np.sin(b), 0.8)
    if chords:
        for i, c in enumerate(CH):
            for j, m in enumerate(c):
                if t0 + (i * 3 + j) * beat < t1: add(chords(m), t0 + (i * 3 + j) * beat, cg, -0.15 + 0.1 * j, 0.7)


def pluck(m, d=0.9): f, t = mtof(m), tt(d); return sum(np.sin(2 * np.pi * f * k * t) * 0.5 ** (k - 1) * np.exp(-t * (5 + 3 * k)) for k in range(1, 6)) * np.minimum(1, t / 0.003)
def env(x, a, r): t = np.arange(len(x)) / SR; return x * np.clip(np.minimum(t / a, (len(x) / SR - t) / r), 0, 1)
def sizzle(t0, d, g): x = noise(d, 2500, 9000); n = len(x); m = np.interp(np.arange(n), np.linspace(0, n, int(d * 14) + 2), 0.55 + 0.45 * rng.random(int(d * 14) + 2)); add(env(x * m, 0.25, 0.3), t0, g, 0.35, 0.15)
def crash(t0, g):   # 盘子碎
    t = tt(1.6); x = noise(1.6, 2500, 12000) * np.exp(-t * 26) * 0.8
    for _ in range(26):
        f = rng.uniform(1700, 7800); dl = rng.choice([0, 0, rng.uniform(0.02, 0.5)]); q = np.clip(t - dl, 0, None); x = x + np.sin(2 * np.pi * f * q) * np.exp(-q * rng.uniform(9, 30)) * (t > dl) * rng.uniform(0.1, 0.4) * (0.5 if dl else 1)
    add(x, t0, g, 0, 0.5); y = tt(0.25); add(np.sin(2 * np.pi * 110 * y) * np.exp(-y * 28), t0, g * 1.6, 0, 0.3)
def click(t0, g): t = tt(0.08); add(noise(0.08, 900, 6000) * np.exp(-t * 90) + np.sin(2 * np.pi * 420 * t) * np.exp(-t * 60), t0, g, -0.2, 0.5)
def thud(t0, g): t = tt(0.7); add(np.sin(2 * np.pi * (62 + 40 * np.exp(-t * 30)) * t) * np.exp(-t * 9) + noise(0.7, 80, 500) * 0.25 * np.exp(-t * 16), t0, g, 0.3, 0.8)
def rustle(t0, d, g, sp=0.34):   # 剥蒜皮
    q = t0
    while q < t0 + d: L = 0.1 + rng.random() * 0.1; add(env(noise(L, 3000, 9500), 0.02, 0.06), q, g * (0.5 + rng.random() * 0.7), 0.1, 0.25); q += sp * (0.7 + rng.random() * 0.6)
def ding(t0, g=0.05): t = tt(1.4); add((np.sin(2 * np.pi * 1318 * t) + 0.5 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 4.5), t0, g, 0.2, 0.8)
# ---- 前段: 拨弦小曲, 带一点笑
b = 0.3; T0 = 0.1; END0 = S["plate"] + 0.2; bass = [53, 50, 46, 48]; tune = [(0, 77), (1.5, 76), (2, 77), (3, 81), (4, 79), (5.5, 77), (6, 74), (8, 70), (9.5, 74), (10, 77), (11, 79), (12, 76), (13, 72), (14, 74), (15, 76)]
q = 0
while T0 + q * b < END0:
    c = bass[(q // 4) % 4]; tq = T0 + q * b
    add(pluck(c if q % 2 == 0 else c + 7), tq, 0.13 if q % 4 == 0 else 0.08, -0.2, 0.4)
    if q % 2: add(pluck(c + 16 - (c == 50), 0.4), tq, 0.045, 0.2, 0.4)
    if q % 16 == 0:
        for bt, m in tune:
            if tq + bt * b < END0: add(pluck(m, 1.1), tq + bt * b, 0.085, 0.15, 0.6)
    q += 1
for i in range(8): add(cloth(0.22, 0.05), S["hook"] + 0.2 + i * 0.75, 1, -0.1, 0.2)
t = tt(0.25); add(np.sin(2 * np.pi * 2900 * t) * np.exp(-t * 14) * 0.4, S["hook"] + 0.05, 0.10, 0, 0.7)   # 刀
sizzle(S["busy"], 7.8, 0.02); sizzle(S["wipe"], 4.4, 0.016); add(env(noise(2.4, 700, 4500), 0.1, 0.2), S["busy"], 0.028, -0.4, 0.2)
rustle(S["busy"] + 2.5, 2.0, 0.05); ding(S["busy"]); ding(S["busy"] + 2.4); ding(S["busy"] + 4.7)
for i in range(7): add(cloth(0.42, 0.045), S["wipe"] + 0.3 + i * 0.57, 1, 0.1, 0.2)
# ---- 盘子
P0 = S["plate"] + 3.1; add(strings(74, 3.0, 2.8, 0.1) + 0.7 * strings(75, 3.0, 2.8, 0.1), S["plate"] + 0.3, 0.03, 0, 0.8)
CR = P0 + 0.6; crash(CR, 0.30)
for m, g in ((38, .10), (45, .05)): add(piano(m, 7), S["scold"] + 3.6, g * 2, 0, 0.9)
for dt, m in ((5.4, 69), (6.3, 65), (7.2, 62)): add(piano(m, 5, 0.7), S["scold"] + dt, 0.08, 0.1, 1)
# ---- 客厅: 钟 + 稀疏钢琴 (d 小调) + 隔壁的炒菜声
room = noise(TOTAL + 1, 60, 420); add(room * np.interp(tt(TOTAL + 1), [0, CR, S["alone"], S["kid"] - 0.5, S["kid"] + 1, TOTAL], [.4, .8, 1, 1, .4, 0]), 0, 0.010, 0, 0.1)
q = S["alone"] + 0.4; k = 0
while q < S["kid"] - 0.6:
    x = tt(0.05); add(np.sin(2 * np.pi * (2300 if k % 2 else 1900) * x) * np.exp(-x * 170) + noise(0.05, 1500, 7000) * 0.2 * np.exp(-x * 240), q, 0.045 if q > S["lights"] + 7.4 else 0.03, -0.4, 0.6); q += 1.0; k += 1
far = noise(S["lights"] + 7.6 - S["alone"], 900, 2600); add(env(far, 1.0, 0.3), S["alone"], 0.006, 0.5, 0.5)
A = S["alone"]
for dt, notes in [(0.6, (50, 57, 65)), (3.4, (46, 58, 62)), (6.2, (41, 57, 60)), (9.6, (43, 55, 62)), (12.0, (50, 57, 65)), (14.6, (46, 53, 62)), (17.0, (45, 57, 61))]:
    for j, m in enumerate(notes): add(piano(m), A + dt + j * 0.34, 0.10 if j else 0.12, 0.1 * j, 0.8)
for dt, m in [(1.8, 74), (4.6, 72), (7.6, 69), (11.4, 77), (13.4, 74), (15.8, 73)]: add(piano(m, vel=0.7), A + dt, 0.06, 0.2, 1.0)
for m, g in ((50, .02), (57, .018), (65, .018)): add(strings(m, 10, 4, 3), S["afraid"] + 0.3, g, 0, 1)
D = S["lights"]
for dt, m in ((3.5, 45), (5.5, 43)): click(D + dt, 0.22); add(piano(m, 6), D + dt + 0.05, 0.20, 0, 0.9)
add(cloth(0.9, 0.02), D + 7.6, 1, 0.3, 0.5); thud(D + 8.5, 0.5); add(piano(38, 7), D + 8.55, 0.22, 0, 0.9)
for m, g in ((50, .022), (53, .018), (57, .018)): add(strings(m, 7.0, 3, 1.4), D + 0.8, g, 0, 1)
# ---- 门开: 剥蒜声, 台词, 旋律第一次轻轻出现
K0 = S["dark"]; rustle(K0 + 0.2, 4.6, 0.045, 0.42); tcr = tt(1.0); add(env(np.sin(2 * np.pi * np.cumsum(250 + 90 * np.sin(2 * np.pi * 1.3 * tcr) + 25 * np.sin(2 * np.pi * 23 * tcr)) / SR), 0.3, 0.4), K0 + 0.8, 0.010, 0.4, 0.8)
for j, m in enumerate((53, 60, 65, 69, 72)): add(piano(m, 5, 0.8), K0 + 6.9 + j * 0.3, 0.10, 0, 0.9)
for m, g in ((41, .04), (53, .04), (60, .034), (65, .034), (69, .03)): add(strings(m, 4.4, 1.6, 1.8), K0 + 6.8, g, 0.1 * ((m % 3) - 1), 1)
# ---- 四十多年前: 八音盒
K = S["kid"]; lullaby(K + 0.6, 0.46, box, 0.12, S["chair"] + 0.4, 12, lambda m: box(m + 12, 1.6), 0.03)
sizzle(K + 0.4, 3.8, 0.010); rustle(K + 0.6, 3.4, 0.03); crash(K + 4.3 + 0.45 + 0.48, 0.11)
# ---- 现在: 钢琴 + 弦乐接住同一条旋律
M = S["chair"] + 0.6; beat = 0.74; rep = 0
add(pat(), S["chair"] + 2.4, 0.25, 0, 0.3); ding(S["need"] + 4.4, 0.05); rustle(S["useful"] + 0.2, 7, 0.022, 0.4); sizzle(S["dish"], 6.0, 0.008)
while M < TOTAL - 3:
    r = min(rep, 2); lullaby(M, beat, lambda m: piano(m, 4.5), 0.115 + 0.01 * r, TOTAL - 1.0, 0, lambda m: piano(m, 4), 0.07)
    for i, c in enumerate(CH):
        if M + i * 3 * beat < TOTAL - 1:
            for m in c + ((c[2] + 12,) if r else ()): add(strings(m, 3 * beat + 1.6, 0.9, 1.5), M + i * 3 * beat, 0.02 + 0.009 * r, 0.1 * ((m % 3) - 1), 1)
    M += 24 * beat; rep += 1

# ---- 混响 (合成脉冲响应) + 母带
L = int(2.8 * SR); t = np.arange(L) / SR; n = 1 << int(np.ceil(np.log2(N + L))); mix = np.zeros((2, N))
for c in range(2):
    ir = band(rng.standard_normal(L), 150, 5200) * np.exp(-t * 2.3) * np.minimum(1, t / 0.012); ir /= np.sqrt(np.sum(ir ** 2))
    mix[c] = dry[c] + 0.5 * np.fft.irfft(np.fft.rfft(wet[c], n) * np.fft.rfft(ir, n), n)[:N]
T = np.arange(N) / SR
g = np.interp(T, [0, CR - 0.05, CR, CR + 0.9, S["scold"] + 3.4, S["scold"] + 3.6, K0 + 4.6, K0 + 5.2, K0 + 6.7, K0 + 6.8, TOTAL - 2.4, TOTAL], [1, 1, 1, .35, .35, 1, 1, .3, .3, 1, 1, 0])
mix = (mix * g)[:, : int(TOTAL * SR)]; mix = np.tanh(mix / np.percentile(np.abs(mix), 99.95) * 0.85) * 0.93
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes())
r = lambda n, d: round(20 * np.log10(np.sqrt(np.mean(mix[:, int(S[n] * SR):int((S[n] + d) * SR)] ** 2)) + 1e-9), 1)
print("audio", round(TOTAL, 2), {n: r(n, s["d"]) for n, s in zip(S, TL["scenes"])})
