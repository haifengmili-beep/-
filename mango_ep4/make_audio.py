#!/usr/bin/env python3
"""第四集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
定格时音乐全停 (喜剧停顿), 再接刮擦 / 盖章 / 包袱音效。"""
import os, wave
import numpy as np

SR = 44100
DURS = [6, 8, 12, 7, 8, 8, 8, 8, 8, 10, 7, 13]
NAMES = ['hook', 'laundry', 'mates', 'fridge', 'chat', 'gone', 'roof', 'ambush', 'replay', 'cctv', 'steve', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
FREEZE = {'hook': (0.95, 0.65), 'laundry': (6.4, 1.5), 'mates': (10.75, 1.2), 'fridge': (5.5, 1.4), 'chat': (6.5, 1.4), 'roof': (6.6, 1.3), 'replay': (6.4, 1.5)}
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
# 主题: 搬家 / 室友快剪 / 分冰箱
t = 1.7; step = 0
while t < S['chat'] - 0.1:
    beat = 60 / (126 if S['mates'] <= t < S['fridge'] else 112) / 2
    if not (S['laundry'] + 5.0 <= t < S['mates'] or S['mates'] + 7.5 <= t < S['mates'] + 9.6): bar(t, step, beat, 0.6 if S['mates'] <= t < S['fridge'] else 0.3)
    t += beat; step += 1
def pads(t0, chords, dt, kind='sin', v=0.06, arp=0.12):
    for k, ch in enumerate(chords):
        for j, m in enumerate(ch): add(music, note(mtof(m), dt * 1.5, kind, 0.9), t0 + k * dt + j * arp, v)
def pizz(t0, notes, dt, v=0.18):
    for i, m in enumerate(notes):
        if m: add(music, note(mtof(m), 0.2, 'tri', 13), t0 + i * dt, v)
NIGHT = [(57, 60, 64, 67), (53, 57, 60, 64), (50, 53, 57, 60), (52, 56, 59, 62)]
pads(S['mates'] + 7.55, [(65, 69, 72, 76)], 2.0, 'sin', 0.07); pizz(S['mates'] + 7.6, [84, 0, 79, 0, 76, 0, 72], 0.27, 0.06)   # 护士: 摇篮曲
# 合租群: 夜曲, 拨弦跟着消息越来越密
pads(S['chat'] + 0.1, NIGHT, 1.9); tb, d, i = S['chat'] + 0.5, 0.42, 0
while tb < S['chat'] + 6.4: pizz(tb, [[69, 72, 76, 72, 68, 71, 76, 71][i % 8]], 1, 0.11); tb += d; d = max(0.1, d * 0.955); i += 1
# 破案: 踮脚的侦探低音
def sneak(t0, n, v=0.28, dt=0.38, hat=True):
    walk = [45, 48, 51, 52, 45, 43, 40, 43, 45, 48, 51, 52, 57, 55, 52, 48]
    for i in range(n):
        q = t0 + i * dt; add(music, note(mtof(walk[i % 16]), 0.42, 'tri', 4), q, v)
        if hat: k = tt(0.05); add(music, noise(0.05) * np.exp(-k * 70), q + (dt * 0.66 if i % 2 else 0), 0.05)
        if i % 4 == 2: [add(music, note(mtof(m), 0.3, 'ep', 6), q + dt / 2, 0.05) for m in (60, 63, 67, 70)]
pads(S['gone'] + 0.1, [(57, 60, 64, 67), (52, 56, 59, 62)], 1.6, 'sin', 0.07); sneak(S['gone'] + 3.45, 12)
for j, m in enumerate((52, 58, 63)): k = tt(7.6); add(music, np.sin(2 * np.pi * mtof(m) * k + 0.4 * np.sin(2 * np.pi * 5 * k)) * np.minimum(1, k / 1.5) * np.minimum(1, (7.6 - k) / 0.6), S['roof'] + 0.1, 0.03)
pizz(S['roof'] + 4.4, [76, 75, 76, 75, 72, 0, 70, 69], 0.26, 0.12)
sneak(S['ambush'] + 0.1, 12, 0.26, 0.42); [add(music, note(mtof(m), 1.6, 'ep', 1.2), S['ambush'] + 5.1 + i * 0.75, 0.05) for i, m in enumerate((72, 67, 64, 60))]   # 越来越慢 = 睡着了
pads(S['replay'] + 0.1, [(57, 60, 64, 67)], 2.2, 'sin', 0.06); sneak(S['replay'] + 2.5, 10, 0.3)
# 监控画面: 没有音乐 (文档要求), 只有冰箱嗡嗡和咔嚓. 之后 Steve 段温柔, 结尾暖
for k, ch in enumerate([(65, 69, 72, 76), (64, 67, 71, 74), (62, 65, 69, 72), (60, 64, 67, 72)]):
    t0 = S['steve'] + 0.1 + k * 1.7
    for j, m in enumerate(ch): add(music, note(mtof(m), 2.8, 'ep', 1.0), t0 + j * 0.08, 0.075)
    add(music, note(mtof(ch[0] - 24), 1.7, 'sin', 1.0), t0, 0.15)
pads(S['end'] + 0.15, [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)], 1.7, 'sin', 0.075, 0.13)
for k, m in enumerate((79, 76, 81, 84)): add(music, note(mtof(m), 1.4, 'ep', 2.0), S['end'] + 0.9 + k * 1.6, 0.05)
pizz(S['end'] + 10.4, [76, 75, 76, 0, 79, 0, 84], 0.2, 0.14)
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
    if s0 not in (S['cctv'],): ding(s0)
for name, (a, l) in FREEZE.items():
    if name != 'hook': scratch(S[name] + a); thump(S[name] + a + 0.15)
def snore(t0, v=0.55):
    k = tt(1.1); add(sfx, noise(1.1, 20) * (0.5 + 0.5 * np.sin(2 * np.pi * 27 * k)) * np.sin(np.pi * k / 1.1), t0, v * 1.6); k = tt(0.7); add(sfx, np.sin(2 * np.pi * np.cumsum(560 - 260 * k) / SR) * np.sin(np.pi * k / 0.7), t0 + 1.15, v * 0.12)
def tape(t0, d=0.9, v=0.35): k = tt(d); add(sfx, noise(d, 2) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 46 * k))) * np.minimum(1, k / 0.03) * np.minimum(1, (d - k) / 0.05), t0, v)
def washer(t0, d, v=0.5):
    k = tt(d); f = 34 + 22 * np.minimum(1, k / 0.8); ph = 2 * np.pi * np.cumsum(f) / SR
    add(sfx, (np.sin(ph) * 0.7 + np.sin(2 * ph) * 0.5 + noise(d, 9) * (0.5 + 0.5 * np.sin(ph / 4)) * 0.9) * np.minimum(1, k / 0.12) * np.minimum(1, (d - k) / 0.25), t0, v)
def crunch(t0, v=0.4):
    for i in range(3): k = tt(0.07); add(sfx, noise(0.07, 2) * np.exp(-k * 45), t0 + i * 0.045, v * (1 - i * 0.25))
def hum(t0, d, v=0.05): k = tt(d); add(sfx, (np.sin(2 * np.pi * 100 * k) * 0.6 + np.sin(2 * np.pi * 200 * k) * 0.35 + np.sin(2 * np.pi * 50 * k) * 0.5) * np.minimum(1, k / 0.05) * np.minimum(1, (d - k) / 0.1), t0, v)
# 1 啪 灯亮 → 七只齐声哈气 → 定格 (全静)
slam(0.29, 0.6); add(sfx, note(2400, 0.12, 'sq', 30), 0.3, 0.12); hum(0.3, 0.65)
for i in range(7): k = tt(0.6); add(sfx, noise(0.6, 1 + i % 3) * np.minimum(1, k / 0.03) * np.exp(-k * 1.2), 0.34 + i * 0.012, 0.13); add(sfx, sweep(780 + i * 90, 420 + i * 40, 0.55, 1.2) * np.sin(2 * np.pi * (29 + i) * tt(0.55)), 0.34, 0.035)
thump(0.95, 0.5); hum(1.6, 4.2, 0.03); whoosh(1.75, 0.6, 0.3); clink(2.3, 0.14); mew(3.4, 620, 0.4, 0.07)
# 2 进门 / 吱呀开门 / 纸箱落地 / 轰
q = S['laundry']; [step_(q + 0.1 + i * 0.17, 0.22) for i in range(6)]; add(sfx, sweep(240, 520, 0.5, 1) * np.sin(2 * np.pi * 21 * tt(0.5)), q + 1.2, 0.12); slam(q + 1.7, 0.2); slam(q + 2.95, 0.45); mew(q + 3.4, 760, 0.4, 0.1); washer(q + 5.0, 1.4, 0.6); mew(q + 5.1, 980, 0.6, 0.16); washer(q + 7.9, 0.1, 0.3); trombone(q + 6.6)
# 3 塑封纸哗啦 / 蛋白粉哗哗 / 键盘哒哒哒 / 呼噜 / 唰 (只响一次)
q = S['mates']
for i in range(4): k = tt(0.16); add(sfx, noise(0.16) * np.abs(np.sin(2 * np.pi * 30 * k)) * np.exp(-k * 12), q + 0.35 + i * 0.13, 0.25)
[tick(q + 1.35 + i * 0.7, 0.45) for i in range(3)]
for i in range(8): k = tt(0.13); add(sfx, noise(0.13, 5) * np.sin(np.pi * k / 0.13), q + 3.4 + i * 0.2, 0.55)
[tick(q + 5.35 + i * 0.075 + (0.12 if i % 7 > 4 else 0), 0.28 + 0.1 * (i % 3)) for i in range(26)]; snore(q + 7.7, 0.6)
k = tt(0.24); add(sfx, noise(0.24, 2) * np.minimum(1, k / 0.04) * np.exp(-k * 14), q + 10.38, 0.9); add(sfx, sweep(500, 1900, 0.2, 5), q + 10.38, 0.2)
[slam(q + a, 0.22) for a in (3.0, 5.2, 7.5, 9.7)]
# 4 胶带 / 咚咚咚 塞不进 / 咔
q = S['fridge']; hum(q, 5.4, 0.025); tape(q + 0.5, 1.0); [bonk(q + a, 50) for a in (2.75, 3.45, 4.0)]; whoosh(q + 4.2, 0.25, 0.3); slam(q + 4.73, 0.6); clink(q + 4.76, 0.2); mew(q + 4.95, 820, 0.35, 0.12); ding(q + 5.75, 0.12)
# 5 消息提示音越来越密
q = S['chat']; tb, d, i = q + 0.9, 0.7, 0
while tb < q + 6.4: add(sfx, note(mtof(84 + [0, 3, 7][i % 3]), 0.12, 'sin', 18), tb, 0.12); tb += d; d = max(0.055, d * 0.9); i += 1
trombone(q + 6.7)
# 6 打开 / 风吹便利贴 / 耳朵耷拉 / 扫视
q = S['gone']; slam(q + 0.1, 0.25); hum(q, 3.3, 0.03); add(sfx, sweep(620, 190, 1.3, 1), q + 1.2, 0.1); mew(q + 2.4, 420, 0.6, 0.1); add(sfx, sweep(160, 90, 0.8, 1), q + 3.4, 0.3)
[whoosh(q + a, 0.22, 0.35) for a in (3.35, 4.85, 6.35)]; [add(sfx, np.sin(2 * np.pi * np.cumsum(230 - 420 * tt(0.2)) / SR) * np.sin(np.pi * tt(0.2) / 0.2), q + 3.6 + i * 0.36, 0.35) for i in range(3)]
k = tt(0.9); add(sfx, np.convolve(2 * ((np.cumsum(300 + 160 * np.sin(np.pi * k / 0.9)) / SR) % 1) - 1, np.ones(18) / 18, 'same') * np.sin(np.pi * k / 0.9), q + 5.15, 0.14)
for i in range(9): add(sfx, noise(0.07, 4) * np.sin(np.pi * tt(0.07) / 0.07), q + 6.6 + i * 0.085, 0.22)
# 7 屋顶 咚 咚 咚
q = S['roof']
for i, a in enumerate((0.8, 1.5, 2.2, 2.9, 3.6)):
    k = tt(0.45); add(sfx, np.sin(2 * np.pi * (52 + 40 * np.exp(-k * 30)) * k) * np.exp(-k * 9) + 0.25 * noise(0.45, 14) * np.exp(-k * 18), q + a, 0.75); add(sfx, note(1900 + 300 * i, 0.3, 'sin', 12), q + a + 0.05, 0.025)
[step_(q + 4.45 + i * 0.19, 0.16) for i in range(8)]; [add(sfx, note(m, 0.12, 'sq', 20), q + 6.05 + i * 0.1, 0.06) for i, m in enumerate((1500, 1800))]; dundun(q + 6.85)
k = tt(7.9); cr = (np.sin(2 * np.pi * 4300 * k) * (np.sin(2 * np.pi * 27 * k) > 0) * (np.sin(2 * np.pi * 0.9 * k) > 0.1)); add(sfx, cr, q + 0.02, 0.012)
# 8 录像 嘀 / 埋伏 / 呼噜一声切走
q = S['ambush']; add(sfx, note(1400, 0.16, 'sin', 8), q + 0.35, 0.2); add(sfx, note(1400, 0.16, 'sin', 8), q + 0.6, 0.2); tick(q + 1.0, 0.4); k = tt(8.0); add(sfx, cr[:len(k)], q, 0.012); [tick(q + 1 + i, 0.08) for i in range(6)]
slam(q + 7.05, 0.2); clink(q + 7.5, 0.12); snore(q + 6.95, 0.75)
# 9 醒 / 快进吱吱 / 停
q = S['replay']; [add(sfx, note(f, 0.18, 'sin', 9), q + 0.15 + i * 0.16, 0.06) for i, f in enumerate((2300, 2700, 2500, 2900))]; mew(q + 1.0, 700, 0.55, 0.18); blip(q + 2.4)
k = tt(1.8); add(sfx, np.sin(2 * np.pi * np.cumsum(1100 + 500 * np.sin(2 * np.pi * 9 * k)) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 24 * k)), q + 2.9, 0.045); add(sfx, noise(1.8, 3) * 0.3, q + 2.9, 0.12); scratch(q + 4.7); dundun(q + 4.85); [add(sfx, note(mtof(m), 1.0, 'ep', 2), q + 6.65 + j * 0.1, 0.09) for j, m in enumerate((72, 76, 79, 84))]
# 10 监控: 嗡嗡 / 倒吸一口气 / 溜走 / 咔嚓咔嚓 / "那是我" 前全静
q = S['cctv']; hum(q, 8.0, 0.09); add(sfx, noise(8.0, 2), q, 0.012); add(sfx, noise(0.5, 3) * (tt(0.5) / 0.5) ** 1.3, q + 1.0, 0.32); squeak = tt(0.35); add(sfx, np.sin(2 * np.pi * np.cumsum(1500 + 900 * squeak) / SR) * np.sin(np.pi * squeak / 0.35), q + 1.45, 0.1); [step_(q + 2.45 + i * 0.09, 0.2) for i in range(8)]
[crunch(q + 4.75 + i * 0.62) for i in range(5)]; add(sfx, sweep(260, 200, 0.3, 2), q + 6.6, 0.06); thump(q + 8.5, 0.4)
# 11 打字 / 发送 / 秒回
q = S['steve']; [tick(q + 1.55 + i * 0.2, 0.32) for i in range(9)]; add(sfx, sweep(600, 1300, 0.18, 5), q + 3.4, 0.16); [add(sfx, note(mtof(m), 0.6, 'sin', 5), q + 4.0 + j * 0.12, 0.13) for j, m in enumerate((84, 88))]; [add(sfx, note(mtof(m), 0.6, 'sin', 5), q + 4.8 + j * 0.12, 0.13) for j, m in enumerate((84, 88))]; k = tt(1.0); add(sfx, noise(1.0, 9) * np.sin(np.pi * k), q + 5.7, 0.2)
# 12 罐头一个个落下 / 盖子 / 胶带 嘶啦 / 甩干 / 片尾 / 负鼠贴 "我的"
q = S['end']; [(thump(q + 0.2 + i * 0.1, 0.2), clink(q + 0.21 + i * 0.1, 0.12)) for i in range(7)]
for a in (4.95, 5.2, 5.45, 5.7): add(sfx, noise(0.12, 7) * np.exp(-tt(0.12) * 28), q + a, 0.7); thump(q + a, 0.25)
tape(q + 6.0, 0.6, 0.45); washer(q + 6.8, 1.7, 0.5)
for j, m in enumerate((72, 76, 79, 84)): add(sfx, note(mtof(m), 1.6, 'ep', 1.4), q + 8.25 + j * 0.12, 0.06)
add(sfx, sweep(300, 700, 0.3, 3), q + 10.35, 0.12); whoosh(q + 11.0, 0.35, 0.25); slam(q + 11.4, 0.5); [add(sfx, note(m, 0.12, 'sq', 20), q + 11.75 + i * 0.1, 0.06) for i, m in enumerate((1500, 1900))]

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
