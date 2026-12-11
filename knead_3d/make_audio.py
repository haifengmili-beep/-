#!/usr/bin/env python3
"""程序合成配乐 (无旁白). 节奏比上一版慢 (约 96 BPM):
第一幕轻快 → 第二幕逐渐加料, 1 年段最满 → 科普段转温柔和弦 → 夜晚段八音盒 → 结尾淡出.
踩奶的“噗”声和画面里每次爪子按下的时刻对齐 (scene.js 里同一个公式)."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
STARTS, DUR, HZ, acc = {}, {}, {}, 0.0
for name, d, hz in TL["scenes"]:
    STARTS[name] = acc; DUR[name] = d; HZ[name] = hz; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "bell": s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
        dk = decay if decay is not None else (3.0 if kind != "sin" else 2.0)
        return s * np.minimum(1, t / 0.012) * np.exp(-t * dk)

    def lowpass(x, k=30):
        return np.convolve(x, np.ones(k) / k, "same")

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return lowpass(rng.standard_normal(len(k)), smooth) * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["kitten"]
    # ---------------- 第一、二幕: 轻快主题, 96 → 112 BPM, 1 年段加 hi-hat
    melody = [72, 76, 79, 76, 74, 77, 81, 77, 76, 79, 84, 79, 77, 74, 72, -1]
    chords = [(48, 55, 64), (50, 57, 65), (45, 52, 60), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.3:
        bpm = 96 + 16 * clamp01((t - STARTS["hour"]) / (STARTS["kitten"] - STARTS["hour"]))
        beat = 60 / bpm / 2
        year = STARTS["year"] <= t < calm
        m = melody[step % 16]
        if m > 0 and step % 2 == 0 or (year and m > 0):
            add(note(mtof(m), beat * 2.5, "sin"), t, 0.085)
        if step % 4 == 0:
            for mm in chords[(step // 8) % 4]: add(note(mtof(mm), beat * 5, "tri", 1.6), t, 0.05)
            add(note(mtof(chords[(step // 8) % 4][0] - 12), beat * 4, "sin", 2.5), t, 0.16)   # bass
        if step % 4 == 0 and t > STARTS["min1"]:
            k = tt(0.14); add(np.sin(2 * np.pi * (80 * np.exp(-k * 20)) * k * 6) * np.exp(-k * 28), t, 0.22)  # 软 kick
        if year and step % 2 == 1:
            add(rng.standard_normal(int(0.035 * SR)) * np.exp(-tt(0.035) * 90), t, 0.035)
        t += beat; step += 1
    # ---------------- 第三幕: 温柔和弦 (科普段) → 八音盒 (夜晚) → 结尾
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (59, 62, 67), (57, 60, 64), (65, 69, 72), (64, 67, 72), (62, 65, 71)]
    t, kk = calm, 0
    while t < STARTS["night"] - 0.2:
        for jj, mm in enumerate(soft[kk % len(soft)]):
            add(note(mtof(mm), 3.2, "sin", 1.1), t + jj * 0.1, 0.07)
        add(note(mtof(soft[kk % len(soft)][0] - 24), 3.0, "sin", 1.0), t, 0.12)
        t += 2.4; kk += 1
    box_mel = [79, 76, 72, 76, 79, 84, 83, 79, 77, 74, 71, 74, 72, -1, -1, -1]
    t, step = STARTS["night"], 0
    while t < STARTS["end"]:
        m = box_mel[step % 16]
        if m > 0: add(note(mtof(m), 1.6, "bell", 2.4), t, 0.07)
        if step % 4 == 0:
            for mm in [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)][(step // 4) % 4]: add(note(mtof(mm), 2.6, "sin", 1.2), t, 0.05)
        t += 0.42; step += 1
    for jj, mm in enumerate([60, 64, 67, 72, 76]):       # 结尾: 上行琶音 + 长和弦
        add(note(mtof(mm), 2.0, "bell", 2.0), STARTS["end"] + 0.2 + jj * 0.16, 0.08)
    for mm in (48, 60, 64, 67, 72): add(note(mtof(mm), 4.5, "sin", 0.7), STARTS["end"] + 1.0, 0.06)

    # ---------------- 音效
    for name in list(STARTS)[1:]:                         # 切场景: 轻“叮”
        add(note(mtof(93), 0.6, "bell", 4), STARTS[name], 0.06)
    k = tt(0.25); add(np.sin(2 * np.pi * (140 * np.exp(-k * 8)) * k) * np.exp(-k * 14), STARTS["title"] + 0.9, 0.5)  # 落地 咚
    add(noise_sweep(0.5), STARTS["title"] + 0.3, 0.15)

    def knead_sfx(name, t0=0.0, t1=None, vol=0.25, click=False, fade=False):
        hz, s0 = HZ[name], STARTS[name]; t1 = DUR[name] if t1 is None else t1
        m = int(np.ceil((s0 + t0) * hz * 2 - 1.5))
        while True:
            tp = (0.75 + 0.5 * m) / hz; m += 1
            if tp < s0 + t0: continue
            if tp > s0 + t1: break
            v = vol * (1 - (tp - s0 - t0) / (t1 - t0) if fade else 1)
            k = tt(0.12)   # 软软的“噗”: 低通噪声 + 低音
            add(lowpass(rng.standard_normal(len(k)), 60) * np.exp(-k * 35) * 3 + np.sin(2 * np.pi * 180 * k) * np.exp(-k * 40) * 0.4, tp, v)
            if click: kc = tt(0.03); add(np.sin(2 * np.pi * 3200 * kc) * np.exp(-kc * 160), tp + 0.01, v * 0.5)
    knead_sfx("min1", 0.3, vol=0.18); knead_sfx("min1", 2.6, vol=0.32)
    knead_sfx("hour", 0.0, vol=0.18)
    knead_sfx("day", 0.0, 2.8, vol=0.3, click=True); knead_sfx("day", 2.8, vol=0.12)
    knead_sfx("year", 0.0, vol=0.14)
    knead_sfx("kitten", 0.3, vol=0.16)
    knead_sfx("tips", 1.5, vol=0.16)
    knead_sfx("night", 0.0, 4.2, vol=0.16, fade=True)

    def purr(t0, d, vol):   # 呼噜: 约 25Hz 起伏的低频噪声
        k = tt(d)
        s = lowpass(rng.standard_normal(len(k)), 120) * (0.55 + 0.45 * np.sin(2 * np.pi * 24 * k)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.55 * k))
        env = np.minimum(1, k / 0.5) * np.minimum(1, (d - k) / 0.6)
        add(s * env * 6, t0, vol)
    purr(STARTS["hour"] + 0.5, DUR["hour"] - 0.6, 0.35)
    purr(STARTS["night"] + 3.4, DUR["night"] - 3.5, 0.28)
    purr(STARTS["kitten"] + 1.0, DUR["kitten"] - 1.2, 0.12)
    k = tt(0.55)   # 第 1 天: 她“嘶——”
    add(lowpass(rng.standard_normal(len(k)), 3) * np.sin(np.pi * k / 0.55) * 0.5, STARTS["day"] + 3.0, 0.25)
    k = tt(0.35); add(np.sin(2 * np.pi * (500 + 900 * k) * k) * np.exp(-k * 4), STARTS["day"] + 2.85, 0.12)
    add(noise_sweep(0.9), STARTS["year"] + 0.05, 0.3)    # 时间飞逝 嗖
    for j in range(11):                                   # 日历翻页
        add(noise_sweep(0.07, 6), STARTS["year"] + (j + 1) / 12 * DUR["year"] * 0.85, 0.25)
    for j in range(3):                                    # 气味腺闪光
        add(note(mtof(96 + j * 3), 0.6, "bell", 5), STARTS["paw"] + 0.8 + j * 0.12, 0.05)
    k = tt(0.3); add(np.sin(2 * np.pi * (110 * np.exp(-k * 6)) * k) * np.exp(-k * 12), STARTS["paw"] + 3.8, 0.5)  # 按到毯子上
    add(noise_sweep(0.35, 40), STARTS["paw"] + 3.65, 0.2)
    for j in range(3):                                    # 清单逐条弹出
        add(note(mtof(84 + j * 2), 0.3, "sin", 8), STARTS["tips"] + 1.8 + j * 0.6, 0.12)

    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


def clamp01(x): return max(0.0, min(1.0, x))


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
