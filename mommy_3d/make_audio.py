#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 泡泡 啵, 奔跑鼓点, 开门 咔哒 + 脚步, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("leave", 3.4), ("photos", 3.4), ("cook", 3.4), ("msg", 3.6), ("rush", 3.8),
        ("why", 4.8), ("home", 5.0), ("end", 3.8)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def blip(t0, f=900, vol=0.12):   # 泡泡 啵: 快速上滑
        k = tt(0.09); add(np.sin(2 * np.pi * (f + 2500 * k) * k) * np.exp(-k * 40), t0, vol)

    def whoosh(t0, d=1.0, vol=0.4):
        k = tt(d); add(np.convolve(rng.standard_normal(len(k)), np.ones(20) / 20, "same") * np.sin(np.pi * k / d) ** 2, t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 112 + 64 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        rush = t >= STARTS["rush"]
        if step % 4 == 0 or (rush and step % 2 == 0):   # 底鼓, 下班狂奔时加倍
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["leave", "photos", "cook", "msg", "rush", "why", "home"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    blip(STARTS["leave"] + 1.2, 700, 0.2)
    for j in range(9): blip(STARTS["photos"] + j / 9 * 3.4 * 0.8, 800 + 60 * j)          # 每想一次 啵
    for j in range(10):  # 上菜 叮当
        add(note(mtof(91 + (j % 3) * 2), 0.3, "sin"), STARTS["cook"] + j * 0.26, 0.08)
    for j in range(12):  # 消息 叮咚
        t0 = STARTS["msg"] + 0.2 + j * 0.3; add(note(mtof(88), 0.25, "sin"), t0, 0.08); add(note(mtof(84), 0.3, "sin"), t0 + 0.08, 0.07)
    r2 = np.random.default_rng(3)
    for j in range(40): blip(STARTS["msg"] + r2.random() * 3.2, 900 + 600 * r2.random(), 0.05)
    k = tt(2.2); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * 0.5 * np.minimum(1, k / 0.3) * np.exp(-((k - 2.0) * 6) ** 2 * 0.1), STARTS["rush"] + 0.6, 0.12)  # 上冲音
    whoosh(STARTS["rush"] + 0.3, 1.2, 0.5)
    for j in range(50): blip(STARTS["rush"] + r2.random() * 3.4, 800 + 900 * r2.random(), 0.06)
    # 回家: 猫耳一竖 (叮), 咔哒开门, 脚步
    add(note(mtof(100), 0.4, "sin"), STARTS["home"] + 1.25, 0.12)
    k = tt(0.08); add(np.sin(2 * np.pi * 1200 * k) * np.exp(-k * 60), STARTS["home"] + 1.5, 0.45)
    add(np.sin(2 * np.pi * 800 * k) * np.exp(-k * 60), STARTS["home"] + 1.58, 0.35)
    for j in range(4):
        k = tt(0.07); add(rng.standard_normal(len(k)) * np.exp(-k * 60), STARTS["home"] + 1.9 + j * 0.3, 0.12)
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["home"] + 2.4, 0.3)   # 猫蹦过去 boing
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72), (65, 69, 72, 77)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.75 + jj * 0.12, 0.09)
    for j, m in enumerate([76, 79, 84, 79, 81, 84, 88]):   # 结尾小铃铛
        add(note(mtof(m), 1.0, "sin"), STARTS["end"] + 0.2 + j * 0.3, 0.06)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
