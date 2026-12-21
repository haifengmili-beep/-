#!/usr/bin/env python3
"""程序合成的节日配乐 (原创旋律, 无旁白): 八音盒 + 拨弦 + 雪橇铃; 每个镜头开头一声"叮";
"偷吃了怎么办" 两段换成安静和弦, 结尾回到温暖节日主题并淡出. 时间全部读 timeline.json."""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json"))); TOTAL, SR = TL["dur"], 44100
SHOT = {s[1]: s[0] for s in TL["shots"]}; BT = {s[1]: s[2] for s in TL["shots"]}
n = int(TOTAL * SR) + 3 * SR; out = np.zeros((n, 2)); rng = np.random.default_rng(5)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def add(sig, t0, vol=1.0, pan=0.0):
    i0 = int(max(t0, 0) * SR); e = min(n, i0 + len(sig))
    if e > i0: out[i0:e, 0] += sig[:e - i0] * vol * (1 - max(pan, 0)); out[i0:e, 1] += sig[:e - i0] * vol * (1 + min(pan, 0))


def box(f, d=1.6):   # 八音盒
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 7) + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * np.minimum(1, t / 0.003) * np.exp(-t * 3.4)
def pluck(f, d=0.7):
    t = tt(d); return sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 * np.exp(-t * (3.5 + 2 * k)) for k in range(1, 6)) * np.minimum(1, t / 0.003)
def pad(f, d):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t)) * np.minimum(1, t / 0.4) * np.clip((d - t) / 0.6, 0, 1)
def bell():          # 雪橇铃
    t = tt(0.16); return sum(np.sin(2 * np.pi * f * t + f) for f in (5200, 6350, 7480, 8900)) * np.exp(-t * 32) * 0.25


bright = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
calm = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
mel = [[79, 76, 79, 84, 83, 79], [81, 79, 74, 79, 78, 79], [76, 81, 79, 76, 72, 76], [77, 76, 74, 81, 79, 74],
       [84, 83, 84, 79, 76, 79], [83, 81, 79, 74, 79, 83], [84, 81, 76, 79, 81, 84], [81, 79, 77, 74, 71, 72]]
pos = [0, 0.5, 1, 2, 2.5, 3]
beat = 60 / 108; bar = beat * 4; Q0, Q1 = SHOT["oops"], SHOT["cabinet"]
t, k = 0.0, 0
while t < TOTAL - 0.5:
    q = Q0 - 0.2 <= t < Q1 - 0.5; root, ch = (calm if q else bright)[k % 4]
    if q:
        for m in ch: add(pad(mtof(m), bar * 1.15), t, 0.035)
        for j in range(4): add(box(mtof(ch[j % 3] + 12), 1.8), t + j * beat, 0.05, (-1) ** j * 0.3)
        add(pluck(mtof(root - 12), 1.6), t, 0.16)
    else:
        for j in (0, 2): add(pluck(mtof(root - 12 + (7 if j else 0)), 0.8), t + j * beat, 0.2)
        for j in range(8):
            if j % 2: [add(pluck(mtof(m), 0.35), t + j * beat / 2 + i * 0.008, 0.05, 0.2) for i, m in enumerate(ch)]
            add(bell(), t + j * beat / 2, 0.07 if j % 2 == 0 else 0.035, -0.35)
        if t > 1.5:
            for p, m in zip(pos, mel[k % 8]): add(box(mtof(m)), t + p * beat, 0.13, 0.15)
    t += bar; k += 1


def ding(t0, v=0.07):
    for j, m in enumerate([88, 95]): add(box(mtof(m), 1.6), t0 + j * 0.07, v)
def buzz(t0):
    x = tt(0.45); add(np.sign(np.sin(2 * np.pi * 150 * x)) * np.exp(-x * 7), t0, 0.07)
def pop(t0, f=520):
    x = tt(0.12); add(np.sin(2 * np.pi * (f + 2600 * x) * x) * np.exp(-x * 26), t0, 0.12)
def sniff(t0):
    for j in range(4):
        x = tt(0.07); z = rng.standard_normal(len(x)); z = np.convolve(z, np.ones(6) / 6, "same") - np.convolve(z, np.ones(30) / 30, "same"); add(z * np.sin(np.pi * x / 0.07), t0 + j * 0.14, 0.09)


for s in TL["shots"][1:]: ding(s[0])
buzz(SHOT["offer"] + 1.62)
for i in range(7): pop(SHOT["seven"] + 0.32 + i * 0.28, 420 + i * 60)
for a, o in (("box", 2.2), ("grape", 0.8), ("xylitol", 0.8), ("nuts", 2.2)): sniff(SHOT[a] + o)
u, ph = 0.0, 0      # 心跳 (和画面同一相位公式)
h0, h1 = SHOT["heart"], SHOT["bars"]; g = np.arange(0, h1 - h0, 0.001); f = 1.3 * g + 0.13 * g * g
for b in range(1, int(f[-1]) + 1):
    t0 = h0 + g[np.searchsorted(f, b)]; x = tt(0.2)
    for o, v in ((0, 0.4), (0.13, 0.24)): add(np.sin(2 * np.pi * (68 - 90 * x) * x) * np.exp(-x * 17), t0 + o, v)
t0 = SHOT["xylitol"] + BT["xylitol"][1] + 1.0; x = tt(0.9); add(np.sin(2 * np.pi * np.cumsum(900 - 700 * x) / SR) * np.exp(-x * 1.8), t0, 0.06)   # 血糖往下掉
t0 = SHOT["bone"] + 3.7; x = tt(0.18); add(rng.standard_normal(len(x)) * np.exp(-x * 45), t0, 0.3); add(rng.standard_normal(len(x)) * np.exp(-x * 70), t0 + 0.06, 0.2)   # 骨头裂开
for i in range(3): pop(SHOT["steps"] + 0.1 + i * 1.35, 500 + 90 * i)
buzz(SHOT["steps"] + BT["steps"][1] + 0.7); buzz(SHOT["dates"] + BT["dates"][1] + 0.5)
for i in range(2): add(sum(np.sin(2 * np.pi * f_ * tt(0.35)) for f_ in (440, 480)) * np.hanning(len(tt(0.35))), SHOT["oops"] + BT["oops"][1] + 0.1 + i * 0.5, 0.04)   # 拨号音
x = tt(0.14); add(np.sin(2 * np.pi * 95 * x) * np.exp(-x * 25), SHOT["cabinet"] + BT["cabinet"][1] + 1.35, 0.4)     # 柜门关上
for j, m in enumerate([72, 76, 79, 84, 88]): add(box(mtof(m), 2.0), SHOT["end"] + 2.9 + j * 0.08, 0.1)
d = int(0.21 * SR); wet = out.copy()
for i in range(1, 4): wet[d * i:, ::1 if i % 2 else -1] += out[:-d * i] * 0.16 / i   # 一点空间感
end = int(TOTAL * SR); wet = wet[:end]; fd = int(2.4 * SR); wet[-fd:] *= np.linspace(1, 0, fd)[:, None]
wet = np.tanh(wet / np.percentile(np.abs(wet), 99.8) * 0.8) * 0.85
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((wet * 32767).astype(np.int16).tobytes())
print("audio ok", TOTAL, "rms", np.sqrt((wet ** 2).mean()).round(3))
