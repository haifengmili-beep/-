#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快越紧张; 吹风机嗡嗡声随档位升高; 切场景 叮; 甩水/汪/咻;
解释段转温柔和弦, 反转段温暖, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("bath", 3.4), ("lv1", 3.2), ("lv2", 3.2), ("lv3", 3.2), ("lv4", 3.4), ("lv5", 3.8),
        ("why", 3.2), ("ear", 3.8), ("face", 3.4), ("heat", 3.6), ("hold", 3.4), ("wet", 3.6),
        ("step1", 3.6), ("step2", 3.8), ("step3", 3.6), ("step4", 3.8), ("end", 3.6)]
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

    def lowpass(x, k):
        return np.convolve(x, np.ones(k) / k, "same")

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 76, 74, 72, 69, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 112 + 64 * (t / calm); beat = 60 / bpm / 2
        tense = t >= STARTS["lv5"]
        m = melody[step % 16] - (1 if tense and step % 4 == 2 else 0)
        add(note(mtof(m), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(m + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for c in chords[(step // 8) % 4]: add(note(mtof(c), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in [n for n, _ in DURS[1:]]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    # 甩水: 一串水花声
    for j in range(14):
        k = tt(0.09); add(lowpass(rng.standard_normal(len(k)), 6) * np.exp(-k * 40), STARTS["bath"] + 0.95 + j * 0.095, 0.35)
    # 吹风机嗡嗡: 每档更响、音更高; 温柔段又回到小风
    def dryer(t0, dur, lvl):
        k = tt(dur)
        hum = sum(np.sin(2 * np.pi * (95 + lvl * 28) * h * k) / h for h in (1, 2, 3))
        air = lowpass(rng.standard_normal(len(k)), max(2, 14 - lvl * 2))
        env = np.minimum(1, k / 0.25) * np.minimum(1, (dur - k) / 0.15)
        return (hum * 0.25 + air * (0.6 + lvl * 0.25)) * env
    add(dryer(0.4, 2.8, 1), STARTS["lv1"], 0.05)
    for name, lvl in [("lv2", 2), ("lv3", 3), ("lv4", 4), ("lv5", 5)]:
        add(dryer(0.0, dict(DURS)[name], lvl), STARTS[name], 0.045 + lvl * 0.012)
    add(dryer(0.0, 3.4, 2), STARTS["ear"] + 0.3, 0.03)
    add(dryer(0.0, 3.4, 3), STARTS["face"], 0.03)
    add(dryer(0.0, 3.6, 3), STARTS["heat"], 0.025)
    add(dryer(0.0, 1.2, 1), STARTS["step2"] + 2.6, 0.03)
    add(dryer(0.0, 3.6, 1), STARTS["step3"], 0.03)
    add(dryer(0.0, 3.8, 1), STARTS["step4"], 0.03)
    # 原因④: 小狗呜呜两声; 毛巾 擦擦擦
    for j in range(2):
        k = tt(0.45); add(np.sin(2 * np.pi * np.cumsum(900 - 300 * k) / SR) * np.sin(np.pi * k / 0.45), STARTS["hold"] + 0.6 + j * 0.8, 0.08)
    for j in range(10):
        k = tt(0.12); add(lowpass(rng.standard_normal(len(k)), 3) * np.sin(np.pi * k / 0.12), STARTS["step1"] + 0.3 + j * 0.33, 0.12)
    # 温音提示: 每招一个小铃
    for name in ["step1", "step2", "step3", "step4"]:
        add(note(mtof(91), 0.8, "sin"), STARTS[name] + 0.3, 0.05)
    # 汪汪 (第3档冲风咬)
    for j in range(5):
        k = tt(0.16); f = 520 - 900 * k
        add(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-k * 14) * 0.6, STARTS["lv3"] + 0.75 + j * 0.42, 0.18)
    # 咻 (疯跑): 快速掠过
    for j in range(3):
        k = tt(0.5); add(lowpass(rng.standard_normal(len(k)), 4) * np.sin(np.pi * k / 0.5) ** 2, STARTS["lv4"] + 0.3 + j * 0.95, 0.4)
    # 最大档: 重低音 boom + 发抖颤音
    k = tt(0.8); add(np.sin(2 * np.pi * (60 * np.exp(-k * 2)) * k) * np.exp(-k * 3), STARTS["lv5"], 0.5)
    k = tt(2.2); add(np.sin(2 * np.pi * 660 * k + 3 * np.sin(2 * np.pi * 9 * k)) * np.exp(-k * 1.2), STARTS["lv5"] + 1.7, 0.04)
    # 温柔和弦 (解释 + 反转) + 结尾小铃
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    kk = 0
    while calm + kk * 1.9 < TOTAL - 0.5:   # 温柔和弦一直铺到结尾
        for jj, m in enumerate(soft[kk % len(soft)]):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.9 + jj * 0.12, 0.09)
        if kk % 2 == 0: add(note(mtof(soft[kk % len(soft)][-1] + 12), 1.0, "sin"), calm + kk * 1.9 + 0.95, 0.04)
        kk += 1
    for j, m in enumerate([84, 88, 91, 96]):
        add(note(mtof(m), 1.2, "sin"), STARTS["end"] + 0.2 + j * 0.18, 0.06)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
