#!/usr/bin/env python3
"""程序合成配乐 + 音效 -> output/_audio.wav (立体声). 无旁白.
声音设计: 监控 = 电流底噪, 无音乐; 正片 = 时钟滴答 + 稀疏钢琴; 盖被子的 14 秒音乐抽掉, 只剩布料声、钟声和呼吸;
"再也没有醒来" = 钟声停住, 全静; "她到最后…" 前再次全静; 童年 = 八音盒; 之后八音盒旋律由钢琴+弦乐接过来, 淡出."""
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

# ---- 监控底噪 (开头 / 护士站回看)
def hum(t0, d, g): t = tt(d); e = np.clip(np.minimum(t / 0.15, (d - t) / 0.4), 0, 1); add((noise(d, 200, 3000) * 0.5 + np.sin(2 * np.pi * 100 * t) * 0.6 + np.sin(2 * np.pi * 50 * t) * 0.5) * e, t0, g, 0, 0.1)
hum(0, 5.6, 0.035); add(piano(41, 6), 0.05, 0.3, 0, 0.9); add(piano(65, 5), 0.05, 0.12, 0, 0.9)   # 开场一记低音
hum(S["room1"] + 0.3, 6.6 + 4.6, 0.016)
# ---- 房间空气 + 时钟 (到妈妈闭眼时停住)
room = noise(TOTAL + 1, 60, 420); add(room * np.interp(tt(TOTAL + 1), [0, S["wake"], S["never"], S["never"] + 1, S["dawn"], S["room1"], S["room1"] + 1, S["kid"], S["end"], TOTAL], [0, 1, 1, .15, .8, .8, .4, .4, .4, 0]), 0, 0.012, 0, 0.1)
t = S["wake"] + 0.2; stop = S["rest"] + 6.3; k = 0
while t < stop:
    x = tt(0.05); g = 0.05 if S["act1"] <= t else 0.032; add(np.sin(2 * np.pi * (2300 if k % 2 else 1900) * x) * np.exp(-x * 170) + noise(0.05, 1500, 7000) * 0.2 * np.exp(-x * 240), t, g, -0.4, 0.6); t += 1.0; k += 1
# ---- 稀疏钢琴: 睁眼 -> 凝视 (d 小调)
for dt, notes in [(0.6, (50, 62, 65)), (3.4, (46, 58, 62)), (6.6, (41, 57, 60)), (9.6, (43, 55, 62)), (12.9, (50, 57, 65)), (15.4, (46, 62, 65)), (18.4, (48, 55, 64)), (21.4, (50, 62, 69)), (23.9, (46, 58, 67)), (26.2, (53, 60, 65))]:
    for j, m in enumerate(notes): add(piano(m), S["wake"] + dt + j * 0.32, 0.11 if j else 0.13, 0.1 * j, 0.8)
for dt, m in [(1.6, 74), (4.6, 72), (8.0, 69), (10.8, 70), (14.2, 72), (22.4, 77), (25.0, 76)]: add(piano(m, vel=0.7), S["wake"] + dt, 0.06, 0.2, 1.0)
add(cloth(2.4, 0.05), S["sleep"] + 5.0, 1, 0.3, 0.3); add(pat(), S["sleep"] + 7.0, 0.12, 0.3, 0.3)   # 被子滑落
# ---- 盖被子: 没有音乐, 只有布料 / 呼吸 / 一根很轻的弦
A = S["act2"]
for dt, d, g in [(0.15, 0.9, 0.06), (1.0, 0.5, 0.03), (3.1, 1.1, 0.07), (4.6, 0.5, 0.03), (5.8, 1.6, 0.085), (7.2, 1.5, 0.075)]: add(cloth(d, g), A + dt, 1, 0.15, 0.3)
for dt, d, g in [(-3.6, 1.1, 0.02), (0.0, 0.8, 0.028), (2.0, 0.9, 0.022), (3.0, 0.9, 0.032), (5.6, 1.1, 0.036), (8.4, 1.2, 0.026)]: add(breath(d, g), A + dt, 1, -0.1, 0.3)
for m in (62, 69): add(strings(m, 11, 6, 2.5), A - 0.5, 0.022, 0, 1.0)
for i in range(3): add(pat(), S["pat"] + 5.8 / 2.5 * (0.1 + 0.8 * (i + 0.5) - 0.0) * 1.0 + 0.45 * 0, 0.2, 0.1, 0.4)
lullaby(S["pat"] + 0.3, 0.72, lambda m: piano(m, 3.5, 0.7), 0.075, S["rest"] + 6.2, 0)   # 旋律第一次出现, 到闭眼时断在半句
for m in (53, 60, 65): add(strings(m, 12.5, 3, 4), S["pat"] + 0.4, 0.028, 0, 1.0)
add(breath(2.6, 0.02), S["rest"] + 3.6, 1, -0.1, 0.4)   # 最后一次呼吸
# ---- 天没亮 -> 冰凉 -> 喊妈
for m, g in ((50, .035), (57, .028), (65, .022)): add(strings(m, 10, 2.5, 2), S["dawn"] + 0.4, g, 0, 1)
add(cloth(1.0, 0.03), S["dawn"] + 2.0, 1, 0.2, 0.3)
add(piano(74, 5, 0.7), S["dawn"] + 1.8, 0.07, 0.2, 1); add(piano(69, 5, 0.7), S["dawn"] + 3.6, 0.07, 0.1, 1)
add(piano(38, 7), S["touch"] + 3.2, 0.32, 0, 0.9); add(piano(45, 7), S["touch"] + 3.2, 0.14, 0, 0.9)   # “冰凉”
for m, g in ((46, .045), (53, .035), (58, .03), (65, .035), (74, .022)): add(strings(m, 6.4, 1.6, 2.6), S["call"] + 2.5, g, 0.1, 1)
# ---- 护士站
for dt, notes in [(0.8, (50, 57, 65)), (3.6, (46, 58, 62))]:
    for j, m in enumerate(notes): add(piano(m), S["room1"] + dt + j * 0.35, 0.09, 0, 0.8)
q = S["room2"] + 5.55   # 台词前 1.2 秒全静, 台词落下时弦乐才进来
for m, g in ((41, .06), (53, .05), (57, .04), (60, .04), (65, .045), (72, .03)): add(strings(m, 6.2, 2.0, 2.8), q + 0.6, g, 0.1 * ((m % 3) - 1), 1)
for j, m in enumerate((53, 60, 65, 69, 72)): add(piano(m, 5), q + 0.7 + j * 0.3, 0.11, 0, 0.9)
# ---- 童年: 八音盒 -> 同一条旋律由钢琴+弦乐接住
K = S["kid"]; lullaby(K + 0.4, 0.40, box, 0.13, S["match"] + 1.9, 12, lambda m: box(m + 12, 1.6), 0.03)
for n in range(3): add(cloth(0.5, 0.05), K + n * 3.2 + 0.35, 1, 0.1, 0.2); add(cloth(0.8, 0.055), K + n * 3.2 + 1.95, 1, 0.1, 0.2)
rainy = noise(3.2, 900, 6000); x = tt(3.2); add(rainy * np.clip(np.minimum(x / 0.3, (3.2 - x) / 0.3), 0, 1), K + 3.2, 0.012, 0.3, 0.2)
M = S["match"] + 2.3; beat = 0.78
lullaby(M, beat, lambda m: piano(m, 4.5), 0.12, 1e9, 0, lambda m: piano(m, 4), 0.075)
M2 = M + 24 * beat; lullaby(M2, beat * 1.06, lambda m: piano(m, 4.5), 0.10, TOTAL - 1.0, 0, lambda m: piano(m, 4), 0.07)
for r, (T0, bt) in enumerate(((M, beat), (M2, beat * 1.06))):
    for i, c in enumerate(CH):
        if T0 + i * 3 * bt < TOTAL - 1:
            for m in c + ((c[2] + 12,) if r else ()): add(strings(m, 3 * bt + 1.6, 0.9, 1.5), T0 + i * 3 * bt, 0.026 + 0.008 * r, 0.1 * ((m % 3) - 1), 1)
for i in range(3): add(pat(), S["empty"] + 3.2 + 1.4 * (i + 1), 0.12, 0, 0.4)

# ---- 混响 (合成脉冲响应) + 母带
L = int(2.8 * SR); t = np.arange(L) / SR; n = 1 << int(np.ceil(np.log2(N + L))); mix = np.zeros((2, N))
for c in range(2):
    ir = band(rng.standard_normal(L), 150, 5200) * np.exp(-t * 2.3) * np.minimum(1, t / 0.012); ir /= np.sqrt(np.sum(ir ** 2))
    mix[c] = dry[c] + 0.5 * np.fft.irfft(np.fft.rfft(wet[c], n) * np.fft.rfft(ir, n), n)[:N]
T = np.arange(N) / SR
g = np.interp(T, [0, S["never"], S["never"] + .9, S["dawn"], S["dawn"] + .5, S["room2"] + 3.6, S["room2"] + 4.7, q, q + .2, TOTAL - 2.2, TOTAL], [1, 1, .25, .3, 1, 1, .04, .04, 1, 1, 0])
mix = (mix * g)[:, : int(TOTAL * SR)]; mix = np.tanh(mix / np.percentile(np.abs(mix), 99.95) * 0.85) * 0.93
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes())
r = lambda n, d: round(20 * np.log10(np.sqrt(np.mean(mix[:, int(S[n] * SR):int((S[n] + d) * SR)] ** 2)) + 1e-9), 1)
print("audio", round(TOTAL, 2), {n: r(n, s["d"]) for n, s in zip(S, TL["scenes"])})
