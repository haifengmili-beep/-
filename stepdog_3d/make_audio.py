#!/usr/bin/env python3
"""程序合成配乐 (无旁白).
开场轻快 → 踩脚 "嗷呜" + 音乐急停 → 五个错误段越来越快越紧张 (心跳 / 低音 / 急推 "咚") → 高潮乱成一团 (亲亲 "啵") →
科普段一切停下转温柔和弦 → 倒带音效 → 反转段轻快温柔 → 肉干 "咔嚓" → 结尾淡出.
"""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("step", 3.4), ("crouch", 3.2), ("stare", 3.0), ("grab", 3.0), ("mumble", 3.0),
        ("climax", 3.8), ("why", 4.8), ("right", 5.0), ("treat", 4.6), ("end", 3.6)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(19)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (decay or (3.5 if kind != "sin" else 2.2)))

    def glide(f0, f1, d, harm=0.35):
        k = tt(d); f = f0 + (f1 - f0) * (k / d); ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + harm * np.sin(2 * ph)) * np.sin(np.pi * k / d) ** 0.6

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    # ---------------- 1) 开场: 轻快的散步小调 (title + step 前 1.7 秒)
    mel = [72, 76, 79, 76, 77, 74, 76, 72]
    t, step = 0.0, 0
    stop = STARTS["step"] + 1.65
    while t < stop:
        beat = 60 / 118 / 2
        add(note(mtof(mel[step % 8]), beat * 1.7, "sin"), t, 0.10)
        if step % 4 == 0:
            for m in [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)][(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.07)
        if step % 2 == 0: add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t, 0.03)
        t += beat; step += 1
    # 慢动作: 低沉的 "嗡——" 下滑
    add(glide(220, 110, 0.55, 0.6) * 0.8, STARTS["step"] + 1.15, 0.12)
    # 踩到: 闷响 + 嗷呜 (高音滑下来)
    hit = STARTS["step"] + 1.85
    k = tt(0.25); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 14), hit, 0.6)
    add(glide(1250, 700, 0.18, 0.5), hit + 0.02, 0.32); add(glide(1100, 520, 0.42, 0.5), hit + 0.2, 0.3)
    add(glide(1150, 600, 0.35, 0.5), STARTS["right"] + 0.9 + (1.75 - 0.6) / 1.3, 0.2)   # 重演那一下 (轻一点)

    # ---------------- 2) 五个错误: 越来越快的紧张节拍 (低音脉冲 + 心跳 + 不和谐小三度)
    t0, t1 = STARTS["crouch"], STARTS["why"]
    t = t0; i = 0
    while t < t1 - 0.05:
        u = (t - t0) / (t1 - t0)
        bpm = 120 + 90 * u; beat = 60 / bpm
        add(note(mtof(40 + (i % 2) * 3), beat * 0.9, "sq", 6), t, 0.10 + 0.06 * u)          # 低音 E-G
        add(note(mtof(76 + (i % 4 == 3) * 1), beat * 0.5, "sin", 8), t + beat / 2, 0.035 + 0.03 * u)
        if i % 2 == 0:   # 心跳 (咚-咚)
            for dt, v in [(0, 0.45), (0.14, 0.3)]:
                k = tt(0.18); add(np.sin(2 * np.pi * 55 * k) * np.exp(-k * 22), t + dt, v * (0.6 + 0.6 * u))
        t += beat; i += 1
    # 段内音效
    add(np.convolve(rng.standard_normal(int(0.5 * SR)), np.ones(25) / 25, "same") * np.sin(np.pi * tt(0.5) / 0.5) ** 2, STARTS["crouch"] + 1.0, 0.35)   # 猛蹲下: 呼——
    k = tt(0.35); add(np.sin(2 * np.pi * 48 * k) * np.exp(-k * 9), STARTS["crouch"] + 1.18, 0.5)
    add(np.sin(2 * np.pi * 330 * tt(1.9)) * np.linspace(0, 1, len(tt(1.9))) ** 2 * (1 + 0.5 * np.sin(2 * np.pi * 7 * tt(1.9))), STARTS["stare"], 0.05)  # 盯——: 越来越响的尖音
    k = tt(0.5); add(np.sin(2 * np.pi * (60 + 500 * np.exp(-k * 10)) * k) * np.exp(-k * 6), STARTS["grab"] + 1.5, 0.45)   # 急推: 咚!
    for j in range(6):   # 低声念叨: 低沉含糊的 "咕噜" 音节
        add(glide(150 + 20 * (j % 3), 120, 0.2, 0.8), STARTS["mumble"] + 0.2 + j * 0.25, 0.18)
    for j in range(7):   # 小狗爪子 哒哒哒 跑走
        k = tt(0.04); add(np.sin(2 * np.pi * 1800 * k) * np.exp(-k * 120), STARTS["mumble"] + 1.95 + j * 0.11, 0.16)
    # 高潮: 冲过去 + 亲亲 啵啵啵 + 嘈杂
    add(np.convolve(rng.standard_normal(int(0.6 * SR)), np.ones(12) / 12, "same") * np.sin(np.pi * tt(0.6) / 0.6) ** 2, STARTS["climax"] + 1.25, 0.3)
    for j in range(7):
        k = tt(0.09); add(np.sin(2 * np.pi * (900 + 700 * k / 0.09) * k) * np.exp(-k * 35), STARTS["climax"] + 1.85 + j * 0.27, 0.22)
    add(glide(900, 1500, 0.25, 0.3), STARTS["climax"] + 2.0, 0.12)   # 小狗 "呜?"
    k = tt(0.6); add(np.sin(2 * np.pi * (250 + 600 * k) * k) * np.exp(-k * 5), STARTS["climax"] + 2.9, 0.25)   # boing

    # 切场景 叮
    for name in ["step", "crouch", "stare", "grab", "mumble", "climax", "why", "right", "treat", "end"]:
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

    # ---------------- 3) 科普: 突然安静, 温柔和弦 + 八音盒
    calm = STARTS["why"]
    soft = [(60, 64, 67), (57, 60, 64), (53, 57, 60, 65), (55, 59, 62, 67)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.6, "sin"), calm + kk * 1.2 + jj * 0.1, 0.07)
    for j, m in enumerate([79, 76, 72, 74, 76, 79, 81, 79]):
        add(note(mtof(m), 0.6, "sin", 4), calm + 0.3 + j * 0.55, 0.05)

    # ---------------- 4) 倒带
    r0 = STARTS["right"]
    k = tt(0.85); add(np.sin(2 * np.pi * np.cumsum(1400 - 1100 * (k / 0.85)) / SR) * 0.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * k)), r0, 0.12)
    add(rng.standard_normal(len(k)) * 0.15 * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * k)), r0, 0.25)

    # ---------------- 5) 反转 + 肉干 + 结尾: 轻快温柔的大调
    mel2 = [76, 79, 84, 79, 81, 77, 79, 76, 74, 76, 77, 79, 76, 74, 72, 72]
    chords2 = [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)]
    t, step = r0 + 0.9, 0
    while t < TOTAL - 0.3:
        beat = 60 / 104 / 2
        add(note(mtof(mel2[step % 16]), beat * 1.9, "sin"), t, 0.08)
        if step % 4 == 0:
            for m in chords2[(step // 8) % 4]: add(note(mtof(m), beat * 4.2, "tri", 2.5), t, 0.06)
        if step % 4 == 2: add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 90), t, 0.025)
        t += beat; step += 1
    # 抖毛: 噗噜噜
    k = tt(0.6); add(np.convolve(rng.standard_normal(len(k)), np.ones(30) / 30, "same") * (0.5 + 0.5 * np.sin(2 * np.pi * 19 * k)) * np.sin(np.pi * k / 0.6), r0 + 2.6, 0.9)
    # 肉干: 嗖 → 咔嚓咔嚓
    tr = STARTS["treat"]
    add(glide(600, 1200, 0.5, 0.2), tr + 0.85, 0.08)
    for j in range(6):
        add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 60), tr + 1.6 + j * 0.17, 0.35)
    add(glide(700, 1100, 0.3, 0.4), tr + 2.8, 0.15)   # 开心 "汪"
    add(glide(800, 1200, 0.25, 0.4), tr + 3.15, 0.13)
    for j, m in enumerate([84, 88, 91, 96]):   # 结尾闪亮琶音
        add(note(mtof(m), 1.2, "sin", 2.5), STARTS["end"] + 0.2 + j * 0.12, 0.06)

    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
