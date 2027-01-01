"""房间底噪 + 猫爪轻轻踩木地板的声音 (程序合成, 跟落脚时间对齐)"""
import sys, wave, numpy as np; from path import *
SR = 44100; n = int(DUR * SR); r = np.random.default_rng(3); t = np.arange(n) / SR
def lp(x, f): X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (q / f) ** 2), len(x))
o = np.stack([lp(r.normal(size=n), 260) * .030 + lp(r.normal(size=n), 1800) * .0025 for _ in (0, 1)], 1)
for off in (0., .25, .5, .75):
    for k in range(-1, 9):
        a = (k + off) * STRIDE / V
        if not 0 <= a < DUR - .15: continue
        m = int(.11 * SR); e = np.arange(m) / SR; x = np.sin(2 * np.pi * (115 + r.uniform(-15, 15)) * e) * np.exp(-e * 55) * .5 + lp(r.normal(size=m), 1100) * np.exp(-e * 75) * 1.1 + lp(r.normal(size=m), 5200) * np.exp(-e * 190) * .12
        i = int(a * SR); g = (.10 + .16 * a / DUR) * r.uniform(.7, 1.1); o[i:i + m] += (x * np.minimum(1, e / .002) * g)[:, None]
o *= np.minimum(1, (DUR - t) / .25)[:, None]; o *= .5 / np.abs(o).max()
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
