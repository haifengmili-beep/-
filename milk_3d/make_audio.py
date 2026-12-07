#!/usr/bin/env python3
"""程序合成配乐 + 拟音 (无旁白). 声音设计见 分镜脚本.md:
欢快拨弦 → 越喝越快 → 骤停 + 唱片刮擦 → 紧张小调 → 科普好奇拨音 → 实验鼓点悬念 → 结局温柔和弦 → 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("pour", 2.4), ("turn", 2.2), ("paw", 1.8), ("star", 2.0), ("gulp", 2.2), ("growl", 1.8), ("dash", 2.4),
        ("litter", 3.8), ("dive", 3.0), ("lost", 4.0), ("grow", 4.0), ("ferment", 3.8), ("flop", 2.2), ("three", 2.8),
        ("sniff1", 1.6), ("sniff2", 1.6), ("goat", 3.0), ("rule", 6.0), ("burp", 2.8), ("lap", 4.4), ("ask", 3.6), ("end", 3.6)]
CHAPTER = {"pour": 1, "turn": 1, "paw": 1, "star": 1, "gulp": 2, "growl": 2, "dash": 2, "litter": 2, "dive": 3, "lost": 3,
           "grow": 3, "ferment": 3, "flop": 3, "three": 4, "sniff1": 4, "sniff2": 4, "goat": 4, "rule": 4, "burp": 5,
           "lap": 5, "ask": 5, "end": 0}
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100
rng = np.random.default_rng(9)


def tt(d): return np.arange(int(d * SR)) / SR
def mtof(m): return 440 * 2 ** ((m - 69) / 12)


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig))
        if e > i0: out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "pluck": s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dec = decay if decay is not None else {"pluck": 9.0, "sin": 2.2}.get(kind, 3.5)
        return s * np.minimum(1, t / 0.008) * np.exp(-t * dec)

    def smoothnoise(d, k=20):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(k) / k, "same")

    def kick(t0, v=0.3):
        k = tt(0.14); add(np.sin(2 * np.pi * (100 * np.exp(-k * 22)) * k * 6) * np.exp(-k * 28), t0, v)

    def hat(t0, v=0.04):
        add(rng.standard_normal(int(0.035 * SR)) * np.exp(-tt(0.035) * 90), t0, v)

    def ding(t0, v=0.11):
        add(note(mtof(96), 0.5, "sin"), t0, v); add(note(mtof(103), 0.5, "sin"), t0 + 0.07, v * 0.85)

    def sparkle(t0, v=0.08):
        for j, m in enumerate([96, 100, 103, 108, 112]): add(note(mtof(m), 0.4, "sin", 6), t0 + j * 0.05, v)

    def whoosh(t0, d=0.7, v=0.5):
        k = tt(d); add(smoothnoise(d, 14) * np.sin(np.pi * k / d) ** 2, t0, v)

    def bloop(t0, f0=520, f1=180, d=0.16, v=0.25):   # 咕嘟 / 啵
        k = tt(d); f = f0 + (f1 - f0) * k / d
        add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * 14), t0, v)

    def rumble(t0, d=0.9, v=0.5):   # 肚子咕噜: 低频颤音
        k = tt(d); f = 70 + 25 * np.sin(2 * np.pi * 7 * k)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * k)) * np.sin(np.pi * k / d)
        add(s + 0.3 * smoothnoise(d, 60) * np.sin(np.pi * k / d), t0, v)

    # ---------------- 第一幕: 欢快拨弦 (越喝越快)
    mel = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 77, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step, end1 = 0.25, 0, S["growl"]
    while t < end1 - 0.05:
        bpm = 112 + 40 * (t / end1) ** 2; beat = 60 / bpm / 2
        add(note(mtof(mel[step % 16]), beat * 2, "pluck"), t, 0.16)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.06)
            kick(t, 0.25)
        if step % 2 == 1: hat(t)
        t += beat; step += 1
    # 倒奶 咕嘟咕嘟
    for j in range(7): bloop(0.3 + j * 0.15, 420 + 60 * (j % 3), 260, 0.12, 0.14)
    add(smoothnoise(1.1, 40) * np.sin(np.pi * tt(1.1) / 1.1), 0.25, 0.35)
    # 吧唧 (舔)
    for tp in [S["paw"] + 1.15, S["paw"] + 1.4, S["paw"] + 1.6]:
        add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 70), tp, 0.25); bloop(tp + 0.01, 900, 500, 0.06, 0.12)
    sparkle(S["star"] + 0.25, 0.1)
    for j in range(5): bloop(S["gulp"] + 0.2 + j * 0.38, 380, 150, 0.18, 0.3)   # 咕嘟

    # ---------------- 翻车: 骤停 + 唱片刮擦 + 咕噜
    k = tt(0.35); add(smoothnoise(0.35, 6) * np.sin(2 * np.pi * (30 - 60 * k) * k) * np.exp(-k * 5), S["growl"], 0.8)
    rumble(S["growl"] + 0.4, 0.9, 0.55); rumble(S["growl"] + 1.25, 0.6, 0.45)
    whoosh(S["dash"] + 0.05, 0.8, 0.6)
    minor = [69, 72, 76, 72, 74, 77, 76, 72]
    t, step = S["dash"], 0
    while t < S["dive"] - 0.1:
        beat = 60 / 168 / 2
        add(note(mtof(minor[step % 8]), beat * 1.6, "sq", 6), t, 0.05)
        add(note(mtof(45 if (step // 8) % 2 == 0 else 41), beat * 1.2, "tri", 8), t, 0.12)
        if step % 2 == 0: kick(t, 0.28)
        hat(t + beat / 2, 0.05)
        t += beat; step += 1
    rumble(S["litter"] + 0.3, 1.0, 0.45); rumble(S["litter"] + 2.0, 0.8, 0.4)

    # ---------------- 真相: 冲进杯底 → 肠道; 好奇拨音
    k = tt(1.3); add(np.sin(2 * np.pi * np.cumsum(300 + 900 * k / 1.3) / SR) * 0.4 * k / 1.3, S["dive"], 0.25)
    whoosh(S["dive"] + 0.6, 0.9, 0.5)
    for j in range(6): bloop(S["dive"] + 1.5 + j * 0.13, 700 - j * 40, 300, 0.1, 0.12)
    cur = [64, 67, 71, 74, 72, 71, 67, 66]
    t, step = S["dive"] + 1.6, 0
    while t < S["flop"] - 0.1:
        beat = 60 / 104 / 2
        add(note(mtof(cur[step % 8] + (0 if t < S["grow"] else -2 if t < S["ferment"] else 0)), beat * 2, "pluck"), t, 0.11)
        if step % 4 == 0: add(note(mtof(40 if (step // 8) % 2 == 0 else 38), beat * 4, "sin"), t, 0.12)
        if step % 2 == 1: hat(t, 0.025)
        t += beat; step += 1
    add(note(mtof(76), 0.3, "sin", 8), S["grow"] + 0.75, 0.15); add(note(mtof(88), 0.25, "sin", 10), S["grow"] + 0.8, 0.1)  # 咔嚓
    r2 = np.random.default_rng(5)
    for j in range(26): bloop(S["ferment"] + 0.8 + r2.random() * 2.9, 500 + r2.random() * 500, 200, 0.09, 0.11)  # 气泡
    rumble(S["ferment"] + 1.5, 1.6, 0.3)
    # 蔫了: 下行滑音 (wah wah)
    for j, m in enumerate([62, 61, 60]):
        add(note(mtof(m), 0.45, "tri", 2.5), S["flop"] + 0.2 + j * 0.42, 0.14)
    k = tt(0.9); add(np.sin(2 * np.pi * np.cumsum(mtof(59) * (1 - 0.06 * k) + 4 * np.sin(2 * np.pi * 6 * k)) / SR) * np.exp(-k * 2), S["flop"] + 1.3, 0.14)

    # ---------------- 实验: 鼓点悬念
    t = S["three"]
    while t < S["goat"]:
        hat(t, 0.05 + 0.03 * ((t - S["three"]) / (S["goat"] - S["three"])))
        if int((t - S["three"]) / 0.12) % 4 == 0: kick(t, 0.2)
        t += 0.12
    for j in range(3): add(note(mtof(84 + j * 3), 0.3, "sin", 6), S["three"] + 0.2 + j * 0.35, 0.09)  # 灯一盏盏亮
    k = tt(0.45); add(np.sign(np.sin(2 * np.pi * 110 * k)) * np.exp(-k * 3) * 0.6, S["sniff1"] + 0.55, 0.12)   # 错误 嗡
    ding(S["sniff2"] + 0.7, 0.12)
    sparkle(S["goat"] + 0.8, 0.12); sparkle(S["goat"] + 1.3, 0.08)

    # ---------------- 结局: 温柔和弦 (从 goat 后半开始)
    soft = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67)]
    t, kk = S["goat"] + 1.6, 0
    while t < TOTAL - 0.5:
        for jj, m in enumerate(soft[kk % 4]): add(note(mtof(m), 3.2, "sin"), t + jj * 0.1, 0.075)
        add(note(mtof(soft[kk % 4][0] - 12), 3.2, "sin"), t, 0.08)
        for jj, m in enumerate([72, 76, 79, 76]): add(note(mtof(m + (kk % 4 == 1) * -3), 0.6, "pluck"), t + 0.2 + jj * 0.45, 0.05)
        t += 1.9; kk += 1
    # 奶嗝 + 啵
    k = tt(0.32); f = 150 - 60 * k / 0.32
    add(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f * 3) / SR)) * np.sin(np.pi * k / 0.32), S["burp"] + 0.8, 0.12)
    bloop(S["burp"] + 1.85, 1200, 400, 0.08, 0.3)
    # 呼噜
    k = tt(8.0); purr = smoothnoise(8.0, 120) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * k)) * np.minimum(1, k / 0.8) * np.minimum(1, (8.0 - k) / 1.0)
    add(purr, S["lap"] + 2.8, 0.6)

    # ---------------- 转场: 换章节 叮, 同章节 轻 tick
    prev = None
    for name, _ in DURS:
        if prev is not None and name not in ("growl",):
            if CHAPTER[name] != CHAPTER[prev]: ding(S[name])
            else: add(note(mtof(91), 0.12, "sin", 30), S[name], 0.06)
        prev = name

    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.88
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
