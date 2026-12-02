#!/usr/bin/env python3
"""《假如全世界的猫都想坐你腿上》配乐 + 音效, 全部程序合成 (无旁白).
节奏设计: 开场轻快 → 每升一级 bpm 变快、喵声变密 → 高潮(地球)最满 → 切科普前 0.35 秒硬切静音
→ 科普/反转转温柔和弦 + 呼噜声 → 结尾淡出."""
import os, sys, wave
import numpy as np

DURS = [("title", 3.0), ("one", 3.6), ("ten", 3.4), ("hundred", 3.2), ("tenk", 3.4), ("million", 3.4),
        ("world", 3.8), ("why", 4.6), ("back", 5.0), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100
N = int(TOTAL * SR) + SR
out = np.zeros(N)
rng = np.random.default_rng(9)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def add(sig, t0, vol=1.0):
    i0 = int(t0 * SR); e = min(N, i0 + len(sig))
    if e > i0: out[i0:e] += sig[: e - i0] * vol


def note(f, d, kind="tri"):
    t = tt(d)
    if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
    elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
    else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))


def meow(pitch=1.0, d=0.42):
    """喵: 基频先升后降 + 几个谐波 + 'm' 起音 'ow' 收尾"""
    t = tt(d); u = t / d
    f0 = pitch * (480 + 380 * np.sin(np.pi * np.clip(u * 1.2, 0, 1)) ** 1.5)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    s = sum(a * np.sin(k * ph) for k, a in [(1, 1.0), (2, 0.55), (3, 0.35), (4, 0.18), (5, 0.08)])
    env = np.minimum(1, u / 0.12) * np.minimum(1, (1 - u) / 0.35) ** 1.3
    return s * env * (0.6 + 0.4 * np.sin(np.pi * u))


def purr(d):
    t = tt(d)
    n = np.convolve(rng.standard_normal(len(t)), np.ones(60) / 60, "same")
    am = (0.5 + 0.5 * np.sin(2 * np.pi * 26 * t)) ** 3 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.5 * t))
    return n * am * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4) * 6


def whoosh(d, smooth=20):
    k = tt(d)
    return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2


# ---------------- 主旋律 (到高潮为止越来越快)
calm = STARTS["why"]
cut = calm - 0.35            # 硬切静音
melody = [72, 76, 79, 76, 77, 81, 79, 76, 74, 77, 76, 72, 74, 79, 76, 72]
chords = [(48, 55, 64), (41, 48, 57), (43, 50, 59), (48, 55, 64)]
t, step = 0.0, 0
while t < cut:
    bpm = 112 + 70 * (t / cut) ** 1.4; beat = 60 / bpm / 2
    add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
    if t > STARTS["ten"]: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
    if step % 4 == 0:
        for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
    if step % 4 == 0:
        k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
    if step % 2 == 0 or t > STARTS["million"]:
        add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat * 0.5, 0.04)
    t += beat; step += 1
out[int(cut * SR):int(calm * SR)] = 0

# ---------------- 切场景 叮 (科普段是硬切, 不叮)
for name in ["one", "ten", "hundred", "tenk", "million", "world", "back"]:
    add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

# ---------------- 喵: 一级比一级多
add(meow(1.0), STARTS["title"] + 0.9, 0.22)
k = tt(0.5); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * np.exp(-k * 5), STARTS["one"] + 0.25, 0.25)   # 起跳 boing
add(meow(1.15), STARTS["one"] + 1.0, 0.2)
add(purr(STARTS["ten"] - STARTS["one"] - 1.6), STARTS["one"] + 1.6, 0.35)
for i in range(9): add(meow(0.9 + 0.35 * rng.random(), 0.32), STARTS["ten"] + 0.1 + i * 0.14, 0.13)
for name, n, v in [("hundred", 28, 0.07), ("tenk", 45, 0.05), ("million", 70, 0.045), ("world", 120, 0.035)]:
    d = dict(DURS)[name] - (0.4 if name == "world" else 0)
    for i in range(n): add(meow(0.75 + 0.6 * rng.random(), 0.25 + 0.2 * rng.random()), STARTS[name] + rng.random() * d, v)
add(whoosh(1.6, 40), STARTS["tenk"] + 0.2, 0.5)           # 升降大远景 嗖
for i in range(14):                                          # 猫塔: 一只只叠上去 啵啵啵
    k = tt(0.08); add(np.sin(2 * np.pi * (500 + i * 40) * k) * np.exp(-k * 50), STARTS["million"] + 0.3 + i * 0.2, 0.18)
add(whoosh(2.2, 60), STARTS["world"] + 0.1, 0.6)            # 地球环绕
k = tt(0.6); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 6), STARTS["world"] + 2.5, 0.6)   # 硬切大特写 咚
add(note(mtof(91), 0.4, "sq"), STARTS["world"] + 2.6, 0.08)

# ---------------- 科普 + 反转: 温柔和弦 + 呼噜
soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72), (64, 67, 72), (62, 65, 69, 74), (60, 64, 67, 72)]
for kk, ch in enumerate(soft):
    for jj, m in enumerate(ch):
        add(note(mtof(m), 3.0, "sin"), calm + 0.15 + kk * 1.9 + jj * 0.12, 0.09)
for kk, m in enumerate([79, 76, 77, 74, 76, 72, 74, 79, 84]):
    add(note(mtof(m), 1.2, "sin"), STARTS["back"] + 0.4 + kk * 0.55, 0.05)
add(purr(4.4), STARTS["back"] + 0.5, 0.3)
add(meow(1.25, 0.35), STARTS["back"] + 3.2, 0.12)

fade, end = int(1.0 * SR), int(TOTAL * SR)
out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
out = out / (np.abs(out).max() + 1e-9) * 0.85
path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "output", "_audio.wav")
with wave.open(path, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print("audio ok", TOTAL)
