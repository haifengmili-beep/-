#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 节奏舒缓不赶:
轻快尤克里里拨弦 + 木琴 (全片稳定 ~92 BPM, 不加速) → 回忆段: 八音盒 → 小提醒: 轻木琴
→ 温暖段: 钢琴和弦 (她笑了以后转大调) → 结尾温暖大调, 淡出.
音效: 舔舔 (和画面里每一下舔同步)、开门、汪汪、闻闻、呜呜、章节牌 "叮"."""
import os, wave, json
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 4.5), ("puppy", 7.0), ("hello", 6.5), ("smell", 7.5), ("sorry", 7.0), ("reward", 7.0),
        ("tips", 7.5), ("warm", 7.5), ("end", 5.5)]
S, acc = {}, 0.0
for n, d in DURS:
    S[n] = acc; acc += d
TOTAL = acc
SR = 44100
SPEED = 1.25   # 成片倍速 (画面和配乐一起加快, build.sh 用 atempo 保持音高)


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def bell(f, d, decay=2.5):
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6)) * np.minimum(1, t / 0.004) * np.exp(-t * decay)

    def marimba(f, d=0.5):
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)) * np.minimum(1, t / 0.002) * np.exp(-t * 7)

    def uke(f, d=0.6):   # 尤克里里: 拨弦, 偏亮
        t = tt(d); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (6 + 3 * k)) for k, a in [(1, 1), (2, 0.6), (3, 0.3), (4, 0.15)]) * np.minimum(1, t / 0.003)

    def piano(f, d, decay=1.6):
        t = tt(d)
        s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * decay * k ** 0.6) for k, a in [(1, 1), (2, 0.45), (3, 0.2), (4, 0.08)])
        return s * np.minimum(1, t / 0.006)

    def pad(f, d):
        t = tt(d); s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t)
        return s * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)

    def noise(d, smooth=20):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(smooth) / smooth, "same")

    def kick(t0, vol=0.3):
        k = tt(0.18); add(np.sin(2 * np.pi * (50 + 90 * np.exp(-k * 30)) * k) * np.exp(-k * 14), t0, vol)

    def shaker(t0, vol=0.03):
        k = tt(0.06); add(noise(0.06, 2) * np.exp(-k * 60), t0, vol)

    def slurp(t0, vol=0.09):   # 舔: 湿湿的短噪声 + 往上滑的音
        d = 0.16; k = tt(d)
        f = 300 + 900 * k / d
        tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4
        s = (noise(d, 6) * 0.8 + tone) * np.sin(np.pi * k / d) ** 1.5
        add(s, t0, vol)

    def bark(t0, vol=0.22, f0=520):   # 汪: 短促, 音高快速下滑 + 谐波 + 一点噪声
        d = 0.2; k = tt(d); f = f0 * (1.25 - 0.45 * k / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = sum(np.sin(ph * h) / h ** 0.8 for h in range(1, 9)) + 0.6 * noise(d, 4)
        add(s * np.sin(np.pi * k / d) ** 0.6 * np.exp(-k * 6), t0, vol)

    def whimper(t0, vol=0.12, d=0.55):   # 呜: 高音细细地往下滑
        k = tt(d); f = 900 * (1.1 - 0.35 * k / d) * (1 + 0.03 * np.sin(2 * np.pi * 7 * k))
        ph = 2 * np.pi * np.cumsum(f) / SR
        add((np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.sin(np.pi * k / d), t0, vol)

    def sniff(t0, vol=0.08):
        d = 0.09; k = tt(d); add(noise(d, 3) * np.sin(np.pi * k / d), t0, vol)

    # ---- 1) 主题: 尤克里里 + 木琴, 92 BPM 稳定 (title → reward, 回忆段换八音盒)
    chords = [(60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62)]   # C Am F G
    mel = [76, None, 79, 76, 74, None, 72, None, 74, 76, 77, 76, 74, None, 71, None]
    beat = 60 / 92 / 2
    t, step = 0.0, 0
    memory = (S["puppy"], S["puppy"] + 4.2)
    while t < S["tips"]:
        ch = chords[(step // 8) % 4]
        inmem = memory[0] <= t < memory[1]
        if inmem:   # 八音盒: 只有高音铃, 慢一点
            if step % 2 == 0: add(bell(mtof(mel[step % 16] + 12 if mel[step % 16] else ch[2] + 24), 1.2, 2.0), t, 0.07)
        else:
            if step % 2 == 0:
                for q, m in enumerate(ch): add(uke(mtof(m + 12)), t + q * 0.012, 0.06)
            elif step % 4 == 3:
                for q, m in enumerate(ch): add(uke(mtof(m + 12), 0.3), t + q * 0.01, 0.035)
            if mel[step % 16] and t > 0.6: add(marimba(mtof(mel[step % 16])), t, 0.09)
            if step % 8 == 0: add(uke(mtof(ch[0] - 12), 0.9), t, 0.16)
            if step % 4 == 0 and t > S["puppy"]: kick(t, 0.12)
            if step % 2 == 1 and t > S["hello"]: shaker(t, 0.025)
        t += beat; step += 1
    # ---- 2) 小提醒: 轻木琴 + 拨弦 (更安静, 好读字)
    t, step = S["tips"], 0
    mel2 = [72, 76, 79, None, 77, 76, 74, None]
    while t < S["warm"] - 0.3:
        m = mel2[step % 8]
        if m: add(marimba(mtof(m), 0.7), t, 0.07)
        if step % 4 == 0: add(uke(mtof([48, 45, 41, 43][(step // 8) % 4]), 0.9), t, 0.12)
        t += beat * 1.25; step += 1
    # ---- 3) 温暖段: 钢琴和弦 (小调) → 4.8 秒她笑了, 转大调
    prog = [(45, 57, 60, 64), (41, 53, 57, 60), (43, 55, 59, 62), (48, 55, 60, 64), (41, 53, 60, 65), (48, 55, 64, 67)]
    for j, chd in enumerate(prog):
        for q, m in enumerate(chd): add(piano(mtof(m), 3.0, 0.8), S["warm"] + j * 1.25 + q * 0.07, 0.07)
        add(pad(mtof(chd[0] + 12), 1.6), S["warm"] + j * 1.25, 0.035)
    for dt, m in [(0.3, 76), (1.0, 74), (1.6, 72), (2.6, 71), (3.3, 72), (4.8, 76), (5.4, 79), (6.0, 84)]:
        add(piano(mtof(m), 2.2, 1.0), S["warm"] + dt, 0.11)
    # ---- 4) 结尾: 温暖大调
    prog = [(48, 55, 64, 67), (43, 50, 59, 62), (45, 52, 60, 64), (41, 48, 57, 60)]
    mel4 = [72, 76, 79, 76, 74, 79, 74, 71, 72, 76, 81, 79, 77, 76, 74, 72]
    t, step = S["end"], 0
    while t < TOTAL:
        if step % 4 == 0:
            for q, m in enumerate(prog[(step // 4) % 4]): add(piano(mtof(m), 2.4, 1.0), t + q * 0.03, 0.055)
        add(bell(mtof(mel4[step % 16]), 1.0), t, 0.1)
        t += 60 / 88 / 2; step += 1
    # 切场景: 叮 (柔和) ; 章节牌弹出: 两声小铃
    for name in [d[0] for d in DURS[1:]]:
        if name == "warm": add(piano(mtof(84), 1.0, 2.5), S[name], 0.04); continue
        add(bell(mtof(96), 0.5), S[name], 0.07); add(bell(mtof(103), 0.5), S[name] + 0.07, 0.055)
    for name in ["puppy", "hello", "smell", "sorry", "reward"]:
        add(bell(mtof(88), 0.6), S[name] + 0.12, 0.05); add(bell(mtof(91), 0.6), S[name] + 0.22, 0.05)
    add(bell(mtof(91), 0.8), S["puppy"] + 4.2, 0.06)   # 回忆 → 现在

    # ---- 舔舔音效: 和画面同步 (每一下舔出现在 gt*rate 为整数的时刻)
    def licks(rate, a, b, scale=1.0, vol=0.09):
        k = int(np.ceil(a * scale * rate))
        while True:
            tl = k / (scale * rate)
            if tl >= b: break
            slurp(tl, vol); k += 1
    licks(2.2, 0.9, S["puppy"])
    licks(2.4, S["puppy"] + 1.0, S["puppy"] + 4.2, vol=0.06)
    licks(2.0, S["puppy"] + 4.2, S["hello"])
    licks(2.6, S["hello"] + 3.4, S["smell"])
    licks(1.1, S["sorry"] + 3.9, S["reward"], vol=0.07)
    licks(2.4, S["reward"], S["tips"])
    licks(1.4, S["warm"] + 3.3, S["warm"] + 4.0, scale=0.7, vol=0.07)
    # 其他音效
    k = tt(0.5); add(noise(0.5, 30) * np.exp(-k * 6), S["hello"] + 0.4, 0.2)    # 开门
    for d in (0.0, 0.32): bark(S["hello"] + 2.35 + d)
    bark(S["hello"] + 3.5, 0.15, 600)
    for j in range(14): sniff(S["smell"] + 0.4 + j * 0.24 + (0.1 if j % 3 == 2 else 0))
    for d in (2.2, 3.0): whimper(S["sorry"] + d)
    whimper(S["sorry"] + 4.3, 0.08, 0.45)
    bark(S["end"] + 0.7, 0.12, 640)
    fade, end = int(2.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = np.convolve(out, np.r_[1, np.zeros(int(0.09 * SR)), 0.2], "full")[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    json.dump({"fps": 30, "dur": round(TOTAL, 2), "speed": SPEED}, open(os.path.join(HERE, "timeline.json"), "w"))
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
