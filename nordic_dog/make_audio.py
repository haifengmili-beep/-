#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 太空感欢快旋律 → 越来越快, 切场景 叮, 光束/飞碟嗡嗡/王冠号角音效, 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("d1", 3.2), ("d2", 3.2), ("d3", 3.0), ("d7", 3.0), ("d30", 3.4),
        ("d100", 3.6), ("why", 4.8), ("back", 4.8), ("end", 3.6)]   # 与 web/scene.js 的 SCENES 一致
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

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 79, 76, 84, 81, 79, 76, 79, 74, 81, 77, 84, 83, 79, 74, 71]   # 跳跃音程, 有点"太空感"
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 116 + 60 * (t / calm); beat = 60 / bpm / 2
        m = melody[step % 16]
        add(note(mtof(m), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(m + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for c in chords[(step // 8) % 4]: add(note(mtof(c), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in ["d1", "d2", "d3", "d7", "d30", "d100", "why"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    def ufo_hum(d, f=180):   # 飞碟嗡嗡 (颤音)
        k = tt(d); return np.sin(2 * np.pi * (f + 25 * np.sin(2 * np.pi * 6 * k)) * k) * np.sin(np.pi * k / d) ** 2
    k = tt(1.2); add(np.sin(2 * np.pi * (1200 - 700 * k) * k) * np.sin(np.pi * k / 1.2) ** 2, STARTS["d1"] + 0.05, 0.18)  # 光束降落
    def bark(d=0.22, f0=520):   # 汪: 下滑音 + 一点噪声
        k = tt(d); env = np.minimum(1, k / 0.01) * np.exp(-k * 14)
        return (np.sin(2 * np.pi * (f0 - 900 * k) * k) + 0.35 * rng.standard_normal(len(k))) * env
    add(bark(), STARTS["d1"] + 1.3, 0.35); add(bark(0.18, 600), STARTS["d1"] + 1.55, 0.3)
    for j in range(3):  # 扔球 boing
        k = tt(0.35); add(np.sin(2 * np.pi * (300 + 500 * k) * k) * np.exp(-k * 8), STARTS["d2"] + 0.05 + j * 1.1, 0.25)
    add(bark(0.18, 650), STARTS["d2"] + 0.9, 0.3)
    add(ufo_hum(2.4, 260), STARTS["d3"] + 0.3, 0.12)
    for j in range(3):  # 叮咚 排队叫号
        add(note(mtof(84 - j * 4), 0.4, "sin"), STARTS["d7"] + 0.6 + j * 0.25, 0.12)
    add(ufo_hum(3.2, 110), STARTS["d30"] + 0.1, 0.3); add(ufo_hum(3.0, 165), STARTS["d30"] + 0.3, 0.18)
    k = tt(1.6); add(np.sin(2 * np.pi * np.cumsum(500 + 250 * np.sin(np.pi * k / 1.6) + 15 * np.sin(2 * np.pi * 5 * k)) / SR) * np.sin(np.pi * k / 1.6) ** 1.5, STARTS["d30"] + 1.1, 0.22)  # 嗷呜～
    for j, m in enumerate([67, 72, 76, 79]):  # 加冕号角
        add(note(mtof(m), 0.6 if j < 3 else 1.4, "sq"), STARTS["d100"] + 0.9 + j * 0.16, 0.12)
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
