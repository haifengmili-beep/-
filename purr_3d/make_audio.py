#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快; 合成呼噜声每段变大; 切场景 叮; 科普段转温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("p1", 3.4), ("p2", 3.2), ("p3", 3.2), ("p4", 3.2), ("p5", 3.4), ("p6", 3.6), ("p7", 3.8),
        ("how", 4.4), ("why", 5.0), ("back", 4.8), ("end", 3.6)]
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

    def purr(d, rate=26.0):
        """呼噜: 低频噪声被 ~26Hz 脉冲调制, 吸气/呼气交替 (呼气更响)."""
        k = tt(d)
        nz = np.convolve(rng.standard_normal(len(k)), np.ones(60) / 60, "same")
        nz = nz + 0.6 * np.sin(2 * np.pi * 110 * k + 3 * np.sin(2 * np.pi * 0.7 * k))
        pulse = (0.5 + 0.5 * np.sin(2 * np.pi * rate * k)) ** 3
        breath = 0.55 + 0.45 * np.abs(np.sin(np.pi * k / 1.5))
        env = np.minimum(1, k / 0.15) * np.minimum(1, (d - k) / 0.15)
        return nz * pulse * breath * env

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["how"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 110 + 64 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.09)
        if t > STARTS["p3"]: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    # 呼噜声: 每段大一倍 (这里按听感逐级加大, 最高段压住不爆)
    for lv, name in enumerate(["p1", "p2", "p3", "p4", "p5", "p6", "p7"], 1):
        d = dict(DURS)[name]
        add(purr(d), STARTS[name], 0.08 * 1.45 ** (lv - 1))
    add(purr(dict(DURS)["title"] - 0.3), 0.3, 0.05)
    add(purr(4.6), STARTS["why"] + 0.2, 0.06)
    add(purr(4.6), STARTS["back"] + 0.1, 0.07)
    for name in ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "how"]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    k = tt(0.5)  # 相框歪: 下滑音
    add(np.sin(2 * np.pi * (600 - 350 * k) * k) * np.exp(-k * 4), STARTS["p3"] + 0.7, 0.2)
    k = tt(0.8)  # 头发吹起: 风声
    add(np.convolve(rng.standard_normal(len(k)), np.ones(15) / 15, "same") * np.sin(np.pi * k / 0.8), STARTS["p4"] + 0.4, 0.5)
    k = tt(1.2)  # 窗户嗡嗡
    add(np.sin(2 * np.pi * 220 * k) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * k)) * np.exp(-k * 1.5), STARTS["p5"] + 0.6, 0.12)
    for j in range(4):  # 全城 咚咚
        k = tt(0.3); add(np.sin(2 * np.pi * (70 * np.exp(-k * 6)) * k * 4) * np.exp(-k * 8), STARTS["p7"] + 0.3 + j * 0.8, 0.45)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (62, 65, 69), (60, 64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.95 + jj * 0.12, 0.09)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
