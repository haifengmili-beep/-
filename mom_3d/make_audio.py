#!/usr/bin/env python3
"""配音 + 程序合成配乐 + 音效 -> output/_audio.wav
配音: vo/*.wav (make_vo.py 生成, Kokoro TTS) 按 timeline.json 的时间放进去;
配乐: 小调钢琴分解和弦 + 柔和铺底, 人声处自动压低 (ducking); 镜头 11 起转大调温暖和弦, 最后淡出;
音效: 关门 “砰”、吼叫的重音、气球炸开、标签落下、天平一沉、锅里滋滋声、切镜头轻 “叮”."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
SR = 44100
S, acc = {}, 0.0
for sc in TL["scenes"]:
    S[sc["n"]] = acc; acc += sc["d"]
S["end"] = acc; TOTAL = acc + TL.get("end", 3.0)
N = int(TOTAL * SR) + SR
rng = np.random.default_rng(7)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR


def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]; buf[i:i + len(x)] += g * x


def lowpass(x, k): return np.convolve(x, np.ones(k) / k, "same")
def noise(d, k=1): return lowpass(rng.standard_normal(int(d * SR)), k)


def piano(f, d=3.0, decay=1.6):
    t = tt(d); s = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, 0.3), (3, 0.1), (4, 0.04)])
    return s * np.minimum(1, t / 0.005) * np.exp(-t * decay)


def pad(f, d):
    t = tt(d); s = sum(np.sin(2 * np.pi * f * (1 + dt) * t + p) for dt, p in [(0, 0), (0.004, 1), (-0.004, 2)]) / 3
    s += 0.25 * np.sin(2 * np.pi * 2 * f * t)
    env = np.clip(np.minimum(t / 1.0, (d - t) / 1.0), 0, 1)
    return lowpass(s, 4) * env


def thump(d=0.5, f=60, nz=0.6):
    t = tt(d); return (np.sin(2 * np.pi * f * t * (1 - 0.3 * t)) + nz * noise(d, 6)) * np.exp(-t * 9)


# ---------------------------------------------------------------- 配乐
mus = np.zeros(N)
MINOR = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]                    # Am F C G
MAJOR = [[48, 52, 55, 59], [55, 59, 62, 65], [57, 60, 64, 67], [53, 57, 60, 64]]    # Cmaj7 G7 Am7 Fmaj7
warm0 = S["s11"]
t, bar = 0.6, 0
while t < TOTAL - 1.5:
    warm = t >= warm0 - 0.3
    beat = 0.62 if warm else (0.56 if t < S["s6"] else 0.5 if t < S["s9"] else 0.47)   # 越往后越紧, 反转段放慢
    ch = (MAJOR if warm else MINOR)[bar % 4]
    add(mus, pad(mtof(ch[0] - 12), beat * 8 + 1.0), t, 0.13 if warm else 0.10)
    add(mus, piano(mtof(ch[0] - 12), 3.0, 1.2), t, 0.16)
    top = ch[3] if len(ch) > 3 else ch[1] + 12
    arp = [ch[0], ch[1], ch[2], top, ch[2] + 12, top, ch[2], ch[1]]
    for i, m in enumerate(arp):
        add(mus, piano(mtof(m), 2.2, 2.0), t + i * beat, 0.09 if i == 0 else 0.07)
    if warm and bar % 2 == 0:   # 温柔的高音旋律
        mel = [76, 74, 72, 74] if bar % 4 == 0 else [72, 71, 69, 67]
        for i, m in enumerate(mel): add(mus, piano(mtof(m), 2.5, 1.4), t + i * beat * 2, 0.06)
    t += beat * 8; bar += 1
mus[int(S["s10"] * SR):int(S["s11"] * SR)] *= 0.6   # 阴影段放轻

# ---------------------------------------------------------------- 配音 + ducking
vo = np.zeros(N)
for sc in TL["scenes"]:
    for c in sc["caps"]:
        p = os.path.join(HERE, c.get("wav") or "_none_")
        if not os.path.exists(p): continue
        w = wave.open(p); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
        if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) / SR, np.arange(len(x)) / sr, x)
        if os.environ.get("VO") == "1": add(vo, x, S[sc["n"]] + c["t0"], 1.0)   # 默认不放配音 (用户要求只要音乐), VO=1 可恢复
env = lowpass(np.abs(vo), 4410) > 0.004
mus *= lowpass(np.where(env, 0.4, 1.0), int(0.25 * SR))

# ---------------------------------------------------------------- 音效
fx = np.zeros(N)
def chime(t0, g=0.07):
    for f, dl in [(1568, 0), (2093, 0.05)]: add(fx, piano(f, 1.5, 3.5), max(0, t0) + dl, g)
for sc in TL["scenes"][1:]: chime(S[sc["n"]] - 0.02)
chime(S["end"], 0.09)
add(fx, thump(0.6, 55, 0.9), S["s3"] + 0.2, 0.55)                  # 关门 “砰”
add(fx, thump(0.4, 80, 0.3), S["s2"] + 7.85, 0.35)                 # “别管我!” 的重音
t = tt(0.35); add(fx, noise(0.35, 2) * np.exp(-t * 18) + 0.6 * np.sin(2 * np.pi * 90 * t) * np.exp(-t * 14), S["s6"] + 13.1, 0.6)   # 气球炸开
for i in range(6): add(fx, thump(0.25, 140 + 15 * i, 0.4), S["s9"] + 2.3 + i * 0.5, 0.22)   # 标签落进秤盘
add(fx, thump(0.25, 220, 0.3), S["s9"] + 4.4, 0.2)
add(fx, thump(0.7, 45, 0.5), S["s9"] + 8.8, 0.35)                   # 天平一沉
add(fx, thump(0.3, 120, 0.2), S["s11"] + 5.35, 0.12)                # 放下水杯
d = 9.3; t = tt(d); z = noise(d, 1)
siz = (z - lowpass(z, 8)) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.1 * t)) ** 3) * np.clip(np.minimum(t / 0.5, (d - t) / 1.0), 0, 1)
add(fx, siz, S["s13"], 0.05)                                        # 锅里滋滋

mix = vo + mus + fx
fade = np.ones(N); a = int((TOTAL - 2.5) * SR); fade[a:] = np.clip(1 - np.arange(N - a) / (2.5 * SR), 0, 1)
fade[:int(0.3 * SR)] = np.linspace(0, 1, int(0.3 * SR))
mix = (mix * fade)[: int(TOTAL * SR)]
mix = np.tanh(mix * 0.8 / max(1e-6, np.percentile(np.abs(mix), 99.97))) * 0.97   # 轻柔限幅
os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.stack([mix, mix], 1) * 32767).astype(np.int16).tobytes())
print("audio", round(TOTAL, 2), "s")
