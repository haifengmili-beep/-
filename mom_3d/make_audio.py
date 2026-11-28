#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 轻快 → 越来越快越紧张 (问题气泡 啵啵啵) → 吼出来一声闷响 → 安静 (只剩钟表滴答)
→ 温柔和弦 → 反转段暖暖的八音盒 → 淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("eat", 3.4), ("cold", 3.2), ("when", 3.2), ("phone", 3.2), ("flood", 3.8),
        ("silence", 4.4), ("past", 6.2), ("why", 4.4), ("turn", 5.6), ("end", 5.0)]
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

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "bell": s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dk = decay if decay is not None else (3.5 if kind != "sin" else 2.2)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * dk)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    snap = STARTS["flood"] + 2.5
    melody = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 76, 74, 72, 69, 67]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < snap:
        bpm = 112 + 70 * (t / snap) ** 1.3; beat = 60 / bpm / 2
        tense = t > STARTS["flood"]
        add(note(mtof(melody[step % 16] + (1 if tense and step % 3 == 0 else 0)), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025 + (0.02 if tense else 0))
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if step % 2 == 0 or tense:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat * 0.5, 0.04)
        t += beat; step += 1
    for name in ["eat", "cold", "when", "phone", "flood", "past", "why", "turn"]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    add(note(mtof(72), 0.8, "sin"), STARTS["silence"], 0.08)              # 安静段: 低低的一声
    # 每次妈妈开口: 小小的 "啵" 气泡声
    for name, t0 in [("eat", 0.3), ("cold", 0.2), ("when", 0.2), ("phone", 0.2)]:
        k = tt(0.12); add(np.sin(2 * np.pi * (500 + 900 * k) * k) * np.exp(-k * 25), STARTS[name] + t0, 0.25)
    for i in range(12):   # 问题气泡满屏, 啵啵啵越来越高
        k = tt(0.1); add(np.sin(2 * np.pi * (420 + 40 * i + 1200 * k) * k) * np.exp(-k * 30), STARTS["flood"] + 0.15 + i * 0.18, 0.22)
    k = tt(0.35); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 9) + 0.3 * rng.standard_normal(len(k)) * np.exp(-k * 25), snap, 0.6)  # 吼: 闷响
    k = tt(0.1); add(np.sin(2 * np.pi * 900 * k) * np.exp(-k * 40), STARTS["when"] + 2.4, 0.3)   # 关门
    for j in range(9):   # 钟表滴答
        tk = STARTS["flood"] + 3.0 + j * 0.5
        k = tt(0.03); add(np.sin(2 * np.pi * (2400 if j % 2 else 1900) * k) * np.exp(-k * 160), tk, 0.18)
    # 解释段: 温柔和弦; 反转段: 八音盒旋律; 结尾和弦
    soft = [(57, 64, 69, 72), (53, 60, 65, 69), (55, 62, 67, 71), (52, 59, 64, 67)]
    # 回忆段: 慢慢的八音盒 (摇篮曲感) + 暖和弦, 每个“为什么”一声小铃
    past = STARTS["past"]
    lull = [79, 76, 77, 79, 72, 74, 76, 72, 77, 76, 74, 72, 71, 72, 74, 76, 79, 72]
    for i, m in enumerate(lull): add(note(mtof(m), 1.4, "bell", 2.5), past + 0.15 + i * 0.33, 0.08)
    for kk, ch in enumerate([(48, 55, 64), (45, 52, 60), (41, 48, 57, 65), (43, 50, 55, 59), (48, 55, 60, 64)]):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.4, "sin", 1.0), past + kk * 1.25 + jj * 0.1, 0.06)
    for i in range(4): add(note(mtof(88), 0.5, "bell", 5), past + 0.3 + i * 1.0, 0.06)
    calm = STARTS["why"]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.6, "sin", 1.2), calm + kk * 1.2 + jj * 0.1, 0.07)
    box_mel = [76, 79, 84, 83, 79, 76, 77, 81, 84, 81, 79, 76, 74, 76, 79, 72]
    turn = STARTS["turn"]
    for i, m in enumerate(box_mel):
        add(note(mtof(m), 1.2, "bell", 3.0), turn + 0.2 + i * 0.3, 0.09)
    warm = [(48, 55, 64, 67), (53, 60, 65, 69), (55, 62, 67, 71), (48, 55, 64, 72), (53, 60, 69, 72), (48, 55, 64, 72)]
    for kk, ch in enumerate(warm):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.4, "sin", 1.0), turn + kk * 1.45 + jj * 0.08, 0.06)
    for i in range(6):   # 爱心 叮叮
        add(note(mtof(91 + (i % 3) * 3), 0.4, "bell", 6), turn + 2.6 + i * 0.22, 0.05)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
