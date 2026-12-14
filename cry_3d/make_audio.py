#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 导演版 · 温馨感人. 音乐跟着豆豆的情绪走:
钩子钢琴单音 + 眼泪“滴” → 标题轻和弦 → 平时: 轻快的主题旋律 (球 = 快乐) → 回家: 主题旋律慢下来转小调
→ 哭: 小调 + 抽泣 → 尝试: 小小的期待动机 → 落空: 音乐全停, 只剩球滚的声音和一个低音
→ 陪伴: 钢琴一个音一个音回来, 下巴搁上去时解决到大调 + 心跳 → 一整晚: 暖和弦 + 越走越快的钟声
→ 科普温柔和弦 → 第二天: 主题旋律回来 (大调, 更饱满) → 回扣 → 结尾琶音淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.4), ("title", 3.0), ("before", 4.0), ("home", 3.4), ("cry", 3.0), ("try", 3.4), ("fail", 3.0),
        ("stay", 4.2), ("night", 4.0), ("why", 6.4), ("morning", 4.0), ("callback", 3.4), ("end", 3.6)]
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
    THEME = [72, 74, 77, 79, 81, 79, 77, 74, 72, 77, 81, 84]          # 主题旋律 (球 = 快乐)

    def theme(t0, step, vol=0.12, transpose=0, n=None, kind="pluck"):
        for j, m in enumerate(THEME[: n or len(THEME)]):
            f = mtof(m + transpose)
            add(pluck(f) if kind == "pluck" else piano(f, step * 2.2, 2.0), t0 + j * step, vol)

    # ---- 钩子 (夜里): 钢琴单音 + 眼泪落下“滴”
    chords(0, [(F, 4), (Dm, 4)], 0.42, 0.04, arp=True, top=False)
    for j, m in enumerate([77, 76, 72, 74]): add(piano(mtof(m), 1.6, 1.4), 0.1 + j * 0.8, 0.065)
    k = tt(0.12); add(np.sin(2 * np.pi * (1500 + 1500 * k / 0.12) * k) * np.exp(-k * 40), 1.35, 0.08)   # 滴
    # ---- 标题: 轻和弦
    chords(S["title"], [(Bb, 4), (C, 3)], 0.42, 0.04, arp=False, top=False)
    for j, m in enumerate([72, 74, 77, 81, 79]): add(piano(mtof(m), 1.0, 1.8), S["title"] + 0.3 + j * 0.45, 0.06)
    for name in ["before", "home", "cry", "try", "why", "morning", "end"]: ding(S[name], 0.045)
    # ---- 平时: 轻快主题 + 球弹跳 + 小跑 + 汪
    chords(S["before"], [(F, 4), (Bb, 4), (C, 4), (F, 4)], 0.25, 0.04)
    theme(S["before"] + 0.2, 0.3)
    for t0 in (1.25, 1.42, 1.55): add(thump(220, 0.1), S["before"] + t0, 0.15)
    for kk in np.arange(0.55, 2.6, 1 / 9): add(step(), S["before"] + kk, 0.12)
    add(woof(), S["before"] + 2.95, 0.12)
    # ---- 回家: 主题慢下来, 转小调, 尾巴越摇越慢
    theme(S["home"] + 0.1, 0.45, 0.10, transpose=0, n=6)
    chords(S["home"], [(F, 4), (Dm, 4)], 0.42, 0.04)
    add(noise(0.25, 40) * np.exp(-tt(0.25) * 12), S["home"] + 0.05, 0.2)
    for j in range(6): add(step(), S["home"] + 0.3 + j * 0.28, 0.15)
    # ---- 哭: 小调 + 抽泣
    chords(S["cry"], [(Dm, 4), (Am, 4)], 0.375, 0.045)
    for t0 in (0.2, 1.3, 2.3): add(sob(), S["cry"] + t0, 0.22)
    add(piano(mtof(84), 0.5, 4), S["cry"] + 0.7, 0.05); add(piano(mtof(88), 0.5, 4), S["cry"] + 0.8, 0.05)
    # ---- 尝试: 小小的期待动机 (主题的前 4 个音, 拨弦, 一遍比一遍轻)
    chords(S["try"], [(Bb, 4), (Gm, 4), (C, 4)], 0.28, 0.035)
    for j in range(5): add(step(), S["try"] + j * 0.22, 0.15)
    add(thump(200, 0.1), S["try"] + 1.45, 0.15)
    for r, t0 in enumerate([1.7, 2.35]): theme(S["try"] + t0, 0.13, 0.10 - r * 0.03, n=4)
    add(sob(), S["try"] + 1.0, 0.15); add(sob(), S["try"] + 2.6, 0.15)
    # ---- 落空: 全部静音, 只剩球慢慢滚 + 一个低音
    cut0, cut1 = int(S["fail"] * SR), int(S["stay"] * SR)
    fadeo = int(0.25 * SR); out[cut0:cut0 + fadeo] *= np.linspace(1, 0, fadeo); out[cut0 + fadeo:cut1] = 0
    roll = noise(2.2, 80) * np.sin(np.pi * tt(2.2) / 2.2) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * tt(2.2)))
    add(roll, S["fail"] + 0.3, 0.18)
    add(piano(mtof(41), 2.4, 1.0), S["fail"] + 0.9, 0.10)
    # ---- 陪伴: 钢琴一个音一个音回来 → 下巴搁上去时解决到大调 + 心跳
    for j, m in enumerate([69, 72, 74, 72]): add(piano(mtof(m), 1.4, 1.5), S["stay"] + 0.2 + j * 0.6, 0.06)
    for j in range(6): add(step(), S["stay"] + 0.8 + j * 0.3, 0.1)
    chords(S["stay"] + 2.6, [(F, 4)], 0.4, 0.05)
    for m in (77, 81, 84): add(piano(mtof(m), 1.8, 1.2), S["stay"] + 2.7, 0.045)
    for j in range(3):
        add(thump(55, 0.2), S["stay"] + 2.8 + j * 0.5, 0.3); add(thump(50, 0.2), S["stay"] + 2.98 + j * 0.5, 0.18)
    # ---- 一整晚: 暖和弦 + 越走越快的钟声
    chords(S["night"], [(Bb, 4), (F, 4), (Gm, 2), (C, 2)], 0.33, 0.05)
    for j, m in enumerate([77, 79, 81, 77, 74, 77]): add(piano(mtof(m), 1.2, 1.4), S["night"] + 0.2 + j * 0.6, 0.06)
    t, gap = S["night"] + 0.4, 0.35
    while t < S["why"] - 0.2:
        k = tt(0.03); add(np.sin(2 * np.pi * 2400 * k) * np.exp(-k * 200), t, 0.05); t += gap; gap = max(0.07, gap * 0.85)
    # ---- 科普: 温柔和弦 + 每条弹出一声叮
    chords(S["why"], [(F, 4), (Am, 4), (Bb, 4), (C, 4)], 0.4, 0.04)
    for j in range(4): add(pluck(mtof([84, 88, 91, 96][j])), S["why"] + 1.3 + j * 0.85, 0.08)
    # ---- 第二天: 主题旋律回来, 更饱满 (加和声), 小跑 + 汪汪
    chords(S["morning"], [(F, 4), (Bb, 4), (C, 4), (F, 4)], 0.25, 0.045)
    theme(S["morning"] + 0.2, 0.3, 0.12); theme(S["morning"] + 0.2, 0.3, 0.05, transpose=-12, kind="piano")
    for t0 in (1.25, 1.42, 1.55): add(thump(220, 0.1), S["morning"] + t0, 0.15)
    for kk in np.arange(0.55, 2.6, 1 / 9): add(step(), S["morning"] + kk, 0.12)
    add(woof(), S["morning"] + 2.95, 0.12); add(woof(760), S["morning"] + 3.15, 0.1)
    # ---- 回扣: 温柔和弦
    chords(S["callback"], [(F, 4), (Bb, 2), (C, 2)], 0.42, 0.045)
    for j, m in enumerate([81, 79, 77, 76, 77]): add(piano(mtof(m), 1.2, 1.6), S["callback"] + 0.3 + j * 0.55, 0.06)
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
