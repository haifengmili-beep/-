#!/usr/bin/env python3
"""第五集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
定格时音乐全停 (喜剧停顿), 再接刮擦 / 盖章 / 包袱音效。"""
import os, wave
import numpy as np

SR = 44100
DURS = [6, 8, 8, 7, 8, 9, 7, 9, 10, 9, 11, 15]
NAMES = ['hook', 'eve', 'mirror', 'morning', 'steam', 'photo', 'cold', 'noon', 'front', 'hug', 'back', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
FREEZE = {'hook': (0.85, 0.5), 'eve': (6.5, 1.4), 'mirror': (6.4, 1.5), 'morning': (5.6, 1.3), 'steam': (6.3, 1.5), 'photo': (7.35, 1.6), 'noon': (7.5, 1.4), 'front': (8.5, 1.45), 'hug': (7.4, 1.5), 'back': (9.4, 1.55)}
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

# ---------------------------------------------------------------- 配乐 (旋律: 铃儿响叮当 / 平安夜, 都是公有领域老曲子)
prog = [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)]
JB = [(76, 1), (76, 1), (76, 2), (76, 1), (76, 1), (76, 2), (76, 1), (79, 1), (72, 1.5), (74, 0.5), (76, 4), (77, 1), (77, 1), (77, 1.5), (77, 0.5), (77, 1), (76, 1), (76, 1), (76, 0.5), (76, 0.5), (76, 1), (74, 1), (74, 1), (76, 1), (74, 2), (79, 2)]
JBCH = [0, 0, 0, 0, 2, 0, 3, 3]
def bell(t, v): k = tt(0.09); add(music, (noise(0.09) - noise(0.09, 4)) * np.exp(-k * 42), t, v)   # 雪橇铃
def jingle(t0, t1, bpm, kind='ep', v=0.1, tr=0, drums=1.0, sag=0.0):
    """sag: 每拍越来越慢 (热到没电)"""
    t, b, i, left = t0, 0, 0, 0.0; bt = 60 / bpm
    while t < t1 - 0.05:
        if left <= 1e-6: m, d = JB[i % len(JB)]; add(music, note(mtof(m + tr), bt * d * 1.1, kind, 2.4), t, v); left = d; i += 1
        sub = min(left, 0.5); half = round(b * 2)
        if half % 8 == 0:
            ch = prog[JBCH[(half // 8) % 8]]
            for m in ch[:3]: add(music, note(mtof(m + tr), bt * 4, 'tri', 1.2), t, 0.04)
        if half % 2 == 0: add(music, note(mtof(prog[JBCH[(half // 8) % 8]][0 if half % 4 == 0 else 2] - 24 + tr), bt, 'sin', 3), t, 0.17)
        if drums:
            bell(t, 0.05 * drums if half % 2 == 0 else 0.028 * drums)
            if half % 4 == 0: k = tt(0.15); add(music, np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t, 0.24 * drums)
            if half % 4 == 2: k = tt(0.12); add(music, noise(0.12, 3) * np.exp(-k * 35), t, 0.05 * drums)
        t += sub * bt; b += sub; left -= sub; bt *= 1 + sag * sub
def pads(t0, chords, dt, kind='sin', v=0.06, arp=0.12):
    for k, ch in enumerate(chords):
        for j, m in enumerate(ch): add(music, note(mtof(m), dt * 1.5, kind, 0.9), t0 + k * dt + j * arp, v)
def pizz(t0, notes, dt, v=0.18):
    for i, m in enumerate(notes):
        if m: add(music, note(mtof(m), 0.2, 'tri', 13), t0 + i * dt, v)
SN = [(79, 1.5), (81, 0.5), (79, 1), (76, 3), (79, 1.5), (81, 0.5), (79, 1), (76, 3), (86, 2), (86, 1), (83, 3), (84, 2), (84, 1), (79, 3)]
def silent(t0, t1, bt=0.42, v=0.1, tr=0, chords=True):
    t, b = t0, 0.0
    for m, d in SN:
        if t > t1 - 0.2: break
        add(music, note(mtof(m + tr), bt * d * 1.6, 'ep', 1.5), t, v); t += d * bt
    if chords:
        for i, ch in enumerate([(60, 64, 67)] * 4 + [(55, 59, 62)] * 2 + [(60, 64, 67)] * 2):
            q = t0 + i * 3 * bt
            if q < t1 - 0.3:
                for j, m in enumerate(ch): add(music, note(mtof(m + tr), 3 * bt * 1.3, 'tri', 0.9), q + j * bt, 0.05)
                add(music, note(mtof(ch[0] - 24 + tr), 3 * bt, 'sin', 0.9), q, 0.14)
jingle(1.4, 6, 104, 'ep', 0.1, 0, 0.8)
jingle(S['eve'] + 0.1, S['eve'] + 6.5, 118, 'ep', 0.085, -5, 0.7)
for q, nn in ((S['mirror'] + 0.1, [48, 0, 55, 0, 51, 0, 55, 0, 48, 0, 54]), (S['mirror'] + 3.3, [])): pizz(q, nn, 0.3, 0.26)
pads(S['mirror'] + 0.1, [(60, 63, 67)], 3.0, 'sin', 0.05); pizz(S['mirror'] + 5.0, [48, 55, 51, 55], 0.28, 0.24)
jingle(S['morning'] + 0.1, S['morning'] + 5.6, 128, 'tri', 0.09, 0, 1.0)       # 晴天, 大家都热, 只有它乐
jingle(S['steam'] + 0.1, S['steam'] + 6.3, 126, 'ep', 0.09, 2, 1.0, 0.02)       # 越打越没电
silent(S['photo'] + 0.1, S['photo'] + 4.7, 0.36, 0.09)                          # 合影: 平安夜, 问完停一拍
for k, ch in enumerate([(65, 69, 72, 76), (64, 67, 71, 74), (62, 65, 69, 72), (60, 64, 67, 71)]):
    for j, m in enumerate(ch): add(music, note(mtof(m + 12), 2.8, 'sin', 0.8), S['cold'] + 0.1 + k * 1.7 + j * 0.1, 0.05)
    add(music, note(mtof(ch[0] - 12), 1.7, 'sin', 1.0), S['cold'] + 0.1 + k * 1.7, 0.12)
jingle(S['noon'] + 0.1, S['noon'] + 7.5, 100, 'saw', 0.03, -3, 0.7, 0.028)      # 热到走调的圣诞歌
# 冷锋: 起风那一刻音乐突然断掉. 之后只有低音 + 越来越急的滴答
jingle(S['front'] + 0.05, S['front'] + 0.8, 80, 'saw', 0.03, -3, 0.5)
for j, m in enumerate((38, 45, 51)): k = tt(3.6); add(music, np.sin(2 * np.pi * mtof(m) * k + 0.4 * np.sin(2 * np.pi * 5 * k)) * np.minimum(1, k / 1.2) * np.minimum(1, (3.6 - k) / 0.3), S['front'] + 1.3, 0.1)
pizz(S['front'] + 7.05, [79, 0, 76, 0, 72, 0], 0.22, 0.14)
silent(S['hug'] + 0.1, S['hug'] + 7.4, 0.42, 0.12)
silent(S['back'] + 0.1, S['back'] + 3.2, 0.42, 0.09); pads(S['back'] + 4.0, [(65, 69, 72, 76)], 1.6, 'sin', 0.05)
jingle(S['back'] + 6.35, S['back'] + 9.4, 112, 'tri', 0.07, 0, 0.6)              # 队伍跟着衣服走远
_a, _b = int((S['back'] + 6.6) * SR), int((S['back'] + 9.4) * SR); music[_a:_b] *= np.linspace(1, 0.12, _b - _a)
pads(S['end'] + 2.65, [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65)], 1.45, 'sin', 0.08, 0.1)
silent(S['end'] + 2.7, S['end'] + 8.6, 0.42, 0.09, 0, False)
for j, m in enumerate((60, 64, 67, 72)): add(music, note(mtof(m), 2.6, 'ep', 0.9), S['end'] + 8.65 + j * 0.1, 0.08)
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
    ding(s0, 0.07)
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
# 1 冰块掉头上 → 滋———— → 定格 (全静)
def sizzle(t0, d, v): k = tt(d); s = noise(d) - noise(d, 5) * 0.6; add(sfx, s * np.minimum(1, k / 0.02) * np.exp(-k * 2.2 / d) * (0.7 + 0.3 * rng.random(len(k))), t0, v)
def drop(t0, v=0.16, f=900): add(sfx, sweep(f, f * 1.9, 0.09, 12), t0, v)
def wind(t0, d, v=0.5, f=1.0):
    k = tt(d); s = noise(d, 26) * (0.65 + 0.35 * np.sin(2 * np.pi * 0.55 * k + 1)) + noise(d, 9) * 0.2; add(sfx, s * np.minimum(1, k / 0.35) * np.minimum(1, (d - k) / 0.4), t0, v * 1.7)
    add(sfx, np.sin(2 * np.pi * np.cumsum(f * (420 + 120 * np.sin(2 * np.pi * 0.5 * k) + 40 * np.sin(2 * np.pi * 1.7 * k))) / SR) * np.minimum(1, k / 0.6) * np.minimum(1, (d - k) / 0.4), t0, v * 0.05)
def hailfx(t0, d, v=0.12, rate=26):
    for i in range(int(d * rate)): q = t0 + rng.random() * d; add(sfx, note(900 + rng.random() * 2600, 0.06, 'sin', 60) + noise(int(0.06 * SR) / SR) [:int(0.06 * SR)] * np.exp(-tt(0.06) * 90) * 0.7, q, v * (0.4 + rng.random()))
def shatter(t0, d): k = tt(d); add(sfx, noise(d, 2) * (np.sin(2 * np.pi * 19 * k) > 0.2) * np.minimum(1, k / 0.02) * np.minimum(1, (d - k) / 0.05), t0, 0.2)   # 牙齿打架 咯咯咯
def creak(t0): k = tt(0.24); add(sfx, np.convolve(2 * ((np.cumsum(150 + 260 * k + 40 * np.sin(2 * np.pi * 33 * k)) / SR) % 1) - 1, np.ones(8) / 8, 'same') * np.sin(np.pi * k / 0.24), t0, 0.2); step_(t0 + 0.2, 0.35)
def steam(t0, d, v): k = tt(d); add(sfx, (noise(d) - 0.5 * noise(d, 3)) * np.minimum(1, k / 0.04) * np.minimum(1, (d - k) / 0.25) * (0.8 + 0.2 * np.sin(2 * np.pi * 31 * k)), t0, v)
def shutter(t0): tick(t0, 0.6); tick(t0 + 0.07, 0.5); add(sfx, sweep(2500, 5200, 0.5, 5), t0 + 0.02, 0.03)
whoosh(0.0, 0.26, 0.3); clink(0.25, 0.25); thump(0.26, 0.4); sizzle(0.27, 0.62, 0.34); thump(0.85, 0.25); drop(1.6); drop(2.7, 0.14, 700); whoosh(2.55, 0.8, 0.3); drop(3.9, 0.12); drop(5.0, 0.12, 760)
# 2 哗啦抖衣服 / 手机闪一下 / 罩下来 / 啵
q = S['eve']; shake_ = tt(1.2); add(sfx, noise(1.2, 3) * np.abs(np.sin(2 * np.pi * 7 * shake_)) * np.sin(np.pi * shake_ / 1.2) ** 0.5, q + 0.95, 0.4); [add(sfx, note(m, 0.1, 'sin', 18), q + 2.95 + i * 0.12, 0.05) for i, m in enumerate((1300, 1300))]; whoosh(q + 3.85, 0.4, 0.5); slam(q + 4.3, 0.5); mew(q + 4.75, 420, 0.45, 0.09); add(sfx, sweep(180, 900, 0.16, 5), q + 5.55, 0.4); clink(q + 5.66, 0.12)
# 3 箱子腿嘎吱 4 下 / 撞掉盒子 / 啪 贴
q = S['mirror']; [creak(q + T) for T in (3.3, 3.85, 4.4, 4.95)]; slam(q + 4.42, 0.4); step_(q + 4.6, 0.2); slam(q + 6.05, 0.6)
# 4 蝉鸣 / 光脚啪嗒 / 舒服
q = S['morning']; k = tt(5.6); add(sfx, noise(5.6) * (0.5 + 0.5 * np.sin(2 * np.pi * 43 * k)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.8 * k)) * np.minimum(1, k / 0.4), q, 0.018); [step_(q + 0.9 + i * 0.26, 0.14) for i in range(14)]; mew(q + 3.4, 640, 0.6, 0.11); drop(q + 2.4, 0.1)
# 5 汪! / 都要热的 / 噗—— 四下
q = S['steam']; bark(q + 0.4); bark(q + 0.65, 1.1); [blip(q + T) for T in (1.75, 2.0, 2.25, 2.5)]; [steam(q + T, 0.55, 0.26) for T in (3.55, 4.15, 5.05, 5.95)]; [drop(q + T, 0.12) for T in (4.9, 5.7, 6.2)]
# 6 跳上来 / 嗒 / 考拉问 / 停一拍 (全静) / 一滴 / 北极化了 / 咔嚓
q = S['photo']; thump(q + 0.3, 0.25); drop(q + 2.0, 0.4, 820); [mew(q + 2.75 + i * 0.32, 900 + 90 * (i % 3), 0.22, 0.1) for i in range(5)]; drop(q + 5.42, 0.3, 700); [mew(q + 5.75 + i * 0.24, 470 - 30 * i, 0.2, 0.12) for i in range(3)]; shutter(q + 7.35)
# 7 冷库门 / 嗡嗡 / 呼——
q = S['cold']; slam(q + 0.05, 0.45); hum(q + 0.1, 6.8, 0.05); add(sfx, noise(1.5, 6) * np.sin(np.pi * tt(1.5) / 1.5) ** 1.3, q + 1.5, 0.4); add(sfx, noise(1.5, 6) * np.sin(np.pi * tt(1.5) / 1.5) ** 1.3, q + 4.2, 0.35); mew(q + 2.9, 560, 0.8, 0.1); snore(q + 4.6, 0.15)
# 8 放冰 / 滋 / 冰呢 / 兔子踩水靴 / 远处一声闷雷
q = S['noon']; clink(q + 1.6, 0.25); step_(q + 1.62, 0.3); sizzle(q + 2.0, 0.9, 0.34); blip(q + 2.85); [step_(q + 4.3 + i * 0.32, 0.16) for i in range(10)]; whoosh(q + 4.05, 0.25, 0.25); drop(q + 5.2, 0.12); k = tt(2.2); add(sfx, noise(2.2, 60) * np.minimum(1, k / 0.2) * np.exp(-k * 1.6), q + 5.3, 0.9)
# 9 刮擦 = 音乐断 / 起风 / 帽子飞 / 数字滚动 / 叮 / 冰雹 / 咔啦结冰 / 嘶——
q = S['front']; scratch(q + 0.75); wind(q + 0.8, 7.7, 0.55); whoosh(q + 1.0, 0.8, 0.5); a = q + 2.0; d = 0.16
while a < q + 4.35: tick(a, 0.32); add(sfx, note(1500 - 380 * (a - q - 2), 0.05, 'sq', 40), a, 0.05); a += d; d = max(0.045, d * 0.9)
slam(q + 4.4, 0.5); ding(q + 4.42, 0.14); hailfx(q + 4.6, 3.9, 0.1, 24)
for i in range(6): clink(q + 5.3 + i * 0.05, 0.16)
add(sfx, noise(0.7, 2) * np.sin(np.pi * tt(0.7) / 0.7), q + 6.05, 0.2); shatter(q + 6.3, 0.6)
# 10 扑! 一个接一个 / 咯咯咯
q = S['hug']; wind(q, 7.4, 0.22); whoosh(q + 0.5, 0.3, 0.4)
for i, T in enumerate((0.93, 1.88, 2.28, 2.68, 3.3, 3.6, 3.9, 4.2, 4.5, 4.7)): step_(q + T, 0.45 if i == 0 else 0.28); add(sfx, noise(0.16, 14) * np.exp(-tt(0.16) * 18), q + T, 0.6)
[shatter(q + T, 0.42) for T in (1.3, 5.3, 5.9, 6.5)]; mew(q + 5.0, 620, 0.7, 0.08)
# 11 拍肩 / mate / 嘶啦 / 柜门 / 住进去 咔 / 沙沙沙
q = S['back']; wind(q, 9.4, 0.2); [step_(q + 0.5 + i * 0.28, 0.3) for i in range(3)]; [add(sfx, note(180 - 12 * i, 0.16, 'saw', 9), q + 1.45 + i * 0.2, 0.09) for i in range(5)]; k = tt(0.6); add(sfx, noise(0.6, 2) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * np.cumsum(60 + 120 * k) / SR))) * np.minimum(1, k / 0.03), q + 3.3, 0.35); add(sfx, sweep(190, 340, 0.35, 1.5) * np.sin(2 * np.pi * 23 * tt(0.35)), q + 3.95, 0.16); step_(q + 4.82, 0.35); whoosh(q + 4.8, 0.4, 0.3); slam(q + 5.58, 0.6); clink(q + 5.62, 0.15)
[add(sfx, noise(0.16, 5) * np.sin(np.pi * tt(0.16) / 0.16), q + 6.4 + i * 0.17, 0.42 * (1 - i / 18)) for i in range(17)]; wind(q + 8.0, 1.4, 0.35); trombone(q + 9.6)
# 12 风 / 问题不大 / 吸气 / 嘭! / 冰雹打在伞上 / 片尾 / 彩蛋: 呼噜
q = S['end']; wind(q, 6.5, 0.36); hailfx(q + 0.1, 8.2, 0.05, 15); mew(q + 1.0, 480, 0.5, 0.12); add(sfx, noise(0.65, 4) * (tt(0.65) / 0.65) ** 1.5, q + 1.9, 0.3); thump(q + 2.6, 0.7); add(sfx, noise(0.35, 5) * np.exp(-tt(0.35) * 9), q + 2.6, 0.9); add(sfx, sweep(160, 620, 0.22, 4), q + 2.6, 0.3); sparkle(q + 2.95)
[step_(q + 4.6 + i * 0.2, 0.14) for i in range(4)]; whoosh(q + 4.9, 0.5, 0.25); sparkle(q + 5.4)
k = tt(3.8); cr = (np.sin(2 * np.pi * 4300 * k) * (np.sin(2 * np.pi * 27 * k) > 0) * (np.sin(2 * np.pi * 0.9 * k) > 0.1)); add(sfx, cr, q + 10.9, 0.018); snore(q + 11.3, 0.6); snore(q + 13.2, 0.5)
pizz(q + 11.0, [76, 0, 76, 0, 76], 0.24, 0.12)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
