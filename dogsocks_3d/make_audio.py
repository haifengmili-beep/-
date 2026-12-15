#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 轻快拨弦 + 轻鼓, 切镜头 叮; 吞袜子那段收成柔和铺底; 三招段重新轻快; 结尾温柔和弦淡出.
音量偏轻, 方便之后自己配口播."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR, TOTAL = 44100, 170.0
CUTS = [6, 13, 25, 45, 58, 68, 78, 87, 91.5, 96, 117, 127, 142, 160]
CARDS = [13, 45, 68, 96, 117]
CALM0, CALM1, OUTRO = 96.0, 117.0, 160.0


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def pluck(f, d):   # 尤克里里式拨弦
        t = tt(d)
        s = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (4 + 3 * k)) / k for k in range(1, 6))
        return s * np.minimum(1, t / 0.004)

    def bell(f, d):
        t = tt(d)
        return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3)) * np.exp(-t * 2.2) * np.minimum(1, t / 0.005)

    def pad(fs, d):
        t = tt(d); env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)
        return sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t + 0.5) for f in fs) * env / len(fs)

    kick = (lambda k: np.sin(2 * np.pi * (110 * np.exp(-k * 22)) * k * 5) * np.exp(-k * 28))(tt(0.15))
    hat = rng.standard_normal(int(0.035 * SR)) * np.exp(-tt(0.035) * 90)
    clap = np.convolve(rng.standard_normal(int(0.09 * SR)), np.ones(6) / 6, 'same') * np.exp(-tt(0.09) * 40)

    chords = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]           # C G Am F
    mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 76, 74, 72, 74, 79, 76, 72]
    mel2 = [72, 76, 79, 81, 79, 76, 77, 76, 74, 72, 74, 76, 79, 77, 76, 74]

    def groove(t0, t1, bpm0, bpm1, melody, claps=False):
        t, step = t0, 0
        while t < t1 - 0.1:
            bpm = bpm0 + (bpm1 - bpm0) * (t - t0) / (t1 - t0); e = 60 / bpm / 2   # 八分音符
            ch = chords[(step // 8) % 4]
            if step % 2 == 0: add(pluck(mtof(ch[(step // 2) % 3] - 12), e * 3), t, 0.10)      # 低音拨弦
            if step % 4 == 2:
                for m in ch: add(pluck(mtof(m), e * 2), t, 0.045)                          # 和弦扫弦
            if step % 2 == 0 or step % 8 == 3: add(pluck(mtof(melody[step % 16]), e * 2.5), t, 0.07)
            if step % 4 == 0: add(kick, t, 0.22)
            if step % 2 == 1: add(hat, t, 0.03)
            if claps and step % 8 == 4: add(clap, t, 0.08)
            t += e; step += 1

    groove(0.0, CALM0, 104, 118, mel)
    # 吞袜子段: 柔和铺底 + 稀疏铃声, 不放鼓
    calm = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]
    t, k = CALM0, 0
    while t < CALM1 - 0.5:
        add(pad([mtof(m) for m in calm[k % 4]], 2.8), t, 0.10)
        add(bell(mtof([69, 72, 76, 74][k % 4]), 2.0), t + 0.6, 0.035)
        t += 2.6; k += 1
    groove(CALM1, OUTRO, 108, 116, mel2, claps=True)
    # 结尾: 温柔和弦 + 琶音
    soft = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67), (60, 64, 67, 72)]
    for i, ch in enumerate(soft):
        t0 = OUTRO + i * 2.0
        add(pad([mtof(m) for m in ch], 2.6), t0, 0.09)
        for j, m in enumerate(ch): add(pluck(mtof(m + 12), 1.2), t0 + j * 0.22, 0.05)
    # 切镜头: 叮; 段落小标题卡: 嗖
    for c in CUTS:
        add(bell(mtof(96), 0.6), c, 0.06); add(bell(mtof(103), 0.6), c + 0.07, 0.05)
    for c in CARDS:
        k = tt(0.6); add(np.convolve(rng.standard_normal(len(k)), np.ones(25) / 25, 'same') * np.sin(np.pi * k / 0.6) ** 2, c - 0.2, 0.7)
    # 狗从天而降 boing (强化段 / 吞袜子段)
    for c in [58.4, 96.4]:
        k = tt(0.5); add(np.sin(2 * np.pi * (180 + 500 * k) * k) * np.exp(-k * 6), c, 0.12)
    # 叼走 / 放下 小音效
    for c in [2.8, 46.6, 130.0, 149.6, 159.6]:
        k = tt(0.18); add(np.sin(2 * np.pi * (900 - 1500 * k) * k) * np.exp(-k * 20), c, 0.1)
    fade = np.ones(n); i0 = int((TOTAL - 2.5) * SR); fade[i0:] = np.clip(1 - (np.arange(n - i0) / SR) / 2.5, 0, 1)
    out *= fade
    out = out[: int(TOTAL * SR)]
    out = out / np.max(np.abs(out)) * 0.7
    st = np.stack([out, out], 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


if __name__ == '__main__':
    main(os.path.join(HERE, 'output', '_audio.wav'))
    print('audio ok')
