#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 安静开场 → 轻快、逐渐加速 (但不过快) → 门开最热闹 → 户外轻松 → 总结转温柔和弦 → 夕阳只剩和弦 → 淡出.
音效: 切场景叮, 耳朵竖起 boing, 钥匙叮当, 开门咔哒 + 呼, 户外鸟叫, 嗅嗅."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.5), ("hear", 5.0), ("cue", 5.0), ("joy", 5.0), ("door", 5.0), ("sniff", 5.5),
        ("why", 6.0), ("back", 6.0), ("end", 4.5)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=3.5):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * decay)

    def noise_sweep(d, smooth=20):
        k = tt(d)
        return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same") * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # ---- 开场: 安静的八音盒 (狗在睡觉), "走" 之后进入正式节奏
    box = [79, 76, 72, 76, 79, 84, 79, 76]
    for k, m in enumerate(box):
        add(note(mtof(m), 1.2, "sin", 2.5), 0.2 + k * 0.55, 0.07)
    for m in (48, 55, 64):
        add(note(mtof(m), 4.5, "sin", 0.6), 0.1, 0.05)
    # ---- 主旋律: 从 hear+2.0 (狗醒) 到 why, BPM 104 → 128
    start, calm = STARTS["hear"] + 2.0, STARTS["why"]
    melody = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 81, 79, 76, 72]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = start, 0
    while t < calm - 0.2:
        u = (t - start) / (calm - start)
        bpm = 104 + 24 * min(1, u * 1.6); beat = 60 / bpm / 2
        outdoor = t >= STARTS["sniff"]
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        if not outdoor or step % 2 == 0: add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.025)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.075)
        if step % 4 == 0:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.28 if not outdoor else 0.18)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.035)
        t += beat; step += 1
    # ---- 切场景 叮
    for name in ["hear", "cue", "joy", "door", "sniff", "why", "back", "end"]:
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.11); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.09)
    # 耳朵一抖 + 竖起 boing
    k = tt(0.15); add(np.sin(2 * np.pi * (900 + 400 * k / 0.15) * k) * np.exp(-k * 25), STARTS["hear"] + 1.2, 0.2)
    k = tt(0.5); add(np.sin(2 * np.pi * (220 + 700 * k) * k) * np.exp(-k * 6), STARTS["hear"] + 2.0, 0.35)
    # 钥匙叮当
    for j in range(6):
        add(note(2400 + 300 * (j % 3), 0.15, "sin", 25), STARTS["cue"] + 2.0 + j * 0.07, 0.07)
    # 转圈 嗖嗖
    for j in range(4):
        add(noise_sweep(0.35, 12), STARTS["joy"] + 0.5 + j * 1.1, 0.25)
    # 开门 咔哒 + 呼
    k = tt(0.06); add(np.sin(2 * np.pi * 1400 * k) * np.exp(-k * 70), STARTS["door"] + 0.25, 0.45)
    add(noise_sweep(1.2, 30), STARTS["door"] + 0.7, 0.55)
    # 户外鸟叫
    for j, t0 in enumerate([STARTS["door"] + 2.0, STARTS["door"] + 3.6, STARTS["sniff"] + 0.8, STARTS["sniff"] + 2.9, STARTS["back"] + 1.0]):
        for q in range(3):
            k = tt(0.09); add(np.sin(2 * np.pi * (3200 + 900 * np.sin(k * 60)) * k) * np.sin(np.pi * k / 0.09), t0 + q * 0.12, 0.05)
    # 嗅嗅
    for j in range(8):
        add(noise_sweep(0.12, 6), STARTS["sniff"] + 0.4 + j * 0.55 + (j % 2) * 0.15, 0.18)
    # ---- 总结: 温柔和弦; 反转: 更慢更轻; 结尾 上行琶音
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72)]
    for kk in range(6):
        ch = soft[kk % 4]
        for jj, m in enumerate(ch): add(note(mtof(m), 3.0, "sin", 1.4), calm + kk * 1.5 + jj * 0.1, 0.09)
    warm = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67)]
    for kk in range(4):
        for jj, m in enumerate(warm[kk]): add(note(mtof(m), 3.2, "sin", 1.0), STARTS["back"] + kk * 1.5 + jj * 0.16, 0.085)
    for jj, m in enumerate([72, 76, 79, 84, 88]): add(note(mtof(m), 2.0, "sin", 1.6), STARTS["end"] + 0.2 + jj * 0.18, 0.07)
    for m in (48, 55, 64, 72): add(note(mtof(m), 4.0, "sin", 0.8), STARTS["end"] + 0.2, 0.06)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
