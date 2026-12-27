#!/usr/bin/env python3
"""程序合成: 原创配乐 (卡林巴 + 木琴 + 手鼓, 雨林感) + 空心掌捶胸鼓声. 鼓声时刻读 timeline.json 的 hits, 与画面同一份.
阿银低沉, 黑岩更高更短, 小芽是轻轻的 "啪". 没有旁白, 没有用任何真实录音."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
SH = {s[1]: s[0] for s in TL["shots"]}; order = [s[1] for s in TL["shots"]]; END = {n: (SH[order[i + 1]] if i + 1 < len(order) else TOTAL) for i, n in enumerate(order)}
n = int(TOTAL * SR) + 3 * SR; mus = np.zeros((n, 2)); fx = np.zeros((n, 2)); rng = np.random.default_rng(5); tt = lambda d: np.arange(int(d * SR)) / SR; mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(o, s, t0, v=1.0, pan=0.0):
    i = int(max(t0, 0) * SR); e = min(n, i + len(s))
    if e > i: o[i:e, 0] += s[:e - i] * v * (1 - max(pan, 0)); o[i:e, 1] += s[:e - i] * v * (1 + min(pan, 0))
def lp(x, k): return np.convolve(x, np.ones(k) / k, "same")
def kal(f, d=1.5):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.28 * np.sin(2 * np.pi * f * 5.9 * t) * np.exp(-t * 22) + 0.2 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6)) * np.minimum(1, t / 0.002) * np.exp(-t * 3.6)
def marimba(f, d=1.0):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 16)) * np.minimum(1, t / 0.002) * np.exp(-t * 5.5)
def pad(f, d):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.004 * t) + 0.2 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.5) * np.clip((d - t) / 0.7, 0, 1)
def bass(f, d=0.7):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) * np.exp(-t * 8)) * np.minimum(1, t / 0.006) * np.exp(-t * 4)
def conga(f, d=0.25):
    t = tt(d); return np.sin(2 * np.pi * (f * t + 0.25 * (1 - np.exp(-t * 30)))) * np.exp(-t * 16) * np.minimum(1, t / 0.001)
def shaker():
    x = tt(0.05); z = rng.standard_normal(len(x)); return (z - lp(z, 10)) * np.exp(-x * 80)
def chest(f=88, d=0.5, slap=0.5):   # 空心掌: 低频胸腔 + 掌窝里那声 "啵" + 一点拍击
    t = tt(d); p = 2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-t * 45))) / SR; z = rng.standard_normal(len(t))
    return (np.sin(p) * np.exp(-t * 11) + 0.75 * np.sin(2 * np.pi * f * 2.35 * t) * np.exp(-t * 19) + 0.45 * np.sin(2 * np.pi * f * 4.6 * t) * np.exp(-t * 34) + slap * lp(z, 9) * np.exp(-t * 85) * 2.2) * np.minimum(1, t / 0.0012)
# ---- 配乐: G 大调五声, 每 8 小节换一段
beat = 60 / 108; bar = 4 * beat
CH = [[(43, [59, 62, 67]), (40, [59, 64, 67]), (36, [60, 64, 67]), (38, [57, 62, 66]), (43, [59, 62, 67]), (45, [57, 60, 64]), (36, [60, 64, 67]), (38, [57, 62, 66])], [(36, [60, 64, 67]), (38, [57, 62, 66]), (47, [59, 62, 66]), (40, [59, 64, 67]), (36, [60, 64, 67]), (38, [57, 62, 66]), (43, [59, 62, 67]), (43, [59, 62, 67])]]
ME = [[[(0, 79), (.75, 76), (1.5, 74), (2.5, 71)], [(0, 74), (1, 76), (1.5, 79), (3, 76)], [(0, 72), (.75, 76), (1.5, 79), (2.5, 81)], [(0, 78), (1.5, 74), (3, 69)], [(0, 79), (.75, 83), (1.5, 81), (2.5, 79)], [(0, 76), (1, 72), (2, 76), (3, 79)], [(0, 79), (1.5, 76), (2.5, 72)], [(0, 74), (1, 78), (2, 81), (3, 74)]], [[(0, 84), (1.5, 79), (2.5, 76)], [(0, 81), (.75, 78), (2, 74)], [(0, 83), (1.5, 78), (2.5, 74)], [(0, 79), (.75, 76), (2, 71), (3, 74)], [(0, 76), (1, 79), (2, 84)], [(0, 86), (1.5, 81), (3, 78)], [(0, 83), (.75, 79), (1.5, 74), (2.5, 79)], [(0, 79)]]]
t, k = SH["hand"] - 0.02, 0   # 开头只有捶胸声和低音铺底
for m in (43, 50, 55): add(mus, pad(mtof(m), SH["hand"] + 0.3), 0, 0.045)
for i in range(10): add(mus, shaker(), 0.2 + i * 0.45, 0.02, -0.3)
warm = SH["end"] - 0.3
while t < TOTAL - 0.2:
    sec = (k // 8) % 2; root, ch = CH[sec][k % 8]; calm = t >= warm; research = SH["study"] <= t < SH["card"]
    for m in ch: add(mus, pad(mtof(m), bar * 1.2), t, 0.045 if calm else 0.02)
    add(mus, bass(mtof(root)), t, 0.2); add(mus, bass(mtof(root + 7 if root < 44 else root)), t + 2.5 * beat, 0.13)
    for j in range(8):
        u = t + j * beat / 2
        if not calm:
            add(mus, shaker(), u, 0.045 if j % 2 else 0.02, -0.35)
            if j in (0, 3, 6): add(mus, conga(150), u, 0.13, 0.25)
            if j in (2, 5, 7): add(mus, conga(225), u, 0.085, 0.35)
        add(mus, kal(mtof(ch[[0, 1, 2, 1, 2, 0, 1, 2][j]] + (12 if calm and j % 2 else 0)), 0.9), u, 0.05 if calm else 0.045, 0.3 * (-1) ** j)
    for p, m in ME[sec][k % 8]:
        add(mus, kal(mtof(m)), t + p * beat, 0.15 if not research else 0.1, 0.1)
        if not calm: add(mus, marimba(mtof(m - 12)), t + p * beat, 0.1, -0.1)
    t += bar; k += 1
# ---- 捶胸
duck = np.ones(n); X = np.arange(n) / SR
VO = {"hook": (84, 0.95, 0.6), "hand": (84, 0.8, 0.45), "drum": (84, 0.9, 0.5), "far": (84, 0.8, 0.4), "study": (92, 0.42, 0.3), "size": (74, 1.0, 0.4), "size2": (150, 0.62, 0.55), "card": (84, 0.8, 0.5), "rival": (80, 0.42, 0.1), "female": (88, 0.45, 0.3), "rare": (84, 0.9, 0.5), "baby": (300, 0.34, 0.9), "end": (80, 0.85, 0.35), "end2": (290, 0.26, 0.8)}
cap = lambda s: [c[0] - SH[s] for c in TL["caps"] if SH[s] - 0.01 <= c[0] < END[s] - 0.01]
ev = [(nm, SH[{"size2": "size", "end2": "end"}.get(nm, nm)] + h, END[{"size2": "size", "end2": "end"}.get(nm, nm)]) for nm, hs in TL["hits"].items() for h in hs if not (nm in ("end", "end2") and h > cap("end")[3] - 0.1) and not (nm == "hand" and h < cap("hand")[1])]
ev += [("card", SH["card"] + cap("card")[3] - 0.15 + h, END["card"]) for h in (0.5, 0.7, 0.9, 1.1, 1.3)]
for i, (nm, h, e) in enumerate(ev):
    if h >= e: continue
    f, v, s = VO[nm]; g = chest(f * (1.0 if i % 2 else 1.05), 0.5, s); add(fx, g, h, v, 0.12 * (-1) ** i)
    if nm in ("far", "rival", "end"):
        for q, d in ((0.42, 0.34), (0.84, 0.2), (1.3, 0.1)): add(fx, lp(g, 25), h + q, v * d, 0.5 * (-1) ** int(q * 10))
    if v > 0.4: duck = np.minimum(duck, 1 - 0.4 * np.clip((X - h + 0.05) / 0.05, 0, 1) * np.clip((h + 0.45 - X) / 0.3, 0, 1))
# ---- 小音效: 黑岩吹气, 钻进竹林, 闹钟, 小芽坐倒
def puff(d, a=30, b=6): x = rng.standard_normal(int(d * SR)); t = tt(d); return (lp(x, b) - lp(x, a)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.8
c0 = SH["card"] + cap("card")[1] - 0.1
for q in (0.45, 1.95): add(fx, puff(0.6), c0 + q, 0.38)
r0 = SH["rival"] + cap("rival")[3] + 0.2
for i in range(12): add(fx, puff(0.14 + 0.1 * rng.random(), 12, 2), r0 + 1.5 + i * 0.15, 0.16, 0.3)
for i in range(9): add(fx, kal(2100 if i % 2 else 1750, 0.2), SH["rare"] + 5.95 + i * 0.05, 0.07)
b0 = SH["baby"] + 2.65; add(fx, chest(120, 0.35, 0.3), b0, 0.6)
for i, m in enumerate((79, 83, 86)): add(fx, kal(mtof(m)), b0 + 0.9 + i * 0.09, 0.14)
for s in order[1:]: add(fx, kal(mtof(91), 0.8), SH[s], 0.05)
mix = mus * duck[:, None]; wet = mix.copy(); d = int(0.23 * SR)
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += mix[:-d * i] * 0.17 / i
fw = fx.copy()
for q, g in ((0.031, 0.22), (0.053, 0.16), (0.089, 0.1)): fw[int(q * SR):] += fx[:-int(q * SR), ::-1] * g
o = (wet / np.percentile(np.abs(wet), 99.5) * 0.42 + fw * 0.62)[: int(TOTAL * SR)]; fd = int(1.6 * SR); o[-fd:] *= np.linspace(1, 0, fd)[:, None]; o = np.tanh(o * 1.15) * 0.86
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype(np.int16).tobytes())
sec = np.sqrt((o[: len(o) // SR * SR].reshape(-1, SR, 2) ** 2).mean((1, 2))); print("audio ok", TOTAL, "rms", sec.mean().round(3), "min", sec[:-2].min().round(3), "peak", np.abs(o).max().round(3))
