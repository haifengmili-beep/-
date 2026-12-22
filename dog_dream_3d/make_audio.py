#!/usr/bin/env python3
"""程序合成的摇篮曲配乐 (原创旋律, 无旁白): 夜里 = 八音盒 + 柔和和弦; 梦境 = 加拨弦和高音, 更轻快;
癫痫那几段 = 安静和弦; 结尾回到摇篮曲并淡出. 时间全部读 timeline.json."""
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


lull = [(48, [60, 64, 67]), (45, [60, 64, 69]), (41, [60, 65, 69]), (43, [59, 62, 67])]
calm = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
# 3/4 拍摇篮曲, 8 小节一句 (拍位, 音)
mel = [[(0, 76), (2, 79)], [(0, 81), (1, 79), (2, 76)], [(0, 77), (2, 81)], [(0, 79)], [(0, 84), (1, 83), (2, 79)], [(0, 81), (2, 76)], [(0, 77), (1, 76), (2, 74)], [(0, 74), (2, 71)],
       [(0, 72), (2, 76)], [(0, 81), (1.5, 79), (2, 81)], [(0, 84), (2, 81)], [(0, 79), (1, 83)], [(0, 88), (1, 86), (2, 84)], [(0, 81), (2, 84)], [(0, 81), (1, 79), (2, 77)], [(0, 79), (2, 74)]]
beat = 60 / 104; bar = beat * 3; dream = [(SH["rabbit"], END["rabbit"]), (SH["ball"], END["ball"])]; Q0, Q1 = SH["compare"], SH["call"]
t, k = 0.0, 0
while t < TOTAL - 0.4:
    q = Q0 - 0.3 <= t < Q1 - 0.6; dr = any(a - 0.4 <= t < b - 0.4 for a, b in dream); root, ch = (calm if q else lull)[k % 4]
    for m in ch: add(pad(mtof(m), bar * 1.25), t, 0.032 if q else 0.022)
    if q:
        add(pluck(mtof(root - 12), 1.6), t, 0.13)
        for j in range(3): add(box(mtof(ch[j] + 12), 2.0), t + j * beat, 0.035, (-1) ** j * 0.3)
    else:
        add(pluck(mtof(root), 1.2), t, 0.15)
        for j in (1, 2):
            for i, m in enumerate(ch): add(box(mtof(m), 1.2) if not dr else pluck(mtof(m), 0.4), t + j * beat + i * 0.012, 0.035 if not dr else 0.06, 0.25)
        for p, m in mel[k % 16]: add(box(mtof(m)), t + p * beat, 0.12, 0.12)
        if dr:
            for j in range(6): add(shaker(), t + j * beat / 2, 0.06 if j % 2 else 0.03, -0.3); add(pluck(mtof(ch[j % 3] + 12), 0.35), t + j * beat / 2, 0.06, -0.2)
    t += bar; k += 1


def ding(t0, v=0.05):
    for j, m in enumerate([88, 95]): add(box(mtof(m), 1.6), t0 + j * 0.07, v)
def pop(t0, f=520, v=0.09):
    x = tt(0.12); add(np.sin(2 * np.pi * (f + 2600 * x) * x) * np.exp(-x * 26), t0, v)
def buzz(t0):
    x = tt(0.4); add(np.sign(np.sin(2 * np.pi * 150 * x)) * np.exp(-x * 7), t0, 0.05)
def whimper(t0, f=620, d=0.32, v=0.05):      # 梦里哼唧
    x = tt(d); u = x / d; add(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.35 * np.sin(np.pi * u))) / SR) * np.sin(np.pi * u) ** 1.5, t0, v, 0.2)
def whoosh(t0, up=True, d=0.7):              # 梦泡化开 / 收拢: 上行 / 下行的星星音阶
    for j in range(8): add(box(mtof([72, 74, 76, 79, 81, 84, 86, 88][j if up else 7 - j] + 12), 1.0), t0 + j * d / 8, 0.035, (j - 4) / 6)
def breath(t0, d, v):
    x = tt(d); z = np.convolve(rng.standard_normal(len(x)), np.ones(40) / 40, "same"); add(z * np.sin(np.pi * x / d) ** 2, t0, v)


for nm in order[1:]:
    if nm in ("rabbit", "ball"): whoosh(SH[nm], True)
    elif nm in ("eeg", "compare"): whoosh(SH[nm], False, 0.45)
    else: ding(SH[nm], 0.03 if Q0 <= SH[nm] < Q1 else 0.05)
for i in range(3): whimper(K("sleep", 2) + 0.1 + i * 0.42, 600 + 60 * (i % 2))
for i in range(2): breath(0.3 + i * 1.5, 1.2, 0.16)
for i in range(1, 4): pop(K("stairs", i) - 0.05, 700 - 130 * i)
for i in range(4): pop(K("bars", 3) - 0.3 + i * 0.42, 420 + 60 * i)
pop(K("bars", 1)); pop(K("bars", 2), 420)
for i in range(16): add(pluck(2200 if i % 2 else 1800, 0.05), SH["clock"] + 0.7 + i * 0.24, 0.05)       # 滴答
for j, m in enumerate([88, 92, 95]): add(box(mtof(m), 1.4), K("clock", 3) + 0.4 + j * 0.09, 0.06)
for i in range(5): breath(K("clock", 4) + i * 0.5, 0.4, 0.12)
t0 = K("gate", 1) + 0.9; add(pluck(1300, 0.08), t0, 0.3); x = tt(0.7); add(np.sin(2 * np.pi * np.cumsum(300 + 500 * x) / SR) * np.exp(-x * 4), t0, 0.06)      # 开关 "咔哒"
u = K("spark", 1) - 0.2
while u < END["spark"] - 1.2:      # 火花 → 蹬腿 (和画面同周期 2.3 秒)
    for j in range(6): add(box(mtof(96 + (j * 5) % 9), 0.4), u + j * 0.11, 0.03)
    x = tt(0.3); add(np.sin(2 * np.pi * (180 + 260 * np.sin(18 * x) * np.exp(-x * 8)) * x) * np.exp(-x * 9), u + 0.85, 0.12); u += 2.3
for i in range(4): pop(K("cat", 2) + 0.2 + i * 0.36, 640, 0.05)
for i in range(4): pop(SH["ask"] + 0.7 + i * 0.45, 480 + 70 * i, 0.07)
for i in range(36): add(shaker(), SH["maze"] + 0.5 + i * 0.105, 0.05, 0.3 * (-1) ** i)
for i in range(20): add(box(mtof(76 + [0, 3, 7, 10, 12][i % 5]), 0.5), SH["replay"] + 0.6 + i * 0.105, 0.025)
for i in range(6): x = tt(0.16); add(np.sin(2 * np.pi * (240 - 500 * x) * x) * np.exp(-x * 22), SH["ball"] + 0.5 + i * np.pi / 4.2, 0.1)
for j, m in enumerate([76, 79, 84, 88]): add(box(mtof(m), 2.0), K("ball", 4) + j * 0.07, 0.07)
for i in (3, 4, 5, 6, 8, 10): pop(K("compare", i), 500, 0.06)
buzz(K("compare", 7) + 0.1); buzz(SH["guard"] + 0.5)
for i in (1, 2, 4): pop(K("guard", i), 520, 0.06)
pop(SH["vet"] + 0.4, 440, 0.07); pop(K("vet", 2) + 0.35, 700, 0.06); pop(K("vet", 2) + 0.95, 760, 0.06)
x = tt(1.6); add(np.sin(2 * np.pi * np.cumsum(660 + 110 * np.sign(np.sin(2 * np.pi * 1.6 * x))) / SR) * np.minimum(1, x / 0.05) * np.clip((1.6 - x) / 0.4, 0, 1), K("vet", 3), 0.03)
buzz(K("call", 1) + 0.1)
for j, m in enumerate([79, 76]): add(box(mtof(m + 12), 1.2), K("call", 6) + j * 0.28, 0.07)      # 叫名字
whimper(K("call", 7) + 0.4, 520, 0.22)
add(pluck(1100, 0.07), K("blanket", 2) + 0.75, 0.28); whoosh(K("blanket", 2) + 1.0, True)
for i in range(3): breath(K("blanket", 3) + i * 1.8, 1.4, 0.12)
d = int(0.27 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.2 / i   # 一点空间感
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.6 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.75) * 0.85
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
print("audio ok", TOTAL, "rms", np.sqrt((wet ** 2).mean()).round(3))
