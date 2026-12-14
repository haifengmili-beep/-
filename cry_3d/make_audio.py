#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 温馨版:
开场柔和钢琴 + 抽泣 → 标题 → 回家: 安静的小调钢琴, 球弹跳声 → 听/看/闻: 抽泣声、豆豆的脚步和嗅嗅声, 和弦慢慢往上走
→ 下巴搁到腿上: 和弦解决到大调 + 轻轻的心跳 → 送球: 俏皮拨弦 + 一声小“汪” → 科普: 温柔和弦 + 叮
→ 抱抱: 暖和弦铺满 → 回扣 → 结尾上行琶音淡出. 每次切场景一个很轻的“叮”."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.2), ("title", 3.0), ("home", 3.4), ("hear", 3.0), ("look", 3.0), ("smell", 3.0), ("near", 3.4),
        ("gift", 3.4), ("why", 6.2), ("hug", 4.8), ("callback", 3.6), ("end", 3.6)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def piano(f, d, decay=2.2):   # 柔和的钢琴感: 基音 + 几个泛音, 起音快, 慢慢衰减
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t * 5)
        return s * np.minimum(1, t / 0.006) * np.exp(-t * decay) * np.minimum(1, (d - t) / 0.05)

    def pad(f, d):   # 暖暖的铺底: 慢起慢收
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) + 0.2 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)

    def pluck(f, d=0.4):
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.004) * np.exp(-t * 9)

    def noise(d, smooth=14):
        k = tt(d); return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")

    def sob(d=0.5):   # 抽泣: 两下短促的吸气声
        k = tt(d); env = np.exp(-((k - 0.08) / 0.05) ** 2) + 0.8 * np.exp(-((k - 0.26) / 0.06) ** 2)
        return noise(d, 6) * env

    def sniff(d=0.12):
        k = tt(d); return noise(d, 3) * np.sin(np.pi * k / d) ** 2

    def step():
        k = tt(0.05); return noise(0.05, 30) * np.exp(-k * 90)

    def thump(f=60, d=0.22):   # 心跳 / 球弹跳
        k = tt(d); return np.sin(2 * np.pi * (f * np.exp(-k * 10)) * k * 4) * np.exp(-k * 20)

    def ding(t0, v=0.06):
        add(piano(mtof(96), 0.6, 4), t0, v); add(piano(mtof(103), 0.6, 4), t0 + 0.06, v * 0.8)

    def woof(f0=700):   # 小小一声“汪”
        d = 0.15; k = tt(d); f = f0 * (1 - 0.3 * k / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph) + 0.15 * noise(d, 4)) * np.sin(np.pi * k / d) ** 0.5

    def chords(t0, seq, beat, vol=0.05, arp=True, top=True):
        """seq: [(和弦音列表, 拍数)]; 左手分解和弦 + 右手顶音"""
        t = t0
        for notes, beats in seq:
            d = beats * beat
            for m in notes[:1]: add(pad(mtof(m - 12), d + 0.4), t, vol * 0.5)
            if arp:
                for j in range(int(beats * 2)):
                    m = notes[[0, 1, 2, 1][j % 4] % len(notes)]
                    add(piano(mtof(m), beat * 2, 2.5), t + j * beat / 2, vol)
            else:
                for m in notes: add(piano(mtof(m), d + 0.3, 1.2), t, vol)
            if top: add(piano(mtof(notes[-1] + 12), d, 1.8), t, vol * 0.7)
            t += d
        return t

    F, C, Dm, Bb, Am, Gm = (53, 57, 60), (48, 55, 64), (50, 57, 62), (46, 53, 62), (45, 52, 60), (43, 50, 58)
    # ---- 钩子: 小调 + 抽泣, 狗下巴搁上去时解决到大调
    chords(0, [(Dm, 2), (Bb, 2), (F, 4)], 0.42, 0.05)
    for t0 in (0.1, 0.9): add(sob(), t0, 0.22)
    for j in range(5): add(step(), 0.25 + j * 0.22, 0.25)
    for j, m in enumerate([72, 74, 77]): add(piano(mtof(m), 1.4, 1.6), 1.9 + j * 0.3, 0.06)
    # ---- 标题: 轻轻的上行旋律
    for j, m in enumerate([65, 69, 72, 74, 72, 69, 77]): add(piano(mtof(m), 0.9, 2.0), S["title"] + 0.15 + j * 0.38, 0.07)
    chords(S["title"], [(F, 4), (C, 3)], 0.42, 0.035, arp=False, top=False)
    for name, d in DURS[1:]: ding(S[name], 0.045 if name != "why" else 0.06)
    # ---- 回家: 安静的小调 + 球弹跳 + 门
    chords(S["home"], [(Dm, 4), (Bb, 4)], 0.42, 0.045)
    for j in range(6): add(thump(180, 0.12), S["home"] + 0.3 + j * 0.5, 0.18)
    add(noise(0.25, 40) * np.exp(-tt(0.25) * 12), S["home"] + 0.05, 0.2)        # 开门
    for j in range(6): add(step(), S["home"] + 0.3 + j * 0.27, 0.18)
    # ---- 听/看/闻: 抽泣 + 嗅嗅 + 脚步, 和弦慢慢往上走
    chords(S["hear"], [(Dm, 4), (Am, 4), (Bb, 4), (Gm, 4), (Bb, 3), (C, 3)], 0.375, 0.045)
    for t0 in (0.2, 1.4, 2.4): add(sob(), S["hear"] + t0, 0.22)
    add(piano(mtof(84), 0.5, 4), S["hear"] + 0.75, 0.05); add(piano(mtof(88), 0.5, 4), S["hear"] + 0.85, 0.05)   # 耳朵竖起
    for t0 in (0.5, 1.7, 2.6): add(sob(), S["look"] + t0, 0.18)
    for j in range(5): add(step(), S["smell"] + j * 0.24, 0.2)
    for j in range(6): add(sniff(), S["smell"] + 1.15 + j * 0.13, 0.22)
    for j in range(4): add(step(), S["smell"] + 1.95 + j * 0.26, 0.2)
    add(sob(), S["smell"] + 0.6, 0.15)
    # ---- 下巴搁上去: 解决到大调 + 心跳
    t = chords(S["near"], [(F, 4), (C, 2), (F, 3)], 0.38, 0.055)
    for j in range(4): add(step(), S["near"] + j * 0.2, 0.18)
    for j in range(4):
        add(thump(55, 0.2), S["near"] + 1.4 + j * 0.55, 0.35); add(thump(50, 0.2), S["near"] + 1.58 + j * 0.55, 0.22)
    for j, m in enumerate([77, 76, 74, 72, 69, 72]): add(piano(mtof(m), 1.0, 1.8), S["near"] + 1.0 + j * 0.38, 0.06)
    # ---- 送球: 俏皮拨弦 + 嘚嘚嘚小跑 + 一声小汪 + 她笑
    chords(S["gift"], [(F, 4), (Bb, 4), (C, 4)], 0.28, 0.04)
    for j, m in enumerate([72, 74, 77, 79, 81, 79, 77, 81, 84]): add(pluck(mtof(m)), S["gift"] + 0.45 + j * 0.22, 0.12)
    for kk in np.arange(0.45, 2.2, 1 / 9): add(step(), S["gift"] + kk, 0.15)
    add(woof(), S["gift"] + 1.4, 0.12)
    add(thump(220, 0.1), S["gift"] + 2.45, 0.2); add(thump(200, 0.1), S["gift"] + 2.65, 0.12)       # 球落地
    for j, m in enumerate([84, 88, 91]): add(piano(mtof(m), 0.6, 3), S["gift"] + 2.55 + j * 0.09, 0.05)
    # ---- 科普: 温柔和弦 + 每条弹出一声叮
    chords(S["why"], [(F, 4), (Am, 4), (Bb, 4), (C, 4)], 0.39, 0.04, arp=True)
    for j in range(4): add(pluck(mtof([84, 88, 91, 96][j])), S["why"] + 1.3 + j * 0.85, 0.09)
    # ---- 抱抱: 暖和弦铺满 + 旋律
    chords(S["hug"], [(Bb, 4), (F, 4), (Gm, 2), (C, 2)], 0.4, 0.05)
    for j, m in enumerate([77, 79, 81, 77, 74, 77, 79, 72]): add(piano(mtof(m), 1.2, 1.4), S["hug"] + 0.2 + j * 0.55, 0.065)
    # ---- 回扣
    chords(S["callback"], [(F, 4), (Bb, 2), (C, 3)], 0.4, 0.045)
    for j, m in enumerate([81, 79, 77, 76, 77]): add(piano(mtof(m), 1.2, 1.6), S["callback"] + 0.3 + j * 0.6, 0.06)
    # ---- 结尾: 上行琶音 + 长和弦, 淡出
    for j, m in enumerate([65, 69, 72, 77, 81, 84, 89]): add(piano(mtof(m), 1.6, 1.4), S["end"] + 0.2 + j * 0.24, 0.07)
    for m in (53, 57, 60, 65): add(pad(mtof(m), 3.3), S["end"] + 0.2, 0.03)
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = np.tanh(out * 1.5) / 1.5
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
