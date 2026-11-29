#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 欢快 → 越来越快, 切场景 叮, 下落哨音/咚/滑行/拍球/牛顿摆嗒嗒, 反转段温柔和弦."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("hover", 3.4), ("inertia", 3.4), ("fma", 3.4), ("action", 3.4), ("jump", 3.4),
        ("gravity", 3.6), ("engine", 3.8), ("why", 4.6), ("back", 6.0), ("end", 3.6)]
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

    def noise(d, smooth=20, env=None):
        k = tt(d); s = np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")
        return s * (np.sin(np.pi * k / d) ** 2 if env is None else env(k))

    def sweep(f0, f1, d, decay=2.0):
        k = tt(d); f = f0 + (f1 - f0) * k / d
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * decay)

    def thud(f=90, d=0.25):
        k = tt(d); return np.sin(2 * np.pi * (f * np.exp(-k * 12)) * k * 6) * np.exp(-k * 18)

    def clack():
        k = tt(0.05); return np.sin(2 * np.pi * 2600 * k) * np.exp(-k * 120) + rng.standard_normal(len(k)) * np.exp(-k * 200) * 0.3

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    melody = [72, 74, 76, 79, 77, 76, 74, 72, 74, 76, 77, 79, 81, 79, 76, 74]
    chords = [(48, 55, 64), (43, 50, 59), (45, 52, 60), (41, 48, 57)]
    t, step = 0.0, 0
    while t < calm - 0.2:
        bpm = 118 + 58 * (t / calm); beat = 60 / bpm / 2
        add(note(mtof(melody[step % 16]), beat * 1.8, "sin"), t, 0.10)
        add(note(mtof(melody[step % 16] + 12), beat * 1.2, "sq"), t, 0.03)
        if step % 4 == 0:
            for m in chords[(step // 8) % 4]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
            add(thud(), t, 0.3)
        if step % 2 == 0:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
        t += beat; step += 1
    for name in [d[0] for d in DURS[1:]]:  # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)
    # 标题: 苹果下落 + 咚
    add(sweep(1400, 500, 0.7, 1.0), STARTS["title"] + 0.85, 0.12); add(thud(140, 0.3), STARTS["title"] + 1.55, 0.6)
    # 悬空: 停顿 boing, 盖章 啪, 倒带 嗖嗖, 下落 哨音, 落地 咚
    h = STARTS["hover"]
    add(sweep(300, 900, 0.4, 3), h + 0.85, 0.2)
    add(thud(70, 0.3), h + 1.15, 0.7); add(noise(0.08, 3, lambda k: np.exp(-k * 50)), h + 1.15, 0.5)
    add(sweep(2000, 600, 0.3, 0) * 0.5 + noise(0.3, 6) * 0.5, h + 1.35, 0.3)
    add(sweep(1500, 500, 0.55, 1), h + 1.65 + 0.9 / 1.6, 0.15); add(thud(), h + 2.27, 0.7)
    # 惯性: 跑步嗒嗒 + 刹车滑行
    for j in range(6): add(thud(200, 0.08), STARTS["inertia"] + j * 0.14, 0.2)
    add(noise(1.8, 4, lambda k: np.exp(-k * 1.2)) * np.sin(2 * np.pi * 1800 * tt(1.8)) * 0.6, STARTS["inertia"] + 0.85, 0.25)
    # F=ma: 拍小球 啵 + 滚, 拍大球 闷响
    add(sweep(600, 1400, 0.15, 10), STARTS["fma"] + 0.6, 0.3); add(noise(1.2, 30), STARTS["fma"] + 0.65, 0.2)
    add(thud(50, 0.4), STARTS["fma"] + 1.95, 0.8)
    # 反作用: 推 + 滑板轮子
    add(thud(110, 0.2), STARTS["action"] + 1.0, 0.6); add(noise(1.4, 10, lambda k: np.exp(-k * 1.5)), STARTS["action"] + 1.0, 0.3)
    # 跳: 上升哨音 + 落地
    add(sweep(400, 1300, 0.9, 0.5), STARTS["jump"] + 1.25, 0.15); add(thud(), STARTS["jump"] + 2.15, 0.5)
    # 万有引力: 苹果咚 + 叮咚魔法音
    add(thud(150, 0.3), STARTS["gravity"] + 0.57, 0.7)
    for j, m in enumerate([84, 88, 91, 96]): add(note(mtof(m), 0.6, "sin"), STARTS["gravity"] + 1.3 + j * 0.1, 0.08)
    # 高潮: 牛顿摆嗒嗒 + 球落地
    e = STARTS["engine"]
    for j in range(int(3.8 * 7 / np.pi) + 1): add(clack(), e + j * np.pi / 7, 0.35)
    for j in range(14): add(thud(120 + 15 * (j % 4), 0.15), e + 0.6 + j * 0.22 + 0.05 * (j % 3), 0.25)
    # 反转: 温柔和弦 + 慢动作 呼
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (57, 60, 64), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.0, "sin"), calm + kk * 1.85 + jj * 0.12, 0.09)
    add(noise(3.0, 60), STARTS["back"] + 2.0, 0.25)
    add(sweep(900, 1500, 0.5, 3), STARTS["back"] + 1.45, 0.08)  # 翻牌 叮
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
