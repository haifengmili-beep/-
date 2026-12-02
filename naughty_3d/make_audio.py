#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 调皮欢快 -> 越来越快越乱, 切场景 叮, 摔杯/拉纸/挠/咚/敲键盘/跑酷音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("cup", 3.4), ("paper", 3.4), ("sofa", 3.2), ("plant", 3.2), ("laptop", 3.2),
        ("night", 3.4), ("chaos", 3.8), ("why", 5.0), ("back", 4.8), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def noise(d, decay=20, smooth=1):
        k = tt(d); s = rng.standard_normal(len(k))
        if smooth > 1: s = np.convolve(s, np.ones(smooth) / smooth, "same")
        return s * np.exp(-k * decay)

    def sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    def clink(f):
        k = tt(0.35); return (np.sin(2 * np.pi * f * k) + 0.6 * np.sin(2 * np.pi * f * 2.76 * k)) * np.exp(-k * 14)

    def thud(f0=110):
        k = tt(0.35); return np.sin(2 * np.pi * (f0 * np.exp(-k * 6)) * k * 3) * np.exp(-k * 10)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    # 调皮的小调式旋律 (踮脚走路感)
    melody = [72, 0, 75, 72, 79, 0, 78, 75, 72, 74, 75, 0, 74, 70, 72, 0]
    chords = [(48, 55, 63), (44, 51, 60), (46, 53, 62), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.12:
        bpm = 112 + 70 * (t / calm) ** 1.3; beat = 60 / bpm / 2
        night = STARTS["night"] <= t < STARTS["chaos"]
        m = melody[step % 16]
        if m:
            add(note(mtof(m - (12 if night else 0)), beat * 1.6, "sin"), t, 0.10)
            if not night: add(note(mtof(m + 12), beat * 1.0, "sq"), t, 0.03)
        if step % 4 == 0:
            for c in chords[(step // 8) % 4]: add(note(mtof(c), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 1 or t > STARTS["chaos"]:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t, 0.04)
        t += beat; step += 1
    for name in ["cup", "paper", "sofa", "plant", "laptop", "night", "chaos"]:   # why 是硬切静音, 不叮  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    # 杯子: 三下轻推 + 下落 + 碎
    for p in [0.4, 0.95, 1.75]: add(clink(1800), STARTS["cup"] + p + 0.15, 0.08)
    k = tt(0.4); add(np.sin(2 * np.pi * (900 - 700 * k / 0.4) * k) * 0.5, STARTS["cup"] + 2.3, 0.15)
    hit = STARTS["cup"] + 2.3 + (1.6 / 9.8) ** 0.5
    add(noise(0.4, 9), hit, 0.35)
    for j, f in enumerate([2600, 3300, 2100, 3900, 2900]): add(clink(f), hit + 0.02 + j * 0.05, 0.12)
    # 卷纸 哗啦啦
    add(sweep(2.6, 6) * 0.6, STARTS["paper"] + 0.4, 0.35)
    # 挠沙发 咔咔咔
    for j in range(22): add(noise(0.06, 40, 3), STARTS["sofa"] + 0.4 + j * 0.115, 0.25)
    # 啃叶子 + 花盆 咚
    for j in range(5): add(noise(0.05, 60), STARTS["plant"] + 0.4 + j * 0.18, 0.2)
    k = tt(1.0); add(np.sin(2 * np.pi * (260 - 160 * k) * k) * np.sin(np.pi * k) * 0.6, STARTS["plant"] + 1.7, 0.25)  # 慢动作 低沉下滑音
    add(thud(120), STARTS["plant"] + 2.7, 0.8); add(noise(0.5, 6, 8), STARTS["plant"] + 2.7, 0.3)
    # 键盘 哒哒哒 + 错误提示音
    for j in range(30): add(noise(0.025, 120), STARTS["laptop"] + 0.3 + j * 0.05 + 0.01 * (j % 3), 0.18)
    add(note(mtof(70), 0.3, "sq"), STARTS["laptop"] + 1.9, 0.12); add(note(mtof(64), 0.4, "sq"), STARTS["laptop"] + 2.1, 0.12)
    # 半夜跑酷 咚咚咚
    for j in range(24): add(thud(90), STARTS["night"] + 0.3 + j * 0.42 / 1.0 * 0.32, 0.4)
    # 高潮: 连续撞击
    r2 = np.random.default_rng(3)
    for j in range(18):
        tj = STARTS["chaos"] + 0.2 + j * 0.19
        add(thud(100 + r2.random() * 80), tj, 0.4); add(clink(1800 + r2.random() * 2500), tj + 0.05, 0.08)
    # 反转: 温柔和弦
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + 0.35 + kk * 1.9 + jj * 0.12, 0.09)
    for j, m in enumerate([84, 88, 91]): add(note(mtof(m), 0.8, "sin"), STARTS["back"] + 2.05 + j * 0.12, 0.06)  # 老鼠落地 叮
    for j, m in enumerate([79, 84]): add(note(mtof(m), 0.6, "sin"), STARTS["back"] + 2.65 + j * 0.15, 0.05)       # 推给你  # 放下老鼠 叮
    out[int(calm * SR):int((calm + 0.35) * SR)] = 0
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
