#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 小调钢琴 + 弦乐; 一支原创摇篮曲做母题 (病房里她哼 / 五十八年前八音盒 + 哼);
心电监护的“嘀”越来越慢; 雪地里拐棍“笃笃”; 开门; 结尾转大调淡出."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
S, acc = {}, 0.0
for sc in TL["scenes"]:
    S[sc["n"]] = acc; acc += sc["d"]
TOTAL, SR = acc, 44100
T = lambda name, t: S[name] + t
rng = np.random.default_rng(5)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR


def piano(f, d=2.5, decay=2.2):
    t = tt(d); s = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, 0.35), (3, 0.12), (4, 0.05)])
    return s * np.minimum(1, t / 0.006) * np.exp(-t * decay)


def musicbox(f, d=2.0):
    t = tt(d); s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 4.2 * t) * np.exp(-t * 9) + 0.2 * np.sin(2 * np.pi * f * 2 * t)
    return s * np.minimum(1, t / 0.003) * np.exp(-t * 3.0)


def pad(f, d):
    t = tt(d); s = sum(np.sin(2 * np.pi * f * (1 + dt) * t + p) for dt, p in [(0, 0), (0.003, 1), (-0.003, 2)]) / 3
    s += 0.3 * np.sin(2 * np.pi * 2 * f * t)
    env = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
    return s * np.clip(env, 0, 1)


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, "same")


def noise(d, smooth=1):
    return lowpass(rng.standard_normal(int(d * SR)), smooth)


def hum(f, d):
    """闭着嘴哼的 “嗯——”: 柔和的谐波 + 轻微颤音 + 鼻音共振 (低通)"""
    t = tt(d); fr = f * (1 + 0.012 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / 0.3))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    s = sum((0.45 ** (k - 1)) * np.sin(k * ph) for k in range(1, 7))
    s = lowpass(s, 10)
    env = np.minimum(1, t / 0.12) * np.clip(np.minimum(1, (d - t) / 0.25), 0, 1)
    return s * env


def beep(f=1000, d=0.09):
    t = tt(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.02)


def knock(d=0.12, f=180):   # 拐棍点地: 木头 “笃”
    t = tt(d); return (np.sin(2 * np.pi * f * t) * 0.8 + noise(d, 3) * 0.4) * np.exp(-t * 45)


# 原创摇篮曲 (五声音阶, 每拍 0.55 秒): (音高, 拍数)
LULLABY = [(64, 1), (67, 1), (69, 2), (67, 1), (64, 1), (62, 2), (60, 1), (62, 1), (64, 1), (67, 1), (64, 3), (None, 1),
           (64, 1), (62, 1), (60, 2), (62, 1), (64, 1), (67, 2), (64, 1), (62, 1), (60, 4)]


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n); music = np.zeros(n)

    def add(buf, sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig));
        if i0 < n: buf[i0:e] += sig[: e - i0] * vol

    def lullaby(t0, t1, kind="hum", vol=1.0, beat=0.55, tr=-12):
        t, i = t0, 0
        while t < t1 - 0.2:
            m, b = LULLABY[i % len(LULLABY)]; d = b * beat
            if m:
                if kind == "hum": add(out, hum(mtof(m + tr), min(d * 1.05, t1 - t)), t, 0.09 * vol)
                else: add(music, musicbox(mtof(m + 12)), t, 0.06 * vol)
            t += d; i += 1

    beat = 60 / 64 / 2
    Am, F, C, G, Em, Dm, E = (57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62), (52, 55, 59), (50, 53, 57), (52, 56, 59)
    mel_sad = [76, 74, 72, 71, 72, 74, 76, 79, 77, 76, 74, 72, 71, 72, 74, None]

    def section(t0, t1, prog, vol=1.0, melody=None, strings=0.0, sparse=False, bars=8, box=False):
        t, step = t0, 0
        while t < t1 - 0.05:
            ch = prog[(step // bars) % len(prog)]
            pat = [ch[0] - 12, ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
            if not sparse or step % 2 == 0:
                if box: add(music, musicbox(mtof(pat[step % 8] + 24)), t, 0.03 * vol)
                else: add(music, piano(mtof(pat[step % 8])), t, 0.07 * vol)
            if step % bars == 0:
                add(music, piano(mtof(ch[0] - 24), 3.5), t, 0.10 * vol)
                if strings: [add(music, pad(mtof(m), beat * bars + 0.8), t, 0.03 * strings) for m in ch]
            if melody and step % 2 == 0:
                m = melody[(step // 2) % len(melody)]
                if m: add(music, piano(mtof(m), 3.0), t, 0.085 * vol)
            t += beat; step += 1

    section(S["hook"], S["home"], [C, G], 0.5, sparse=True, bars=4, strings=0.6)
    section(S["home"], S["doctor"], [F, C, G, C], 0.8, sparse=True, bars=4, strings=0.3)
    section(S["doctor"], S["walk"], [Am, F, Dm, E], 0.75, sparse=True, bars=8, strings=0.9)
    section(S["walk"], S["tough"], [Am, F, C, G], 0.9, melody=mel_sad, strings=0.7)
    section(S["tough"], S["enter"], [Dm, Am, F, E], 0.75, sparse=True, strings=0.8)
    section(S["enter"], T("enter", 3.3), [Am, F], 0.6, sparse=True, bars=4, strings=0.8)
    section(T("enter", 6.0), S["knit"], [F, G, Em, Am], 1.0, melody=mel_sad, strings=1.4)
    section(S["knit"], S["lull"], [C, Am, F, G], 0.9, strings=0.6, box=True, bars=8)
    section(S["lull"], S["box"], [C, Am, F, G], 0.55, sparse=True, strings=1.3, bars=8)
    section(S["born"], S["last"], [C, Am, F, G], 0.6, sparse=True, strings=0.8, box=True, bars=8)
    section(S["last"], S["end"], [F, G, Am, Am], 0.6, sparse=True, strings=1.6, bars=8)
    section(S["end"], TOTAL, [F, G, C, C], 0.95, strings=1.5, bars=4, melody=[72, 74, 76, 79, 76, 74, 72, None])
    add(music, piano(mtof(57), 4.0), T("box", 0.3), 0.14); add(music, piano(mtof(64), 4.0), T("box", 1.8), 0.08)
    out += music

    # ---- 摇篮曲母题
    lullaby(T("hook", 0.3), S["home"], "hum", 0.8)
    lullaby(T("lull", 1.0), S["box"] - 0.3, "hum", 1.0)
    lullaby(S["born"] + 0.1, S["last"], "box", 1.0); lullaby(S["born"] + 0.1, S["last"], "hum", 0.7, tr=0)
    lullaby(S["last"] + 0.2, S["end"] - 0.3, "hum", 0.7)

    # ---- 心电监护: 一下一下, 越到后面越慢越轻 (box 之后不再响)
    def ecg(t0, t1, hr0, hr1, v0=0.05, v1=0.05):
        t = t0
        while t < t1:
            k = (t - t0) / max(1e-6, t1 - t0); hr = hr0 + (hr1 - hr0) * k
            add(out, beep(), t, v0 + (v1 - v0) * k); t += 60 / hr
    ecg(S["hook"], S["home"], 54, 54, 0.03, 0.03)
    for name, hr in [("doctor", 60), ("tough", 66)]: ecg(S[name], S[name] + TL["scenes"][[s["n"] for s in TL["scenes"]].index(name)]["d"], hr, hr, 0.035, 0.035)
    ecg(S["enter"], T("enter", 4.0), 66, 66, 0.035, 0.035); ecg(T("enter", 4.0), S["knit"], 84, 80, 0.04, 0.04)
    ecg(S["lull"], S["sleep"], 80, 62, 0.04, 0.035); ecg(S["sleep"], S["box"] - 0.5, 58, 30, 0.035, 0.012)

    # ---- 环境音
    add(out, noise(S["doctor"] - S["home"], 60) * 0.6, S["home"], 0.03)                       # 灶上锅里咕嘟
    add(out, noise(S["tough"] - S["walk"], 400) * 2.5, S["walk"], 0.03)                        # 雪地里的风
    t = S["walk"] + 0.2
    while t < S["tough"] - 0.3:   # 拐棍 “笃” + 踩雪 “咯吱”
        add(out, knock(), t, 0.22); add(out, noise(0.16, 4) * np.exp(-tt(0.16) * 18), t + 0.19, 0.06); t += 2 * np.pi / 2.6 / 2
    add(out, noise(0.7, 20) * np.exp(-tt(0.7) * 4), T("enter", 0.3), 0.18)                     # 开门
    for k in range(3): add(out, knock(), T("enter", 1.6 + k * 0.85), 0.12)
    add(out, noise(S["lull"] - S["knit"], 600) * 1.5, S["knit"], 0.012)                        # 回忆: 老房子的底噪
    for j in range(3): add(out, piano(mtof(84 + [0, 4, 7][j]), 2.0), T("end", 3.4) + j * 0.12, 0.07)

    fade, end = int(1.5 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    k = int(0.2 * SR); out[:k] *= np.linspace(0, 1, k)
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
