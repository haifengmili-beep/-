#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 钢琴 + 弦乐 + 类二胡的拉弦旋律; 一支原创五声音阶的小调做母题 (开头八音盒, 背他时二胡, 桥上奶奶哼);
每次变年轻一阵“叮铃”的光; 自行车铃; 庙会锣鼓; 河水; 夜里蛐蛐; 结尾转大调淡出."""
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


def erhu(f, d, vib=0.012):
    """拉弦乐器: 锯齿波 + 慢起的颤音 + 低通, 起音柔"""
    t = tt(d); fr = f * (1 + vib * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.4))
    ph = np.cumsum(fr) / SR
    s = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 9))
    s = lowpass(s, 6)
    env = np.minimum(1, t / 0.18) * np.clip(np.minimum(1, (d - t) / 0.3), 0, 1)
    return s * env


def chime(d=1.6):   # 变年轻: 一串往上走的亮晶晶
    out = np.zeros(int(d * SR))
    for j, m in enumerate([84, 88, 91, 96, 100, 103]):
        sig = musicbox(mtof(m), d - j * 0.07); i0 = int(j * 0.07 * SR); out[i0:i0 + len(sig)] += sig[: len(out) - i0] * (0.9 - j * 0.08)
    return out


def bell(d=0.9):   # 自行车铃 “叮铃铃”
    out = np.zeros(int(d * SR))
    for k in range(3):
        t = tt(0.5); s = (np.sin(2 * np.pi * 2900 * t) + 0.6 * np.sin(2 * np.pi * 4100 * t)) * np.exp(-t * 9)
        i0 = int(k * 0.11 * SR); out[i0:i0 + len(s)] += s[: len(out) - i0]
    return out


def gong(d=3.0, f=110):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) + 0.3 * np.sin(2 * np.pi * f * 5.4 * t)) * np.exp(-t * 1.4) * np.minimum(1, t / 0.01)


def drum(d=0.3, f=95):
    t = tt(d); return np.sin(2 * np.pi * f * (1 + 0.6 * np.exp(-t * 30)) * t) * np.exp(-t * 14)


def cricket(d):
    t = tt(d); car = np.sin(2 * np.pi * 4300 * t); am = (np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 1.3 * t) > -0.2)
    return car * lowpass(am.astype(float), 40)


# 原创母题 (五声音阶): (音高, 拍数)
THEME = [(69, 1), (72, 1), (74, 2), (76, 1), (74, 1), (72, 2), (69, 1), (67, 1), (69, 3), (None, 1),
         (72, 1), (74, 1), (76, 2), (79, 1), (76, 1), (74, 2), (72, 1), (74, 1), (69, 4)]


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n); music = np.zeros(n)

    def add(buf, sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig))
        if 0 <= i0 < n: buf[i0:e] += sig[: e - i0] * vol

    def theme(t0, t1, kind="erhu", vol=1.0, beat=0.5, tr=0):
        t, i = t0, 0
        while t < t1 - 0.2:
            m, b = THEME[i % len(THEME)]; d = b * beat
            if m:
                if kind == "erhu": add(music, erhu(mtof(m + tr - 12), min(d * 1.1, t1 - t)), t, 0.05 * vol)
                elif kind == "hum": add(music, hum(mtof(m + tr - 12), min(d * 1.05, t1 - t)), t, 0.08 * vol)
                elif kind == "box": add(music, musicbox(mtof(m + tr + 12)), t, 0.06 * vol)
                else: add(music, piano(mtof(m + tr), 3.0), t, 0.08 * vol)
            t += d; i += 1

    beat = 60 / 66 / 2
    Am, F, C, G, Em, Dm, E = (57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62), (52, 55, 59), (50, 53, 57), (52, 56, 59)

    def section(t0, t1, prog, vol=1.0, strings=0.0, sparse=False, bars=8, box=False):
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
            t += beat; step += 1

    E_ = lambda name: S[name] + [s["d"] for s in TL["scenes"] if s["n"] == name][0]
    section(S["hook"], S["procession"], [Am, F], 0.5, strings=1.0, sparse=True, bars=4)
    theme(S["hook"] + 0.3, S["procession"], "box", 0.9)
    section(S["procession"], S["tree"], [Am, Dm, Am, E], 0.6, strings=1.2, sparse=True)
    section(S["tree"], S["bike"], [F, C, G, Am], 0.75, strings=0.8, sparse=True)
    section(S["bike"], S["fair"], [C, Am, F, G], 0.85, strings=0.6)
    theme(S["bike"] + 0.5, S["pigtail"], "piano", 0.7)
    theme(S["pigtail"] + 3.2, S["fair"], "erhu", 0.8)
    section(S["fair"], S["touch"], [C, G, Am, F], 1.0, strings=0.5, bars=4)
    section(S["touch"], S["carry"], [Am, F, Dm, E], 0.7, strings=1.2, sparse=True)
    section(S["carry"], S["lantern"], [F, G, Em, Am], 0.9, strings=1.4)
    theme(S["carry"] + 3.8, S["lantern"], "erhu", 1.1)
    section(S["lantern"], S["apart"], [C, Am, F, G], 0.6, strings=1.0, sparse=True, box=True)
    theme(S["handover"] + 3.6, S["apart"], "hum", 1.0)
    section(S["apart"], S["end"], [F, G, Am, Am], 0.75, strings=1.7, sparse=True)
    theme(S["apart"] + 0.3, S["end"], "erhu", 1.0)
    section(S["end"], TOTAL, [F, G, C, C], 0.95, strings=1.5, bars=4)
    theme(S["end"] + 0.2, TOTAL, "box", 0.8)
    out += music

    # ---- 环境音 + 效果
    for k in range(2): add(out, gong(3.5, 98), S["procession"] + 0.4 + k * 3.2, 0.05)                       # 送葬: 远处两声低锣
    add(out, noise(E_("pigtail") - S["procession"], 500) * 1.6, S["procession"], 0.022)                    # 河边的风
    add(out, noise(E_("boy") - S["procession"], 30) * 0.5, S["procession"], 0.012)                         # 河水
    add(out, bell(), T("bike", 5.4), 0.08)
    for name, t0 in [("bike", 3.0), ("fair", 1.6), ("touch", 4.2), ("pigtail", 4.8)]: add(out, chime(), T(name, t0), 0.07 if name != "pigtail" else 0.045)
    t = S["fair"] + 0.2                                                                                    # 庙会: 锣鼓 + 人声嘈杂
    while t < S["touch"] - 0.3:
        add(out, drum(), t, 0.10); add(out, drum(0.2, 130), t + beat, 0.05); t += 2 * beat
    add(out, gong(2.0, 220), S["fair"] + 0.2, 0.035); add(out, gong(2.0, 220), S["timid"] + 0.2, 0.03)
    add(out, noise(S["touch"] - S["fair"], 120) * 0.9, S["fair"], 0.02)
    add(out, noise(TOTAL - S["lantern"], 30) * 0.4, S["lantern"], 0.010)                                  # 夜里的河
    for k in range(6): add(out, cricket(TOTAL - S["lantern"] - 3), S["lantern"] + k * 0.37, 0.006)        # 蛐蛐
    t = S["lantern"] + 0.4
    while t < S["handover"]:   # 马灯提手 “吱呀”
        add(out, np.sin(2 * np.pi * 700 * tt(0.12) * (1 + tt(0.12))) * np.exp(-tt(0.12) * 25), t, 0.015); t += 1.3
    for j in range(3): add(out, piano(mtof(84 + [0, 4, 7][j]), 2.0), T("end", 1.6) + j * 0.12, 0.07)

    fade, end = int(1.5 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    k = int(0.3 * SR); out[:k] *= np.linspace(0, 1, k)
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
