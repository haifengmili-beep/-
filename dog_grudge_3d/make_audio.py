# 《狗狗会记仇吗》配乐 + 音效 (全部程序合成, 没有配音), 58 秒
#  0-6   钢琴单音 + 低频悬念      6-30  尤克里里拨弦, 轻快
#  30-42 低音拨弦悬疑, 鼓点渐强, 42 秒硬切静音
#  44-58 单钢琴进, 弦乐慢慢铺开, 黑屏时收音
import numpy as np, wave, sys
SR, DUR = 44100, 58.0
N = int(SR * DUR); out = np.zeros(N); rnd = np.random.default_rng(7)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(sig, t0, g=1.0):
    s = int(t0 * SR); e = min(N, s + len(sig))
    if e > s: out[s:e] += g * sig[:e - s]
def piano(m, d=2.5, g=0.25):
    t = np.arange(int(d * SR)) / SR; fr = f(m)
    s = sum(a * np.sin(2 * np.pi * fr * k * t) * np.exp(-t * (1.2 + k * 0.9)) for k, a in [(1, 1), (2, 0.4), (3, 0.18), (4, 0.08)])
    return g * s * np.minimum(1, t / 0.004)
def pluck(m, d=0.6, g=0.22, bright=0.5):   # Karplus-Strong (尤克里里 / 拨弦)
    n = int(d * SR); p = max(2, int(SR / f(m))); buf = rnd.uniform(-1, 1, p); y = np.zeros(n)
    for i in range(n):
        y[i] = buf[i % p]; buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * (0.994 if bright > 0.4 else 0.985)
    return g * y * np.exp(-np.arange(n) / SR * 2)
def noise(d, g=1.0, lp=0.0):
    x = rnd.uniform(-1, 1, int(d * SR))
    if lp:
        for i in range(1, len(x)): x[i] = x[i - 1] + lp * (x[i] - x[i - 1])
    return g * x
def env(sig, a, r): t = np.arange(len(sig)) / SR; return sig * np.minimum(1, t / max(a, 1e-4)) * np.exp(-t * r)
def kick(g=0.5): t = np.arange(int(0.25 * SR)) / SR; return g * np.sin(2 * np.pi * (50 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 14)
def ding(g=0.18): t = np.arange(int(0.8 * SR)) / SR; return g * (np.sin(2 * np.pi * 1568 * t) + 0.5 * np.sin(2 * np.pi * 2349 * t)) * np.exp(-t * 6)
def pad(ms, d, g=0.05, a=1.5):   # 弦乐: 几个失谐锯齿波低通, 慢起
    t = np.arange(int(d * SR)) / SR; s = np.zeros_like(t)
    for m in ms:
        for det in (-0.12, 0, 0.1):
            ph = 2 * np.pi * f(m + det) * t; s += sum(np.sin(k * ph) / k for k in range(1, 6))
    e = np.minimum(1, t / a) * np.minimum(1, (d - t) / 0.8)
    return g * s * e * (1 + 0.08 * np.sin(2 * np.pi * 5 * t))

# ---------- 0-6 悬念
t = np.arange(int(6 * SR)) / SR
put(0.12 * np.sin(2 * np.pi * 55 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.5 * t)) * np.minimum(1, t / 0.8) * np.minimum(1, (6 - t) / 0.3), 0)
for tt, m in [(0.1, 69), (1.6, 68), (3.1, 69), (4.5, 64)]: put(piano(m, 2.2, 0.22), tt)
put(env(noise(0.25, 0.9, 0.35), 0.001, 22), 2.68)            # 报纸 "啪"
put(kick(0.6), 2.68)
# ---------- 6-30 尤克里里 (C - Am - F - G), 128bpm 八分音符
beat = 60 / 128; chords = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]
tt = 6.0; k = 0
while tt < 30.0:
    ch = chords[int((tt - 6) / (beat * 4)) % 4]; pat = [0, 2, 1, 3, 2, 1, 3, 2]
    put(pluck(ch[pat[k % 8]] + 12, 0.5, 0.16), tt)
    if k % 2 == 0: put(pluck(ch[0] - 12, 0.6, 0.12, 0.3), tt)
    if k % 4 == 2: put(env(noise(0.06, 0.12), 0.002, 50), tt)  # 沙锤
    if k % 8 == 0: put(kick(0.22), tt)
    tt += beat / 2; k += 1
# 时钟滴答 (5 分钟快进) + 跑步爪子
for i in range(24): put(env(noise(0.02, 0.25), 0.001, 200), 8.0 + i * 0.07)
for i in range(18): put(env(noise(0.03, 0.18, 0.5), 0.001, 90), 10.0 + i * 0.1)
for i in range(22): put(env(noise(0.03, 0.18, 0.5), 0.001, 90), 24.0 + i * 0.085)
for i in range(7): put(env(noise(0.03, 0.1, 0.5), 0.001, 90), 32.1 + i * 0.26)   # 蹑手蹑脚
# ---------- 30-42 悬疑低音 + 鼓点渐强
bm = [45, 45, 48, 47, 45, 45, 41, 40]; beat2 = 60 / 120
tt = 30.0; k = 0
while tt < 42.0:
    put(pluck(bm[k % 8] - 12 + (0 if tt < 36 else 0), 0.45, 0.32, 0.2), tt)
    if tt >= 33 or k % 2 == 0: put(kick(0.35 + 0.25 * (tt - 30) / 12), tt)
    if tt >= 36 and k % 2 == 1: put(env(noise(0.15, 0.25, 0.6), 0.001, 25), tt)     # 军鼓
    if tt >= 38: put(kick(0.4), tt + beat2 / 2); put(env(noise(0.05, 0.12), 0.001, 60), tt + beat2 / 4)
    tt += beat2; k += 1
for tt in (36.0, 38.0): t = np.arange(int(1.6 * SR)) / SR; put(0.05 * np.sin(2 * np.pi * f(81) * t) * (1 + np.sin(2 * np.pi * 7 * t)) * np.exp(-t * 1.5), tt)   # 高音颤音
put(env(noise(0.55, 0.45, 0.5), 0.01, 5), 38.5)              # 撕布
for i in range(6): put(env(noise(0.3, 0.12, 0.2), 0.02, 6), 38.6 + i * 0.12)
t = np.arange(int(1.9 * SR)) / SR; fr = 420 + 260 * np.minimum(1, t / 0.5) - 120 * np.maximum(0, t - 1.2)
put(0.22 * np.sin(2 * np.pi * np.cumsum(fr * (1 + 0.02 * np.sin(2 * np.pi * 6 * t))) / SR) * np.minimum(1, t / 0.15) * np.minimum(1, (1.9 - t) / 0.4), 40.05)   # 嚎叫
for tt in (6.0, 12.0, 18.0, 24.0, 30.0, 36.0): put(ding(), tt)
for tt in (10.25, 16.25, 22.25, 28.25, 34.25, 40.25, 46.25): t = np.arange(int(0.25 * SR)) / SR; put(0.09 * np.sin(2 * np.pi * (700 + 900 * t) * t) * np.exp(-t * 12), tt)  # 冷知识卡 "啵"
out[int(42.0 * SR):int(44.0 * SR)] = 0                          # 42 秒硬切静音
# 呜咽
t = np.arange(int(0.9 * SR)) / SR; put(0.07 * np.sin(2 * np.pi * np.cumsum(900 - 300 * t + 40 * np.sin(2 * np.pi * 7 * t)) / SR) * np.minimum(1, t / 0.1) * np.minimum(1, (0.9 - t) / 0.3), 42.7)
# ---------- 44-58 单钢琴 + 弦乐
prog = [([57, 60, 64], 69), ([53, 57, 60], 72), ([48, 52, 55], 67), ([55, 59, 62], 71), ([57, 60, 64], 72), ([53, 57, 60], 69), ([55, 59, 62], 67)]
for j, (ch, mel) in enumerate(prog):
    t0 = 44.0 + j * 2.0
    put(piano(ch[0] - 12, 3, 0.16), t0); put(piano(mel, 2.6, 0.2), t0 + 0.02); put(piano(ch[2], 2.0, 0.1), t0 + 1.0)
    if j >= 1: put(pad(ch, 2.3, 0.012 + 0.004 * j, 1.2), t0)
put(env(noise(0.08, 0.15, 0.4), 0.001, 30), 48.75); put(env(noise(0.05, 0.08, 0.4), 0.001, 40), 49.3)   # 报纸落地弹一下
put(piano(64, 3.5, 0.14), 54.1); put(piano(60, 3.5, 0.12), 56.1); put(pad([48, 52, 55, 60], 4.0, 0.022, 0.6), 54.0)
T = np.arange(N) / SR
out *= np.minimum(1, T / 0.05) * np.minimum(1, (DUR - T) / 2.0)
out = np.int16(np.clip(out / np.abs(out).max() * 0.85, -1, 1) * 32767)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'output/_audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.repeat(out, 2).tobytes())
