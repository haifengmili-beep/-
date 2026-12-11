#!/usr/bin/env python3
"""程序合成配乐 (无旁白). 音乐的拍子 = 猫爪按下的时刻:
每次踩下去就是一个音符 + 一声软软的“噗”, 所以猫踩得越快 (timeline.json 里每段的 hz), 音乐就越快;
1 年段最快最满, 科普段转温柔, 夜晚段踩得慢、音乐也慢下来, 最后淡出.
按下时刻和 scene.js / lib.js 用同一个公式: t = (0.75 + 0.5*m) / hz."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
STARTS, DUR, HZ, ORDER, acc = {}, {}, {}, [], 0.0
for name, d, hz in TL["scenes"]:
    STARTS[name] = acc; DUR[name] = d; HZ[name] = hz; ORDER.append(name); acc += d
TOTAL = acc
SR = 44100
FREE_STEP = {"title": 0.5, "paw": 0.45, "end": 0.5}   # 没在踩的段落用固定拍子
CALM = {"kitten", "paw", "tips"}


def beats():
    """[(时间, 段落名, 是否是爪子按下, 第几只爪 0/1)]"""
    out = []
    for name in ORDER:
        s0, s1, hz = STARTS[name], STARTS[name] + DUR[name], HZ[name]
        if hz > 0:
            m = int(np.ceil(s0 * hz * 2 - 1.5))
            while True:
                t = (0.75 + 0.5 * m) / hz
                if t >= s1: break
                if t >= s0: out.append((t, name, True, m % 2))
                m += 1
        else:
            t = s0
            while t < s1 - 1e-6: out.append((t, name, False, 0)); t += FREE_STEP[name]
    return out


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n or i0 < 0: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=3.0):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "bell": s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.008) * np.exp(-t * decay)

    lowpass = lambda x, k=30: np.convolve(x, np.ones(k) / k, "same")
    def noise_sweep(d, smooth=20):
        k = tt(d); return lowpass(rng.standard_normal(len(k)), smooth) * np.sin(np.pi * k / d) ** 2
    def puff(t, v):   # 爪子按下: 软软的“噗”
        k = tt(0.12)
        add(lowpass(rng.standard_normal(len(k)), 60) * np.exp(-k * 35) * 3 + np.sin(2 * np.pi * (150 * np.exp(-k * 10)) * k) * np.exp(-k * 30) * 0.6, t, v)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    # 旋律: 左爪低一点, 右爪高一点 (“左一下, 右一下”)
    happy = [72, 76, 74, 79, 76, 81, 79, 84, 77, 81, 79, 76, 74, 79, 76, 72]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    calm_mel = [76, 72, 74, 67, 72, 69, 71, 67]
    calm_ch = [(60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62)]
    box_mel = [79, 76, 72, 76, 74, 71, 67, 72]
    B = beats()
    for k, (t, name, press, paw) in enumerate(B):
        nxt = B[k + 1][0] if k + 1 < len(B) else t + 0.5
        step = max(0.15, nxt - t)
        i = k
        if name in CALM:
            m = calm_mel[i % 8]
            add(note(mtof(m), step * 3, "bell", 2.2), t, 0.075)
            if i % 4 == 0:
                for j, mm in enumerate(calm_ch[(i // 4) % 4]): add(note(mtof(mm), step * 5, "sin", 1.0), t + j * 0.03, 0.05)
                add(note(mtof(calm_ch[(i // 4) % 4][0] - 24), step * 4, "sin", 1.2), t, 0.13)
            if press: puff(t, 0.16)
        elif name == "night":
            m = box_mel[i % 8]
            add(note(mtof(m), 1.6, "bell", 2.0), t, 0.07 * (1 - 0.4 * (t - STARTS["night"]) / DUR["night"]))
            if i % 4 == 0:
                for mm in chords[(i // 4) % 4]: add(note(mtof(mm + 12), 2.4, "sin", 0.9), t, 0.04)
            if press and t < STARTS["night"] + 3.2: puff(t, 0.14 * (1 - (t - STARTS["night"]) / 3.2))
        elif name == "end":
            pass
        else:   # 开场 → 1 年: 欢快, 越踩越快
            m = happy[i % 16] - (0 if paw else 0)
            add(note(mtof(m - (5 if press and paw == 0 else 0)), step * 1.8, "sin", 2.6), t, 0.09)
            add(note(mtof(m + 12), step * 1.0, "sq", 5), t, 0.018)
            if i % 4 == 0:
                for mm in chords[(i // 4) % 4]: add(note(mtof(mm), step * 4.5, "tri", 1.6), t, 0.045)
            if i % 2 == 0: add(note(mtof(chords[(i // 4) % 4][0] - 12), step * 2, "sin", 3), t, 0.15)
            kk = tt(0.13); add(np.sin(2 * np.pi * (85 * np.exp(-kk * 20)) * kk * 6) * np.exp(-kk * 28), t, 0.18 if press else 0.12)
            if press: puff(t, 0.22 if name in ("min1", "min10") else 0.15)
            if name == "day" and press and t < STARTS["day"] + 2.0:   # 爪尖 咔
                kc = tt(0.03); add(np.sin(2 * np.pi * 3200 * kc) * np.exp(-kc * 160), t + 0.01, 0.1)
            if name in ("week", "year"):                              # 加 hi-hat (拍子中间)
                add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t + step / 2, 0.04)
            if name == "year": add(note(mtof(m + 7), step * 1.2, "sin", 4), t + step / 2, 0.04)

    # ---------------- 音效
    for name in ORDER[1:]:                                      # 切场景: 轻“叮”
        add(note(mtof(93), 0.6, "bell", 4), STARTS[name], 0.06)
    k = tt(0.25); add(np.sin(2 * np.pi * (140 * np.exp(-k * 8)) * k) * np.exp(-k * 14), STARTS["title"] + 0.65, 0.5)   # 落地 咚
    add(noise_sweep(0.4), STARTS["title"] + 0.2, 0.15)
    def boing(t0, v=0.2, f0=300, f1=700):                       # 气泡弹出的小 boing
        k = tt(0.25); add(np.sin(2 * np.pi * (f0 + (f1 - f0) * k / 0.25) * k) * np.exp(-k * 12), t0, v)
    for nm, dt in [("title", 1.0), ("title", 1.8), ("min1", 0.4), ("min10", 0.6), ("hour", 2.2), ("week", 0.3), ("week", 1.9),
                   ("year", 2.4), ("kitten", 0.4), ("kitten", 2.5), ("tips", 0.3), ("tips", 2.6), ("night", 0.5), ("end", 1.4)]:
        boing(STARTS[nm] + dt, 0.07)
    k = tt(0.55)   # 第 1 天: 她“嘶——”, 然后猫“？”
    add(lowpass(rng.standard_normal(len(k)), 3) * np.sin(np.pi * k / 0.55) * 0.5, STARTS["day"] + 2.1, 0.22)
    k = tt(0.35); add(np.sin(2 * np.pi * (500 + 900 * k) * k) * np.exp(-k * 4), STARTS["day"] + 2.05, 0.12)
    boing(STARTS["day"] + 3.1, 0.12, 400, 900)
    for j in range(3): add(note(mtof(88 + j * 4), 0.4, "bell", 6), STARTS["week"] + 0.3 + j * 0.08, 0.06)   # 上岗证 叮叮叮
    add(noise_sweep(0.8), STARTS["year"] + 0.05, 0.28)          # 时间飞逝 嗖
    for j in range(11):                                         # 日历翻页
        add(noise_sweep(0.07, 6), STARTS["year"] + (j + 1) / 12 * DUR["year"] * 0.85, 0.22)
    for j in range(3):                                          # 气味腺闪光
        add(note(mtof(96 + j * 3), 0.6, "bell", 5), STARTS["paw"] + 0.3 + j * 0.12, 0.05)
    k = tt(0.3); add(np.sin(2 * np.pi * (110 * np.exp(-k * 6)) * k) * np.exp(-k * 12), STARTS["paw"] + 2.5, 0.5)  # 按到毯子上
    add(noise_sweep(0.3, 40), STARTS["paw"] + 2.35, 0.2)
    k = tt(0.2); add(lowpass(rng.standard_normal(len(k)), 8) * np.exp(-k * 25) * 2 + np.sin(2 * np.pi * 90 * k) * np.exp(-k * 20), STARTS["paw"] + 3.4, 0.35)  # 盖章 砰
    for j in range(3):                                          # 清单逐条弹出
        add(note(mtof(84 + j * 2), 0.3, "sin", 8), STARTS["tips"] + 1.2 + j * 0.45, 0.12)
    def purr(t0, d, vol):   # 呼噜: 约 25Hz 起伏的低频噪声
        k = tt(d)
        s = lowpass(rng.standard_normal(len(k)), 120) * (0.55 + 0.45 * np.sin(2 * np.pi * 24 * k))
        add(s * np.minimum(1, k / 0.4) * np.minimum(1, (d - k) / 0.5) * 6, t0, vol)
    purr(STARTS["hour"] + 0.3, DUR["hour"] - 0.4, 0.33)
    purr(STARTS["night"] + 2.6, DUR["night"] - 2.7, 0.26)
    for jj, mm in enumerate([60, 64, 67, 72, 76]):              # 结尾: 上行琶音 + 长和弦
        add(note(mtof(mm), 2.0, "bell", 2.0), STARTS["end"] + 0.1 + jj * 0.14, 0.08)
    for mm in (48, 60, 64, 67, 72): add(note(mtof(mm), 3.8, "sin", 0.8), STARTS["end"] + 0.8, 0.06)

    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL, "beats", len(beats()))
