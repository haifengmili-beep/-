"""配乐 (全程序合成): 夜风 + 踩雪 + 钢琴/弦乐 + 极光出现的铃音 + 呼噜"""
import sys, wave, numpy as np
SR, D = 44100, 15.; n = int(SR * D); r = np.random.default_rng(1); T = np.arange(n) / SR; o = np.zeros((n + SR * 6, 2))
def bp(x, a, b): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (f / b) ** 4) * (f / a) ** 2 / (1 + (f / a) ** 2), len(x))
def add(x, t, g, pan=0.): i = int(t * SR); m = min(len(x), len(o) - i); o[i:i + m, 0] += x[:m] * g * (1 - .5 * pan); o[i:i + m, 1] += x[:m] * g * (1 + .5 * pan)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def piano(m, d=4.): t = np.arange(int(d * SR)) / SR; f = hz(m); return sum(np.sin(2 * np.pi * f * k * (1 + .0003 * k * k) * t) * np.exp(-t * (.9 + .55 * k)) / k ** 1.7 for k in range(1, 8)) * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .3)
def pad(m, d): t = np.arange(int(d * SR)) / SR; f = hz(m); return sum(np.sin(2 * np.pi * f * k * (1 + e) * t + e * 900) / k ** 2.1 for k in (1, 2, 3, 4) for e in (-.0025, 0, .0025)) / 3 * np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.2)
def bell(m): t = np.arange(SR * 3) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-3 * t)) * np.exp(-1.7 * t) * np.minimum(1, t / .003)
wind = bp(r.normal(size=n), 180, 520); add(wind * (1 + .4 * np.sin(.9 * T)) / wind.std(), 0, .010, -.3); w2 = bp(r.normal(size=n), 220, 600); add(w2 / w2.std(), 0, .009, .4)
# 踩雪: 与步伐对齐
for sc, d0, p, g in ((1., 0, -.4, .050), (.9, .9, .4, .038)):
    for off in (.25, .75, 0, .5):
        for k in range(0, 12):
            t = ((k + off) * 3.5 * sc - d0) / 4.
            if 0 <= t < 4.4: m = int(.17 * SR); e = np.arange(m) / SR; x = bp(r.normal(size=m), 900, 3800) * (r.random(m) < .35) * np.sin(np.pi * np.clip(e / .17, 0, 1)) ** .7; add(x / x.std(), t, g * (.45 + .55 * t / 4.4) * r.uniform(.6, 1), p)
# 和弦: 1=C  |Am9 |Fmaj7 |(极光) C |G |Am F C
CH = [(0, 2.25, (45, 60, 64, 71)), (2.25, 2.25, (41, 60, 64, 69)), (4.5, 2.1, (48, 64, 67, 74)), (6.6, 2.15, (43, 62, 67, 71)), (8.75, 1.6, (45, 60, 64, 72)), (10.35, 1.6, (41, 60, 65, 69)), (11.95, 3.05, (48, 64, 67, 72))]
for t, d, c in CH:
    for j, m in enumerate(c): add(pad(m, d + 1.1), max(0, t - .1), .020 if t < 4.5 else .032, (-.5, .3, -.2, .5)[j])
    st = d / 8 if d < 3 else .26
    for i, j in enumerate((0, 1, 2, 3, 2, 3) if d < 3 else (0, 1, 2, 3)): add(piano(c[j] + (0 if j else 0)), t + i * st * (1.25 if d < 3 else 1), .085 if j else .10, .3 * (j - 1.5) / 1.5)
for t, m in ((.5, 76), (1.6, 74), (2.75, 72), (3.5, 76), (4.6, 79), (5.4, 84), (6.7, 83), (7.5, 79), (8.9, 76), (9.5, 79), (10.45, 81), (11.1, 79), (12.05, 76), (12.5, 79), (13.0, 84)): add(piano(m, 3.5), t, .11, .15)
for i, m in enumerate((72, 76, 79, 84, 88, 91)): add(bell(m), 3.25 + i * .11, .028, -.6 + .24 * i); add(bell(m + (0 if i % 2 else 12)), 8.75 + i * .09, .024, .6 - .24 * i)
# 呼噜
t = np.arange(int(3.6 * SR)) / SR; pr = bp(r.normal(size=len(t)), 60, 260); pr = pr / pr.std() * (.5 + .5 * np.sin(2 * np.pi * 25 * t)) ** 2 * (.6 + .4 * np.sin(2 * np.pi * t / 1.5)) * np.minimum(1, t / .8) * np.minimum(1, (3.6 - t) / .6); add(pr, 11.2, .030)
ir = r.normal(size=(int(2.6 * SR), 2)) * np.exp(-np.arange(int(2.6 * SR)) / SR * 2.6)[:, None]; L = 2 ** 20 * 2; wet = np.stack([np.fft.irfft(np.fft.rfft(o[:, c], L) * np.fft.rfft(bp(ir[:, c], 200, 5000), L), L)[:len(o)] for c in (0, 1)], 1); o += wet / np.abs(wet).max() * np.abs(o).max() * .33
o = o[:n]; o *= np.minimum(1, (D - T) / 1.0)[:, None]; o = np.tanh(o / np.abs(o).max() * 1.5) * .85
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
