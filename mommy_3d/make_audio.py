#!/usr/bin/env python3
"""程序合成配乐 (无旁白, 抒情泪目版): 慢速钢琴分解和弦 (C-G-Am-F) → 铺底和高音慢慢叠上去,
一年段加钟表滴答, 回家前留一拍安静 + 咔哒开门, 拥抱时整段推到最满, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("leave", 4.0), ("photos", 4.0), ("cook", 4.2), ("msg", 4.6), ("night", 4.8),
        ("years", 5.0), ("why", 4.8), ("home", 6.2), ("end", 4.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + 3 * SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def piano(f, d=2.2):
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3) + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 5)
        return s * np.minimum(1, t / 0.006) * np.exp(-t * 1.6)

    def pad(f, d):
        t = tt(d); env = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
        return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # C - G - Am - F (每个和弦 2 拍, 72bpm)
    prog = [(48, [60, 64, 67, 72]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72])]
    melody = [76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 72, 69, 67, 65]
    beat = 60 / 72
    hush0, hush1 = STARTS["home"] + 1.2, STARTS["home"] + 2.4   # 回家前安静一下
    hug = STARTS["home"] + 3.9
    t, step = 0.0, 0
    while t < TOTAL - 0.5:
        bass, ch = prog[(step // 4) % 4]
        quiet = hush0 <= t < hush1
        lvl = 0.55 + 0.45 * min(1, t / STARTS["years"])     # 越往后越满
        if t >= hug: lvl = 1.15
        if not quiet:
            if step % 4 == 0: add(piano(mtof(bass), 3.0), t, 0.22 * lvl); add(piano(mtof(bass - 12), 3.0), t, 0.10 * lvl)
            for k in range(2):   # 八分音符分解和弦
                add(piano(mtof(ch[(step * 2 + k) % 4])), t + k * beat / 2, 0.07 * lvl)
            if t >= STARTS["photos"] and step % 2 == 0:      # 旋律
                add(piano(mtof(melody[(step // 2) % 16]), 2.6), t, 0.10 * lvl)
            if t >= STARTS["night"] and step % 2 == 1:       # 高八度回声
                add(piano(mtof(melody[(step // 2) % 16] + 12), 2.0), t + beat / 2, 0.04 * lvl)
            if step % 4 == 0 and t >= STARTS["cook"]:        # 铺底
                for m in ch[:3]: add(pad(mtof(m), beat * 4 + 0.6), t, 0.025 * lvl)
        t += beat; step += 1
    for name in ["leave", "photos", "cook", "msg", "night", "years", "why"]:   # 换场: 轻轻的风铃
        for j, m in enumerate([96, 100, 103]): add(piano(mtof(m), 1.2), STARTS[name] + j * 0.06, 0.025)
    for j in range(4):   # 上菜: 轻轻放碗
        add(piano(mtof(98), 0.4), STARTS["cook"] + j * 0.3, 0.03)
    for k0 in [0.9 + i * 0.25 for i in range(4)] + [2.9 + i * 0.1 for i in range(7)]:   # 打字 哒哒
        k = tt(0.03); add(rng.standard_normal(len(k)) * np.exp(-k * 150), STARTS["msg"] + 0.2 + k0, 0.05)
    for k0 in [2.3 + i * 0.15 for i in range(4)]:   # 删除
        k = tt(0.03); add(rng.standard_normal(len(k)) * np.exp(-k * 150), STARTS["msg"] + 0.2 + k0, 0.035)
    k = tt(0.35); add(np.sin(2 * np.pi * (500 + 900 * k) * k) * np.exp(-k * 9), STARTS["msg"] + 3.95, 0.08)   # 发送 嗖
    tick = np.sin(2 * np.pi * 2400 * tt(0.02)) * np.exp(-tt(0.02) * 200)
    for j in range(int(5.0 / 0.5)): add(tick, STARTS["years"] + j * 0.5, 0.09 if j % 2 else 0.06)   # 钟表滴答
    # 回家: 咔哒 + 脚步
    k = tt(0.08); add(np.sin(2 * np.pi * 1200 * k) * np.exp(-k * 60), STARTS["home"] + 1.5, 0.3)
    add(np.sin(2 * np.pi * 800 * k) * np.exp(-k * 60), STARTS["home"] + 1.58, 0.22)
    for j in range(4):
        k = tt(0.07); add(rng.standard_normal(len(k)) * np.exp(-k * 60), STARTS["home"] + 1.9 + j * 0.3, 0.06)
    for m in [72, 76, 79, 84]: add(pad(mtof(m), 5.5), hug - 0.2, 0.035)   # 拥抱时的大和弦
    fade, end = int(2.0 * SR), int(TOTAL * SR)
    out = out[:end]; out[end - fade:end] *= np.linspace(1, 0, fade) ** 1.5
    out = np.tanh(out * 1.2)
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
