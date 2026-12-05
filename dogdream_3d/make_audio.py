#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 俏皮弹拨 → 梦境加铃声越来越快 → 高潮汪汪 → 科普轻快 → 温柔和弦淡出.
音效: 切场景叮, 落地, 打呼, 呜呜, 哈气, 吧唧, 汪, 扑. 时间线读 timeline.json."""
import json, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
S, acc = {}, 0.0
for n, d in TL["scenes"]:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "bell": s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dec = decay if decay is not None else (3.5 if kind in ("tri", "sq") else 2.2)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * dec)

    def noise(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    def glide(f0, f1, d, vib=0.0):
        k = tt(d); f = f0 + (f1 - f0) * k / d + vib * np.sin(2 * np.pi * 7 * k)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * k / d)

    def woof(d=0.28, f=260):   # 合成狗叫: 下滑的方波 + 噪声
        k = tt(d); ff = f * (1.4 - 0.6 * k / d)
        s = np.sign(np.sin(2 * np.pi * np.cumsum(ff) / SR)) * 0.5 + 0.35 * rng.standard_normal(len(k))
        s = np.convolve(s, np.ones(6) / 6, "same")
        return s * np.minimum(1, k / 0.01) * np.exp(-k * 9)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = S["tip"]
    melody = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 72, 76, 74, 72, 79]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        if t < S["ball"]: bpm = 104 + 8 * t / S["ball"]
        elif t < S["why"]: bpm = 118 + 50 * (t - S["ball"]) / (S["why"] - S["ball"])
        else: bpm = 120
        beat = 60 / bpm / 2
        dreaming = S["ball"] <= t < S["why"] and not (S["bark"] + 2.1 <= t < S["why"])
        add(note(mtof(melody[step % 16]), beat * 1.6, "sin"), t, 0.09)
        if dreaming:
            add(note(mtof(melody[(step + 2) % 16] + 12), beat * 3, "bell", 3.0), t, 0.035)
        elif step % 2 == 0:
            add(note(mtof(melody[step % 16] + 12), beat * 0.8, "sq"), t, 0.02)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.28)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.035)
        t += beat; step += 1
    for name in [x for x, _ in TL["scenes"]][1:]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), S[name], 0.11); add(note(mtof(103), 0.5, "sin"), S[name] + 0.07, 0.09)
    for t0 in [S["ball"], S["cat"], S["feast"], S["you"]]:  # 进梦: 竖琴上行刷弦
        for j, m in enumerate([72, 76, 79, 84, 88, 91]): add(note(mtof(m), 1.2, "bell", 2.5), t0 + j * 0.05, 0.05)
    # 落地 + 秒睡
    add(glide(900, 300, 0.6), S["sleep"], 0.12)
    for j, dt in enumerate([0.62, 0.86]): k = tt(0.15); add(np.sin(2 * np.pi * 80 * k) * np.exp(-k * 25), S["sleep"] + dt, 0.4 / (j + 1))
    # 打呼: 缓慢的气声
    for t0 in np.arange(S["sleep"] + 1.5, S["ball"], 1.6):
        add(noise(0.9, 60) * 0.6, t0, 0.18)
    # 呜呜 (现实里的哼唧)
    for t0 in [S["paddle"] + 2.2, S["paddle"] + 2.7, S["cat"] + 2.65, S["cat"] + 3.2]:
        add(glide(760, 560, 0.4, 25), t0, 0.08)
    add(noise(0.5, 4), S["cat"] + 2.25, 0.35)                 # 猫哈气
    add(glide(300, 1200, 0.35), S["cat"] + 2.95, 0.12)        # 认怂 嗖
    for j in range(8):                                        # 吧唧吧唧
        k = tt(0.05); add(np.sin(2 * np.pi * 1800 * k) * np.exp(-k * 90), S["feast"] + 0.5 + j * 0.32, 0.18)
    for j in range(10):                                       # 骨头落地 咚
        k = tt(0.1); add(np.sin(2 * np.pi * (300 + 60 * (j % 3)) * k) * np.exp(-k * 35), S["feast"] + 0.3 + j * 0.37, 0.12)
    for j, dt in enumerate([0.95, 1.25, 1.35, 1.65]):          # 梦里 汪! 汪汪!
        add(woof(), S["bark"] + dt, 0.5)
    add(woof(0.25, 200) * 0.6, S["bark"] + 2.55, 0.35)        # 现实: 闭眼小声"呜汪"
    add(glide(400, 900, 0.3), S["bark"] + 2.85, 0.15)         # 主人吓一跳
    for j in range(5):                                        # 科普: 信号 嘀
        k = tt(0.08); add(np.sin(2 * np.pi * 1400 * k) * np.exp(-k * 40), S["why"] + 1.0 + j * 1.3, 0.1)
    for j in range(9):                                        # 梦游跑步 哒哒
        k = tt(0.06); add(np.sin(2 * np.pi * 160 * k) * np.exp(-k * 60), S["rbd"] + 1.15 + j * 0.2, 0.2)
    k = tt(0.25); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 18) + 0.3 * rng.standard_normal(len(k)) * np.exp(-k * 40), S["rbd"] + 2.9, 0.6)  # 撞墙 咚
    for j in range(3): add(note(mtof(100 + j * 3), 0.3, "bell", 6), S["rbd"] + 3.05 + j * 0.12, 0.05)  # 眼冒金星
    # 温柔段: 软和弦 + 铃声
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72), (64, 67, 72, 76), (62, 65, 69, 74), (60, 64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.085)
        add(note(mtof(ch[-1] + 12), 1.5, "bell", 2.0), calm + kk * 1.9 + 0.95, 0.03)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
