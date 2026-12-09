#!/usr/bin/env python3
"""程序合成配乐 (编剧版: 钩子 → 越来越快 → 转折静音 → 科普拨弦 → 温柔结尾)\n原: (无旁白): 欢快 → 越来越快, 切场景 叮, 腿变长 上滑音, 撞头 咚, 飞机 呼, 太空 闪烁, 牛 哞, 反转段温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("cold", 2.6), ("m0", 3.6), ("m1", 3.0), ("m3", 3.0), ("m5", 3.0), ("m10", 3.2), ("m17", 3.0), ("m20", 4.0),
        ("why", 4.2), ("herd", 4.0), ("back", 5.4), ("end", 3.8)]
TURN = 1.9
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

    def gliss(f0, f1, d, decay=2.0):
        k = tt(d); f = f0 * (f1 / f0) ** (k / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * k / d) ** 0.5 * np.exp(-k * decay)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # 1) 开场钩子: 太空里的闪烁 + 低音; 结尾倒带
    for j in range(6): add(note(mtof(84 + (j * 7) % 12), 0.8, "sin"), 0.1 + j * 0.35, 0.06)
    add(note(mtof(36), 2.4, "sin"), 0.0, 0.25)
    add(gliss(1400, 150, 0.45, 0.5), STARTS["m0"] - 0.45, 0.25)            # 倒带 呜——
    # 2) 主题: 欢快, 越来越快, 到转折戛然而止
    stop = STARTS["m20"] + TURN
    melody = [72, 74, 76, 79, 81, 79, 76, 74, 76, 79, 84, 81, 79, 76, 74, 72]
    chords = [(48, 55, 64), (53, 57, 65), (45, 52, 60), (43, 50, 59)]
    t, step = STARTS["m0"], 0
    while t < stop:
        bpm = 118 + 66 * (t - STARTS["m0"]) / (stop - STARTS["m0"]); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0: add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    # 3) 转折: 一个孤单的小调和弦 + 八音盒两声
    for m in (57, 60, 64): add(note(mtof(m), 3.5, "sin"), stop + 0.05, 0.10)
    for j, m in enumerate((76, 72, 69)): add(note(mtof(m), 1.2, "sin"), stop + 0.5 + j * 0.55, 0.07)
    # 4) 科普段: 轻快拨弦 (好奇感)
    t, step, pl = STARTS["why"], 0, [67, 72, 76, 72, 69, 72, 77, 72, 67, 71, 74, 71, 72, 76, 79, 76]
    while t < STARTS["back"] - 0.1:
        add(note(mtof(pl[step % 16]), 0.25, "tri") * np.exp(-tt(0.25) * 10), t, 0.10)
        if step % 4 == 0: add(note(mtof(48 + [0, 5, -3, 7][(step // 4) % 4]), 0.6, "sin"), t, 0.10)
        t += 60 / 132 / 2; step += 1
    # 5) 结局: 温柔和弦, 淡出
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72), (64, 67, 72, 76)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.0, "sin"), STARTS["back"] + 0.6 + kk * 1.75 + jj * 0.12, 0.09)
    # 切场景 叮 (m20 是同一场戏的延续, 不叮转折)
    for name in ["m0", "m1", "m3", "m5", "m10", "m17", "m20", "why", "herd", "back", "end"]:
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    for j, name in enumerate(["m1", "m3", "m5", "m10", "m17", "m20"]):  # 腿“噌”地变长
        add(gliss(200 + j * 40, 900 + j * 150, 0.6, 1.5), STARTS[name] + 0.15, 0.22)
    for j in (1.0, 1.7):  # m0 跳 + 撞
        k = tt(0.35); add(np.sin(2 * np.pi * (220 + 500 * k) * k) * np.exp(-k * 8), STARTS["m0"] + j, 0.2)
    add(gliss(600, 300, 0.5, 3), STARTS["m0"] + 2.4, 0.12)                 # 够不着…… 失落
    k = tt(0.5); add(np.sin(2 * np.pi * (300 + 700 * k) * k) * np.exp(-k * 5), STARTS["m1"] + 0.9, 0.25)
    k = tt(0.5); add((np.sin(2 * np.pi * 70 * k) + 0.4 * rng.standard_normal(len(k)) * np.exp(-k * 40)) * np.exp(-k * 7), STARTS["m5"] + 0.78, 0.6)  # 咚
    for j in range(3):
        k = tt(0.4); add(np.sin(2 * np.pi * 50 * k) * np.exp(-k * 9), STARTS["m10"] + 0.35 + j * 0.7, 0.45)
    add(noise_sweep(2.2, 60), STARTS["m17"] + 0.5, 0.6)
    for j in (1.2, 2.7): add(noise_sweep(0.35, 8), STARTS["herd"] + j, 0.5)
    k = tt(0.9); moo = np.sin(2 * np.pi * np.cumsum(110 + 25 * np.sin(np.pi * k / 0.9)) / SR)
    add(np.tanh(moo * 3) * np.sin(np.pi * k / 0.9), STARTS["herd"] + 0.3, 0.12)
    add(gliss(900, 220, 0.6, 1.5), STARTS["back"] + 0.1, 0.2)
    k = tt(0.9); add(np.sin(2 * np.pi * np.cumsum(300 + 500 * k / 0.9) / SR) * np.sin(np.pi * k / 0.9), STARTS["back"] + 2.0, 0.12)  # 抱起来 上扬
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
