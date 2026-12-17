#!/usr/bin/env python3
"""程序合成配乐 (无旁白, 给口播留空间): 拨弦钢琴 + 木吉他感分解和弦, 只在章节开头加一声轻柔的钟音;
少量拟音 (摄像机嘀/电视/心跳); 第⑤段起换成更安静的和弦, 结尾淡出. 时间全部读 timeline.json."""
import os, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
TOTAL, SR = TL["dur"], 44100
SHOT = {s[1]: s[0] for s in TL["shots"]}
CH = [c[0] for c in TL["chapters"]]
QUIET = (SHOT["whole"], TOTAL + 1)


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig))
        if e > i0: out[i0:e] += sig[: e - i0] * vol

    def piano(f, d, decay=3.0):
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
        return s * np.minimum(1, t / 0.005) * np.exp(-t * decay)

    def pluck(f, d):   # 木吉他感: 三角波快衰减
        t = tt(d); s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        return s * np.minimum(1, t / 0.003) * np.exp(-t * 4.5)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    # I - vi - IV - V (C 大调), 第④段 vi - IV - I - V 更安静
    bright = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]
    calm = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
    mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 72, 69, 72, 74, 76, 74, 72]
    bpm = 92; beat = 60 / bpm; bar = beat * 4
    t, k = 0.0, 0
    while t < TOTAL - 1.5:
        quiet = QUIET[0] <= t < QUIET[1]
        prog = calm if quiet else bright
        root, ch = prog[k % 4]
        add(piano(mtof(root - 12), bar * 1.2, 1.6), t, 0.10)
        for j in range(8):   # 分解和弦拨弦
            add(pluck(mtof(ch[[0, 1, 2, 1, 0, 1, 2, 1][j]]), beat), t + j * beat / 2, 0.045 if quiet else 0.06)
        if not quiet and t >= 1.0:
            for j in range(4):
                m = mel[(k * 4 + j) % 16]
                if (k + j) % 3 != 2: add(piano(mtof(m), beat * 1.5, 3.5), t + j * beat, 0.05)
        if not quiet:   # 轻轻的沙锤
            for j in range(8): add(rng.standard_normal(int(0.03 * SR)) * np.exp(-tt(0.03) * 120), t + j * beat / 2 + beat / 4, 0.012)
        t += bar; k += 1
    for t0 in CH:   # 章节开头: 一声轻柔的钟音
        for j, m in enumerate([84, 88, 91]): add(piano(mtof(m), 2.0, 1.8), t0 + j * 0.06, 0.035)
    LAB = [t for t, n, bs in TL["shots"] if n == "lab"][0]
    lab_beats = [x for t, n, bs in TL["shots"] if n == "lab" for x in bs]
    for j in range(3):   # 摄像机 REC 嘀
        k = tt(0.1); add(np.sin(2 * np.pi * 1500 * k) * np.exp(-k * 30), LAB + lab_beats[2] + 0.3 + j * 0.15, 0.08)
    for j in range(2):   # 电视开机
        k = tt(0.25); add(np.sin(2 * np.pi * (600 + 600 * k) * k) * np.exp(-k * 8), SHOT["video"] + 0.5, 0.06)
    for name, bpm in (("splitv", 125),):   # 分屏: 轻轻的心跳声
        t0 = SHOT[name]; per = 60 / bpm
        for j in range(int(6 / per)):
            for dt, v in ((0, 0.25), (0.12, 0.15)):
                k = tt(0.12); add(np.sin(2 * np.pi * 55 * k) * np.exp(-k * 30), t0 + 0.4 + j * per + dt, v)
    end = int(TOTAL * SR); fade = int(2.0 * SR)
    out[:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.6   # 音量留给口播
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
