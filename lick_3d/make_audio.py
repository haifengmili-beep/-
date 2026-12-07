#!/usr/bin/env python3
"""程序合成配乐 + 音效 (无旁白): 温柔开场 -> 反转刹车 -> 嫌弃滑稽 -> 科普越来越快 -> 温柔和弦淡出.
音效: 切场景叮, 舔舔声 (与画面舌头同步), 呼噜, 落地 boing, 甩头嗖, 盖章咚."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SPEED = 1.25   # 成片倍速 (画面和配乐一起加快, build.sh 用 atempo 保持音高)
# 段落 (与 web/scene.js 的 SCENES 一致) 及每段里的镜头起点
SCENES = [("title", 4.5, [("titlelick", 0)]), ("sweet", 7.0, [("nap", 0), ("lick", 3.0)]),
          ("twist", 7.0, [("twist", 0), ("yuck", 2.3)]), ("groom", 7.5, [("groom", 0), ("mutual", 3.7)]),
          ("tongue", 7.0, [("tongue", 0)]), ("two", 7.5, [("two", 0), ("self", 4.0)]),
          ("warm", 7.5, [("nuzzle", 0), ("trust", 2.9)]), ("pass", 7.5, [("pet", 0), ("pass", 3.2)]),
          ("sleep", 6.5, [("sleep", 0)]), ("end", 5.5, [("end", 0)])]
S, SC, acc = {}, {}, 0.0
for n, d, shots in SCENES:
    SC[n] = acc
    for sn, o in shots: S[sn] = acc + o
    acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig))
        if e > i0: out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", dec=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (dec if dec else (3.5 if kind != "sin" else 2.2)))

    def lp_noise(d, smooth=20):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(smooth) / smooth, "same")

    def sweep(d, smooth=20):
        k = tt(d); return lp_noise(d, smooth) * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    kick = lambda: (lambda k: np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30))(tt(0.12))
    hat = lambda: rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80)

    # 1) 温柔开场 (0 -> twist): 慢速八音盒
    mel = [76, 79, 84, 79, 81, 79, 76, 74, 72, 74, 76, 79, 77, 76, 74, 72]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    beat, t, k = 60 / 92 / 2, 0.0, 0
    while t < S["twist"] - 0.05:
        add(note(mtof(mel[k % 16]), beat * 2.5, "sin"), t, 0.10)
        add(note(mtof(mel[k % 16] + 12), beat * 1.5, "sin", 4), t, 0.03)
        if k % 4 == 0:
            for m in chords[(k // 8) % 4]: add(note(mtof(m), beat * 5, "tri", 1.2), t, 0.05)
        t += beat; k += 1
    # 2) 反转: 唱片刮擦 + 低音 咚 咚
    k_ = tt(0.45); add(np.sin(2 * np.pi * np.cumsum(900 - 1500 * k_ ** 0.5 + 200) / SR) * np.exp(-k_ * 4) * 0.6 + lp_noise(0.45, 6) * 0.4, S["twist"], 0.5)
    for j, m in enumerate([36, 35]):
        add(note(mtof(m), 1.2, "tri", 2) + note(mtof(m + 12), 1.2, "sin", 2.5) * 0.5, S["twist"] + 0.55 + j * 0.75, 0.32)
    # 3) 嫌弃: 滑稽小调 (staccato)
    fun = [57, 60, 64, 63, 62, 60, 57, 56]
    beat, t, k = 60 / 124 / 2, S["yuck"], 0
    while t < SC["groom"] - 0.05:
        add(note(mtof(fun[k % 8]), beat * 0.9, "sq", 9), t, 0.09)
        if k % 2 == 0: add(note(mtof(fun[k % 8] - 24), beat * 1.6, "tri", 6), t, 0.12)
        if k % 4 == 0: add(kick(), t, 0.25)
        t += beat; k += 1
    # 4) 科普: 欢快, 越来越快
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    sci0, sci1 = SC["groom"], SC["warm"]
    t, k = sci0, 0
    while t < sci1 - 0.1:
        u = (t - sci0) / (sci1 - sci0)
        beat = 60 / (108 + 28 * u) / 2
        add(note(mtof(melody[k % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[k % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if k % 4 == 0:
            for m in chords[(k // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
            add(kick(), t, 0.3)
        if k % 2 == 0: add(hat(), t + beat, 0.04)
        t += beat; k += 1
    # 5) 温柔收尾: 和弦 + 慢旋律
    calm = SC["warm"]
    soft = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67)] * 3
    for kk, ch in enumerate(soft):
        tc = calm + kk * 1.9
        if tc > TOTAL: break
        for jj, m in enumerate(ch): add(note(mtof(m), 3.2, "sin", 1.4), tc + jj * 0.1, 0.07)
    smel = [79, 76, 72, 74, 76, 77, 76, 72, 74, 72, 67, 72]
    for kk, m in enumerate(smel * 2):
        tc = calm + 0.3 + kk * 0.95
        if tc > TOTAL - 1: break
        add(note(mtof(m), 1.4, "sin", 2.5), tc, 0.08)

    # ---- 音效
    for name, _, shots in SCENES[1:]:   # 切段落 叮, 段内切镜头 轻轻 嗖
        add(note(mtof(96), 0.5, "sin"), SC[name], 0.11); add(note(mtof(103), 0.5, "sin"), SC[name] + 0.07, 0.09)
        for sn, o in shots[1:]: add(sweep(0.25, 8), SC[name] + o - 0.08, 0.12)

    def boing(t0, v=0.25):
        k = tt(0.35); add(np.sin(2 * np.pi * np.cumsum(220 + 500 * np.exp(-k * 10)) / SR) * np.exp(-k * 9), t0, v)
    for name, offs in [("nap", [0.36, 0.6]), ("groom", [0.36, 0.61]), ("mutual", [0.36, 0.56])]:
        for o in offs: boing(S[name] + o)

    def slurp(t0, v=0.22):   # 舔: 短促的湿润噪声 + 上滑音
        d = 0.13; k = tt(d)
        s = np.convolve(rng.standard_normal(len(k)), np.ones(6) / 6, "same") * np.sin(np.pi * k / d) ** 2
        s += 0.3 * np.sin(2 * np.pi * np.cumsum(500 + 1500 * k / d) / SR) * np.sin(np.pi * k / d)
        add(s, t0, v)

    def licks(a, b, hz=2.2, v=0.22, phase=0.0):
        j = int(np.ceil(a * hz - 0.5))
        while (j + 0.5) / hz < b:
            add_t = (j + 0.5) / hz + phase
            if a <= add_t < b: slurp(add_t - 0.06, v)
            j += 1
    licks(S["titlelick"] + 0.3, S["nap"], v=0.16)
    licks(S["lick"] + 0.2, S["twist"] + 0.4)
    licks(S["two"] + 0.2, S["self"])
    licks(S["self"] + 0.4, S["nuzzle"])
    licks(S["groom"] + 0.8, S["mutual"], hz=1.8, v=0.18)
    licks(S["mutual"] + 0.6, S["tongue"], v=0.15)
    # 呼噜: 低频脉冲噪声
    def purr(a, b, v):
        d = b - a; k = tt(d)
        s = lp_noise(d, 60) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * k)) ** 2
        s *= np.minimum(1, k / 0.4) * np.minimum(1, (d - k) / 0.4)
        add(s, a, v)
    purr(0.3, S["twist"] + 0.3, 0.7)
    purr(S["nuzzle"], TOTAL - 4.0, 0.9)
    # 甩头 嗖嗖, 呸呸
    for j in range(3): add(sweep(0.3, 10), S["yuck"] + 0.6 + j * 0.32, 0.35)
    for j in range(2): add(note(mtof(70 - j * 3), 0.12, "sq", 25), S["yuck"] + 0.85 + j * 0.18, 0.15)
    # 跳蚤 溜走: 小跳音
    for i in range(8): add(note(mtof(84 + (i % 3) * 3), 0.1, "sin", 30), S["mutual"] + 0.9 + i * 0.28, 0.1)
    # 盖章 咚
    add(kick(), S["pass"] + 1.5, 0.7); add(sweep(0.15, 4), S["pass"] + 1.5, 0.25)

    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    import json
    json.dump({"fps": 30, "dur": round(TOTAL, 2), "speed": SPEED}, open(os.path.join(HERE, "timeline.json"), "w"))
    print("audio ok", TOTAL)
