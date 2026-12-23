#!/usr/bin/env python3
"""程序合成配乐 (原创旋律, 无旁白): 前半 = 稍紧张的轻快拨弦; 从遛狗镜头起 = 温暖的钢琴, 最后淡出.
烟花 / 雷声音效只在镜头 1、2、7、8 里出现, 音量低、短促, 免得吓到观众家里的狗. 时间全部读 timeline.json."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
SH = {s[1]: s[0] for s in TL["shots"]}; order = [s[1] for s in TL["shots"]]
END = {n: (SH[order[i + 1]] if i + 1 < len(order) else TOTAL) for i, n in enumerate(order)}
K = lambda n, i: [c[0] for c in TL["caps"] if SH[n] - 0.01 <= c[0] < END[n] - 0.01][i]
n = int(TOTAL * SR) + 3 * SR; out = np.zeros((n, 2)); rng = np.random.default_rng(5)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def add(sig, t0, vol=1.0, pan=0.0):
    i0 = int(max(t0, 0) * SR); e = min(n, i0 + len(sig))
    if e > i0: out[i0:e, 0] += sig[:e - i0] * vol * (1 - max(pan, 0)); out[i0:e, 1] += sig[:e - i0] * vol * (1 + min(pan, 0))
def box(f, d=2.0):    # 八音盒
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 7) + 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * np.minimum(1, t / 0.004) * np.exp(-t * 2.6)
def pluck(f, d=0.7):
    t = tt(d); return sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 * np.exp(-t * (3.5 + 2 * k)) for k in range(1, 6)) * np.minimum(1, t / 0.003)
def pad(f, d):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t)) * np.minimum(1, t / 0.6) * np.clip((d - t) / 0.8, 0, 1)
def shaker():
    x = tt(0.06); z = rng.standard_normal(len(x)); return (z - np.convolve(z, np.ones(12) / 12, "same")) * np.exp(-x * 70)


def piano(f, d=2.4):
    t = tt(d); return sum(np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * w * np.exp(-t * (1.1 + 0.9 * k)) for k, w in enumerate([1, 0.5, 0.25, 0.14, 0.07], 1)) * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.2, 0, 1)


WARM = SH["walk"] - 0.25
# 前半: A 小调, 十六分拨弦 + 轻低音, 112 拍
ten = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
tmel = [[(0, 76), (1.5, 77), (2, 76)], [(0, 72), (3, 74)], [(0, 74), (1.5, 76), (2, 74)], [(0, 71)], [(0, 76), (1.5, 81), (2, 79)], [(0, 77), (3, 76)], [(0, 74), (1, 79), (2, 77)], [(0, 76), (2, 80)]]
beat = 60 / 112; bar = beat * 4; t, k = 0.0, 0
while t < WARM - 0.6:
    root, ch = ten[k % 4]; L_ = min(bar, WARM - t)
    for m in ch: add(pad(mtof(m), bar * 1.2), t, 0.018)
    for j in range(8):
        if j * beat / 2 >= L_: break
        add(pluck(mtof([ch[0], ch[1], ch[2], ch[1]][j % 4] + (12 if j % 8 in (3, 6) else 0)), 0.4), t + j * beat / 2, 0.075, 0.25 * (-1) ** j)
        add(shaker(), t + j * beat / 2, 0.05 if j % 2 else 0.025, -0.3)
    for j in (0, 2.5):
        if j * beat < L_: add(pluck(mtof(root), 0.9), t + j * beat, 0.16)
    if k >= 2:
        for p, m in tmel[k % 8]:
            if p * beat < L_: add(box(mtof(m), 1.6), t + p * beat, 0.075, 0.12)
    t += bar; k += 1
# 后半: C 大调钢琴, 88 拍
wrm = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69]), (48, [60, 64, 67]), (40, [59, 64, 67]), (41, [57, 60, 65]), (43, [59, 62, 65])]
wmel = [[(0, 76), (1, 79), (3, 84)], [(0, 83), (2, 79)], [(0, 81), (1, 79), (2, 76)], [(0, 77), (2, 81)], [(0, 79), (1, 84), (2.5, 86)], [(0, 88), (2, 83)], [(0, 84), (1, 81), (2, 77)], [(0, 79), (2, 74), (3, 74)]]
beat = 60 / 88; bar = beat * 4; t, k = WARM, 0
while t < TOTAL - 0.4:
    root, ch = wrm[k % 8]
    for m in ch: add(pad(mtof(m), bar * 1.25), t, 0.022)
    add(piano(mtof(root - 12), 3), t, 0.11); add(piano(mtof(root), 2.4), t + 2 * beat, 0.07)
    for j in range(8): add(piano(mtof([ch[0], ch[2], ch[1] + 12, ch[2]][j % 4]), 1.4), t + j * beat / 2, 0.05, 0.2 * (-1) ** j)
    for p, m in wmel[k % 8]: add(piano(mtof(m), 2.6), t + p * beat, 0.14, 0.08); add(box(mtof(m + 12), 1.4), t + p * beat, 0.018)
    t += bar; k += 1


def ding(t0, v=0.05):
    for j, m in enumerate([88, 95]): add(box(mtof(m), 1.6), t0 + j * 0.07, v)
def pop(t0, f=520, v=0.09):
    x = tt(0.12); add(np.sin(2 * np.pi * (f + 2600 * x) * x) * np.exp(-x * 26), t0, v)
def whimper(t0, f=620, d=0.32, v=0.05):      # 梦里哼唧
    x = tt(d); u = x / d; add(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.35 * np.sin(np.pi * u))) / SR) * np.sin(np.pi * u) ** 1.5, t0, v, 0.2)
def lowpass(z, w): return np.convolve(z, np.ones(w) / w, "same")
def boom(t0, v, pan):       # 远处的烟花: 闷闷的一声 + 轻轻的噼啪
    x = tt(0.5); add((np.sin(2 * np.pi * (95 * x - 60 * x * x)) + 6 * lowpass(rng.standard_normal(len(x)), 90)) * np.minimum(1, x / 0.012) * np.exp(-x * 8), t0, v, pan)
    for j in range(9): y = tt(0.03); add(lowpass(rng.standard_normal(len(y)), 5) * np.exp(-y * 160), t0 + 0.22 + rng.random() * 0.6, v * 0.5, pan)
def thunder(t0, v):
    x = tt(1.5); add(lowpass(lowpass(rng.standard_normal(len(x)), 160), 80) * 14 * np.minimum(1, x / 0.12) * np.exp(-x * 2.6) * (1 + 0.4 * np.sin(x * 21)), t0, v)
def boing(t0, v=0.09): x = tt(0.3); add(np.sin(2 * np.pi * (200 + 260 * np.sin(18 * x) * np.exp(-x * 8)) * x) * np.exp(-x * 9), t0, v)
def chime(t0, v=0.06):
    for j, m in enumerate([79, 84, 88]): add(box(mtof(m), 1.6), t0 + j * 0.08, v)


for nm in order[1:]: ding(SH[nm], 0.035)
for f in TL["fw"]:
    for nm, v in (("party", 0.12), ("under", 0.07), ("where", 0.1)):
        if SH[nm] <= f[0] < END[nm]: boom(f[0], v, (f[1] - 0.5) * 1.4)
for u in TL["bolt"]:
    if SH["storm"] <= u < END["storm"]: thunder(u + 0.35, 0.09)
whimper(K("under", 1) + 0.1); whimper(K("under", 1) + 0.6, 560)
for i in range(26): pop(K("grid", 3) - 0.3 + i * 0.055, 480 + 12 * i, 0.025)
for i in range(2): pop(SH["uk"] + 1.0 + i * 0.3, 520 + 90 * i)
pop(K("uk", 2), 700)
for i in range(4): add(box(mtof(84 + 3 * i), 0.6), SH["ear"] + 0.5 + i * 0.22, 0.04)
pop(K("ear", 1)); pop(K("ear", 3), 420); chime(K("ear", 4), 0.04)
for i in range(5): pop(K("far", 1) - 0.3 + i * 0.22, 420 + 70 * i, 0.05)
for i in range(3): pop(SH["where"] + 0.9 + i * 0.35, 560 + 80 * i, 0.06)
pop(K("where", 3), 480, 0.06); pop(K("where", 5), 480, 0.06)
for i in range(10): add(box(mtof(98 + (i * 5) % 9), 0.25), SH["tub"] + 0.5 + i * 0.33, 0.014)
pop(K("tub", 4) - 0.2, 420, 0.09)
for i, u in enumerate((K("sound", 1) + 0.1, K("sound", 2) + 0.35, K("sound", 3) + 0.5)): boing(u); pop(u, 380 - 40 * i, 0.07)
for u in (K("link", 1) - 0.2, K("link", 2) + 0.2, K("link", 2) + 0.75, K("link", 3) - 0.1): pop(u, 520, 0.07)
for u in (K("walk", 1), K("walk", 2), K("tag", 1), K("prep", 1), K("nest", 2), K("nest", 3), K("hide", 1), K("hide", 3), K("chew", 2), K("chew", 3), K("chew", 6), K("practice", 4)): pop(u, 520, 0.055)
for i in range(3): add(box(mtof(100), 0.5), SH["tag"] + 0.5 + i * 0.16, 0.03)
add(pluck(1300, 0.08), K("prep", 1) + 0.35, 0.18)
pop(K("nest", 1) - 0.5, 360, 0.09); boing(K("nest", 2) + 0.6, 0.05); boing(K("nest", 2) + 0.95, 0.04)
chime(K("hide", 5)); 
for i in range(7): x = tt(0.05); add(lowpass(rng.standard_normal(len(x)), 8) * np.exp(-x * 90), K("chew", 4) + 0.8 + i * 0.7, 0.16)
for i in range(2): pop(K("practice", 3) + i * 0.8, 620 + 120 * i, 0.07)
for u in (SH["vet"] + 0.35, K("vet", 1), K("vet", 2) + 0.1): pop(u, 440, 0.07)
chime(K("vet", 4) + 0.3); whimper(SH["end"] + 0.9, 430, 0.9, 0.035)
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i   # 一点空间感
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.6 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.85
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
print("audio ok", TOTAL, "rms", np.sqrt((wet ** 2).mean()).round(3))
