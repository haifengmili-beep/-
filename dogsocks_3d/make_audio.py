#!/usr/bin/env python3
"""程序合成配乐 (无旁白) — 柔和版: 慢速温暖电钢琴和弦 + 轻柔铺底 + 稀疏小铃铛旋律, 不用鼓和刺耳高频.
吞袜子那段换成小调色彩, 结尾慢慢淡出. 音量偏轻, 方便之后自己配口播."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR, TOTAL = 44100, 170.0
CUTS = [6, 13, 25, 45, 58, 68, 78, 87, 91.5, 96, 117, 127, 142, 160]
CARDS = [13, 45, 68, 96, 117]
CALM0, CALM1, OUTRO = 96.0, 117.0, 160.0
BAR = 60 / 76 * 4          # 76 bpm, 一小节约 3.16 秒


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def epiano(f, d):   # 温暖电钢琴: 正弦为主, 少量泛音, 柔和起音, 慢衰减
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 2.5) + 0.06 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 4)
        env = np.minimum(1, t / 0.02) * np.exp(-t * 1.1) * np.minimum(1, (d - t) / 0.3)
        return s * env

    def pad(fs, d):     # 轻柔铺底 (略微失谐, 慢起慢收)
        t = tt(d); env = np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.2)
        return sum(np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * f * 1.003 * t) for f in fs) * env / (2 * len(fs))

    def chime(f, d):    # 小铃铛 (只用正弦, 不刺耳)
        t = tt(d)
        return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 2.8)

    warm = [(48, [60, 64, 67, 71]), (45, [57, 60, 64, 67]), (41, [57, 60, 64, 65]), (43, [55, 59, 62, 65])]   # Cmaj7 Am7 Fmaj7 G7
    minor = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]                    # Am F C G
    mel_a = [76, None, 79, 77, 76, None, 74, 72, 74, None, 76, None, 72, None, None, None]
    mel_b = [72, None, 74, 76, 79, None, 76, 74, 72, None, 69, None, 71, None, None, None]

    def section(t0, t1, prog, mel, melvol=0.05, arp=True):
        t, bar = t0, 0
        while t < t1 - 0.3:
            bass, ch = prog[bar % len(prog)]
            d = min(BAR, t1 - t)
            add(epiano(mtof(bass), d + 0.8), t, 0.11)
            add(pad([mtof(m) for m in ch], d + 0.6), t, 0.05)
            q = BAR / 4
            for j, m in enumerate(ch):                       # 和弦轻轻琶音
                if arp and t + j * q * 0.5 < t1: add(epiano(mtof(m), 2.4), t + j * q * 0.5, 0.045)
            if mel:
                for k in range(4):
                    note = mel[(bar * 4 + k) % len(mel)]
                    if note and t + k * q < t1 - 0.2: add(chime(mtof(note), 1.6), t + k * q, melvol)
            t += BAR; bar += 1

    section(0.0, CALM0, warm, mel_a)
    section(CALM0, CALM1, minor, None, arp=True)
    section(CALM1, OUTRO, warm, mel_b)
    section(OUTRO, TOTAL, warm[:1] + warm[2:3] + warm[3:] + warm[:1], mel_a, 0.04)
    # 切镜头: 很轻的“叮” (单个正弦铃音)
    for c in CUTS: add(chime(mtof(88), 1.0), c, 0.025)
    # 段落小标题卡: 两声轻柔上行铃音
    for c in CARDS:
        add(chime(mtof(79), 1.2), c, 0.03); add(chime(mtof(84), 1.2), c + 0.12, 0.03)
    # 简单低通 (滑动平均) 去掉毛刺
    k = 5; out = np.convolve(out, np.ones(k) / k, 'same')
    fade_in = np.minimum(1, np.arange(n) / (1.0 * SR))
    fade = np.ones(n); i0 = int((TOTAL - 3.0) * SR); fade[i0:] = np.clip(1 - (np.arange(n - i0) / SR) / 3.0, 0, 1)
    out = (out * fade * fade_in)[: int(TOTAL * SR)]
    out = out / np.max(np.abs(out)) * 0.6
    st = np.stack([out, out], 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


if __name__ == '__main__':
    main(os.path.join(HERE, 'output', '_audio.wav'))
    print('audio ok')
