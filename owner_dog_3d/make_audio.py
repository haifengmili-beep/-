# 角色展示配乐: 温柔的 C-Am-F-G 琶音 + 铃铛, 9 秒, 最后淡出
import numpy as np, wave
import sys
SR, DUR = 44100, float(sys.argv[1]) if len(sys.argv) > 1 else 9.0
t = np.arange(int(SR * DUR)) / SR; out = np.zeros_like(t)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]
step = 0.28
for i in range(int(DUR / step)):
    ch = chords[int(i * step / 2.25) % 4]; m = ch[i % 4] + (12 if i % 8 >= 4 else 0)
    s = int(i * step * SR); n = int(0.9 * SR); tt = np.arange(min(n, len(t) - s)) / SR
    out[s:s + len(tt)] += 0.16 * np.sin(2 * np.pi * f(m) * tt) * np.exp(-tt * 4) * (1 + 0.3 * np.sin(2 * np.pi * f(m) * 2 * tt))
for k, ch in enumerate(chords * 8):
    s = int(k * 2.25 * SR); tt = np.arange(min(int(2.25 * SR), len(t) - s)) / SR
    if len(tt) <= 0: continue
    env = np.minimum(1, tt / 0.3) * np.minimum(1, (2.25 - tt) / 0.3)
    out[s:s + len(tt)] += sum(0.05 * np.sin(2 * np.pi * f(m - 12) * tt) for m in ch[:3]) * env
out *= np.minimum(1, (DUR - t) / 1.2) * np.minimum(1, t / 0.1)
out = np.int16(np.clip(out / np.abs(out).max() * 0.8, -1, 1) * 32767)
with wave.open(sys.argv[2] if len(sys.argv) > 2 else 'output/_audio.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.repeat(out, 2).tobytes())
