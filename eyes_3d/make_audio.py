#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 慢眨眼/呼噜/扑/扫地机/盯/饭呢 音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("slowblink", 3.8), ("halfclose", 3.4), ("bigpupil", 3.4), ("slit", 3.4), ("wide", 3.4),
        ("stare", 3.4), ("bowl", 3.8), ("why", 4.6), ("back", 5.0), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 116 + 56 * (t / calm); beat = 60 / bpm / 2
        hush = STARTS["stare"] <= t < STARTS["bowl"]          # 盯着的时候音乐压低, 只剩低音
        add(note(mtof(melody[step % 16] - (12 if hush else 0)), beat * 1.8, "sin"), t, 0.06 if hush else 0.10)
        if not hush: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 2 == 0 and step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["slowblink", "halfclose", "bigpupil", "slit", "wide", "stare", "bowl", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    for name in ["slowblink", "halfclose", "bigpupil", "slit", "wide", "stare", "bowl"]:  # 解码: 嘀嘀嘀 + 叮咚
        for j in range(3):
            k = tt(0.07); add(np.sin(2 * np.pi * 1800 * k) * np.exp(-k * 40), STARTS[name] + 0.25 + j * 0.2, 0.08)
        add(note(mtof(84), 0.4, "sin"), STARTS[name] + 1.0, 0.12); add(note(mtof(88), 0.5, "sin"), STARTS[name] + 1.1, 0.12)
    k = tt(1.8)   # 慢眨眼: 下滑再上滑的柔音
    add(np.sin(2 * np.pi * np.cumsum(600 - 200 * np.sin(np.pi * k / 1.8)) / SR) * np.sin(np.pi * k / 1.8) ** 2, STARTS["slowblink"] + 0.9, 0.12)
    k = tt(2.4)   # 呼噜: 低频噪声 25Hz 调制
    purr = np.convolve(rng.standard_normal(len(k)), np.ones(60) / 60, "same") * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * k)) * np.sin(np.pi * k / 2.4)
    add(purr, STARTS["halfclose"] + 0.8, 1.2)
    k = tt(0.9); add(np.sin(2 * np.pi * np.cumsum(300 + 900 * k) / SR) * np.exp(-k * 1.5), STARTS["bigpupil"] + 0.4, 0.15)  # 瞳孔放大 上滑
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["bigpupil"] + 2.65, 0.35)            # 扑 boing
    for j in range(6):  # 阳光 闪闪
        add(note(mtof(91 + (j % 3) * 4), 0.4, "sin"), STARTS["slit"] + 0.4 + j * 0.13, 0.05)
    k = tt(1.6); hum = np.sin(2 * np.pi * 110 * k) + 0.5 * np.sin(2 * np.pi * 220 * k + 3 * np.sin(2 * np.pi * 6 * k))
    add(hum * np.minimum(1, k / 0.3) * np.minimum(1, (1.6 - k) / 0.3), STARTS["wide"] + 0.2, 0.06)                         # 扫地机 嗡嗡
    k = tt(0.5); add((np.sin(2 * np.pi * 880 * k) + np.sin(2 * np.pi * 932 * k)) * np.exp(-k * 6), STARTS["wide"] + 0.95, 0.2)  # 吓一跳
    for j in range(6):  # 盯: 钟表滴答
        k = tt(0.05); add(np.sin(2 * np.pi * (1400 if j % 2 else 1000) * k) * np.exp(-k * 80), STARTS["stare"] + 0.4 + j * 0.36, 0.2)
    for j, m in enumerate([76, 83, 76]):  # 看你 看碗 看你: 啵
        k = tt(0.25); add(np.sin(2 * np.pi * np.cumsum(mtof(m) * (1 + 0.6 * k)) / SR) * np.exp(-k * 14), STARTS["bowl"] + [0.4, 1.1, 2.0][j], 0.2)
    k = tt(0.5); add(np.sin(2 * np.pi * np.cumsum(500 + 700 * k) / SR) * np.exp(-k * 4), STARTS["bowl"] + 2.9, 0.2)          # 饭呢? 上扬
    for j in range(2):  # 结尾互相慢眨眼: 两声柔和铃
        add(note(mtof(79 + j * 5), 1.2, "sin"), STARTS["back"] + 0.6 + j * 0.9, 0.1)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
