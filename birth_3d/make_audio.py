#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 小调钢琴 + 弦乐; 回忆段换成八音盒; 产房里的喊声 / “妈——” / 婴儿哭 / 开门 / 拍照快门; 结尾转大调淡出."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
S, acc = {}, 0.0
for sc in TL["scenes"]:
    S[sc["n"]] = acc; acc += sc["d"]
TOTAL, SR = acc, 44100
T = lambda name, t: S[name] + t
rng = np.random.default_rng(3)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR


def piano(f, d=2.5, decay=2.2):
    t = tt(d); s = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, 0.35), (3, 0.12), (4, 0.05)])
    return s * np.minimum(1, t / 0.006) * np.exp(-t * decay)


def musicbox(f, d=2.0):   # 八音盒: 高音 + 不和谐泛音 + 快衰减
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


def voice(d, f0, f1, vib=6, bright=0.6, muffle=6):
    """人声似的长音 (锯齿波 + 颤音 + 元音共振), 隔着门就再闷一点"""
    t = tt(d); f = np.linspace(f0, f1, len(t)) * (1 + 0.025 * np.sin(2 * np.pi * vib * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum((bright ** (k - 1)) / k * np.sin(k * ph) for k in range(1, 12))
    s = lowpass(s, muffle)
    env = np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.35)
    return s * np.clip(env, 0, 1)


def baby_cry(d=0.7, f0=520):
    t = tt(d); f = f0 * (1 + 0.25 * np.sin(np.pi * t / d)) * (1 + 0.04 * np.sin(2 * np.pi * 9 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum((0.7 ** (k - 1)) / k * np.sin(k * ph) for k in range(1, 9))
    return lowpass(s, 3) * np.sin(np.pi * t / d) ** 0.6


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n); music = np.zeros(n)

    def add(buf, sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); buf[i0:e] += sig[: e - i0] * vol

    def duck(t0, t1, fade=0.3, floor=0.05):
        i0, i1, f = int(t0 * SR), int(t1 * SR), int(fade * SR)
        env = np.ones(n); env[i0:i1] = floor
        env[max(0, i0 - f):i0] = np.linspace(1, floor, i0 - max(0, i0 - f))
        env[i1:i1 + f] = np.linspace(floor, 1, len(env[i1:i1 + f]))
        return env

    beat = 60 / 66 / 2
    Am, F, C, G, Em, Dm, E = (57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62), (52, 55, 59), (50, 53, 57), (52, 56, 59)
    mel_sad = [76, 74, 72, 71, 72, 74, 76, 79, 77, 76, 74, 72, 71, 72, 74, None]
    mel_box = [84, 83, 79, 76, 77, 79, 76, None, 74, 76, 77, 79, 76, 74, 72, None]
    mel_warm = [72, 74, 76, 79, 76, 74, 72, None, 71, 72, 74, 76, 74, 72, 71, 72]

    def section(t0, t1, prog, vol=1.0, melody=None, strings=0.0, sparse=False, bars=8, box=False):
        t, step = t0, 0
        while t < t1 - 0.05:
            ch = prog[(step // bars) % len(prog)]
            pat = [ch[0] - 12, ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
            if not sparse or step % 2 == 0:
                if box: add(music, musicbox(mtof(pat[step % 8] + 24)), t, 0.035 * vol)
                else: add(music, piano(mtof(pat[step % 8])), t, 0.07 * vol)
            if step % bars == 0:
                add(music, piano(mtof(ch[0] - 24), 3.5), t, 0.10 * vol)
                if strings: [add(music, pad(mtof(m), beat * bars + 0.8), t, 0.03 * strings) for m in ch]
            if melody and step % 2 == 0:
                m = melody[(step // 2) % len(melody)]
                if m: add(music, (musicbox(mtof(m)) if box else piano(mtof(m), 3.0)), t, (0.06 if box else 0.09) * vol)
            t += beat; step += 1

    sad = [Am, F, C, G]
    section(S["hook"], S["hall"], [Am, F], 0.55, sparse=True, bars=2, strings=0.8)   # 冷开场: 只有长音
    section(S["hall"], S["past"], [Am, F, Dm, E], 0.75, sparse=True, bars=8, strings=0.4)
    section(S["past"], S["vow"], [Am, F, C, G], 0.9, melody=mel_box, strings=0.6, box=True, bars=8)
    section(S["vow"], S["mama"], [F, G, Em, Am], 1.0, melody=mel_box, strings=0.9, box=True, bars=8)
    section(T("mama", 1.6), S["born"], sad, 1.05, melody=mel_sad, strings=1.5)
    section(S["born"], T("born", 6.0), [C, G, Am, F], 0.9, sparse=True, strings=0.6, bars=4)
    section(T("born", 6.0), S["ward"], [Am, F, Dm, E], 0.85, sparse=True, strings=1.2, bars=8)
    section(S["ward"], T("ward", 14.6), [F, G, Em, Am], 1.0, melody=mel_sad, strings=1.4, bars=8)
    section(T("ward", 14.6), S["end"], [F, G, C, C], 1.05, melody=mel_warm, strings=1.6, bars=4)
    section(S["end"], TOTAL, [F, C], 0.9, strings=1.2, bars=8)
    music *= duck(T("wait", 0.1), T("wait", 1.2), 0.15, 0.25)     # 产房里一声喊
    music *= duck(T("mama", 0.2), T("mama", 1.6), 0.1, 0.03)      # “妈——”: 全场安静
    add(music, piano(mtof(45), 4.0), T("mama", 1.6), 0.2)
    out += music

    # ---- 音效
    clock = lambda t0, t1: [add(out, np.sin(2 * np.pi * 2200 * tt(0.02)) * np.exp(-tt(0.02) * 300), t0 + k, 0.03) for k in np.arange(0, t1 - t0, 1.0)]
    clock(S["hook"], S["past"]);
    add(out, voice(1.2, 330, 300, bright=0.7, muffle=16), T("hook", 0.35), 0.09)               # 冷开场: 门后一声闷喊
    for k in range(4):   # 心跳 (咚-咚)
        for d, a_ in [(0, 0.5), (0.22, 0.35)]: add(out, np.sin(2 * np.pi * 52 * tt(0.18)) * np.exp(-tt(0.18) * 22), T("hook", 1.5 + 0.85 * k + d), a_)
    clock(S["mama"], S["born"])
    add(out, voice(1.3, 330, 300, bright=0.75, muffle=14), T("wait", 0.15), 0.12)              # 门后的喊声 (闷)
    add(out, voice(2.2, 392, 360, vib=5, bright=0.7, muffle=10), T("mama", 0.25), 0.16)       # “妈——”
    add(out, noise(0.6, 25) * np.exp(-tt(0.6) * 5), T("born", 0.4), 0.25)                      # 推开门
    for j, f0 in enumerate([520, 560, 500, 540]): add(out, baby_cry(0.6 + 0.1 * (j % 2), f0), T("born", 1.0) + j * 0.85, 0.09)   # 婴儿哭
    for k in range(3):   # 快门
        t0 = T("born", 3.0 + 0.296 + 1.185 * k); add(out, noise(0.05, 2) * np.exp(-tt(0.05) * 90), t0, 0.12); add(out, noise(0.04, 2) * np.exp(-tt(0.04) * 90), t0 + 0.07, 0.1)
    for j in range(3): add(out, piano(mtof(84 + [0, 4, 7][j]), 2.0), T("end", 3.8) + j * 0.12, 0.08)
    add(out, noise(S["carry"] - S["past"], 400) * 2.0, S["past"], 0.02)   # 回忆里窗外的风

    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    k = int(0.2 * SR); out[:k] *= np.linspace(0, 1, k)
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
