#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快 (1年高潮), 切场景 叮, 每次踩下 “噗” 一声 (和画面同步),
呼噜声、伸爪 “叮铃”、满屏盖爪印的咚咚声; 科普段转温柔和弦, 夜晚段八音盒, 最后淡出."""
import json, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
STARTS, acc = {}, 0.0
DURS = {}
for n, d in TL["scenes"]:
    STARTS[n] = acc; DURS[n] = d; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig))
        if e > i0: out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "bell": s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dec = decay if decay is not None else (3.5 if kind != "sin" else 2.2)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * dec)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why1"]
    # 欢快段: C 大调, 越来越快
    melody = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 76, 74, 72, 74, 79]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = STARTS["title"], 0
    while t < calm - 0.15:
        prog = t / calm
        bpm = 112 + 70 * prog ** 1.5; beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.1, "sq"), t, 0.025 + 0.02 * prog)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 1 or t > STARTS["year1"]:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t, 0.035)
        t += beat; step += 1
    # 切场景: 叮 (温柔段轻一点)
    for name, _ in TL["scenes"][1:]:
        v = 0.12 if STARTS[name] < calm else 0.06
        add(note(mtof(96), 0.5, "sin"), STARTS[name], v); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, v * 0.85)
    # 每次踩下: 软软的 “噗” (下滑的低音 + 一点点噪声)
    for name, (s, rate, e) in TL["knead"].items():
        k = 0
        while s + k / rate < min(e, DURS[name]):
            t0 = STARTS[name] + s + k / rate
            d = tt(0.12); f = 220 * np.exp(-d * 9) + 90
            sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-d * 28)
            v = 0.32 if name in ("min1",) else 0.16 if name not in ("turn", "why1") else 0.11
            add(sig, t0, v)
            if name == "min10":   # 哆来咪发唆啦西哆: 每踩一下一个音
                add(note(mtof([72, 74, 76, 77, 79, 81, 83, 84][k % 8]), 0.35, "bell", 7), t0, 0.16)
            k += 1
    for name, dt in [("title", 1.3), ("min1", 0.95), ("min1", 2.1), ("min10", 1.9), ("hour1", 0.7), ("hour1", 2.0), ("day1", 0.9),
                     ("day1", 2.3), ("year1", 0.8), ("year1", 2.3), ("why1", 0.7), ("why1", 2.6), ("tip", 0.2), ("tip", 1.9),
                     ("turn", 1.6), ("turn", 3.7), ("end", 1.4)]:   # 对话气泡弹出: 啵
        k = tt(0.09); add(np.sin(2 * np.pi * (500 + 1400 * k / 0.09) * k) * np.exp(-k * 30), STARTS[name] + dt, 0.12 if STARTS[name] + dt < calm else 0.06)
    k = tt(0.25); add(np.sin(2 * np.pi * 1300 * k) * np.exp(-k * 8) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 18 * k))), STARTS["why2"] + 3.0, 0.0)
    k = tt(0.2); add(np.sin(2 * np.pi * (140 * np.exp(-k * 10)) * k) * np.exp(-k * 18), STARTS["why2"] + 3.0, 0.4)   # 盖章 咚
    # 猫从天而降落地 boing
    k = tt(0.5); add(np.sin(2 * np.pi * (180 + 400 * k) * k) * np.exp(-k * 7), STARTS["min1"] + 0.85, 0.25)
    # 呼噜声: 低频噪声, 跟着呼吸一进一出
    def purr(d):
        k = tt(d); base = np.convolve(rng.standard_normal(len(k)), np.ones(60) / 60, "same")
        am = (0.5 + 0.5 * np.sin(2 * np.pi * 26 * k)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * k)) ** 2
        return base * am * np.minimum(1, k / 0.3) * np.minimum(1, (d - k) / 0.3) * 6
    add(purr(DURS["hour1"] - 0.2), STARTS["hour1"] + 0.1, 0.5)
    add(purr(DURS["turn"] - 0.6), STARTS["turn"] + 0.3, 0.35)
    # 伸爪: 叮铃; 甩镜头: 嗖
    add(note(mtof(100), 0.4, "bell", 9), STARTS["day1"] + 0.5, 0.12); add(note(mtof(105), 0.4, "bell", 9), STARTS["day1"] + 0.58, 0.1)
    k = tt(0.35); add(np.convolve(rng.standard_normal(len(k)), np.ones(12) / 12, "same") * np.sin(np.pi * k / 0.35) ** 2, STARTS["day1"] + 1.6, 0.6)
    # 1 年: 爪印越盖越快 咚咚咚
    for i in range(90):
        t0 = STARTS["year1"] + 3.4 * np.sqrt(i / 90)
        k = tt(0.08); add(np.sin(2 * np.pi * (300 + 40 * (i % 5)) * k) * np.exp(-k * 45), t0, 0.07)
    # 铺毯子 噗通
    k = tt(0.3); add(np.sin(2 * np.pi * (120 * np.exp(-k * 6)) * k) * np.exp(-k * 12), STARTS["tip"] + 0.55, 0.35)
    # 温柔段: 慢和弦 (why1 → tip), 夜晚八音盒 (turn), 结尾 C 大调
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72), (64, 67, 72), (62, 65, 71), (60, 64, 67, 72)]
    t = calm; kk = 0
    while t < STARTS["turn"]:
        for jj, m in enumerate(soft[kk % len(soft)]): add(note(mtof(m), 3.0, "sin"), t + jj * 0.1, 0.085)
        add(note(mtof(soft[kk % len(soft)][-1] + 12), 1.2, "sin"), t + 0.95, 0.05)
        t += 1.85; kk += 1
    box = [79, 76, 72, 76, 74, 71, 67, 71, 72, 76, 79, 84, 81, 79, 76, 72]
    for i, m in enumerate(box):
        add(note(mtof(m), 1.4, "bell", 3.0), STARTS["turn"] + 0.2 + i * 0.36, 0.09)
        if i % 4 == 0:
            for c in [(48, 55, 64), (43, 50, 59), (45, 52, 60), (41, 48, 57)][i // 4]: add(note(mtof(c), 2.0, "sin"), STARTS["turn"] + 0.2 + i * 0.36, 0.06)
    for jj, ch in enumerate([(60, 64, 67, 72), (65, 69, 72, 77), (60, 64, 67, 72, 76)]):
        for ii, m in enumerate(ch): add(note(mtof(m), 3.0, "sin"), STARTS["end"] + jj * 1.3 + ii * 0.08, 0.08)
    for i, m in enumerate([84, 88, 91, 96]): add(note(mtof(m), 0.8, "bell", 4), STARTS["end"] + 0.3 + i * 0.15, 0.06)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
