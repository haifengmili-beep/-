#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按章节换情绪:
钩子(太空闪烁+倒带) → 第1章 威尔士民谣感(竖琴拨弦+持续低音) → 第2章 好奇的拨弦 →
第3章 思想实验 越来越快, 转折处骤停 → 回家温柔和弦 → 第4章 明亮轻快 → 结尾温柔和弦淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("cold", 3.0), ("wales", 4.5), ("name", 4.0), ("fairy", 4.5), ("lineage", 5.0), ("job", 4.5), ("dodge", 4.5), ("gene", 5.0),
        ("m0", 3.6), ("m1", 2.6), ("m3", 2.6), ("kick", 3.0), ("m10", 2.8), ("m17", 2.6), ("m20", 4.0), ("back", 5.0),
        ("breeds", 5.5), ("royal", 5.0), ("smart", 4.6), ("shed", 4.2), ("care", 5.4), ("end", 4.0)]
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

    def note(f, d, kind="tri", dec=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "harp": s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + 0.25 * np.sin(6 * np.pi * f * t) * np.exp(-t * 9)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dec = dec if dec is not None else (3.5 if kind not in ("sin",) else 2.2)
        return s * np.minimum(1, t / 0.008) * np.exp(-t * dec)

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    def gliss(f0, f1, d, decay=2.0):
        k = tt(d); f = f0 * (f1 / f0) ** (k / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * k / d) ** 0.5 * np.exp(-k * decay)

    def pad(ms, t0, d, vol=0.06):
        k = tt(d); env = np.minimum(1, k / 0.4) * np.minimum(1, (d - k) / 0.6)
        add(sum(np.sin(2 * np.pi * mtof(m) * k) for m in ms) * env, t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # ---- 钩子
    for j in range(7): add(note(mtof(84 + (j * 7) % 12), 0.8, "sin"), 0.1 + j * 0.35, 0.06)
    add(note(mtof(36), 2.6, "sin"), 0.0, 0.25)
    add(gliss(1400, 150, 0.45, 0.5), STARTS["wales"] - 0.45, 0.25)
    # ---- 第1章: 威尔士民谣 (D 大调五声, 6/8 摇摆, 竖琴 + 持续低音)
    t, step, c1 = STARTS["wales"], 0, STARTS["job"]
    folk = [62, 66, 69, 71, 69, 66, 64, 66, 69, 74, 71, 69, 66, 64, 62, 64, 66, 69]
    beat = 60 / 96 / 3
    while t < c1 - 0.1:
        add(note(mtof(folk[step % 18] + 12), 0.9, "harp", 3.0), t, 0.09)
        if step % 3 == 0: add(note(mtof(folk[(step + 2) % 18]), 0.6, "harp", 4.0), t, 0.05)
        if step % 6 == 0:
            for m in ((50, 57) if (step // 18) % 2 == 0 else (55, 59)): add(note(mtof(m), beat * 6.5, "sin", 0.6), t, 0.07)
        t += beat; step += 1
    # ---- 第2章: 好奇的拨弦
    t, step, c2 = STARTS["job"], 0, STARTS["m0"]
    pl = [67, 72, 76, 72, 69, 72, 77, 72, 67, 71, 74, 71, 72, 76, 79, 76]
    while t < c2 - 0.1:
        slow = STARTS["dodge"] <= t < STARTS["gene"]   # 慢动作段: 拨弦稀疏、降八度
        if not slow or step % 2 == 0:
            add(note(mtof(pl[step % 16] - (12 if slow else 0)), 0.3, "tri", 10), t, 0.10)
        if step % 4 == 0: add(note(mtof(48 + [0, 5, -3, 7][(step // 4) % 4]), 0.6, "sin"), t, 0.10)
        t += 60 / 128 / 2; step += 1
    # ---- 第3章: 思想实验主题, 越来越快, 转折骤停
    stop = STARTS["m20"] + TURN
    melody = [72, 74, 76, 79, 81, 79, 76, 74, 76, 79, 84, 81, 79, 76, 74, 72]
    chords = [(48, 55, 64), (53, 57, 65), (45, 52, 60), (43, 50, 59)]
    t, step = STARTS["m0"], 0
    while t < stop:
        bpm = 120 + 66 * (t - STARTS["m0"]) / (stop - STARTS["m0"]); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0: add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for m in (57, 60, 64): add(note(mtof(m), 3.5, "sin"), stop + 0.05, 0.10)   # 孤单的小调和弦
    for j, m in enumerate((76, 72, 69)): add(note(mtof(m), 1.2, "sin"), stop + 0.5 + j * 0.55, 0.07)
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.0, "sin"), STARTS["back"] + 0.6 + kk * 1.5 + jj * 0.12, 0.09)
    # ---- 第4章: 明亮轻快 (钢片琴 + 低音)
    t, step, c4 = STARTS["breeds"], 0, STARTS["end"]
    gl = [72, 76, 79, 84, 79, 76, 77, 81, 84, 81, 77, 74, 76, 79, 83, 79]
    while t < c4 - 0.1:
        add(note(mtof(gl[step % 16] + 12), 0.5, "sin", 5), t, 0.06)
        if step % 2 == 0: add(note(mtof(gl[step % 16]), 0.4, "tri", 8), t, 0.05)
        if step % 4 == 0: add(note(mtof([48, 53, 55, 48][(step // 4) % 4]), 0.7, "sin"), t, 0.11)
        t += 60 / 112 / 2; step += 1
    for kk, ch in enumerate([(64, 67, 72), (65, 69, 72, 77), (64, 67, 72, 76)]):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.2, "sin"), STARTS["end"] + kk * 1.3 + jj * 0.1, 0.09)
    # ---- 切场景 叮
    for name, _ in DURS[1:]:
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.11); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.09)
    # ---- 音效
    for j in range(2):   # 羊 咩
        k = tt(0.5); add(np.sin(2 * np.pi * np.cumsum(420 + 40 * np.sin(2 * np.pi * 9 * k)) / SR) * np.sin(np.pi * k / 0.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * k)), STARTS["wales"] + 1.6 + j * 1.7, 0.08)
    add(gliss(500, 900, 0.3, 3), STARTS["name"] + 2.0, 0.12)                          # cor+ci 合体
    for j in range(10): add(note(mtof(88 + (j * 5) % 12), 0.5, "sin"), STARTS["fairy"] + 0.3 + j * 0.35, 0.05)   # 精灵闪闪
    k = tt(1.2); add(np.sin(2 * np.pi * 110 * k) * np.sin(np.pi * k / 1.2), STARTS["lineage"] + 2.3, 0.12)          # 船笛
    k = tt(0.9); moo = np.sin(2 * np.pi * np.cumsum(110 + 25 * np.sin(np.pi * k / 0.9)) / SR)
    add(np.tanh(moo * 3) * np.sin(np.pi * k / 0.9), STARTS["job"] + 0.4, 0.12)
    add(noise_sweep(2.2, 120), STARTS["dodge"] + 1.2, 0.5)                              # 慢动作 呼——
    for j in range(3): add(gliss(300 + j * 80, 900 + j * 100, 0.5, 2), STARTS["gene"] + 0.4 + j * 0.8, 0.07)
    for j in (1.0, 1.7):
        k = tt(0.35); add(np.sin(2 * np.pi * (220 + 500 * k) * k) * np.exp(-k * 8), STARTS["m0"] + j, 0.2)
    add(gliss(600, 300, 0.5, 3), STARTS["m0"] + 2.4, 0.12)
    for j, name in enumerate(["m1", "m3", "kick", "m10", "m17", "m20"]):
        add(gliss(200 + j * 40, 900 + j * 150, 0.6, 1.5), STARTS[name] + 0.15, 0.22)
    k = tt(0.5); add(np.sin(2 * np.pi * (300 + 700 * k) * k) * np.exp(-k * 5), STARTS["m1"] + 0.7, 0.25)
    k = tt(0.5); add((np.sin(2 * np.pi * 80 * k) + 0.5 * rng.standard_normal(len(k)) * np.exp(-k * 40)) * np.exp(-k * 7), STARTS["kick"] + 1.2, 0.6)   # 踢中 咚
    for j in range(3):
        k = tt(0.4); add(np.sin(2 * np.pi * 50 * k) * np.exp(-k * 9), STARTS["m10"] + 0.35 + j * 0.7, 0.45)
    add(noise_sweep(2.0, 60), STARTS["m17"] + 0.4, 0.6)
    add(gliss(900, 220, 0.6, 1.5), STARTS["back"] + 0.1, 0.2)
    k = tt(0.9); add(np.sin(2 * np.pi * np.cumsum(300 + 500 * k / 0.9) / SR) * np.sin(np.pi * k / 0.9), STARTS["back"] + 2.0, 0.12)
    for j, m in enumerate((84, 88, 91, 96)): add(note(mtof(m), 1.0, "sin"), STARTS["royal"] + 2.5 + j * 0.08, 0.08)   # 皇冠 叮铃
    for j in (0.5, 2.6): add(noise_sweep(0.9, 6) * np.sin(2 * np.pi * 30 * tt(0.9)), STARTS["shed"] + j, 0.35)       # 抖毛 噗噜噜
    for j in range(6): add(note(mtof(72 + j * 2), 0.25, "tri", 10), STARTS["care"] + 1.3 + j * 0.26, 0.09)          # 上坡道 一步一个音
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
