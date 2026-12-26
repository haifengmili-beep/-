#!/usr/bin/env python3
"""程序合成配乐 (原创): 木吉他分解和弦 + 轻钢琴, 72 拍; 环境声: 炭火噼啪、放红薯、嗅嗅、倒奶、吹气、小喷嚏. 喷嚏前音乐停半拍. 没有人声."""
import wave
from pathlib import Path
import numpy as np
SR, TOTAL = 44100, 26.0; n = int(SR * TOTAL); rng = np.random.default_rng(7)
mus = np.zeros((n + 5 * SR, 2)); fx = np.zeros_like(mus); tt = lambda d: np.arange(int(d * SR)) / SR; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(b, s, t, v=1.0, pan=0.0):
    i = int(max(0, t) * SR); s = s[:len(b) - i]; b[i:i + len(s), 0] += s * v * np.sqrt((1 - pan) / 2) * 1.41; b[i:i + len(s), 1] += s * v * np.sqrt((1 + pan) / 2) * 1.41
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * np.clip((f - lo * .7) / (lo * .3), 0, 1) * np.clip((hi * 1.3 - f) / (hi * .3), 0, 1), len(x))
def guitar(f, d=2.6):   # 拨弦: 谐波各自衰减, 拨弦点 1/5
    t = tt(d); s = sum(np.sin(np.pi * k / 5) / k ** 1.15 * np.sin(2 * np.pi * f * k * np.sqrt(1 + 6e-5 * k * k) * t) * np.exp(-t * (1.0 + 0.55 * k)) for k in range(1, 12))
    p = band(rng.standard_normal(len(t)), 900, 4000) * np.exp(-t * 180) * .12; return (s + p) * np.minimum(1, t / .002) * np.clip((d - t) / .15, 0, 1)
def piano(f, d=3.0):
    t = tt(d); return sum(w * np.sin(2 * np.pi * f * k * (1 + 4e-4 * k * k) * t) * np.exp(-t * (.9 + .8 * k)) for k, w in enumerate([1, .4, .18, .08], 1)) * np.minimum(1, t / .006) * np.clip((d - t) / .3, 0, 1)
B = 60 / 72; E = B / 2
# C  G/B  Am  F  C  F  G  C   (每小节 4 拍; 26 秒约 7.8 小节)
CH = [[48, 55, 60, 64, 67], [47, 55, 59, 62, 67], [45, 52, 60, 64, 69], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [41, 53, 57, 60, 69], [43, 55, 59, 62, 67], [48, 55, 60, 64, 72]]
MEL = [[(0, 76), (1.5, 74), (2, 72), (3, 67)], [(0, 74), (1.5, 72), (2, 71)], [(0, 72), (1, 76), (2.5, 74), (3, 72)], [(0, 69), (1.5, 72), (2, 77), (3, 76)], [(0, 79), (1.5, 76), (2, 72), (3, 74)], [(0, 77), (1.5, 76), (2, 74), (3, 72)], [(0, 74), (1, 71), (2, 74)], [(0, 76), (1, 79), (2, 84)]]
SNZ = 23.76; mute = (SNZ - .62, SNZ + .28)
for b in range(8):
    T = b * 4 * B; c = CH[b]
    for j, i in enumerate([0, 2, 3, 4, 1, 3, 4, 2]):
        t = T + j * E + .006 * rng.standard_normal(); 
        if not mute[0] < t < mute[1]: add(mus, guitar(hz(c[i])), t, .26 if j in (0, 4) else .17, -.22 + .1 * (j % 3))
    for p, m in MEL[b]:
        t = T + p * B
        if not mute[0] < t < mute[1]: add(mus, piano(hz(m)), t, .16, .2); add(mus, guitar(hz(m), 2), t + .012, .05, -.1)
add(mus, piano(hz(72), 2.4), 24.1, .15, .1); add(mus, piano(hz(76), 2.4), 24.1, .1, .1)
for k in range(1, 5): d = int(.083 * k * SR); mus[d:] += mus[:-d, ::-1] * .11 / k
g = np.ones(len(mus)); T = np.arange(len(mus)) / SR; g *= 1 - np.clip((T - mute[0]) / .12, 0, 1) * (1 - np.clip((T - mute[1]) / .1, 0, 1)); mus *= g[:, None]; mus /= np.abs(mus[:n]).max()
# ---- 环境声
near = lambda t: 1.0 if t < 11 else .4 if t < 18 else .7
bed = band(rng.standard_normal(n), 60, 420); add(fx, bed / np.abs(bed).max() * np.array([near(x) for x in np.arange(n)[::4410] / SR]).repeat(4410)[:n], 0, .05)
t = 0.05
while t < TOTAL - .2:
    d = rng.uniform(.004, .02); x = tt(.05); add(fx, band(rng.standard_normal(len(x)), 1200, 7000) * np.exp(-x / d * 1.6), t, rng.uniform(.03, .17) * near(t), rng.uniform(-.5, .5)); t += rng.exponential(.13)
def tap(f, d=.14): x = tt(d); return (np.sin(2 * np.pi * f * x) + .5 * np.sin(2 * np.pi * f * 2.7 * x)) * np.exp(-x * 45) * np.minimum(1, x / .001)
for q in (1.24, 2.58): add(fx, tap(190), q, .35, .1); add(fx, tap(1500, .08), q, .05, .1)
for q in (3.45, 4.45, 5.5, 6.45): add(fx, tap(820, .09), q, .13); add(fx, tap(230), q + (.03 if q < 5 else 0), .1)
def sniff(d=.12): x = tt(d); return band(rng.standard_normal(len(x)), 1300, 5200) * np.sin(np.pi * x / d) ** 1.5
for q in (4.7, 4.95, 5.2, 5.75, 5.95, 6.15): add(fx, sniff(), q, .1, .5)
add(fx, tap(260, .12), 8.7, .16); xs = tt(.7); add(fx, band(rng.standard_normal(len(xs)), 500, 1900) * np.sin(np.pi * xs / .7) ** 1.2, 10.2, .09, .4)   # 按爪 / 叹气
def pour(d):   # 倒奶: 水声 + 越满音越高的气泡
    x = tt(d); s = band(rng.standard_normal(len(x)), 500, 3200) * .16
    for q in np.arange(0, d - .06, .022): y = tt(.05); f = (420 + 520 * q / d) * rng.uniform(.8, 1.3); i = int(q * SR); s[i:i + len(y)] += (np.sin(2 * np.pi * f * (y + 3 * y * y)) * np.exp(-y * 75) * rng.uniform(.15, .5))[:len(s) - i]
    return s * np.minimum(1, x / .05) * np.clip((d - x) / .08, 0, 1)
add(fx, pour(.72), 11.2, .3, -.2); add(fx, pour(.7), 12.1, .3, .1)
for f, v in ((1830, .1), (2950, .06), (4300, .03)): x = tt(.7); add(fx, np.sin(2 * np.pi * f * x) * np.exp(-x * 9), 11.03, v, .2); add(fx, np.sin(2 * np.pi * f * x) * np.exp(-x * 9), 12.95, v * .7, .2)
xs = tt(.4); add(fx, band(rng.standard_normal(len(xs)), 300, 2600) * np.exp(-((xs - .12) / .1) ** 2), 13.6, .12, .1)
xs = tt(.95); add(fx, band(rng.standard_normal(len(xs)), 350, 1500) * np.sin(np.pi * xs / .95), 15.4, .16, -.2); xs = tt(.5); add(fx, band(rng.standard_normal(len(xs)), 180, 900) * np.sin(np.pi * xs / .5), 16.55, .13, .1)   # 吹气 / 推杯子
for q in (18.4, 20.5): add(fx, sniff(.22), q, .05, -.3); add(fx, sniff(.2), q + .15, .05, .3)
# 小喷嚏: 吸气 -> "嚏" (气声, 没有说话)
x = tt(.34); add(fx, band(rng.standard_normal(len(x)), 1500, 5000) * (x / .34) ** 1.5 * np.clip((.34 - x) / .03, 0, 1), SNZ - .4, .13, .3)
x = tt(.36); ph = 2 * np.pi * np.cumsum(620 + 520 * np.exp(-x * 16)) / SR; add(fx, (band(rng.standard_normal(len(x)), 1800, 7500) * .5 + (np.sin(ph) + .3 * np.sin(2 * ph)) * .32 * np.exp(-x * 14)) * np.exp(-x * 11) * np.minimum(1, x / .004), SNZ, .55, .3)
xs = tt(.5); add(fx, band(rng.standard_normal(len(xs)), 250, 1300) * np.sin(np.pi * xs / .5) ** 1.3, 24.3, .15, .2)
out = np.tanh((mus * .62 + fx * .9)[:n] * 1.1); f = int(1.3 * SR); out[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None]; out *= .84 / np.abs(out).max()
p = Path(__file__).parent / 'output'; p.mkdir(exist_ok=True)
with wave.open(str(p / '_audio.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
r = np.sqrt((out[:26 * SR].reshape(26, SR, 2) ** 2).mean((1, 2))); print('audio ok, 每秒 rms', r.round(3).tolist())
