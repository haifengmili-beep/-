#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按分镜做声音设计:
钩子快鼓点 + 狂奔脚步 → 定格唱片刮擦 → 倒带反向扫频 → 明亮主旋律逐段加速 → 疯跑最满
→ 大手压下来音乐骤停只剩低音 → 改正后回暖 → 科普段温柔和弦 → 呼应段温暖 → 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.0), ("title", 2.8), ("curve", 4.0), ("sniff", 3.6), ("eyes", 3.8), ("bow", 4.4), ("calm", 4.4),
        ("human", 4.6), ("why", 4.4), ("payoff", 4.6), ("end", 3.6)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def kick(t0, v=0.3):
        k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t0, v)

    def hat(t0, v=0.04):
        add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t0, v)

    def sniff(t0):
        for j in range(4):
            k = tt(0.07); s = np.convolve(rng.standard_normal(len(k)), np.ones(6) / 6, "same") * np.sin(np.pi * k / 0.07)
            add(s, t0 + j * 0.11, 0.5)

    def woof(t0, f=330, v=0.16):
        k = tt(0.22); fr = f * (1 + 0.5 * np.exp(-k * 18)) * (1 - 0.3 * k); ph = 2 * np.pi * np.cumsum(fr) / SR
        add((np.sign(np.sin(ph)) * 0.5 + np.sin(ph)) * np.minimum(1, k / 0.01) * np.exp(-k * 9), t0, v)

    def ding(t0):
        add(note(mtof(96), 0.5, "sin"), t0, 0.12); add(note(mtof(103), 0.5, "sin"), t0 + 0.07, 0.10)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # ---- 钩子: 快鼓点 + 脚步 + 狂叫, 2.2s 定格: 唱片刮擦 + 静音
    t = 0.0
    while t < 2.2:
        kick(t, 0.35); hat(t + 0.125); t += 0.25
    for j in range(9):
        k = tt(0.05); add(np.sin(2 * np.pi * 700 * k) * np.exp(-k * 90), 0.05 + j * 0.14, 0.18)
    for j, f in enumerate([420, 380, 440, 400]): woof(1.3 + j * 0.2, f, 0.2)
    k = tt(0.35); add(np.sin(2 * np.pi * np.cumsum(1400 - 3200 * k) / SR) * np.exp(-k * 6) * (rng.standard_normal(len(k)) * 0.3 + 1), 2.2, 0.25)  # 刮擦
    kick(2.2, 0.5)
    # ---- 倒带: 反向扫频 (从低到高, 越来越快)
    k = tt(1.5); add(np.sin(2 * np.pi * np.cumsum(200 + 1600 * (k / 1.5) ** 2) / SR) * 0.6 * np.minimum(1, k / 0.2), S["title"], 0.2)
    add(np.convolve(rng.standard_normal(len(k)), np.ones(30) / 30, "same") * np.sin(np.pi * k / 1.5), S["title"], 0.6)
    ding(S["title"] + 1.5)
    # ---- 主旋律: 标题后进入, 越来越快; 大手段落骤停
    melody = [67, 72, 76, 72, 74, 77, 76, 72, 69, 72, 74, 76, 79, 76, 74, 72]
    chords = [(48, 55, 64), (53, 57, 65), (45, 52, 60), (43, 50, 59)]
    t, step, t0, t1 = S["title"] + 1.5, 0, S["title"] + 1.5, S["why"]
    hush0, hush1 = S["calm"] + 1.3, S["calm"] + 2.6
    while t < t1 - 0.2:
        bpm = 120 + 52 * ((t - t0) / (t1 - t0)); beat = 60 / bpm / 2
        if hush0 <= t < hush1:   # 紧张: 只剩低音长音
            if step % 4 == 0: add(note(mtof(36), beat * 4, "tri"), t, 0.14)
        else:
            soft = S["calm"] + 2.6 <= t < S["human"]
            add(note(mtof(melody[step % 16] - (12 if soft else 0)), beat * 1.8, "sin"), t, 0.10)
            if not soft: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
            if step % 4 == 0:
                for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
                kick(t)
            if step % 2 == 0: hat(t + beat)
            if S["bow"] + 2.0 <= t < S["calm"] and step % 2 == 1: kick(t, 0.2)   # 疯跑段加密鼓点
        t += beat; step += 1
    # 心跳 (大手)
    for j in range(3):
        kick(hush0 + 0.1 + j * 0.4, 0.4); kick(hush0 + 0.22 + j * 0.4, 0.25)
    for name in ["curve", "sniff", "eyes", "bow", "calm", "human", "why", "payoff", "end"]:
        ding(S[name])
    # ---- 音效
    for j in range(8):
        k = tt(0.05); add(np.sin(2 * np.pi * 900 * k) * np.exp(-k * 90), S["curve"] + 1.05 + j * 0.28, 0.12)
    add(note(mtof(84), 0.4, "sin"), S["curve"] + 0.5, 0.12); add(note(mtof(91), 0.4, "sin"), S["curve"] + 1.1, 0.12)
    woof(S["curve"] + 3.1, 480, 0.12)
    sniff(S["sniff"] + 0.5); sniff(S["sniff"] + 1.7)
    k = tt(0.5); add(np.sin(2 * np.pi * (500 - 200 * k) * k) * np.exp(-k * 4), S["eyes"] + 2.1, 0.15)
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), S["bow"] + 0.25, 0.3)
    woof(S["bow"] + 1.1); woof(S["bow"] + 2.1, 380); woof(S["bow"] + 2.6, 300); woof(S["bow"] + 3.4, 360)
    k = tt(1.0); add(np.sin(2 * np.pi * np.cumsum(420 - 220 * k) / SR) * np.sin(np.pi * k) ** 2, S["calm"] + 2.7, 0.18)  # 哈欠
    for j in range(3):
        k = tt(0.08); add(np.sin(2 * np.pi * (600 + 900 * k / 0.08) * k) * np.exp(-k * 40), S["calm"] + 3.7 + j * 0.38, 0.2)
    sniff(S["human"] + 2.3)
    woof(S["payoff"] + 2.3, 440, 0.12); woof(S["payoff"] + 2.5, 360, 0.12)
    # ---- 科普 + 呼应: 温柔和弦
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), S["why"] + kk * 1.9 + jj * 0.12, 0.09)
    for kk in range(int((TOTAL - S["payoff"]) / 0.3)):   # 呼应段轻快拨弦
        add(note(mtof([72, 76, 79, 84, 79, 76][kk % 6]), 0.4, "sin"), S["payoff"] + kk * 0.3, 0.05)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
