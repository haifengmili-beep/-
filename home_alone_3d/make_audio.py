#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快 → 派对高潮, 钥匙声急刹, 回家后转温柔和弦, 最后淡出. 每段配一个小音效."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("door", 3.2), ("parkour", 2.9), ("cup", 3.2), ("fridge", 3.0), ("box", 3.2), ("tv", 3.0),
        ("bed", 3.0), ("miss", 3.2), ("party", 4.0), ("keys", 2.9), ("home", 3.6), ("why", 4.4), ("warm", 4.4), ("end", 3.8)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (decay or (3.5 if kind != "sin" else 2.2)))

    def noise(d, smooth=20, env="arc"):
        k = tt(d); x = np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")
        return x * (np.sin(np.pi * k / d) ** 2 if env == "arc" else np.exp(-k * 25))

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = S["home"] + 1.8
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm:
        in_keys = S["keys"] + 0.05 <= t < S["home"]
        if in_keys: t = S["home"]; continue
        party = S["party"] <= t < S["keys"]
        sleepy = S["bed"] <= t < S["party"]
        bpm = 112 + 44 * (t / S["party"]) if not party else 168
        if sleepy: bpm = 92
        beat = 60 / bpm / 2
        mel = melody[step % 16] - (12 if sleepy else 0)
        add(note(mtof(mel), beat * 1.8, "sin"), t, 0.10 if not sleepy else 0.08)
        if not sleepy: add(note(mtof(mel + 12), beat * 1.2, "sq"), t, 0.03 if not party else 0.05)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if (step % 4 == 0) or (party and step % 2 == 0):   # 鼓
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3 if not sleepy else 0.12)
        if step % 2 == 0 and not sleepy:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04 if not party else 0.07)
        if party and step % 2 == 1:   # 贝斯
            add(note(mtof(chords[(step // 8) % 4][0] - 12), beat * 1.5, "sq", 6), t, 0.12)
        t += beat; step += 1
    for name in [d[0] for d in DURS[1:]]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), S[name], 0.12); add(note(mtof(103), 0.5, "sin"), S[name] + 0.07, 0.10)
    # door: 关门 砰
    k = tt(0.35); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 12) + noise(0.35, 40, "exp") * 2, S["door"] + 1.9, 0.6)
    # parkour: 每跳一下 boing
    for tj in [0.15, 0.75, 1.3, 1.95]:
        k = tt(0.3); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * np.exp(-k * 8), S["parkour"] + tj, 0.25)
    # cup: 下落哨音 + 叮当
    k = tt(1.05); add(np.sin(2 * np.pi * (900 - 500 * k) * k) * np.exp(-k * 1.2), S["cup"] + 1.3, 0.15)   # 慢动作: 拉长的下落哨音
    add(noise(1.0, 60), S["cup"] + 1.3, 0.15)
    for j, f in enumerate([2100, 2650, 3200]): add(note(f, 0.4, "sin", 9), S["cup"] + 2.35 + j * 0.02, 0.12)
    # fridge: 开门 嘶 + 吧唧
    add(noise(0.5, 8), S["fridge"] + 0.3, 0.35)
    for j in range(6):
        k = tt(0.06); add(np.sin(2 * np.pi * 500 * k) * np.exp(-k * 50), S["fridge"] + 1.2 + j * 0.25, 0.25)
    # box: 掉进纸箱 咚 + 沙沙
    k = tt(0.25); add(np.sin(2 * np.pi * 110 * k) * np.exp(-k * 15), S["box"] + 0.75, 0.5); add(noise(0.6, 6), S["box"] + 0.8, 0.25)
    # tv: 小鸟啾啾
    for j in range(5):
        k = tt(0.12); add(np.sin(2 * np.pi * (2600 + 900 * np.sin(k * 60)) * k) * np.sin(np.pi * k / 0.12), S["tv"] + 0.4 + j * 0.45, 0.08)
    # miss: 滴答 5 下
    for j in range(5):
        k = tt(0.05); add(np.sin(2 * np.pi * 1800 * k) * np.exp(-k * 60), S["miss"] + 0.6 + j * 0.4, 0.25)
    # keys: 钥匙 叮铃 + 唱片急刹
    for j in range(8): add(note(3000 + 400 * (j % 3), 0.12, "sin", 30), S["keys"] + 0.05 + j * 0.05, 0.08)
    k = tt(0.45); add(np.sin(2 * np.pi * (900 - 1500 * k) * k) * np.exp(-k * 3) + noise(0.45, 4) * 0.5, S["keys"] + 0.05, 0.35)
    for j in range(2):   # 定格时的心跳 咚咚
        k = tt(0.2); add(np.sin(2 * np.pi * 55 * k) * np.exp(-k * 14), S["keys"] + 0.35 + j * 0.22, 0.6)
    add(noise(1.4, 3), S["keys"] + 0.8, 0.3)   # 慌乱逃跑 沙沙
    # home: 开门 吱呀
    k = tt(0.6); add(np.sin(2 * np.pi * (300 + 120 * np.sin(k * 25)) * k) * np.sin(np.pi * k / 0.6) * 0.6, S["home"], 0.2)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    for j, m in enumerate([84, 88, 91, 96]): add(note(mtof(m), 1.2, "sin"), S["end"] + 0.3 + j * 0.2, 0.06)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
