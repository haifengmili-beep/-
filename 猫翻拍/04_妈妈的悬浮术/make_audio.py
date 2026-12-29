#!/usr/bin/env python3
"""《妈妈的悬浮术》原创配乐 + 音效: 120 BPM, 9 小节 = 18 秒. 输出 output/_audio.wav"""
import os, wave
import numpy as np
SR, TOTAL, BT = 44100, 18.0, .5
N = int(TOTAL * SR); music, sfx = np.zeros(N + SR), np.zeros(N + SR)
rng = np.random.default_rng(11)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(b, s, t0, v=1.0):
    i = int(t0 * SR); e = min(len(b), i + len(s))
    if e > i: b[i:e] += s[:e - i] * v
def tone(m, d, k=3.0, kind='ep'):
    t, f = tt(d), mtof(m); w = 2 * np.pi * f * t
    s = {'ep': lambda: np.sin(w + 0.9 * np.sin(w) * np.exp(-t * 5)), 'tri': lambda: 2 * np.abs(2 * ((t * f) % 1) - 1) - 1, 'bass': lambda: np.sin(w) + 0.35 * np.sin(2 * w) + 0.12 * np.sin(3 * w), 'mar': lambda: np.sin(w) + 0.4 * np.sin(4 * w) * np.exp(-t * 18)}[kind]()
    return s * np.minimum(1, t / 0.006) * np.exp(-t * k) * np.minimum(1, (d - t) / 0.02)
def noise(d, sm=1):
    s = rng.standard_normal(int(d * SR)); return np.convolve(s, np.ones(sm) / sm, 'same') if sm > 1 else s
def kick(t, v=.42): k = tt(.2); add(music, np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-k * 32)) / SR) * np.exp(-k * 17), t, v)
def clap(t, v=.12): k = tt(.14); add(music, (noise(.14, 2) - noise(.14, 9)) * np.exp(-k * 28), t, v)
def hat(t, v=.035): k = tt(.05); add(music, (noise(.05) - noise(.05, 4)) * np.exp(-k * 80), t, v)
# 马戏团小圆舞味道的 A 小调魔术曲 -> 滚鼓 -> 得意的大调 -> 偷吃时踮脚拨弦 -> 被抓包停住 -> 滚鼓 -> 大调谢幕
def snare(t, v): k = tt(.09); add(music, (noise(.09) - noise(.09, 6)) * np.exp(-k * 45), t, v)
def roll(t0, t1, v0, v1):
    t = t0
    while t < t1: snare(t, (v0 + (v1 - v0) * (t - t0) / (t1 - t0)) * rng.uniform(.8, 1.1)); t += .052
def brass(ms, t, d, v=.06):
    k = tt(d); [add(music, sum(np.sin(2 * np.pi * mtof(m) * n * k * (1 + .001 * n)) / n for n in range(1, 7)) * np.minimum(1, k / .025) * np.exp(-k * 1.6) * np.minimum(1, (d - k) / .06), t, v) for m in ms]
CH = [(45, 57, 60, 64), (44, 56, 59, 64), (45, 57, 60, 64), (41, 53, 57, 60), (43, 55, 59, 62), (40, 52, 56, 59), (45, 57, 60, 63), (40, 52, 56, 59), (48, 60, 64, 67)]
MEL = [[(76, .5), (75, .5), (76, .5), (81, 1), (80, .5), (81, 1)], [(83, .5), (80, .5), (76, .5), (80, 1), (76, .5), (71, 1)], None, [(77, .5), (81, .5), (84, 1), (81, .5), (77, .5), (81, 1)],
       [(69, .5), (0, .5), (72, .5), (0, .5), (71, .5), (0, .5), (74, .5), (0, .5)], [(76, .5), (0, .5), (74, .5), (72, .5), (71, 1), (68, 1)], None, None, None]
for k, ch in enumerate(CH):
    q = k * 2.0; sneak = k == 4; full = k in (0, 1, 3, 5)
    for b in range(4):
        t = q + b * BT
        if 11.2 < t < 13.95 or 15.4 < t < 16.7: continue
        if full: kick(t, .34 if b % 2 == 0 else .2); b % 2 and clap(t, .10); hat(t + BT / 2, .04)
        add(music, tone(ch[0] - (0 if sneak else 0) if b % 2 == 0 else ch[0] + 7, .34, 7, 'bass'), t, .24 if not sneak else .18)
        if not sneak: [add(music, tone(m + 12, .16, 15, 'tri'), t + BT / 2, .034) for m in ch[1:]]
    b = 0
    for m, d in MEL[k] or []:
        if m and not 11.2 < q + b * BT < 14: add(music, tone(m, max(.25, d * BT * 1.2), 7 if sneak else 4, 'mar'), q + b * BT, .16); add(music, tone(m + 12, .2, 11, 'ep'), q + b * BT, .03)
        b += d
roll(4.05, 5.0, .02, .09); brass((57, 64, 69, 73), 5.75, .8); brass((53, 60, 65, 69), 6.3, .5, .045); roll(14.05, 15.0, .03, .12); brass((45, 48, 51, 57, 60), 15.0, .7, .07); kick(15.0, .55); [kick(14.07 + i * .45, .42) for i in range(2)]
[brass(c, t, d, .055) for c, t, d in (((60, 64, 67, 72), 16.75, .22), ((60, 64, 67, 72), 17.0, .22), ((64, 67, 72, 76), 17.25, .7))]; kick(17.25, .45)
# ------------------------------------------------ 音效 (小猫叫都很轻)
def meow(t, f0, f1, f2, d, v):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .012 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR
    br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); s = sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .65), (3, .4), (4, .2), (5, .1)))
    add(sfx, s * np.sin(np.pi * x) ** .6, t, v)
def pop(t, v=.12): k = tt(.09); add(sfx, np.sin(2 * np.pi * np.cumsum(420 + 700 * k / .09) / SR) * np.exp(-k * 30), t, v)
def whoosh(t, d=.4, v=.22): k = tt(d); add(sfx, noise(d, 11) * np.sin(np.pi * k / d) ** 2, t, v * 2)
def ding(t, v=.07): [add(sfx, tone(m, 1.0, 5, 'ep'), t, v * a) for m, a in ((91, 1), (98, .5))]
def slide(t, a, b, d, v): k = tt(d); add(sfx, np.sin(2 * np.pi * np.cumsum(a + (b - a) * k / d) / SR) * np.sin(np.pi * k / d) ** .5, t, v)
def thump(t, v=.2): k = tt(.14); add(sfx, np.sin(2 * np.pi * 105 * k) * np.exp(-k * 24), t, v)
def tick(t, f=1900, v=.07): k = tt(.05); add(sfx, np.sin(2 * np.pi * f * k) * np.exp(-k * 120), t, v)
def paper(t, d=.3, v=.3): k = tt(d); g = np.repeat(rng.random(int(d * 90) + 1), SR // 90 + 1)[:len(k)] ** 2; add(sfx, (noise(d) - noise(d, 5)) * g * np.sin(np.pi * k / d) ** .5, t, v)
def talk(t0, t1, f, v=.03):
    t = t0
    while t < t1: a = f * rng.uniform(.9, 1.15); meow(t, a, a * 1.1, a * .85, .17, v); t += rng.uniform(.2, .3)
def crunch(t, v=.17):
    for i in range(7): k = tt(.05); add(sfx, (noise(.05) - noise(.05, 4)) * np.exp(-k * 70), t + i * .028 + rng.uniform(0, .01), v * (1 - i * .1))
def chime(t, v=.045): [add(sfx, tone(m, .9, 6, 'ep'), t + i * .05, v) for i, m in enumerate((84, 88, 91, 96, 100))]
chime(.02); talk(.2, 1.35, 720, .024); whoosh(1.5, .35, .16); talk(1.62, 2.4, 700, .022); whoosh(2.65, .35, .16); talk(2.72, 3.6, 700, .022)
talk(4.08, 4.8, 760, .024); meow(5.03, 520, 430, 380, .15, .10); meow(5.33, 540, 440, 380, .17, .11); slide(5.55, 260, 1300, .24, .10); ding(5.8, .09); chime(5.85)
talk(6.38, 7.6, 740, .024); slide(7.2, 420, 150, .22, .10); thump(7.4, .22); talk(8.05, 9.0, 720, .02); [tick(8.45 + i * .17, 1300 + i * 90, .05) for i in range(5)]; slide(8.5, 300, 620, .5, .035)
crunch(9.35); crunch(10.05, .19); [crunch(10.42 + i * .18, .06) for i in range(4)]
add(sfx, tone(38, 1.0, 4, 'bass'), 11.27, .3); [tick(11.5 + i * .33, 1900 if i % 2 else 1500) for i in range(8)]; talk(11.45, 12.0, 560, .03)
[meow(12.2 + i * .19, 300 - i * 8, 312 - i * 8, 280 - i * 10, .17, .085) for i in range(6)]; [(add(music, tone(m, .3, 8, 'mar'), 12.25 + i * .25, .13), i % 2 or add(music, tone(m - 24, .3, 8, 'bass'), 12.25 + i * .25, .2)) for i, m in enumerate((69, 68, 67, 66, 65, 64, 63))]; [add(music, tone(m, .28, 9, 'mar'), 9.75 + i * .125, .12) for i, m in enumerate((71, 72))]; slide(13.0, 700, 260, .5, .04)
[meow(14.05 + i * .2, 560, 640, 430, .2, .055) for i in range(4)]; [meow(15.0 + i * .13, 640 + i * 25, 860 + i * 25, 560, .17, .09) for i in range(5)]   # 妈妈发火
whoosh(15.55, .24, .30); k = tt(.35); add(sfx, np.sin(2 * np.pi * np.cumsum(55 + 150 * np.exp(-k * 28)) / SR) * np.exp(-k * 11), 15.78, .75); add(sfx, noise(.12, 3) * np.exp(-tt(.12) * 32), 15.78, .45)   # 砰
meow(15.86, 420, 760, 300, .55, .11); slide(15.86, 520, 1500, .55, .06); whoosh(15.84, .5, .26)   # 飞出去
[(add(sfx, noise(.12, 2) * np.exp(-tt(.12) * 30), 16.45 + a, v), tick(16.45 + a, f, v * .5)) for a, v, f in ((0, .16, 700), (.09, .11, 1100), (.17, .08, 850), (.27, .05, 1300))]; thump(16.45, .22)   # 画面外哐当落地
chime(16.72); talk(16.85, 17.55, 780, .028)
# 结尾半秒收尾
mix = music + sfx; mix = mix[:N]; f = int(.35 * SR); mix[-f:] *= np.linspace(1, 0, f) ** .7; mix = np.tanh(mix * 1.15); mix *= .8 / np.abs(mix).max()
os.makedirs('output', exist_ok=True)
with wave.open('output/_audio.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
