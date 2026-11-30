#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 八音盒主旋律 + 心跳; 领养日变快变吵; 她蹲下时音乐收掉; 选择②温柔和弦铺满; 到家摇篮曲淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 3.0), ("born", 3.2), ("choice1", 3.6), ("mom", 3.2), ("grow", 3.4), ("leave", 3.2), ("adopt", 3.4),
        ("kneel", 3.4), ("choice2", 4.2), ("chosen", 4.0), ("why", 4.0), ("home", 4.0), ("end", 3.4)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def box(f, d):   # 八音盒: 正弦 + 高次泛音, 快速衰减
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t * 6) + 0.15 * np.sin(2 * np.pi * f * 5.04 * t) * np.exp(-t * 10)
        return s * np.minimum(1, t / 0.004) * np.exp(-t * 2.6)

    def pad(f, d):   # 柔和长音
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t)
        return s * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.8)

    def heart(t0, vol=0.6):   # 心跳 咚-咚
        for dt, a in [(0, 1.0), (0.16, 0.6)]:
            k = tt(0.25); add(np.sin(2 * np.pi * (60 * np.exp(-k * 8)) * k * 4) * np.exp(-k * 16) * a, t0 + dt, vol)

    def noise(d, smooth=20):
        k = tt(d); s = np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")
        return s * np.sin(np.pi * k / d) ** 2

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # 主旋律 (C 大调, 八音盒)
    mel = [76, 79, 84, 83, 79, 76, 77, 74, 72, 76, 79, 77, 76, 74, 72, 74]
    chords = [(48, 55, 64), (43, 50, 59), (45, 52, 60), (41, 48, 57)]
    def music(t0, t1, bpm0, bpm1, vol=1.0, step0=0):
        t, step = t0, step0
        while t < t1:
            bpm = bpm0 + (bpm1 - bpm0) * (t - t0) / max(1e-6, t1 - t0); beat = 60 / bpm
            add(box(mtof(mel[step % 16]), beat * 2.5), t, 0.12 * vol)
            if step % 4 == 0:
                for m in chords[(step // 4) % 4]: add(pad(mtof(m), beat * 4), t, 0.035 * vol)
            t += beat; step += 1
    # 开场 + 出生: 很稀疏, 只有长音和心跳
    for m in (60, 64, 67): add(pad(mtof(m), 3.0), 0.0, 0.05)
    music(0.2, S["born"], 72, 72, 0.8)
    for m in (57, 64): add(pad(mtof(m), 3.2), S["born"], 0.05)
    for k in range(4): heart(S["born"] + 0.15 + k * 0.62, 0.7)
    # 第一次选择: 心跳 + 悬着的和弦, 爬向妈妈时旋律回来
    for m in (53, 60, 65): add(pad(mtof(m), 2.2), S["choice1"], 0.05)
    for k in range(4): heart(S["choice1"] + 0.1 + k * 0.55, 0.45)
    music(S["choice1"] + 2.2, S["grow"], 84, 84, 0.9)
    for m in (60, 64, 67, 72): add(pad(mtof(m), 3.2), S["mom"], 0.04)
    # 长大: 轻快
    music(S["grow"], S["leave"], 120, 132, 1.0)
    for j in range(8): add(np.sin(2 * np.pi * 900 * tt(0.05)) * np.exp(-tt(0.05) * 60), S["grow"] + 1.3 + j * 0.25, 0.05)   # 小爪子 嗒嗒
    # 离开: 慢下来, 有点不舍
    music(S["leave"], S["adopt"], 96, 84, 0.9, 8)
    # 领养日: 更快 + 人声嘈杂 (过滤噪声)
    music(S["adopt"], S["kneel"] + 0.9, 140, 158, 0.9)
    add(noise(3.4 + 0.9, 40) * 0.8, S["adopt"], 0.22)
    for j in range(6): add(noise(0.25, 8), S["adopt"] + 0.3 + j * 0.45, 0.06)
    # 她蹲下: 全部收掉, 只剩一个音
    add(box(mtof(84), 3.0), S["kneel"] + 1.2, 0.12)
    add(box(mtof(79), 3.0), S["kneel"] + 2.4, 0.08)
    # 选择②: 心跳回来 (闪回) → 温柔和弦铺满
    for k in range(3): heart(S["choice2"] + 0.2 + k * 0.62, 0.5)
    for k in range(2): heart(S["choice2"] + 1.3 + k * 0.5, 0.7)
    soft = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67), (60, 64, 67, 72), (53, 57, 60, 65), (55, 62, 67), (60, 64, 67, 72)]
    for k, ch in enumerate(soft):
        for j, m in enumerate(ch): add(pad(mtof(m), 2.4), S["choice2"] + 2.3 + k * 2.0 + j * 0.05, 0.045)
    music(S["choice2"] + 2.3, S["home"], 76, 76, 1.0)
    # 到家 + 结尾: 摇篮曲 (更慢更轻)
    music(S["home"], TOTAL - 0.6, 64, 56, 0.85, 4)
    for m in (48, 55, 64, 72): add(pad(mtof(m), 7.0), S["home"], 0.04)
    for name in [d[0] for d in DURS[1:]]:  # 切场景 叮 (轻)
        add(box(mtof(96), 0.6), S[name], 0.05); add(box(mtof(103), 0.6), S[name] + 0.07, 0.04)
    add(np.sin(2 * np.pi * np.cumsum(np.linspace(500, 1100, int(0.3 * SR))) / SR) * np.exp(-tt(0.3) * 6), S["grow"] + 0.55, 0.08)   # 睁眼 啵
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
