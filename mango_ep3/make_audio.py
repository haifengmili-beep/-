#!/usr/bin/env python3
"""第三集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
定格时音乐全停 (喜剧停顿), 再接刮擦 / 盖章 / 包袱音效。"""
import os, wave
import numpy as np

SR = 44100
DURS = [6, 8, 8, 8, 10, 7, 10, 10, 10, 5, 7, 10]
NAMES = ['hook', 'box', 'folder', 'bird', 'cupboard', 'sun', 'bribe', 'bank', 'ref', 'mail', 'unfort', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
FREEZE = {'hook': (4.4, 1.4), 'box': (6.4, 1.5), 'folder': (6.3, 1.5), 'bird': (6.3, 1.5), 'cupboard': (8.2, 1.5), 'sun': (5.2, 1.5), 'bribe': (8.3, 1.5), 'bank': (8.2, 1.5)}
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
mel = [79, 76, 79, 83, 81, 79, 76, 72, 77, 76, 74, 72, 74, 76, 74, 71]
def bar(t, step, beat, u):
    if step % 2 == 0 or u > 0.5: add(music, note(mtof(mel[step % 16]), beat * 1.6, 'ep', 3.0), t, 0.08)
    if step % 8 == 0:
        for m in prog[(step // 8) % 4]: add(music, note(mtof(m), beat * 8, 'tri', 1.2), t, 0.045)
        add(music, note(mtof(prog[(step // 8) % 4][0] - 24), beat * 4, 'sin', 2.0), t, 0.18)
    if step % 4 == 0: k = tt(0.15); add(music, np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t, 0.28)
    if step % 4 == 2: k = tt(0.12); add(music, noise(0.12, 3) * np.exp(-k * 35), t, 0.05 + 0.04 * u)
    k = tt(0.04); add(music, noise(0.04) * np.exp(-k * 90), t + beat * 0.55, 0.025 + 0.02 * u)
# 主题: 街上 / 钻柜子 (加速) / 抢阳光. 其他段落各有各的配乐
t = 0.0; step = 0
while t < S['bribe'] - 0.1:
    fast = S['cupboard'] + 3.6 <= t < S['cupboard'] + 7
    beat = 60 / (150 if fast else 112 + 10 * t / S['bribe']) / 2
    quiet = t < 0.5 or S['box'] <= t < S['folder'] or S['bird'] + 1.7 <= t < S['cupboard'] or S['cupboard'] + 1.95 <= t < S['cupboard'] + 3.6 or S['cupboard'] + 7.0 <= t < S['sun']
    if not quiet: bar(t, step, beat, 0.8 if fast else 0.3)
    t += beat; step += 1
def pads(t0, chords, dt, kind='sin', v=0.06, arp=0.12):
    for k, ch in enumerate(chords):
        for j, m in enumerate(ch): add(music, note(mtof(m), dt * 1.5, kind, 0.9), t0 + k * dt + j * arp, v)
def pizz(t0, notes, dt, v=0.18):
    for i, m in enumerate(notes):
        if m: add(music, note(mtof(m), 0.2, 'tri', 13), t0 + i * dt, v)
NIGHT = [(57, 60, 64, 67), (53, 57, 60, 64), (50, 53, 57, 60), (52, 56, 59, 62)]
pads(S['box'] + 0.1, NIGHT, 1.6); pizz(S['box'] + 0.4, [69, 0, 72, 0, 76, 74, 72, 0, 69, 0, 67, 0, 65, 64, 62, 0, 64, 0], 0.32, 0.09)
# 盯鸟: 越来越密的低音拨弦 (捕猎)
tb, d = S['bird'] + 1.75, 0.42; i = 0
while tb < S['bird'] + 6.2: pizz(tb, [[40, 41, 40, 43][i % 4]], 1, 0.34); tb += d; d = max(0.13, d * 0.94); i += 1
for j, m in enumerate((64, 65, 71)): k = tt(4.2); add(music, np.sin(2 * np.pi * mtof(m) * k + 0.4 * np.sin(2 * np.pi * 6 * k)) * (k / 4.2) ** 1.5, S['bird'] + 2.1, 0.035)
# 行贿: 鬼鬼祟祟的爵士低音
walk = [45, 48, 51, 52, 45, 43, 40, 43, 45, 48, 51, 52, 57, 55, 52, 48]
for i in range(20):
    t0 = S['bribe'] + 0.1 + i * 0.4; add(music, note(mtof(walk[i % 16]), 0.42, 'tri', 4), t0, 0.26)
    k = tt(0.05); add(music, noise(0.05) * np.exp(-k * 70), t0 + (0.27 if i % 2 else 0), 0.05)
    if i % 4 == 2: [add(music, note(mtof(m), 0.3, 'ep', 6), t0 + 0.2, 0.045) for m in (60, 63, 67, 70)]
pads(S['bank'] + 0.1, NIGHT, 2.0); pizz(S['bank'] + 2.7, [57, 60, 64, 60, 57, 60, 65, 60, 57, 60, 64, 60, 56, 59, 62, 59], 0.23, 0.13)
for k, ch in enumerate([(65, 69, 72, 76), (64, 67, 71, 74), (62, 65, 69, 72), (60, 64, 67, 72), (65, 69, 72, 76), (60, 64, 67, 72)]):   # 推荐信: 温柔电钢琴
    t0 = S['ref'] + 0.1 + k * 1.65
    for j, m in enumerate(ch): add(music, note(mtof(m), 2.8, 'ep', 1.0), t0 + j * 0.08, 0.075)
    add(music, note(mtof(ch[0] - 24), 1.7, 'sin', 1.0), t0, 0.15)
    for j in range(4): add(music, note(mtof(ch[(j * 2) % 4] + 12), 0.5, 'ep', 3.0), t0 + j * 0.41, 0.045)
# 等邮件: 心跳 + 渐强; 点开以后到第 12 镜之前, 音乐完全停掉
for i in range(9):
    for dt_, v in ((0, 0.4), (0.16, 0.26)): k = tt(0.16); add(music, np.sin(2 * np.pi * 62 * k) * np.exp(-k * 20), S['mail'] + 0.2 + i * 0.52 + dt_, v)
pads(S['mail'] + 0.1, [(62, 65, 69, 72), (64, 67, 71, 74)], 2.2, 'tri', 0.035); pads(S['unfort'] + 0.05, [(64, 67, 71, 74)], 0.6, 'tri', 0.05, 0.02)
cut0, cut1 = int((S['unfort'] + 0.98) * SR), int(S['end'] * SR)
music[cut0:cut1] = 0
pads(S['end'] + 0.15, [(57, 60, 64, 67), (53, 57, 60, 64), (60, 64, 67, 72)], 2.1, 'sin', 0.075, 0.15)
for k, m in enumerate((79, 76, 84)): add(music, note(mtof(m), 1.4, 'ep', 2.0), S['end'] + 1.1 + k * 2.1, 0.05)
# 定格 = 音乐全停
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

def hiss(t0, d, v): k = tt(d); add(sfx, noise(d) * np.minimum(1, k / 0.03) * np.minimum(1, (d - k) / 0.12) * (0.8 + 0.2 * np.sin(2 * np.pi * 23 * k)), t0, v)
def bonk(t0, m): add(sfx, note(mtof(m), 0.35, 'tri', 9), t0, 0.3); thump(t0, 0.4)
def bark(t0, f=1.0):
    k = tt(0.16); add(sfx, np.convolve(2 * ((np.cumsum(f * (520 - 1500 * k)) / SR) % 1) - 1, np.ones(8) / 8, 'same') * np.sin(np.pi * k / 0.16) + noise(0.16, 6) * np.exp(-k * 25), t0, 0.3)
def clink(t0, v=0.1): f = 1800 + rng.random() * 2200; add(sfx, note(f, 0.25, 'sin', 16) + 0.5 * note(f * 1.51, 0.25, 'sin', 22), t0, v)
def meow_hiss(t0): k = tt(1.0); add(sfx, noise(1.0) * np.minimum(1, k / 0.05) * np.exp(-k * 1.6), t0, 0.22); add(sfx, sweep(900, 500, 0.9, 1.5) * np.sin(2 * np.pi * 31 * tt(0.9)), t0, 0.07)
def sparkle(t0): [add(sfx, note(mtof(m), 0.8, 'sin', 4), t0 + j * 0.08, 0.055) for j, m in enumerate((84, 88, 91, 96))]

def tick(t0, v=0.1): add(sfx, noise(0.03) * np.exp(-tt(0.03) * 80), t0, v)
def whoosh(t0, d, v=0.4): add(sfx, noise(d, 9) * np.sin(np.pi * tt(d) / d) ** 2, t0, v)
def slam(t0, v=0.4): thump(t0, v); add(sfx, noise(0.07, 2) * np.exp(-tt(0.07) * 45), t0, v)
def scribble(t0, d=0.28): add(sfx, noise(d, 2) * np.abs(np.sin(2 * np.pi * 21 * tt(d))), t0, 0.16)
def mew(t0, f=700, d=0.4, v=0.14):
    k = tt(d); q = f * (1 + 0.45 * np.sin(np.pi * k / d)); add(sfx, np.convolve(2 * ((np.cumsum(q) / SR) % 1) - 1, np.ones(14) / 14, 'same') * np.sin(np.pi * k / d) ** 0.7, t0, v)
def squawk(t0, v=0.2):
    k = tt(0.32); q = 1250 + 500 * np.sin(2 * np.pi * 27 * k) - 900 * k; add(sfx, (np.sign(np.sin(2 * np.pi * np.cumsum(q) / SR)) * 0.5 + noise(0.32, 2) * 0.5) * np.sin(np.pi * k / 0.32) ** 0.6, t0, v)
def step_(t0, v=0.3): k = tt(0.14); add(sfx, np.sin(2 * np.pi * 75 * k) * np.exp(-k * 26) + noise(0.14, 12) * np.exp(-k * 40), t0, v)

for s0 in STARTS[1:]:
    if s0 != S['unfort']: ding(s0)
for name, (a, l) in FREEZE.items(): scratch(S[name] + a); thump(S[name] + a + 0.15)
# 1 咔 开门 / 唰 (第 0.5 秒, 齐刷刷转头) / 飞过队伍
slam(0.02, 0.35); add(sfx, sweep(300, 520, 0.35, 3) * np.sin(2 * np.pi * 33 * tt(0.35)), 0.05, 0.08)
k = tt(0.24); add(sfx, noise(0.24, 2) * np.minimum(1, k / 0.04) * np.exp(-k * 14), 0.47, 0.8); add(sfx, sweep(500, 1900, 0.2, 5), 0.47, 0.18); thump(0.6, 0.3)
whoosh(1.95, 2.1, 0.55); [mew(2.1 + i * 0.3, 560 + 130 * ((i * 5) % 4), 0.3, 0.05) for i in range(5)]; mew(3.75, 820, 0.45, 0.10)
# 2 室友的脚步 / 滑动 / 选中
for i in range(9): step_(S['box'] + 0.95 + i * 0.29)
for i in range(9): step_(S['box'] + 3.75 + i * 0.29)
blip(S['box'] + 1.0); [whoosh(S['box'] + a, 0.35, 0.2) for a in (2.6, 3.7)]; ding(S['box'] + 4.3, 0.12)
# 3 文件夹翻开 / 圣光 / 捋纸
whoosh(S['folder'] + 1.0, 0.45, 0.4); slam(S['folder'] + 1.55, 0.2); sparkle(S['folder'] + 1.7); sparkle(S['folder'] + 2.6); add(sfx, sweep(600, 200, 0.6, 2), S['folder'] + 4.0, 0.09)
for i in range(7): add(sfx, noise(0.1, 2) * np.exp(-tt(0.1) * 25), S['folder'] + 5.0 + i * 0.15, 0.2)
trombone(S['folder'] + 6.55)
# 4 嘎 / 盯 / 瞳孔放大 / 登记板升高 / 冠毛唰 / 咕咚
squawk(S['bird'] + 0.3); squawk(S['bird'] + 0.75, 0.12); add(sfx, sweep(500, 1900, 0.2, 5), S['bird'] + 2.3, 0.2); add(sfx, sweep(160, 90, 0.8, 1), S['bird'] + 2.9, 0.22)
add(sfx, sweep(300, 1200, 1.4, 0.3), S['bird'] + 4.45, 0.08); whoosh(S['bird'] + 4.88, 0.2, 0.7); add(sfx, sweep(700, 1700, 0.18, 4), S['bird'] + 4.9, 0.2)
k = tt(0.32); add(sfx, np.sin(2 * np.pi * np.cumsum(230 - 420 * k + 900 * np.maximum(0, k - 0.17)) / SR) * np.sin(np.pi * k / 0.32), S['bird'] + 5.35, 0.5)
# 5 一窝蜂冲进来 / 关门砰 / 啪啪啪越来越快 / 洗碗机 叮
for i in range(26): step_(S['cupboard'] + 0.15 + i * 0.065, 0.14)
whoosh(S['cupboard'] + 0.1, 1.7, 0.4); [slam(S['cupboard'] + 1.8 + i * 0.05, 0.25) for i in range(6)]; slam(S['cupboard'] + 2.1, 0.5)
for i, a in enumerate((3.75, 4.25, 4.75, 5.2, 5.6, 5.95, 6.25, 6.5)): slam(S['cupboard'] + a, 0.42); add(sfx, note(mtof(60 + i * 2), 0.25, 'tri', 10), S['cupboard'] + a, 0.22); mew(S['cupboard'] + a + 0.08, 600 + 60 * i, 0.22, 0.08)
add(sfx, sweep(420, 160, 0.3, 3), S['cupboard'] + 7.0, 0.12); [add(sfx, note(f, 1.4, 'sin', 3), S['cupboard'] + 7.15, v) for f, v in ((2093, 0.16), (4186, 0.05))]
# 6 阳光闪 / 是我的 / 挤 / 呼噜
sparkle(S['sun'] + 0.3); sparkle(S['sun'] + 0.75); mew(S['sun'] + 0.95, 860, 0.35, 0.14); [step_(S['sun'] + 2.6 + i * 0.16, 0.2) for i in range(6)]
k = tt(3.6); add(sfx, noise(3.6, 24) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * k)) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.7 * k)), S['sun'] + 2.6, 0.7); add(sfx, sweep(700, 220, 0.8, 1.5), S['sun'] + 3.95, 0.13); trombone(S['sun'] + 5.4)
# 7 鱼干啪嗒 / 不行 / 指 / 退回
[clink(S['bribe'] + 1.9 + i * 0.15, 0.12) for i in range(2)]; sparkle(S['bribe'] + 2.0); squawk(S['bribe'] + 4.25); squawk(S['bribe'] + 4.7, 0.14); [whoosh(S['bribe'] + 4.2 + i * 0.39, 0.3, 0.2) for i in range(5)]
whoosh(S['bribe'] + 6.1, 0.35, 0.4); ding(S['bribe'] + 6.5, 0.12); add(sfx, sweep(900, 260, 0.6, 1.5), S['bribe'] + 7.35, 0.13)
# 8 唰唰唰 涂黑 / 手停住 / 最后一条
blip(S['bank'] + 0.8); [scribble(S['bank'] + a) for a in (2.7, 3.2, 3.65, 4.05, 4.4)]; add(sfx, sweep(1100, 300, 0.35, 3), S['bank'] + 6.35, 0.2); thump(S['bank'] + 6.4, 0.5); scribble(S['bank'] + 9.7, 0.2); dundun(S['bank'] + 8.45)
# 9 视频铃 / 大拇指 叮 / 写字 / 签名 / 爪印
for i in range(2):
    for j, m in enumerate((76, 81)): add(sfx, note(mtof(m), 0.25, 'ep', 6), S['ref'] + 0.15 + i * 0.3 + j * 0.12, 0.09)
for j, m in enumerate((84, 91)): add(sfx, note(mtof(m), 0.5, 'sin', 5), S['ref'] + 2.7 + j * 0.1, 0.08)
whoosh(S['ref'] + 5.45, 0.4, 0.35); [add(sfx, noise(0.06, 3) * np.exp(-tt(0.06) * 30), S['ref'] + 7.0 + i * 0.11, 0.12) for i in range(14)]; scribble(S['ref'] + 8.6, 0.45); thump(S['ref'] + 9.05, 0.35); sparkle(S['ref'] + 9.1)
# 10 叮咚 / 吸气 / 点
for j, m in enumerate((88, 84)): add(sfx, note(mtof(m), 0.8, 'sin', 4), S['mail'] + 1.3 + j * 0.16, 0.14)
k = tt(1.3); add(sfx, noise(1.3, 3) * (k / 1.3) ** 1.2, S['mail'] + 2.7, 0.25); tick(S['mail'] + 4.4, 0.5); blip(S['mail'] + 4.42)
# 11 第一个词砸下来, 音乐"咔"地停; 之后几乎全静, 只有耳朵耷拉的一声
thump(S['unfort'] + 1.0, 0.6); tick(S['unfort'] + 0.98, 0.8); add(sfx, sweep(520, 170, 1.9, 0.6), S['unfort'] + 3.8, 0.045); [tick(S['unfort'] + 1.9 + i, 0.05) for i in range(5)]
# 12 盖子 啪 ×4 / 片尾 / 冰箱开门 + 嗡嗡 / 七双眼睛
for i, a in enumerate((1.6, 1.95, 2.3, 2.8)): add(sfx, noise(0.12, 7) * np.exp(-tt(0.12) * 28), S['end'] + a, 0.7); thump(S['end'] + a, 0.25)
for j, m in enumerate((72, 76, 79, 84)): add(sfx, note(mtof(m), 1.6, 'ep', 1.4), S['end'] + 4.5 + j * 0.12, 0.06)
slam(S['end'] + 7.1, 0.3); k = tt(2.6); add(sfx, np.sin(2 * np.pi * 100 * k) * 0.6 + np.sin(2 * np.pi * 200 * k) * 0.3, S['end'] + 7.2, 0.06)
for i in range(7): add(sfx, note(mtof(67 + i * 2), 0.2, 'tri', 12), S['end'] + 7.6 + i * 0.13, 0.2)
mew(S['end'] + 8.8, 520, 0.6, 0.2)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
