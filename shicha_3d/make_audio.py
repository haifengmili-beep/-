#!/usr/bin/env python3
"""《时差》配乐: 程序合成的伤感钢琴 (60 BPM, 每小节 4 秒) + 高潮段弦乐铺底 + 混响, 最后淡出."""
import numpy as np, wave, os
SR, DUR = 44100, 70.0
N = int(SR * (DUR + 3))
L = np.zeros(N); R = np.zeros(N)
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)

def piano(m, t0, dur, vel, pan=0.0):
    f, n = mtof(m), int(SR * min(dur + 2.5, 6))
    t = np.arange(n) / SR
    s = np.zeros(n)
    for h in range(1, 7):
        fh = f * h * (1 + 0.0004 * h * h)
        s += np.sin(2 * np.pi * fh * t + h) / h ** 1.3 * np.exp(-t * (0.7 + 0.55 * h))
    env = np.minimum(1, t / 0.006) * np.where(t < dur, 1, np.exp(-(t - dur) * 5))
    s *= env * vel
    i = int(t0 * SR); e = min(N, i + n)
    L[i:e] += s[:e - i] * (1 - pan) ; R[i:e] += s[:e - i] * (1 + pan)

def strings(ms, t0, dur, vel):
    n = int(SR * (dur + 1.5)); t = np.arange(n) / SR
    env = np.minimum(1, t / 1.5) * np.where(t < dur, 1, np.exp(-(t - dur) * 2.5))
    s = np.zeros(n)
    for m in ms:
        for d in (-0.15, 0.0, 0.17):   # 轻微失谐 = 合奏感
            f = mtof(m) * 2 ** (d / 12 * 0.5)
            ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t) * f / 5
            s += (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph))
    s *= env * vel / len(ms)
    i = int(t0 * SR); e = min(N, i + n)
    L[i:e] += s[:e - i] * 0.9; R[i:e] += s[:e - i] * 1.1

CH = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'C': [48, 52, 55], 'G': [55, 59, 62], 'Em': [52, 55, 59]}
BARS = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'Em', 'F', 'G', 'Am', 'F', 'G', 'C', 'F', 'C']
MEL = [
    [(0, 76, 2), (2, 72, 2)], [(0, 72, 1), (1, 74, 1), (2, 76, 2)], [(0, 79, 1.5), (1.5, 76, .5), (2, 74, 2)], [(0, 74, 1), (1, 71, 1), (2, 67, 2)],
    [(0, 69, 1), (1, 72, 1), (2, 76, 1.5), (3.5, 74, .5)], [(0, 72, 2), (2, 69, 2)], [(0, 67, 1), (1, 72, 1), (2, 76, 2)], [(0, 74, 3), (3, 71, 1)],
    [(0, 72, 1), (1, 71, 1), (2, 69, 2)], [(0, 67, 2), (2, 71, 2)], [(0, 81, 1), (1, 79, 1), (2, 77, 1), (3, 76, 1)], [(0, 74, 1.5), (1.5, 76, .5), (2, 79, 2)],
    [(0, 81, 2), (2, 76, 2)], [(0, 77, 1), (1, 76, 1), (2, 72, 2)], [(0, 74, 1), (1, 76, 1), (2, 79, 2)], [(0, 84, 2), (2, 79, 2)],
    [(0, 77, 2), (2, 76, 2)], [(0, 72, 4)],
]
def sect(t):   # 整体力度: 开场轻 -> 高潮 (40-52) -> 回家温暖 -> 结尾
    return np.interp(t, [0, 6, 28, 34, 40, 46, 52, 60, 64, 70], [0.45, 0.6, 0.7, 0.55, 0.85, 0.9, 0.7, 0.85, 0.6, 0.4])
r = np.random.default_rng(7)
for b, ch in enumerate(BARS):
    t0 = b * 4.0
    if t0 >= DUR: break
    root, third, fifth = CH[ch]
    v = sect(t0)
    if b == 0:
        piano(root - 12, 0.3, 4, 0.35); piano(root, 0.3, 4, 0.2)
    else:
        pat = [root - 12, fifth - 12, root, third, root + 12, third, root, fifth - 12]
        dens = 4 if 34 <= t0 < 40 or b >= 17 else 8
        for k in range(dens):
            step = 8 // dens
            piano(pat[k * step], t0 + k * 0.5 * step + r.normal(0, 0.008), 0.6 * step, 0.22 * v, pan=-0.25)
    for (o, m, d) in MEL[b]:
        piano(m, t0 + o + r.normal(0, 0.01), d, 0.42 * v + 0.05, pan=0.2)
        if b >= 10 and b <= 15: piano(m - 12, t0 + o, d, 0.12 * v, pan=0.1)   # 高潮段八度加厚
    if 9 <= b <= 16:
        strings([root, third + 12, fifth + 12], t0, 4.0, 0.10 * v * (1.4 if 10 <= b <= 12 or b >= 14 else 1))
    if b <= 1: strings([root + 12, third + 12], t0, 4.0, 0.05)
# 混响
ir_t = np.arange(int(SR * 2.8)) / SR
for ch_ in (L, R):
    ir = r.normal(0, 1, len(ir_t)) * np.exp(-ir_t / 0.75); ir[0] = 0
    n = len(ch_) + len(ir)
    wet = np.fft.irfft(np.fft.rfft(ch_, n) * np.fft.rfft(ir, n), n)[:len(ch_)]
    ch_ += wet / np.max(np.abs(wet) + 1e-9) * np.max(np.abs(ch_)) * 0.45
mix = np.stack([L, R], 1)[:int(SR * DUR)]
t = np.arange(len(mix)) / SR
mix *= np.clip((DUR - t) / 3.0, 0, 1)[:, None] * np.clip(t / 0.3, 0, 1)[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.2) * 0.85
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output'), exist_ok=True)
with wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('audio ok')
