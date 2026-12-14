#!/usr/bin/env python3
"""程序合成配乐 (无旁白, 留给口播): 轻快钢琴 → 第四段(焦虑)转小调低沉 → 第五段回暖 → 结尾淡出; 切镜头 叮 + 少量音效."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
STARTS, acc = {}, 0.0
for n, d in TL["shots"]:
    STARTS[n] = acc; acc += d
TOTAL = TL["dur"]; M0, M1 = TL["minor"]
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def piano(f, d, dec=2.6):
        t = tt(d)
        s = sum(a * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k)) for k, a in [(1, 1), (2, 0.45), (3, 0.2), (4, 0.1)])
        return s * np.minimum(1, t / 0.006) * np.exp(-t * dec) * np.minimum(1, (d - t) / 0.05)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    major = [(48, [60, 64, 67, 72]), (45, [57, 60, 64, 69]), (41, [57, 60, 65, 69]), (43, [55, 59, 62, 67])]
    minor = [(45, [57, 60, 64, 69]), (41, [57, 60, 65]), (38, [57, 62, 65]), (40, [56, 59, 64])]
    mel_major = [76, None, 79, 76, 74, None, 72, 74, 76, 79, None, 81, 79, None, 76, None]
    mel_minor = [76, None, None, 72, None, 74, None, None, 72, None, None, 71, None, None, None, None]
    t, step = 0.0, 0
    while t < TOTAL - 4.5:
        mn = M0 <= t < M1
        beat = 60 / (84 if mn else 96) / 2
        prog = minor if mn else major
        bass, ch = prog[(step // 8) % 4]
        if step % 8 == 0:
            add(piano(mtof(bass), beat * 8, 1.0), t, 0.16)
            add(piano(mtof(bass + 12), beat * 8, 1.2), t, 0.06)
        arp = ch[[0, 1, 2, 1, 3, 2, 1, 2][step % 8] % len(ch)]
        add(piano(mtof(arp), beat * 3, 3.0), t, 0.07 if mn else 0.085)
        mel = (mel_minor if mn else mel_major)[step % 16]
        if mel and t > 1.0: add(piano(mtof(mel - (12 if mn else 0)), beat * 4, 2.0), t, 0.07)
        if not mn and step % 4 == 2:   # 轻刷沙锤
            add(rng.standard_normal(int(0.05 * SR)) * np.exp(-tt(0.05) * 70), t, 0.015)
        t += beat; step += 1
    # 结尾温柔和弦
    for kk, chd in enumerate([(60, 64, 67, 72), (57, 60, 65, 69), (55, 59, 62, 67), (60, 64, 67, 72, 76)]):
        for jj, m in enumerate(chd):
            add(piano(mtof(m), 3.0, 1.2), TOTAL - 4.5 + kk * 1.0 + jj * 0.08, 0.07)
    # 切镜头 叮
    for name, t0 in STARTS.items():
        if t0 > 0:
            add(piano(mtof(96), 0.6, 5), t0, 0.05); add(piano(mtof(103), 0.6, 5), t0 + 0.07, 0.04)
    # 音效: 钥匙叮铃 / 开关 啪 / 关门 砰 / 狗粮 嗒嗒
    for j in range(7):
        k = tt(0.12); add(np.sin(2 * np.pi * (3200 + 500 * (j % 3)) * k) * np.exp(-k * 40), STARTS["sig_keys"] + 0.5 + j * 0.11 + 0.03 * (j % 2), 0.05)
    k = tt(0.06); add(np.sin(2 * np.pi * 1500 * k) * np.exp(-k * 80), STARTS["sig_light"] + 1.4, 0.25)
    k = tt(0.5); add((np.sin(2 * np.pi * 70 * k) + 0.3 * rng.standard_normal(len(k))) * np.exp(-k * 12), STARTS["close"] + 2.6, 0.5)
    for i in range(12):
        k = tt(0.05); add(np.sin(2 * np.pi * 2400 * k) * np.exp(-k * 90), STARTS["tip_toy"] + 0.95 + i * 1.05, 0.12)
    fade, end = int(2.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.6   # 留出口播空间
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
