#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 小调钢琴分解和弦 + 弦乐; 接通/挂断音、拍桌、咳嗽、除夕烟花; 视频接通后全场静默, 结尾转大调."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
import json
TL = json.load(open(os.path.join(HERE, "timeline.json")))   # 剪辑节奏: 每场时长 + 时间压缩 (和画面共用)
DURS = [(sc["n"], sc["d"]) for sc in TL["scenes"]]
WARP = {sc["n"]: sc["warp"] for sc in TL["scenes"]}
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d


def T(name, old):
    """场景原始时间 old → 成片时间 (warp 的反函数)"""
    w = WARP[name]
    for (a0, b0), (a1, b1) in zip(w, w[1:]):
        if old <= b1 or (a1, b1) == tuple(w[-1]):
            return S[name] + a0 + (a1 - a0) * (old - b0) / (b1 - b0)


TOTAL, SR = acc, 44100
rng = np.random.default_rng(3)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR


def piano(f, d=2.5):
    t = tt(d); s = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, 0.35), (3, 0.12), (4, 0.05)])
    return s * np.minimum(1, t / 0.006) * np.exp(-t * 2.2)


def pad(f, d):
    t = tt(d); s = sum(np.sin(2 * np.pi * f * (1 + dt) * t + p) for dt, p in [(0, 0), (0.003, 1), (-0.003, 2)]) / 3
    s += 0.3 * np.sin(2 * np.pi * 2 * f * t)
    env = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
    return s * np.clip(env, 0, 1)


def noise(d, smooth):
    k = np.ones(smooth) / smooth
    return np.convolve(rng.standard_normal(int(d * SR)), k, "same")


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def mute(t0, t1, fade=0.4):   # 留白: 把这段音乐压下去
        i0, i1, f = int(t0 * SR), int(t1 * SR), int(fade * SR)
        env = np.ones(n); env[i0:i1] = 0.04
        env[max(0, i0 - f):i0] = np.linspace(1, 0.04, i0 - max(0, i0 - f))
        env[i1:i1 + f] = np.linspace(0.04, 1, len(env[i1:i1 + f]))
        return env

    beat = 60 / 66 / 2   # 66 bpm, 八分音符
    Am, F, C, G, Em, Dm = (57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62), (52, 55, 59), (50, 53, 57)
    sad = [Am, F, C, G]
    happy = [C, G, Am, F]
    warm = [F, G, Em, Am, F, G, C, C]
    mel_sad = [76, 74, 72, 71, 72, 74, 76, 79, 77, 76, 74, 72, 71, 72, 74, None]
    music = np.zeros(n)

    def addm(sig, t0, vol):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); music[i0:e] += sig[: e - i0] * vol

    def section(t0, t1, prog, vol=1.0, melody=None, strings=0.0, sparse=False, bars=8):
        t, step = t0, 0
        while t < t1 - 0.05:
            ch = prog[(step // bars) % len(prog)]
            pat = [ch[0] - 12, ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
            if not sparse or step % 2 == 0:
                addm(piano(mtof(pat[step % 8])), t, 0.07 * vol)
            if step % bars == 0:
                addm(piano(mtof(ch[0] - 24), 3.5), t, 0.10 * vol)
                if strings: [addm(pad(mtof(m), beat * bars + 0.8), t, 0.03 * strings) for m in ch]
            if melody and step % 2 == 0:
                m = melody[(step // 2) % len(melody)]
                if m: addm(piano(mtof(m), 3.0), t, 0.09 * vol)
            t += beat; step += 1

    section(S["week1"], T("week1", 4.6), [Dm, Am, Em, Am], 0.8, sparse=True, bars=4)
    section(T("week1", 4.6), S["eve"], sad, 1.0, melody=mel_sad, strings=0.5)
    section(S["eve"], T("video", 1.8), sad, 1.05, melody=mel_sad, strings=1.0)
    section(T("video", 5.0), S["home"], [F, G, Em, Am], 1.1, strings=1.6, sparse=True, bars=8)
    section(S["home"], S["end"], warm, 1.1, melody=[72, 74, 76, 79, 76, 74, 72, None, 71, 72, 74, 76, 74, 72, 71, 72], strings=1.5, bars=4)
    section(S["end"], TOTAL, [F, C], 0.9, strings=1.2, bars=8)
    for t0 in (T("week1", 10.3), T("week2", 9.1)):           # 挂电话后静一下
        music *= mute(t0, t0 + 0.7, 0.2)
    music *= mute(T("video", 1.8), T("video", 5.0), 0.1)     # 视频接通: 全场安静, 两个人都来不及藏
    addm(piano(mtof(45), 4.0), T("video", 5.0), 0.18)
    out += music

    # ---- 音效
    def beep(t0, f=440, d=0.25, v=0.12):
        k = tt(d); add(np.sin(2 * np.pi * f * k) * np.minimum(1, (d - k) / 0.03), t0, v)
    for t0 in (T("week1", 4.6), T("week2", 4.0), T("eve", 3.8)): beep(t0, 660, 0.12, 0.1)   # 接通
    for t0 in (T("week1", 10.3), T("week2", 9.1)):                         # 挂断: 嘟 嘟 嘟
        for j in range(3): beep(t0 + j * 0.3, 480, 0.18, 0.12)
    k = tt(0.15); add(np.sin(2 * np.pi * 90 * k) * np.exp(-k * 30) + noise(0.15, 20) * np.exp(-k * 40), T("week1", 0.4), 0.5)   # 拍桌子
    k = tt(0.5); add(noise(0.5, 3) * np.exp(-k * 6), T("week1", 1.1), 0.35)   # 文件甩出去
    for j in range(2):   # 咳嗽
        k = tt(0.18); add(noise(0.18, 8) * np.exp(-k * 18), T("week2", 1.2) + j * 0.35, 0.3)
    for j in range(26):  # 除夕: 远处的烟花鞭炮
        t0 = S["eve"] + rng.random() * (S["video"] + 1.5 - S["eve"]); k = tt(0.12)
        add(noise(0.12, 2) * np.exp(-k * 40), t0, 0.05 + 0.05 * rng.random())
    beep(T("video", 1.8), 1320, 0.35, 0.12); beep(T("video", 1.92), 1760, 0.35, 0.1)   # 视频接通 叮
    for j in range(3): add(piano(mtof(84 + [0, 4, 7][j]), 2.0), T("end", 3.6) + j * 0.12, 0.08)

    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    k = int(0.6 * SR); out[:k] *= np.linspace(0, 1, k)
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
