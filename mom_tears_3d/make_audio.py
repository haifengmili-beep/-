#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 小调钢琴分解和弦 + 弦乐铺底; 水龙头/雨声/门声/鞭炮;
关键处留白 (\"是跟她的妈妈学的\" 前、关水龙头后各静一拍), 结尾转大调温柔收尾."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("open", 7.0), ("title", 4.0), ("day", 6.0), ("work", 8.0), ("door", 9.0), ("call", 12.0), ("bath", 9.0),
        ("granalone", 8.5), ("gift", 7.0), ("home", 9.0), ("kitchen", 9.5), ("off", 12.0), ("end", 7.0)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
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

    section(S["open"] + 0.6, S["day"], [Am, F], 0.8, sparse=True)
    section(S["day"], S["work"], happy, 1.1, melody=[72, 76, 79, 76, 74, 72, 74, 76], bars=4)
    section(S["work"], S["door"], [Dm, Am, Em, Am], 0.9, sparse=True, bars=4)
    section(S["door"], S["home"], sad, 1.0, melody=mel_sad, strings=0.6)
    section(S["home"], S["kitchen"], sad, 1.1, melody=mel_sad, strings=1.0)
    section(S["kitchen"], S["off"] + 3.0, [Am, F, Dm, Em], 0.9, strings=1.2, sparse=True)
    section(S["off"] + 3.9, S["end"], warm, 1.2, melody=[72, 74, 76, 79, 76, 74, 72, None, 71, 72, 74, 76, 74, 72, 71, 72], strings=1.6, bars=4)
    section(S["end"], TOTAL, [F, C], 0.9, strings=1.2, bars=8)
    music *= mute(S["call"] + 6.5, S["call"] + 7.2, 0.2)               # 挂电话: 嘟——
    music *= mute(S["kitchen"] + 6.1, S["kitchen"] + 6.7)          # "是跟她的妈妈学的" 前一拍留白
    music *= mute(S["off"] + 3.0, S["off"] + 3.9, 0.15)            # 水龙头关上: 一片安静
    addm(piano(mtof(45), 4.0), S["kitchen"] + 6.7, 0.18)            # 一个低音落下
    out += music

    # ---- 音效
    def faucet(t0, t1, vol):
        d = t1 - t0; s = noise(d, 6) - noise(d, 40); env = np.clip(np.minimum(tt(d) / 0.3, (d - tt(d)) / 0.08), 0, 1)
        add(s * env * (0.85 + 0.15 * np.sin(2 * np.pi * 0.7 * tt(d))), t0, vol)
    for t0 in (S["open"] + 0.1, S["call"]):   # 接通: 嘟
        k = tt(0.25); add(np.sin(2 * np.pi * 440 * k) * np.minimum(1, (0.25 - k) / 0.03), t0, 0.12)
    for j in range(3):   # 挂断: 嘟 嘟 嘟
        k = tt(0.18); add(np.sin(2 * np.pi * 480 * k) * np.minimum(1, (0.18 - k) / 0.03), S["call"] + 6.5 + j * 0.3, 0.12)
    k = tt(0.5); add(noise(0.5, 3) * np.exp(-k * 6), S["work"] + 1.1, 0.35)   # 文件甩出去 哗
    k = tt(0.15); add(np.sin(2 * np.pi * 90 * k) * np.exp(-k * 30) + noise(0.15, 20) * np.exp(-k * 40), S["work"] + 0.4, 0.5)   # 拍桌子
    faucet(S["bath"], S["bath"] + 3.75, 0.2)
    faucet(S["kitchen"], S["off"] + 2.95, 0.2)               # 外婆的水声, 直到被关掉
    d = DURS[3][1]; add(noise(d, 14) * 0.6 * np.clip(np.minimum(tt(d) / 0.5, (d - tt(d)) / 0.4), 0, 1), S["door"], 0.22)   # 雨
    k = tt(0.12); click = np.sin(2 * np.pi * 900 * k) * np.exp(-k * 50)
    add(click, S["door"] + 5.3, 0.25); add(click, S["bath"] + 3.7, 0.2)     # 门把手
    add(click, S["off"] + 2.85, 0.35)                                          # 拧上水龙头
    for j in range(10):   # 远处的鞭炮
        t0 = S["home"] + 0.3 + rng.random() * 3.5; k = tt(0.08)
        add(rng.standard_normal(len(k)) * np.exp(-k * 60), t0, 0.06)
    for j in range(3):    # 结尾: 叮
        add(piano(mtof(84 + [0, 4, 7][j]), 2.0), S["end"] + 3.6 + j * 0.12, 0.08)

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
