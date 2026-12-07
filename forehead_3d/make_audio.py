#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 温柔八音盒 + 软 pad, 中段慢慢加节奏, 贴额头处放慢并加呼噜声,
夜晚转成安静和弦, 早上变明亮, 结尾黑屏只留一个和弦淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.2), ("hello", 3.0), ("glands", 3.3), ("scent", 3.3), ("mark", 3.0), ("group", 3.4), ("trust", 3.1),
        ("wait", 3.3), ("initiate", 3.3), ("touch", 3.3), ("palm", 3.2), ("night", 3.4), ("morning", 3.3), ("howto", 3.8), ("end", 5.2)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def bell(f, d):   # 八音盒: 正弦 + 泛音, 快起慢衰
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 4) + 0.15 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 7)
        return s * np.minimum(1, t / 0.004) * np.exp(-t * 2.6)

    def pad(f, d):    # 软 pad: 稍微失谐的三角波, 慢起慢收
        t = tt(d)
        s = sum(2 * np.abs(2 * ((t * f * k) % 1) - 1) - 1 for k in (1, 1.004, 0.996)) / 3
        env = np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.6)
        return s * env

    def lp(x, k=30): return np.convolve(x, np.ones(k) / k, "same")

    def purr(d, depth=1.0):   # 呼噜: 低频噪声按 ~26Hz 起伏, 吸气/呼气交替
        t = tt(d)
        nz = lp(lp(rng.standard_normal(len(t)), 60), 60)
        am = (0.5 + 0.5 * np.sin(2 * np.pi * 26 * t)) ** 2
        breath = 0.55 + 0.45 * np.sin(2 * np.pi * t / 1.6) ** 2
        env = np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)
        return nz * am * breath * env * 3.2 * depth

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # 旋律 (C 大调 / 温柔), 和弦进行 C - Am - F - G
    mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 84, 83, 81, 79, 76, 74]
    chords = [(48, 55, 64, 67), (45, 52, 60, 64), (41, 48, 57, 60), (43, 50, 59, 62)]
    t, step = 0.0, 0
    music_end = S["end"] + 0.2
    while t < music_end:
        # 速度: 开头 76 → 中段 96, 贴额头时放慢, 夜晚很慢, 早上回升
        if t < S["wait"]: bpm = 76 + 20 * (t / S["wait"])
        elif t < S["night"]: bpm = 84
        elif t < S["morning"]: bpm = 66
        else: bpm = 92
        beat = 60 / bpm / 2
        night = S["night"] <= t < S["morning"]
        calm = S["wait"] <= t < S["night"]
        m = mel[step % 16]
        if not (night and step % 2):
            add(bell(mtof(m + (0 if not night else -12)), 1.6), t, 0.10 if not calm else 0.08)
        if step % 4 == 0:
            ch = chords[(step // 8) % 4]
            for k in ch: add(pad(mtof(k), beat * 4.2), t, 0.035)
            add(pad(mtof(ch[0] - 12), beat * 4.2), t, 0.05)
        # 轻节奏: hello ~ initiate 和 morning ~ howto 才有
        groove = (S["hello"] <= t < S["wait"]) or (S["morning"] + 0.8 <= t < S["end"])
        if groove:
            if step % 4 == 0:
                k = tt(0.15); add(np.sin(2 * np.pi * (80 * np.exp(-k * 20)) * k * 5) * np.exp(-k * 25), t, 0.22)
            if step % 2 == 1:
                add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t, 0.035)
        t += beat; step += 1
    # 切镜头: 轻轻的 叮
    for name, _ in DURS[1:-1]:
        add(bell(mtof(96), 0.6), S[name], 0.06); add(bell(mtof(103), 0.6), S[name] + 0.06, 0.05)
    # 闪闪的气味音效
    for name, d0 in [("glands", 0.3), ("glands", 0.95), ("glands", 1.6), ("scent", 0.5), ("group", 1.1)]:
        for j in range(6): add(bell(mtof(96 + j * 2), 0.4), S[name] + d0 + j * 0.05, 0.03)
    # 主人愣住 "!"
    k = tt(0.25); add(np.sin(2 * np.pi * (500 + 900 * k) * k) * np.exp(-k * 12), S["mark"] + 0.75, 0.18)
    # 蹦跳 boing
    for t0 in [S["group"] + 0.1, S["morning"] + 0.05, S["howto"] + 0.1]:
        k = tt(0.5); add(np.sin(2 * np.pi * (220 + 500 * k) * k) * np.exp(-k * 6), t0, 0.12)
    # 呼噜声
    add(purr(3.2, 0.5), S["hook"] + 0.0, 0.5)
    add(purr(6.4, 0.8), S["initiate"] + 1.2, 0.6)
    add(purr(3.4, 1.0), S["palm"], 0.55)
    add(purr(3.2, 0.6), S["night"] + 0.1, 0.5)
    add(purr(1.4, 0.8), S["morning"] + 1.4, 0.5)
    # 结尾: 黑屏上一个温暖的和弦慢慢淡出 + 爱心出现时一个小铃
    for j, m in enumerate((60, 64, 67, 72)):
        add(pad(mtof(m), 4.8), S["end"] + 0.2 + j * 0.05, 0.06)
        add(bell(mtof(m + 12), 2.5), S["end"] + 0.4 + j * 0.18, 0.08)
    add(bell(mtof(91), 1.5), S["end"] + 2.2, 0.08)
    fade, end = int(1.6 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", round(TOTAL, 2))
