#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按章节换情绪:
钩子(谷仓追老鼠, 快节奏 + 噗!) → 第1章 德国乡村波尔卡(手风琴感方波 + 大号低音) → 第2章 好奇的拨弦 →
第3章 明亮轻快(钢片琴) → 结尾温柔和弦淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("cold", 3.0), ("germany", 4.5), ("name", 4.0), ("pinscher", 4.5), ("sizes", 5.0), ("rats", 4.5), ("beard", 4.5), ("wagon", 5.0),
        ("coat", 5.5), ("mini", 5.0), ("alert", 4.6), ("groom", 4.2), ("care", 5.4), ("end", 4.0)]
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

    def note(f, d, kind="tri", dec=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "acc": s = 0.6 * np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + 0.4 * np.sign(np.sin(2 * np.pi * f * 1.004 * t)) * 0.5   # 手风琴: 两片簧片微微失谐
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dec = dec if dec is not None else (3.5 if kind not in ("sin",) else 2.2)
        return s * np.minimum(1, t / 0.008) * np.exp(-t * dec)

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    def gliss(f0, f1, d, decay=2.0):
        k = tt(d); f = f0 * (f1 / f0) ** (k / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * k / d) ** 0.5 * np.exp(-k * decay)

    def bark(t0, vol=0.22, f=300):   # 汪: 短促的下滑音 + 一点噪声
        k = tt(0.16); fr = f * (1 - 0.35 * k / 0.16)
        s = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(fr) / SR)) * np.exp(-k * 14) + 0.3 * rng.standard_normal(len(k)) * np.exp(-k * 30)
        add(s, t0, vol)

    def squeak(t0, vol=0.08):        # 吱
        add(gliss(2200, 3200, 0.18, 4) * np.sin(2 * np.pi * 30 * tt(0.18)), t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # ---- 钩子: 追逐的快节奏拨弦 + 噗! + 汪!
    t = 0.0; ch = [72, 76, 79, 76, 74, 77, 81, 77]; j = 0
    while t < 1.8:
        add(note(mtof(ch[j % 8]), 0.15, "tri", 14), t, 0.09)
        if j % 2 == 0: add(note(mtof(48 + (j // 2) % 2 * 7), 0.2, "sin"), t, 0.12)
        t += 60 / 160 / 2; j += 1
    for k in range(4): squeak(0.2 + k * 0.33, 0.05)
    squeak(1.38, 0.1)
    add(noise_sweep(0.35, 8), 1.8, 0.5)                                   # 噗!
    add(gliss(900, 300, 0.4, 3), 1.8, 0.12)
    for k, m in enumerate((79, 84)): add(note(mtof(m), 0.8, "sin"), 2.1 + k * 0.12, 0.08)
    bark(2.5); bark(2.72, 0.18)
    add(gliss(1400, 150, 0.45, 0.5), STARTS["germany"] - 0.45, 0.22)
    # ---- 第1章: 德国乡村波尔卡 (2/4, 低音 + 和弦 嘭-恰)
    t, step, c1 = STARTS["germany"], 0, STARTS["rats"]
    beat = 60 / 120
    prog = [(48, (64, 67, 72)), (43, (62, 65, 71)), (43, (62, 65, 71)), (48, (64, 67, 72)), (53, (65, 69, 72)), (48, (64, 67, 72)), (43, (62, 67, 71)), (48, (64, 67, 72))]
    mel = [72, 76, 79, 79, 77, 74, 71, 74, 76, 72, 77, 81, 79, 76, 74, 72]
    while t < c1 - 0.1:
        bass, chord = prog[(step // 4) % 8]
        add(note(mtof(bass - (0 if step % 4 == 0 else 7)), 0.3, "tri", 6), t, 0.16)          # 大号: 嘭
        for m in chord: add(note(mtof(m), 0.18, "acc", 12), t + beat / 2, 0.018)              # 手风琴: 恰
        add(note(mtof(mel[step % 16] + 12), 0.32, "acc", 6), t, 0.028)
        t += beat; step += 1
    # ---- 第2章: 好奇的拨弦
    t, step, c2 = STARTS["rats"], 0, STARTS["mini"]
    pl = [67, 72, 76, 72, 69, 72, 77, 72, 67, 71, 74, 71, 72, 76, 79, 76]
    while t < c2 - 0.1:
        add(note(mtof(pl[step % 16]), 0.3, "tri", 10), t, 0.10)
        if step % 4 == 0: add(note(mtof(48 + [0, 5, -3, 7][(step // 4) % 4]), 0.6, "sin"), t, 0.10)
        t += 60 / 128 / 2; step += 1
    # ---- 第3章: 明亮轻快 (钢片琴 + 低音)
    t, step, c4 = STARTS["mini"], 0, STARTS["end"]
    gl = [72, 76, 79, 84, 79, 76, 77, 81, 84, 81, 77, 74, 76, 79, 83, 79]
    while t < c4 - 0.1:
        add(note(mtof(gl[step % 16] + 12), 0.5, "sin", 5), t, 0.06)
        if step % 2 == 0: add(note(mtof(gl[step % 16]), 0.4, "tri", 8), t, 0.05)
        if step % 4 == 0: add(note(mtof([48, 53, 55, 48][(step // 4) % 4]), 0.7, "sin"), t, 0.11)
        t += 60 / 112 / 2; step += 1
    for kk, chd in enumerate([(64, 67, 72), (65, 69, 72, 77), (64, 67, 72, 76)]):
        for jj, m in enumerate(chd): add(note(mtof(m), 3.2, "sin"), STARTS["end"] + kk * 1.3 + jj * 0.1, 0.09)
    # ---- 切场景 叮
    for name, _ in DURS[1:]:
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.11); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.09)
    # ---- 音效
    add(gliss(500, 900, 0.3, 3), STARTS["name"] + 1.9, 0.12)                                   # Schnauze + er 合体
    for j, m in enumerate((84, 88, 91, 96)): add(note(mtof(m), 1.0, "sin"), STARTS["pinscher"] + 1.0 + j * 0.08, 0.08)   # 领奖 叮铃
    add(noise_sweep(0.3, 6), STARTS["pinscher"] + 1.6, 0.15)                                  # 划掉
    for j in range(3): add(note(mtof(60 - j * 5), 0.25, "tri", 8), STARTS["sizes"] + 0.2 + j * 0.7 + 0.5, 0.12)   # 三只落地: 一只比一只低
    for k in range(6): squeak(STARTS["rats"] + 0.3 + k * 0.7, 0.05)
    for k in range(4): add(note(mtof(55), 0.12, "sq", 20), STARTS["rats"] + 0.6 + k * 1.0, 0.06)   # 啊呜
    squeak(STARTS["beard"] + 1.0, 0.09); add(noise_sweep(0.35, 8), STARTS["beard"] + 1.5, 0.45); add(gliss(900, 300, 0.4, 3), STARTS["beard"] + 1.5, 0.1)
    for k in (0, 0.3, 0.9, 1.2): bark(STARTS["wagon"] + 2.25 + k, 0.18, 340)
    add(gliss(700, 1500, 0.25, 3), STARTS["wagon"] + 2.35, 0.08)                               # 猫 吓一跳
    for k in range(10): add(note(mtof(86 + (k * 3) % 7), 0.12, "sin", 18), STARTS["coat"] + 1.3 + k * 0.38, 0.04)   # 雨滴
    add(gliss(1800, 400, 0.5, 2), STARTS["mini"] + 1.1, 0.12)                                   # 变小 啾
    for k in range(3): add(note(mtof(72), 0.2, "tri", 10), STARTS["mini"] + 2.4 + k * 0.25, 0.08)
    add(note(mtof(76), 0.6, "sin", 3), STARTS["alert"] + 0.4, 0.16); add(note(mtof(72), 0.9, "sin", 2.5), STARTS["alert"] + 0.75, 0.16)   # 叮咚
    for k in range(7): bark(STARTS["alert"] + 2.05 + k * 0.33, 0.16, 330)
    for k in range(8): add(noise_sweep(0.06, 3), STARTS["groom"] + 0.1 + k * 0.17, 0.25)          # 咔嚓咔嚓
    for k in range(5): add(noise_sweep(0.12, 30), STARTS["groom"] + 2.35 + k * 0.22, 0.2)         # 擦擦
    add(gliss(600, 900, 0.3, 3), STARTS["care"] + 1.0, 0.06); add(gliss(900, 600, 0.3, 3), STARTS["care"] + 1.4, 0.06)   # 不行哦
    for j, m in enumerate((79, 84, 88)): add(note(mtof(m), 0.6, "sin"), STARTS["care"] + 3.2 + j * 0.1, 0.08)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
