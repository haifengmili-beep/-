#!/usr/bin/env python3
"""喜剧版配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
定格时音乐全停 (喜剧停顿), 再接刮擦 / 盖章 / 包袱音效。"""
import os, wave
import numpy as np

SR = 44100
DURS = [5, 8, 8, 8, 10, 9, 8, 10, 7, 9, 8, 8]
NAMES = ['hook', 'wake', 'tram', 'boss', 'order', 'wash', 'storm', 'latte', 'praise', 'dusk', 'call', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
FREEZE = {'hook': (2.6, 2.4), 'boss': (5.9, 1.7), 'order': (7.6, 1.6), 'wash': (4.0, 1.7), 'latte': (6.0, 1.4), 'dusk': (6.6, 1.6)}
N = int(TOTAL * SR) + SR
music, sfx = np.zeros(N), np.zeros(N)
rng = np.random.default_rng(7)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def add(buf, sig, t0, vol=1.0):
    i0 = int(t0 * SR); e = min(N, i0 + len(sig))
    if e > i0: buf[i0:e] += sig[:e - i0] * vol


def note(f, d, kind='sin', decay=2.5):
    t = tt(d)
    if kind == 'tri': s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
    elif kind == 'sq': s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
    elif kind == 'saw': s = 2 * ((t * f) % 1) - 1
    elif kind == 'ep': s = np.sin(2 * np.pi * f * t + 0.8 * np.sin(2 * np.pi * f * t) * np.exp(-t * 4))
    else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return s * np.minimum(1, t / 0.01) * np.exp(-t * decay)


def noise(d, smooth=1):
    s = rng.standard_normal(int(d * SR))
    return np.convolve(s, np.ones(smooth) / smooth, 'same') if smooth > 1 else s


def sweep(f0, f1, d, decay=3.0):
    t = tt(d); f = f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay)

# ---------------------------------------------------------------- 配乐
prog = [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)]
mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 72, 69, 72, 74, 71, 67, 71]
busy_end = S['praise']
t = 0.0; step = 0
while t < busy_end - 0.15:
    u = t / busy_end
    beat = 60 / (100 + 40 * u ** 1.5) / 2
    if not (S['wash'] <= t < S['wash'] + 3.3):           # 潜行段换成拨弦
        if step % 2 == 0 or u > 0.45: add(music, note(mtof(mel[step % 16]), beat * 1.6, 'ep', 3.0), t, 0.08)
        if step % 8 == 0:
            for m in prog[(step // 8) % 4]: add(music, note(mtof(m), beat * 8, 'tri', 1.2), t, 0.045)
            add(music, note(mtof(prog[(step // 8) % 4][0] - 24), beat * 4, 'sin', 2.0), t, 0.18)
        if step % 4 == 0: k = tt(0.15); add(music, np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t, 0.28)
        if step % 4 == 2: k = tt(0.12); add(music, noise(0.12, 3) * np.exp(-k * 35), t, 0.05 + 0.04 * u)
        k = tt(0.04); add(music, noise(0.04) * np.exp(-k * 90), t + beat * 0.55, 0.025 + 0.02 * u)
    t += beat; step += 1
# 特工潜行: 小调拨弦 (踮脚)
for i, m in enumerate([45, 48, 50, 51, 50, 48, 45, 44] * 2):
    add(music, note(mtof(m + 12), 0.18, 'tri', 14), S['wash'] + 0.1 + i * 0.2, 0.22)
# 被夸以后: 温柔电钢琴
soft = [(65, 69, 72, 76), (64, 67, 71, 74), (62, 65, 69, 72), (60, 64, 67, 72)]
for k in range(8):
    ch = soft[k % 4]; t0 = S['praise'] + 2.6 + k * 1.6
    if t0 > S['dusk'] + 6.4: break
    for j, m in enumerate(ch): add(music, note(mtof(m), 2.6, 'ep', 1.0), t0 + j * 0.08, 0.07)
    add(music, note(mtof(ch[0] - 24), 1.6, 'sin', 1.0), t0, 0.15)
    for j in range(4): add(music, note(mtof(ch[(j * 2) % 4] + 12), 0.5, 'ep', 3.0), t0 + j * 0.4, 0.045)
# 夜车: 慢和弦
night = [(57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 67), (60, 64, 67, 72)]
for k in range(8):
    ch = night[k % 4]; t0 = S['call'] + k * 1.9
    if t0 > S['end'] + 4.4: break
    for j, m in enumerate(ch): add(music, note(mtof(m), 3.0, 'sin', 0.8), t0 + j * 0.15, 0.06)
    add(music, note(mtof(ch[-1] + 12), 1.2, 'ep', 2.5), t0 + 1.0, 0.04)
# 定格 = 音乐全停 (前后各 40ms 淡入淡出)
env = np.ones(N); f = int(0.04 * SR)
for name, (a, l) in FREEZE.items():
    i0, i1 = int((S[name] + a) * SR), int((S[name] + a + l) * SR)
    env[i0:i1] = 0; env[i0 - f:i0] = np.minimum(env[i0 - f:i0], np.linspace(1, 0, f)); env[i1:i1 + f] = np.linspace(0, 1, f)
music *= env

# ---------------------------------------------------------------- 音效
def scratch(t0):     # 唱片刮擦
    k = tt(0.35); s = noise(0.35, 2) * np.sin(2 * np.pi * (14 - 30 * k) * k) ** 2 * np.exp(-k * 4)
    add(sfx, s, t0, 0.5); add(sfx, sweep(900, 180, 0.3, 6), t0, 0.15)
def thump(t0, v=0.45):   # 盖章 砰
    k = tt(0.25); add(sfx, np.sin(2 * np.pi * (120 * np.exp(-k * 12)) * k * 4) * np.exp(-k * 14), t0, v); add(sfx, noise(0.06) * np.exp(-tt(0.06) * 60), t0, 0.15)
def ding(t0, v=0.10): add(sfx, note(mtof(96), 0.5, 'sin', 5), t0, v); add(sfx, note(mtof(103), 0.5, 'sin', 5), t0 + 0.07, v * 0.8)
def blip(t0, up=True): add(sfx, sweep(500 if up else 900, 900 if up else 400, 0.18, 8), t0, 0.12)
def dundun(t0):      # 咚咚咚 (伏笔)
    for j, m in enumerate((43, 42, 38)):
        add(sfx, note(mtof(m), 0.6 if j < 2 else 1.6, 'saw', 3 if j < 2 else 1.2) * 0.6 + note(mtof(m - 12), 0.6 if j < 2 else 1.6, 'sin', 2), t0 + j * 0.32, 0.22)
def trombone(t0):    # 伤心长号 wah wah wah waaah
    for j, m in enumerate((58, 57, 56, 55)):
        d = 0.42 if j < 3 else 1.3; k = tt(d)
        s = (2 * ((np.cumsum(mtof(m) * (1 + 0.012 * np.sin(2 * np.pi * 6 * k) * (j == 3))) / SR) % 1) - 1)
        s = np.convolve(s, np.ones(6) / 6, 'same') * np.minimum(1, k / 0.04) * np.minimum(1, (d - k) / 0.08)
        add(sfx, s, t0 + j * 0.45, 0.16)

for s0 in STARTS[1:]: ding(s0)
for name, (a, l) in FREEZE.items(): scratch(S[name] + a); thump(S[name] + a + 0.15)
# 1 开头: 手抖颤音
add(sfx, note(mtof(91), 0.8, 'sin', 1) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 7 * tt(0.8)))), 0.3, 0.05)
# 2 闹钟 / 弹起 / 元气 / 天气卡 / 咚咚咚
for i in range(9): add(sfx, note(2100, 0.06, 'sq', 30), S['wake'] + 0.05 + i * 0.13, 0.06)
add(sfx, sweep(300, 1200, 0.35, 3), S['wake'] + 1.0, 0.15)
for j, m in enumerate((72, 76, 79, 84)): add(sfx, note(mtof(m), 0.3, 'ep', 6), S['wake'] + 4.3 + j * 0.08, 0.08)
blip(S['wake'] + 4.8); add(sfx, noise(0.3, 10) * np.sin(np.pi * tt(0.3) / 0.3) ** 2, S['wake'] + 5.6, 0.3)
dundun(S['wake'] + 6.2)
# 3 电车铃 + 三次伸手 (越来越高的问号音) + 第一份温柔
for a in (0.2, 0.45): add(sfx, note(1320, 1.2, 'sin', 3), S['tram'] + a, 0.08)
for j, a in enumerate((1.1, 2.4, 3.7)): add(sfx, sweep(400 + j * 150, 700 + j * 250, 0.25, 6), S['tram'] + a, 0.12)
for j, m in enumerate((84, 88, 91)): add(sfx, note(mtof(m), 0.8, 'sin', 4), S['tram'] + 5.3 + j * 0.08, 0.05)
# 4 Steve "？" / 围裙 嗖 + 糊脸
blip(S['boss'] + 3.4); blip(S['boss'] + 3.55)
add(sfx, noise(0.6, 12) * np.sin(np.pi * tt(0.6) / 0.6) ** 2, S['boss'] + 4.6, 0.35); add(sfx, note(mtof(55), 0.3, 'tri', 8), S['boss'] + 5.3, 0.2)
# 5 英文气泡 噗噗噗 / 蚊香眼 / 自信 / boing 超大杯
for i in range(6): add(sfx, note(mtof(72 + (i * 5) % 12), 0.12, 'sq', 18), S['order'] + 0.9 + i * 0.55, 0.05)
add(sfx, sweep(1200, 300, 1.0, 1.5) * np.sin(2 * np.pi * 8 * tt(1.0)), S['order'] + 3.4, 0.08)
for j, m in enumerate((79, 84)): add(sfx, note(mtof(m), 0.3, 'ep', 6), S['order'] + 4.7 + j * 0.1, 0.09)
k = tt(0.8); add(sfx, np.sin(2 * np.pi * np.cumsum(180 + 120 * np.sin(2 * np.pi * 9 * k) * np.exp(-k * 4)) / SR) * np.exp(-k * 3), S['order'] + 6.3, 0.35)
thump(S['order'] + 6.25, 0.5)
# 6 水爆 + 炸毛 / 3 小时后
add(sfx, noise(1.0, 3) * np.exp(-tt(1.0) * 2.5), S['wash'] + 3.4, 0.4); add(sfx, sweep(300, 1400, 0.3, 4), S['wash'] + 3.45, 0.2)
add(sfx, note(mtof(60), 0.4, 'ep', 4), S['wash'] + 5.8, 0.1); add(sfx, note(mtof(55), 0.6, 'ep', 3), S['wash'] + 6.1, 0.1)
# 7 哼歌 → 闪电雷声 → 风雨 → 垃圾袋飞走 → 伏笔回收
for j, m in enumerate((79, 81, 84, 81)): add(sfx, note(mtof(m), 0.28, 'sin', 4), S['storm'] + 0.2 + j * 0.28, 0.05)
for a in (1.4, 4.5): add(sfx, noise(1.6, 80) * np.exp(-tt(1.6) * 1.8), S['storm'] + a, 0.9); add(sfx, noise(0.1) * np.exp(-tt(0.1) * 40), S['storm'] + a, 0.25)
k = tt(6.6); add(sfx, noise(6.6, 40) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * k)) * np.minimum(1, k / 0.6), S['storm'] + 1.4, 0.6)
add(sfx, noise(6.6, 2) * np.minimum(1, tt(6.6) / 0.8), S['storm'] + 1.4, 0.05)
add(sfx, sweep(600, 1500, 0.6, 2), S['storm'] + 2.6, 0.08)
for i in range(10): add(sfx, noise(0.03) * np.exp(-tt(0.03) * 80), S['storm'] + 3.9 + i * 0.12, 0.12)   # 牙齿打颤
thump(S['storm'] + 5.6); dundun(S['storm'] + 5.7)
# 8 老板一气呵成 / 慢动作 / 伤心长号 / Table 3
for j, m in enumerate((84, 88, 91, 96)): add(sfx, note(mtof(m), 0.6, 'sin', 4), S['latte'] + 0.6 + j * 0.07, 0.05)
k = tt(2.6); add(sfx, np.sin(2 * np.pi * 55 * k) * 0.5 * np.minimum(1, k / 0.5), S['latte'] + 2.8, 0.15)   # 慢动作低音
add(sfx, noise(1.8, 6) * np.minimum(1, tt(1.8) / 0.3) * np.exp(-tt(1.8) * 0.8), S['latte'] + 3.6, 0.07)
trombone(S['latte'] + 6.2)
# 9 Sorry / 咔嚓 / 被夸 闪闪
add(sfx, sweep(800, 300, 0.3, 4), S['praise'] + 1.0, 0.1)
add(sfx, noise(0.12) * np.exp(-tt(0.12) * 40), S['praise'] + 2.3, 0.4); add(sfx, noise(0.08) * np.exp(-tt(0.08) * 60), S['praise'] + 2.42, 0.3)
blip(S['praise'] + 3.0)
for j, m in enumerate((84, 88, 91)): add(sfx, note(mtof(m), 0.8, 'sin', 4), S['praise'] + 4.0 + j * 0.08, 0.06)
# 10 点赞数刷刷涨 / 可颂掉地上 / 咚咚咚
for i in range(14): add(sfx, note(1600 + i * 60, 0.05, 'sin', 30), S['dusk'] + 4.4 + i * 0.09, 0.05)
thump(S['dusk'] + 6.0, 0.3); dundun(S['dusk'] + 5.2)
# 11 刷卡 嘀 / 来电 / 问题不大 叮
add(sfx, note(1800, 0.18, 'sin', 10), S['call'] + 0.8, 0.12)
for i in range(2): add(sfx, note(mtof(76), 0.25, 'ep', 6), S['call'] + 1.8 + i * 0.3, 0.08); add(sfx, note(mtof(81), 0.25, 'ep', 6), S['call'] + 1.92 + i * 0.3, 0.08)
for j, m in enumerate((84, 91)): add(sfx, note(mtof(m), 0.5, 'sin', 5), S['call'] + 4.0 + j * 0.1, 0.07)
for i in range(3): thump(S['call'] + 5.3 + i * 0.35, 0.12)
# 12 哈欠 / 片尾 / 黑暗里睁眼
add(sfx, sweep(500, 250, 1.2, 1.5), S['end'] + 0.7, 0.05)
for j, m in enumerate((72, 76, 79, 84)): add(sfx, note(mtof(m), 2.0, 'ep', 1.2), S['end'] + 4.9 + j * 0.12, 0.06)
add(sfx, note(mtof(103), 0.6, 'sin', 4), S['end'] + 6.5, 0.14); dundun(S['end'] + 6.8)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
