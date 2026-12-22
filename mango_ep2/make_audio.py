#!/usr/bin/env python3
"""第二集配乐 + 音效 (时间线与 web/scene.js 的 SCENES 一致). 输出 output/_audio.wav
定格时音乐全停 (喜剧停顿), 再接刮擦 / 盖章 / 包袱音效。"""
import os, wave
import numpy as np

SR = 44100
DURS = [5, 9, 7, 8, 10, 8, 8, 10, 8, 9, 10, 8]
NAMES = ['hook', 'text', 'shutter', 'steam', 'order', 'golden', 'brunch', 'bill', 'oat', 'bunny', 'call', 'end']
STARTS = np.concatenate([[0], np.cumsum(DURS)[:-1]]).tolist()
S = dict(zip(NAMES, STARTS))
TOTAL = sum(DURS)
FREEZE = {'hook': (3.5, 1.5), 'text': (7.2, 1.8), 'shutter': (3.5, 1.3), 'steam': (5.6, 1.5), 'order': (7.9, 1.6), 'golden': (6.1, 1.5), 'brunch': (6.2, 1.5), 'oat': (5.6, 1.6), 'call': (7.0, 1.6)}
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
    if step % 2 == 0 or u > 0.4: add(music, note(mtof(mel[step % 16]), beat * 1.6, 'ep', 3.0), t, 0.08)
    if step % 8 == 0:
        for m in prog[(step // 8) % 4]: add(music, note(mtof(m), beat * 8, 'tri', 1.2), t, 0.045)
        add(music, note(mtof(prog[(step // 8) % 4][0] - 24), beat * 4, 'sin', 2.0), t, 0.18)
    if step % 4 == 0: k = tt(0.15); add(music, np.sin(2 * np.pi * (95 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t, 0.28)
    if step % 4 == 2: k = tt(0.12); add(music, noise(0.12, 3) * np.exp(-k * 35), t, 0.05 + 0.04 * u)
    k = tt(0.04); add(music, noise(0.04) * np.exp(-k * 90), t + beat * 0.55, 0.025 + 0.02 * u)
t = 0.0; step = 0
while t < S['bunny'] - 0.15:
    u = t / S['bunny']
    beat = 60 / (100 + 30 * u + (34 if S['brunch'] <= t < S['bill'] else 0)) / 2
    quiet = S['text'] <= t < S['steam'] or S['bill'] + 3.4 <= t < S['oat'] or S['oat'] + 2.2 <= t < S['oat'] + 7.2
    if not quiet: bar(t, step, beat, u)
    t += beat; step += 1
# 前一晚: 安静的夜 / 天没亮: 踮脚拨弦
for k in range(4):
    for j, m in enumerate([(57, 60, 64, 67), (53, 57, 60, 64), (50, 53, 57, 60), (52, 56, 59, 62)][k]): add(music, note(mtof(m), 2.6, 'sin', 0.9), S['text'] + 0.1 + k * 1.75 + j * 0.12, 0.06)
for i, m in enumerate([45, 48, 50, 51, 50, 48, 45, 44, 45, 48, 50, 51]): add(music, note(mtof(m + 12), 0.18, 'tri', 14), S['shutter'] + 0.1 + i * 0.2, 0.2)
# 附加费: 内心独白的小提琴味长音 (故作悲壮)
for j, (m, d) in enumerate([(69, 0.8), (72, 0.8), (76, 1.4)]):
    k = tt(d + 0.5); f = mtof(m) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * k)); s = np.convolve(2 * ((np.cumsum(f) / SR) % 1) - 1, np.ones(9) / 9, 'same') * np.minimum(1, k / 0.15) * np.minimum(1, (d + 0.5 - k) / 0.4)
    add(music, s, S['bill'] + 5.0 + j * 0.8, 0.10)
# 小兔子: 温柔电钢琴
soft = [(65, 69, 72, 76), (64, 67, 71, 74), (62, 65, 69, 72), (60, 64, 67, 72)]
for k in range(6):
    ch = soft[k % 4]; t0 = S['bunny'] + 0.1 + k * 1.5
    for j, m in enumerate(ch): add(music, note(mtof(m), 2.6, 'ep', 1.0), t0 + j * 0.08, 0.075)
    add(music, note(mtof(ch[0] - 24), 1.6, 'sin', 1.0), t0, 0.15)
    for j in range(4): add(music, note(mtof(ch[(j * 2) % 4] + 12), 0.5, 'ep', 3.0), t0 + j * 0.375, 0.05)
# 关门以后: 懒洋洋的慢版主题
for k in range(11):
    t0 = S['call'] + k * 0.62
    add(music, note(mtof(mel[k] - 12), 0.9, 'ep', 2.2), t0, 0.07)
    if k % 4 == 0:
        for m in prog[k // 4]: add(music, note(mtof(m - 12), 2.4, 'tri', 1.0), t0, 0.045)
for k, ch in enumerate([(57, 60, 64, 67), (53, 57, 60, 64), (60, 64, 67, 72)]):
    for j, m in enumerate(ch): add(music, note(mtof(m), 3.2, 'sin', 0.7), S['end'] + 0.1 + k * 2.1 + j * 0.15, 0.075)
    add(music, note(mtof(ch[-1] + 12), 1.4, 'ep', 2.0), S['end'] + 1.1 + k * 2.1, 0.05)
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

for s0 in STARTS[1:]: ding(s0)
for name, (a, l) in FREEZE.items():
    if name != 'text': scratch(S[name] + a)
    thump(S[name] + a + 0.15)
# 1 汪! 拍门 / 镜头甩过来 / 钥匙哆嗦
for a in (0.35, 0.6): bark(a)
for i in range(6): thump(0.9 + i * 0.17, 0.12)
add(sfx, noise(0.6, 10) * np.sin(np.pi * tt(0.6) / 0.6) ** 2, 2.0, 0.4)
for i in range(12): clink(2.65 + i * 0.07, 0.03)
# 2 消息提示音 ×5 / 已离线
for a in (1.3, 2.3, 3.3, 5.0):
    for j, m in enumerate((88, 93)): add(sfx, note(mtof(m), 0.25, 'sin', 9), S['text'] + a + j * 0.07, 0.1)
blip(S['text'] + 4.2); add(sfx, sweep(700, 180, 0.7, 2), S['text'] + 6.6, 0.12); [add(sfx, note(440, 0.2, 'sin', 1), S['text'] + 7.6 + i * 0.4, 0.07) for i in range(3)]
# 3 使劲 (金属吱呀) / 唰 / 晃悠
for i in range(9): add(sfx, sweep(260 + i * 14, 330 + i * 18, 0.16, 5) * np.sin(2 * np.pi * 47 * tt(0.16)), S['shutter'] + 0.5 + i * 0.22, 0.10)
for i in range(16): add(sfx, noise(0.03, 2) * np.exp(-tt(0.03) * 60), S['shutter'] + 2.55 + i * 0.016, 0.35)
add(sfx, sweep(200, 1500, 0.35, 2), S['shutter'] + 2.55, 0.22); thump(S['shutter'] + 2.85, 0.5)
for i in range(4): add(sfx, sweep(600 - 60 * i, 420 - 40 * i, 0.4, 4), S['shutter'] + 4.9 + i * 0.5, 0.05)
# 4 嘶 / 哈 / 嘶!!!!
hiss(S['steam'] + 2.2, 1.5, 0.16); meow_hiss(S['steam'] + 3.9); hiss(S['steam'] + 5.0, 0.62, 0.34); add(sfx, note(mtof(48), 0.4, 'tri', 6), S['steam'] + 5.4, 0.2)
add(sfx, note(mtof(91), 0.8, 'sin', 4), S['steam'] + 7.2, 0.08)
# 5 咚 咚 咚 (越来越高) / 变魔法 / 帽子落下
for a, m in zip((1.15, 2.85, 4.45), (60, 64, 67)): add(sfx, sweep(1400, 500, 0.3, 2), S['order'] + a - 0.33, 0.06); bonk(S['order'] + a, m)
for i in range(18): add(sfx, note(mtof([84, 86, 88, 91, 93, 96][i % 6] + 12 * (i // 6 > 1)), 0.5, 'sin', 6), S['order'] + 6.25 + i * 0.045, 0.045)
thump(S['order'] + 6.5, 0.25)
# 6 汪 / 尾巴扫菜单 / 吸溜 / 舔一脸 / 再来一杯
bark(S['golden'] + 0.4, 0.8); bark(S['golden'] + 0.65, 0.8)
for i in range(9): add(sfx, noise(0.2, 8) * np.sin(np.pi * tt(0.2) / 0.2) ** 2, S['golden'] + 0.3 + i * 0.42, 0.16)
def slurp(t0, d=0.5): k = tt(d); add(sfx, noise(d, 5) * np.sin(np.pi * k / d) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * k)), t0, 0.35); add(sfx, sweep(300, 1100, d, 1), t0, 0.08)
slurp(S['golden'] + 4.45); slurp(S['golden'] + 5.5, 0.55); trombone(S['golden'] + 6.35); bark(S['golden'] + 7.65, 0.8)
# 7 叮叮叮 出单 / 冲刺 / 吐司 叮→啪
for i in range(12): add(sfx, note(2400, 0.12, 'sin', 18), S['brunch'] + 0.2 + i * 0.36, 0.05); add(sfx, noise(0.12, 2) * np.sin(2 * np.pi * 60 * tt(0.12)), S['brunch'] + 0.25 + i * 0.36, 0.05)
for i in range(8): add(sfx, noise(0.25, 12) * np.sin(np.pi * tt(0.25) / 0.25) ** 2, S['brunch'] + 0.05 + i * 0.52, 0.3)
for i in range(4): clink(S['brunch'] + 4.45 + i * 0.12, 0.09)
add(sfx, note(2100, 0.7, 'sin', 5), S['brunch'] + 5.35, 0.14); add(sfx, sweep(400, 1300, 0.6, 1), S['brunch'] + 5.4, 0.07); thump(S['brunch'] + 6.0, 0.6); add(sfx, noise(0.1, 3) * np.exp(-tt(0.1) * 30), S['brunch'] + 6.0, 0.4)
# 8 小票哗啦啦 / 缩小 / 指菜单 叮 / 蟋蟀 / 小鱼干落罐
for i in range(26): add(sfx, noise(0.025) * np.exp(-tt(0.025) * 80), S['bill'] + 0.6 + i * 0.085, 0.10)
add(sfx, sweep(900, 250, 1.8, 0.6), S['bill'] + 1.0, 0.06); add(sfx, sweep(300, 900, 0.35, 2), S['bill'] + 3.3, 0.10); ding(S['bill'] + 3.55, 0.12)
for i in range(3):
    for j in range(4): add(sfx, note(4300, 0.03, 'sin', 20), S['bill'] + 4.0 + i * 0.35 + j * 0.045, 0.06)
clink(S['bill'] + 8.55, 0.2); sparkle(S['bill'] + 8.65)
# 9 晃空盒 / 宣布 / 整齐倒吸一口气 (由弱到强再戛然而止)
for i in range(7): add(sfx, noise(0.07, 6) * np.exp(-tt(0.07) * 30), S['oat'] + 0.5 + i * 0.21, 0.22)
add(sfx, note(mtof(96), 0.4, 'sin', 8), S['oat'] + 2.0, 0.06)
k = tt(1.5); add(sfx, noise(1.5, 2) * (k / 1.5) ** 0.7 * (1 + 0.3 * np.sin(2 * np.pi * 9 * k)), S['oat'] + 4.1, 0.42); add(sfx, sweep(250, 900, 1.5, 0), S['oat'] + 4.1, 0.09)
dundun(S['oat'] + 5.85)
# 10 兔子蹦蹦 / 挥手 / 纸巾
for i in range(3): add(sfx, sweep(400, 800, 0.12, 6), S['bunny'] + 0.1 + i * 0.33, 0.08)
sparkle(S['bunny'] + 2.5); sparkle(S['bunny'] + 5.7)
# 11 来电 / 嘴硬 叮 / 杯塔倒塌 / 咚咚咚
for i in range(2):
    for j, m in enumerate((76, 81)): add(sfx, note(mtof(m), 0.25, 'ep', 6), S['call'] + 0.15 + i * 0.3 + j * 0.12, 0.09)
for j, m in enumerate((84, 91)): add(sfx, note(mtof(m), 0.5, 'sin', 5), S['call'] + 3.1 + j * 0.1, 0.08)
for i in range(44): clink(S['call'] + 3.95 + rng.random() ** 1.5 * 1.1, 0.10)
k = tt(0.9); add(sfx, noise(0.9, 4) * np.exp(-k * 4), S['call'] + 4.0, 0.3); clink(S['call'] + 5.0, 0.08)
dundun(S['call'] + 7.2); blip(S['call'] + 8.7)
# 12 纸巾飘落 / 呼 / 片尾 / 黑暗里: 汪
add(sfx, sweep(900, 500, 2.0, 0.4) * np.sin(2 * np.pi * 1.6 * tt(2.0)), S['end'] + 0.2, 0.035); add(sfx, noise(0.8, 14) * np.sin(np.pi * tt(0.8) / 0.8) ** 2, S['end'] + 2.9, 0.35)
for j, m in enumerate((72, 76, 79, 84)): add(sfx, note(mtof(m), 1.6, 'ep', 1.4), S['end'] + 4.4 + j * 0.12, 0.06)
bark(S['end'] + 6.25, 0.8); bark(S['end'] + 6.55, 0.8)

out = music + sfx
fade = int(0.5 * SR); end = int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.4) * 0.85
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'output'), exist_ok=True)
with wave.open(os.path.join(here, 'output', '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok', TOTAL, 's')
