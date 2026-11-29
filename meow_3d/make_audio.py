#!/usr/bin/env python3
"""程序合成配乐 (无旁白). 段落时长和每一声“喵”都读 timeline.json, 和画面完全对齐.
欢快 → 越来越快越吵 → 吼出来 (闷响) 后一瞬安静 → 科普段可爱的小和弦 → 安慰段温柔和弦 + 呼噜声 → 淡出."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
STARTS, acc = {}, 0.0
for n, d in TL["scenes"]:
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

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "bell": s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dk = decay if decay is not None else (3.5 if kind != "sin" else 2.2)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * dk)

    def meow(size=1.0, base=520.0, soft=False):
        """合成猫叫: “m-e-o-w” 音高先升后降 + 颤音, 谐波通过两个随时间移动的共振峰 (像嘴巴张开再合上)."""
        d = 0.42 + 0.22 * size; t = tt(d); u = t / d
        f0 = base * (0.85 + 0.55 * np.sin(np.pi * np.clip(u * 1.15, 0, 1)) ** 1.5 - 0.25 * u) * (1 + 0.015 * np.sin(2 * np.pi * 7 * t))
        ph = 2 * np.pi * np.cumsum(f0) / SR
        open_ = np.sin(np.pi * np.clip(u * 1.1, 0, 1))                  # 嘴巴开合
        F1, F2 = 700 + 500 * open_, 1500 + 900 * open_
        s = np.zeros_like(t)
        for h in range(1, 14):
            fh = f0 * h
            g = np.exp(-((fh - F1) / 350) ** 2) + 0.7 * np.exp(-((fh - F2) / 500) ** 2) + 0.08 / h
            s += g * np.sin(h * ph)
        env = np.minimum(1, t / 0.04) * np.minimum(1, (d - t) / 0.12) * (0.6 + 0.4 * open_)
        s = s * env
        if soft: s = np.convolve(s, np.ones(6) / 6, "same")
        return s / (np.abs(s).max() + 1e-9)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    snap = STARTS["flood"] + 2.5
    melody = [72, 76, 79, 76, 77, 81, 79, 76, 74, 77, 76, 72, 74, 79, 76, 72]
    chords = [(48, 55, 64), (41, 48, 57), (43, 50, 59), (48, 55, 64)]
    t, step = 0.0, 0
    while t < snap:
        bpm = 116 + 64 * (t / snap) ** 1.3; beat = 60 / bpm / 2
        night = STARTS["night"] <= t < STARTS["flood"]
        add(note(mtof(melody[step % 16] - (12 if night else 0)), beat * 1.8, "sin"), t, 0.08 if night else 0.10)
        if not night: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.28)
        if step % 2 == 0 and not night:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat * 0.5, 0.04)
        t += beat; step += 1
    for name in ["morning", "breakfast", "meeting", "door", "night", "flood", "why", "comfort"]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.11); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.09)
    # 每一声喵
    for i, (name, lt, size) in enumerate(TL["meows"]):
        if name == "flood" and lt > 2.5: continue
        base = 480 + 90 * ((i * 37) % 5) / 4 + (60 if size < 0.7 else 0)
        add(meow(size, base, soft=size < 0.7), STARTS[name] + lt, 0.22 * min(1.4, size) * (0.55 if size < 0.7 else 1))
    for name, lt in TL["girlMeow"]:   # 我学猫叫回它: 更高更轻
        add(meow(0.7, 760, soft=True), STARTS[name] + lt, 0.12)
    k = tt(0.35); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 9) + 0.3 * rng.standard_normal(len(k)) * np.exp(-k * 25), snap, 0.6)  # 吼: 闷响
    k = tt(0.1); add(np.sin(2 * np.pi * 900 * k) * np.exp(-k * 40), STARTS["door"] + 0.35, 0.2)   # 开门 咔哒
    add(note(mtof(84), 0.3, "bell", 8), STARTS["meeting"] + 1.6, 0.06); add(note(mtof(79), 0.3, "bell", 8), STARTS["meeting"] + 1.75, 0.06)
    # 科普段: 可爱的拨弦小和弦
    why = STARTS["why"]
    for i, m in enumerate([72, 76, 79, 84, 79, 76, 77, 81, 84, 81, 79, 76]):
        add(note(mtof(m), 0.6, "bell", 4), why + 0.2 + i * 0.38, 0.06)
    for kk, ch in enumerate([(48, 55, 64), (53, 60, 69), (55, 62, 71), (48, 55, 64, 72)]):
        for jj, m in enumerate(ch): add(note(mtof(m), 1.6, "sin", 1.3), why + kk * 1.2 + jj * 0.06, 0.05)
    # 安慰段: 温柔和弦 + 八音盒 + 呼噜声
    cf = STARTS["comfort"]
    soft = [(57, 64, 69, 72), (53, 60, 65, 69), (55, 62, 67, 71), (48, 55, 64, 72), (53, 60, 69, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.6, "sin", 1.0), cf + kk * 1.2 + jj * 0.1, 0.06)
    for i, m in enumerate([76, 79, 84, 83, 79, 76, 77, 81, 84, 81, 79, 76, 74, 76, 79, 72]):
        add(note(mtof(m), 1.2, "bell", 3.0), cf + 2.8 + i * 0.3, 0.07)
    k = tt(3.0)
    purr = rng.standard_normal(len(k)); purr = np.convolve(purr, np.ones(40) / 40, "same")
    purr *= (0.5 + 0.5 * np.sin(2 * np.pi * 26 * k)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.45 * k)) ** 2 * np.minimum(1, k / 0.5) * np.minimum(1, (3 - k) / 0.6)
    add(purr / (np.abs(purr).max() + 1e-9), cf + 3.0, 0.18)
    end = STARTS["end"]
    for kk, ch in enumerate([(48, 55, 64, 72), (53, 60, 69, 72), (48, 55, 64, 67, 72)]):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.2, "sin", 1.0), end + kk * 1.4 + jj * 0.08, 0.06)
    fade, endi = int(1.2 * SR), int(TOTAL * SR)
    out[endi - fade:endi] *= np.linspace(1, 0, fade); out = out[:endi]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
