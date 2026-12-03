# 《为什么摸狗狗时，它总爱把爪子搭给你？》配乐 + 音效 (全部程序合成, 没有配音), 60 秒
#  0-8.6    钢琴 + 拨弦, 好奇的小动机, 7.3 秒 “啪嗒”
#  8.6-20.5 尤克里里 120bpm (C-Am-F-G), 拍爪声
#  20.5-27.5 回忆: 八音盒 + 柔和拨弦
#  27.5-32.5 紧张: 小调低音 + 心跳
#  32.5-40.5 俏皮 128bpm, 皇冠落地叮当, 小猫落地 “啵嘤”
#  40.5-46.5 高潮 150bpm, 鼓点越来越密 + 疯狂拍爪
#  46.5-50.5 收住, 稀疏拨弦
#  50.5-60  温柔钢琴和弦 + 弦乐, 淡出
import numpy as np, wave, sys
SR, DUR = 44100, 60.0
N = int(SR * DUR); out = np.zeros(N); rnd = np.random.default_rng(7)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
# 与 scene.js 的 SHOTS 时长一致
D = [2.6, 2, 2, 2, 2, 2, 2.4, 2.5, 3, 2.5, 2.5, 2, 2.5, 2.5, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2.5, 3, 4]
T0 = np.concatenate([[0], np.cumsum(D)[:-1]])
FLASH = [4, 7, 9, 12, 14, 16, 18, 21, 23, 25]
CARDS = [6, 8, 10, 13, 15, 21]

def put(sig, t0, g=1.0):
    s = int(t0 * SR); e = min(N, s + len(sig))
    if e > s: out[s:e] += g * sig[:e - s]
def piano(m, d=2.5, g=0.25):
    t = np.arange(int(d * SR)) / SR; fr = f(m)
    s = sum(a * np.sin(2 * np.pi * fr * k * t) * np.exp(-t * (1.2 + k * 0.9)) for k, a in [(1, 1), (2, 0.4), (3, 0.18), (4, 0.08)])
    return g * s * np.minimum(1, t / 0.004)
def pluck(m, d=0.6, g=0.22, bright=0.5):   # Karplus-Strong
    n = int(d * SR); p = max(2, int(SR / f(m))); buf = rnd.uniform(-1, 1, p); y = np.zeros(n)
    dec = 0.994 if bright > 0.4 else 0.985
    for i in range(n):
        y[i] = buf[i % p]; buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * dec
    return g * y * np.exp(-np.arange(n) / SR * 2)
def mbox(m, g=0.1):   # 八音盒
    t = np.arange(int(1.2 * SR)) / SR; fr = f(m)
    return g * (np.sin(2 * np.pi * fr * t) + 0.3 * np.sin(2 * np.pi * fr * 4.2 * t) * np.exp(-t * 12)) * np.exp(-t * 3.5)
def noise(d, g=1.0, lp=0.0):
    x = rnd.uniform(-1, 1, int(d * SR))
    if lp:
        for i in range(1, len(x)): x[i] = x[i - 1] + lp * (x[i] - x[i - 1])
    return g * x
def env(sig, a, r): t = np.arange(len(sig)) / SR; return sig * np.minimum(1, t / max(a, 1e-4)) * np.exp(-t * r)
def kick(g=0.5): t = np.arange(int(0.25 * SR)) / SR; return g * np.sin(2 * np.pi * (50 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 14)
def ding(g=0.16): t = np.arange(int(0.8 * SR)) / SR; return g * (np.sin(2 * np.pi * 1568 * t) + 0.5 * np.sin(2 * np.pi * 2349 * t)) * np.exp(-t * 6)
def boop(g=0.2, f0=520, f1=900, d=0.16):   # 软软的“啪嗒” (肉垫)
    t = np.arange(int(d * SR)) / SR; fr = f0 + (f1 - f0) * np.exp(-t * 30)
    return g * np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 28) + env(noise(d, 0.08 * g / 0.2, 0.3), 0.001, 60)
def pop(g=0.09): t = np.arange(int(0.25 * SR)) / SR; return g * np.sin(2 * np.pi * (700 + 900 * t) * t) * np.exp(-t * 12)
def pad(ms, d, g=0.05, a=1.5):
    t = np.arange(int(d * SR)) / SR; s = np.zeros_like(t)
    for m in ms:
        for det in (-0.12, 0, 0.1):
            ph = 2 * np.pi * f(m + det) * t; s += sum(np.sin(k * ph) / k for k in range(1, 6))
    e = np.minimum(1, t / a) * np.minimum(1, (d - t) / 0.8)
    return g * s * e * (1 + 0.08 * np.sin(2 * np.pi * 5 * t))
def groove(t0, t1, bpm, chords, g=1.0, drums=True):
    beat = 60 / bpm; tt = t0; k = 0
    while tt < t1 - 0.01:
        ch = chords[int((tt - t0) / (beat * 4)) % len(chords)]; pat = [0, 2, 1, 3, 2, 1, 3, 2]
        put(pluck(ch[pat[k % 8]] + 12, 0.45, 0.15 * g), tt)
        if k % 2 == 0: put(pluck(ch[0] - 12, 0.55, 0.12 * g, 0.3), tt)
        if drums:
            if k % 4 == 2: put(env(noise(0.06, 0.12 * g), 0.002, 50), tt)
            if k % 8 == 0: put(kick(0.22 * g), tt)
        tt += beat / 2; k += 1
C, Am, F, G, Em, Dm = [60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 55, 59, 64], [50, 53, 57, 62]

# ---------- 0-8.6 开场: 好奇的小动机
for tt, m in [(0.15, 72), (0.55, 76), (0.95, 79), (1.6, 77), (2.6, 72), (3.0, 74), (3.4, 76), (4.6, 79), (5.3, 81), (6.0, 79)]: put(piano(m, 1.6, 0.16), tt)
for tt in np.arange(0.0, 8.6, 0.5): put(pluck(48 if int(tt) % 4 < 2 else 53, 0.5, 0.1, 0.3), tt)
t = np.arange(int(1.6 * SR)) / SR; put(0.05 * np.sin(2 * np.pi * np.cumsum(500 + 500 * t / 1.6) / SR) * np.minimum(1, t / 0.2) * np.exp(-t * 0.6), 5.0)   # 爪子抬起的上滑音
put(boop(0.32), 7.3); put(kick(0.25), 7.3)
# ---------- 8.6-20.5 尤克里里
groove(8.6, 20.5, 120, [C, Am, F, G])
for tt in (10.9, 11.4, 11.9): put(boop(0.3, 600, 1000), tt)
put(boop(0.25), 15.5)
for k in range(6): put(mbox(84 + [0, 4, 7, 12, 7, 4][k], 0.05), 15.6 + k * 0.18)   # 爱心飘起的亮晶晶
# ---------- 20.5-27.5 回忆: 八音盒
mel = [76, 79, 84, 83, 79, 76, 74, 76, 79, 77, 76, 74, 72, 74]
for k, m in enumerate(mel): put(mbox(m + 12, 0.1), 20.6 + k * 0.48)
for k, ch in enumerate([F, C, G, Am]): put(pad(ch, 1.9, 0.01, 0.6), 20.5 + k * 1.75)
for tt in np.arange(23.0, 25.5, 0.3): put(boop(0.08, 400, 650, 0.1), tt)   # 小奶狗推推推
put(boop(0.28), 26.6)
# ---------- 27.5-32.5 紧张: 小调 + 心跳
for k, tt in enumerate(np.arange(27.5, 32.5, 0.5)): put(pluck([45, 45, 48, 47][k % 4] - 12, 0.45, 0.28, 0.2), tt)
for tt in np.arange(27.6, 32.5, 0.8): put(kick(0.3), tt); put(kick(0.2), tt + 0.22)
t = np.arange(int(4.8 * SR)) / SR; put(0.02 * np.sin(2 * np.pi * f(81) * t) * (1 + np.sin(2 * np.pi * 6 * t)) * np.minimum(1, t / 1.0) * np.minimum(1, (4.8 - t) / 0.3), 27.6)
put(boop(0.18, 420, 600), 28.6)
# ---------- 32.5-40.5 俏皮
groove(32.5, 40.5, 128, [F, G, Em, Am], 0.95)
for k in range(3): put(env(noise(0.04, 0.1), 0.001, 80), 32.9 + k * 0.08)
for k, tt in enumerate([34.75, 35.05, 35.25]): t = np.arange(int(0.5 * SR)) / SR; put((0.12 - 0.03 * k) * (np.sin(2 * np.pi * 2093 * t) + 0.6 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t * 9), tt)   # 皇冠叮当
put(kick(0.4), 34.9)   # 红叉 “咚”
t = np.arange(int(0.5 * SR)) / SR; put(0.14 * np.sin(2 * np.pi * np.cumsum(300 + 500 * np.abs(np.sin(t * 18)) * np.exp(-t * 4)) / SR) * np.exp(-t * 5), 36.8)   # 小猫落地 “啵嘤”
put(boop(0.22, 700, 1100), 37.4)
put(env(noise(0.25, 0.25, 0.4), 0.005, 14), 38.7)   # 小猫推开手 “唰”
# ---------- 40.5-46.5 高潮
groove(40.5, 46.5, 150, [Am, F, C, G], 1.15)
beat = 60 / 150; tt = 40.5; k = 0
while tt < 46.5:
    put(kick(0.35 + 0.15 * (tt - 40.5) / 6), tt)
    if k % 2: put(env(noise(0.14, 0.26, 0.6), 0.001, 25), tt)
    if tt > 43: put(env(noise(0.04, 0.12), 0.001, 70), tt + beat / 2)
    tt += beat; k += 1
tt = 40.6
while tt < 46.4:   # 疯狂拍爪, 越来越密
    put(boop(0.16, 550 + 300 * rnd.random(), 900 + 300 * rnd.random(), 0.1), tt); tt += max(0.07, 0.25 - (tt - 40.5) * 0.035)
t = np.arange(int(1.8 * SR)) / SR; put(0.04 * np.sin(2 * np.pi * np.cumsum(f(72) + 600 * t / 1.8) / SR) * np.minimum(1, t / 1.5), 44.6)   # 上升音
# ---------- 46.5-50.5 冷静
for k, tt in enumerate(np.arange(46.6, 50.5, 0.5)): put(pluck([C, G, Am, F][k // 2 % 4][k % 3] + 12, 0.6, 0.12), tt)
put(boop(0.15, 500, 700), 46.9); put(boop(0.12, 500, 700), 47.3)
# ---------- 50.5-60 温柔
prog = [(F, 72), (C, 76), (G, 74), (Am, 72), (F, 69), (C, 67)]
for j, (ch, m) in enumerate(prog):
    t0 = 50.5 + j * 1.55
    put(piano(ch[0] - 12, 3, 0.15), t0); put(piano(m, 2.6, 0.18), t0 + 0.02); put(piano(ch[2], 2.0, 0.08), t0 + 0.75)
    put(pad(ch, 1.9, 0.012 + 0.003 * j, 0.8), t0)
put(boop(0.14, 450, 650), 51.6)
for k in range(5): put(mbox(84 + [0, 4, 7, 12, 16][k], 0.045), 56.4 + k * 0.15)
put(pad([48, 52, 55, 60], 4.5, 0.02, 0.6), 55.5)
# ---------- 换场 “叮” + 冷知识卡 “啵”
for i in FLASH: put(ding(0.1 if i in (23, 25) else 0.16), T0[i])
for i in CARDS: put(pop(), T0[i] + 0.25)
T = np.arange(N) / SR
out *= np.minimum(1, T / 0.05) * np.minimum(1, (DUR - T) / 2.0)
out = np.int16(np.clip(out / np.abs(out).max() * 0.85, -1, 1) * 32767)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'output/_audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.repeat(out, 2).tobytes())
