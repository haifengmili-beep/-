#!/usr/bin/env python3
"""程序合成配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav"""
import os, wave
import numpy as np

SR = 44100
DURS = [4, 8, 8, 8, 10, 8, 8, 10, 8, 8, 10, 6]
NAMES = ['hook', 'wake', 'tram', 'boss', 'order', 'wash', 'storm', 'latte', 'praise', 'dusk', 'call', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
n = int(TOTAL * SR) + SR
out = np.zeros(n)
rng = np.random.default_rng(7)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(sig, t0, vol=1.0):
    i0 = int(t0 * SR); e = min(n, i0 + len(sig))
    if e > i0: out[i0:e] += sig[:e - i0] * vol

def note(f, d, kind='sin', decay=2.5):
    t = tt(d)
    if kind == 'tri': s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
    elif kind == 'sq': s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
    elif kind == 'ep':  # 电钢琴
        s = np.sin(2 * np.pi * f * t + 0.8 * np.sin(2 * np.pi * f * t) * np.exp(-t * 4))
    else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return s * np.minimum(1, t / 0.01) * np.exp(-t * decay)

def noise(d, smooth=1):
    s = rng.standard_normal(int(d * SR))
    return np.convolve(s, np.ones(smooth) / smooth, 'same') if smooth > 1 else s

def kick(t0, v=0.3):
    k = tt(0.15); add(np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t0, v)

def hat(t0, v=0.03):
    k = tt(0.04); add(noise(0.04) * np.exp(-k * 90), t0, v)

# ---- 配乐: 轻快咖啡馆 lo-fi → 越来越快越慌 (点单/洗杯/暴雨/拉花) → 被夸后转温柔 → 夜车里只剩和弦 → 淡出
prog = [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)]      # Cmaj7 Am7 Fmaj7 G7
mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 72, 69, 72, 74, 71, 67, 71]
busy_end = S['praise']
t = 0.0; step = 0
while t < busy_end - 0.15:
    u = t / busy_end
    bpm = 96 + 44 * u ** 1.5
    beat = 60 / bpm / 2
    if True:
        if step % 2 == 0 or u > 0.45: add(note(mtof(mel[step % 16]), beat * 1.6, 'ep', 3.0), t, 0.08)
        if step % 8 == 0:
            for m in prog[(step // 8) % 4]: add(note(mtof(m), beat * 8, 'tri', 1.2), t, 0.045)
            add(note(mtof(prog[(step // 8) % 4][0] - 24), beat * 4, 'sin', 2.0), t, 0.18)
        if step % 4 == 0: kick(t, 0.28)
        if step % 4 == 2: k = tt(0.12); add(noise(0.12, 3) * np.exp(-k * 35), t, 0.05 + 0.04 * u)
        hat(t + beat * 0.55, 0.025 + 0.02 * u)
        if u > 0.6 and step % 2: add(note(mtof(mel[(step + 5) % 16] + 12), beat, 'sq', 6), t, 0.02)
    t += beat; step += 1
# 温柔段: 被夸 → 下班 (慢速电钢琴 + 长和弦)
soft = [(65, 69, 72, 76), (64, 67, 71, 74), (62, 65, 69, 72), (60, 64, 67, 72)]
t0 = S['praise']
for k in range(8):
    ch = soft[k % 4]
    for j, m in enumerate(ch): add(note(mtof(m), 3.0, 'ep', 1.0), t0 + k * 2 + j * 0.09, 0.07)
    add(note(mtof(ch[0] - 24), 2.0, 'sin', 1.0), t0 + k * 2, 0.15)
    for j in range(4): add(note(mtof(ch[(j * 2) % 4] + 12), 0.6, 'ep', 3.0), t0 + k * 2 + j * 0.5, 0.045)
# 夜车: 很慢的和弦, 最后淡出
t0 = S['call']
night = [(57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 67), (60, 64, 67, 72)]
for k in range(8):
    ch = night[k % 4]
    for j, m in enumerate(ch): add(note(mtof(m), 3.2, 'sin', 0.8), t0 + k * 2 + j * 0.15, 0.06)
    add(note(mtof(ch[-1] + 12), 1.2, 'ep', 2.5), t0 + k * 2 + 1.0, 0.04)
add(note(mtof(84), 3.0, 'ep', 1.2), S['end'] + 3.3, 0.06); add(note(mtof(88), 3.0, 'ep', 1.2), S['end'] + 3.45, 0.05)

# ---- 音效
for s0 in STARTS[1:]:                                   # 切场景 叮
    add(note(mtof(96), 0.5, 'sin', 5), s0, 0.10); add(note(mtof(103), 0.5, 'sin', 5), s0 + 0.07, 0.08)
k = tt(0.6); add(note(mtof(91), 0.6, 'sin', 1) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 7 * k))), 0.2, 0.05)   # 开头: 手抖的小颤音
for i in range(18):                                     # 闹钟 铃铃铃
    add(note(2100, 0.06, 'sq', 30), S['wake'] + 0.05 + i * 0.13, 0.06)
add(note(mtof(79), 0.25, 'sin', 8), S['wake'] + 1.05, 0.1); add(note(mtof(86), 0.3, 'sin', 8), S['wake'] + 1.15, 0.1)   # 弹起来
for a in (0.3, 0.6):                                    # 电车铃 叮叮
    add(note(1320, 1.2, 'sin', 3), S['tram'] + a, 0.09); add(note(1980, 1.0, 'sin', 4), S['tram'] + a, 0.04)
k = tt(0.6); add(noise(0.6, 12) * np.sin(np.pi * k / 0.6) ** 2, S['boss'] + 4.6, 0.35)       # 围裙 嗖
add(note(mtof(60), 0.3, 'tri', 8), S['boss'] + 5.4, 0.15)                                       # 糊脸 噗
for i in range(7):                                      # 英文气泡 噗噗噗
    add(note(mtof(72 + (i * 5) % 12), 0.12, 'sq', 18), S['order'] + 0.9 + i * 0.75, 0.05)
k = tt(1.2); add(noise(1.2, 3) * np.exp(-k * 2.2), S['wash'] + 2.3, 0.35)                     # 水 哗
k = tt(0.3); add(np.sin(2 * np.pi * (300 + 900 * k) * k) * np.exp(-k * 6), S['wash'] + 2.35, 0.15)   # 炸毛 boing
k = tt(5.5); add(noise(5.5, 40) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * k)) * np.minimum(1, k / 1.0), S['storm'] + 1.3, 0.6)   # 风
add(noise(5.5, 2) * np.minimum(1, tt(5.5) / 1.5), S['storm'] + 1.8, 0.05)                    # 雨
for a in (2.05, 4.95):                                  # 闪电 + 雷
    k = tt(1.5); add(noise(1.5, 80) * np.exp(-k * 2), S['storm'] + a, 0.8)
k = tt(1.6); add(noise(1.6, 6) * np.minimum(1, k / 0.2) * np.exp(-k * 0.8), S['latte'] + 3.4, 0.08)   # 倒奶
add(note(mtof(67), 0.4, 'tri', 5), S['latte'] + 5.2, 0.12); add(note(mtof(61), 0.6, 'tri', 4), S['latte'] + 5.45, 0.12)  # 糟了
k = tt(0.12); add(noise(0.12) * np.exp(-k * 40), S['praise'] + 2.5, 0.4); add(noise(0.08) * np.exp(-tt(0.08) * 60), S['praise'] + 2.62, 0.3)   # 咔嚓
for j, m in enumerate((84, 88, 91)): add(note(mtof(m), 0.8, 'sin', 4), S['praise'] + 3.0 + j * 0.08, 0.06)   # 被夸 闪闪
add(note(1800, 0.18, 'sin', 10), S['call'] + 1.2, 0.12)                                         # 刷卡 嘀
for i in range(2): add(note(mtof(76), 0.25, 'ep', 6), S['call'] + 2.4 + i * 0.3, 0.08); add(note(mtof(81), 0.25, 'ep', 6), S['call'] + 2.52 + i * 0.3, 0.08)  # 来电

fade = int(1.6 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade) ** 1.5; out[end:] = 0
out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output'), exist_ok=True)
with wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
