#!/usr/bin/env python3
"""程序合成配乐 (无旁白), 按 SCRIPT.md 的声音设计:
钩子 = 轻快拨弦 + 踩踩 + 一声“喵～” → 标题叮 → 黏人章: 俏皮小进行 (越来越快), 蹭蹭/喵喵音效
→ 撒娇章: 踩奶节拍 + 呼噜, 舔舔, 跟跟脚步, 夜里摇篮曲 + 呼噜 → 高潮: 最快的进行 + 连串喵 + 认证盖章
→ 科普温柔和弦 → 拥抱: 呼噜 + 暖和弦 → 结尾琶音淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.2), ("title", 3.0), ("tail", 3.2), ("rub", 3.2), ("meow", 3.2), ("knead", 3.4), ("groom", 3.2), ("follow", 3.0),
        ("sleep", 3.2), ("climax", 3.6), ("why", 6.0), ("hug", 4.6), ("end", 3.6)]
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
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "pluck": s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dk = decay if decay is not None else {"tri": 3.5, "sq": 3.5, "pluck": 9, "sin": 2.2}[kind]
        return s * np.minimum(1, t / 0.008) * np.exp(-t * dk)

    def noise(d, smooth=14):
        k = tt(d); return np.convolve(rng.standard_normal(len(k)), np.ones(smooth) / smooth, "same")

    def whoosh(d, smooth=14):
        k = tt(d); return noise(d, smooth) * np.sin(np.pi * k / d) ** 2

    def thump(f=80, d=0.18):
        k = tt(d); return np.sin(2 * np.pi * (f * np.exp(-k * 18)) * k * 6) * np.exp(-k * 22)

    def tap():
        k = tt(0.03); return rng.standard_normal(len(k)) * np.exp(-k * 160)

    def meow(d=0.6, f0=650, f1=900, f2=560):   # 喵: 上去再下来的滑音 + 泛音 + 颤音
        k = tt(d); u = k / d
        f = np.where(u < 0.35, f0 + (f1 - f0) * u / 0.35, f1 + (f2 - f1) * (u - 0.35) / 0.65) * (1 + 0.02 * np.sin(2 * np.pi * 6 * k))
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
        return s * np.sin(np.pi * u) ** 0.6

    def purr(d):
        k = tt(d); return noise(d, 60) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * k)) * np.minimum(1, np.minimum(k, d - k) / 0.5)

    def groove(t0, t1, bpm0, bpm1, melody, chords, octave=0, lead=True, kick=True, seed_step=0):
        t, step = t0, seed_step
        while t < t1 - 0.05:
            bpm = bpm0 + (bpm1 - bpm0) * ((t - t0) / (t1 - t0)) ** 1.3; beat = 60 / bpm / 2
            add(note(mtof(melody[step % len(melody)] + octave), beat * 1.8, "sin"), t, 0.10)
            if lead: add(note(mtof(melody[(step + 2) % len(melody)] + 12 + octave), beat * 1.1, "sq"), t, 0.025)
            if step % 4 == 0:
                for m in chords[(step // 8) % len(chords)]: add(note(mtof(m), beat * 4, "tri"), t, 0.08)
                if kick: add(thump(90, 0.12), t, 0.3)
            if kick and step % 2 == 0: add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t + beat, 0.04)
            t += beat; step += 1

    def ding(t0):
        add(note(mtof(96), 0.5, "sin"), t0, 0.12); add(note(mtof(103), 0.5, "sin"), t0 + 0.07, 0.10)

    def roar(d, f0=95, bright=1.0):   # 吼: 低频锯齿 + 抖动 + 粗糙噪声, 起音快, 尾巴长
        k = tt(d); u = k / d
        f = f0 * (1 + 0.25 * np.sin(np.pi * u)) * (1 + 0.04 * np.sin(2 * np.pi * 23 * k))
        ph = np.cumsum(f) / SR
        saw = 2 * (ph % 1) - 1
        grit = noise(d, 6) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * k))
        env = np.minimum(1, k / 0.06) * (1 - u) ** 0.6
        return (saw * 0.7 + 0.5 * np.sin(2 * np.pi * ph * 2) + grit * 0.9 * bright) * env

    def buzz(d, f=118):   # 扫地机嗡嗡
        k = tt(d); ph = np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 3 * k))) / SR
        return (2 * (ph % 1) - 1) * 0.4 * np.minimum(1, np.minimum(k, d - k) / 0.15) + noise(d, 30) * 0.2

    def slide(d, f0, f1):  # 滑哨
        k = tt(d); ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (k / d)) / SR
        return np.sin(ph) * np.sin(np.pi * k / d)

    def chime(t0, root=96, vol=0.1):
        for j, m in enumerate([0, 4, 7, 12]): add(note(mtof(root + m), 0.8, "sin", 2.5), t0 + j * 0.05, vol)

    mel = [72, 76, 79, 76, 77, 81, 79, 76, 74, 77, 81, 77, 76, 79, 84, 79]
    chs = [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)]
    def knead_taps(t0, d, hz):   # 踩奶: 软软的左右交替小鼓点
        for j, kk in enumerate(np.arange(0, d, np.pi / hz)): add(thump(150 if j % 2 else 120, 0.08), t0 + kk, 0.16)
    # ---- 钩子: 轻快拨弦 + 踩踩 + 喵(妈!) + 主人问号
    for j, m in enumerate([72, 76, 79, 84, 79, 76, 77, 81]): add(note(mtof(m), 0.35, "pluck"), 0.05 + j * 0.19, 0.14)
    knead_taps(0.0, 1.5, 7); add(purr(1.6), 0.0, 0.8)
    add(meow(0.6, 700, 1000, 620), 1.65, 0.16)
    add(slide(0.35, 600, 1100), 2.25, 0.1); add(slide(0.3, 700, 1300), 2.55, 0.1)
    # ---- 标题: 叮 + 和弦
    for j, ch in enumerate([(48, 55, 64), (53, 57, 65), (55, 59, 67)]):
        for m in ch: add(note(mtof(m), 1.0, "tri", 2.5), S["title"] + j * 0.95, 0.07)
    chime(S["title"] + 0.1, 91, 0.1)
    for j, m in enumerate([79, 84, 88]): add(note(mtof(m), 0.3, "pluck"), S["title"] + 1.6 + j * 0.15, 0.1)
    # ---- 黏人 + 撒娇: 俏皮的小进行曲, 越往后越快 (夜里那段除外)
    groove(S["tail"], S["sleep"], 112, 150, mel, chs, kick=True)
    groove(S["climax"], S["why"], 160, 178, mel, chs, octave=0)
    for name in ["title", "tail", "rub", "meow", "knead", "groom", "follow", "sleep", "climax", "why", "hug", "end"]: ding(S[name])
    # 竖尾巴: 小跑脚步 + 主人“我回来啦”
    for kk in np.arange(0.0, 1.9, 0.11): add(tap(), S["tail"] + kk, 0.07)
    add(meow(0.45, 800, 1050, 760), S["tail"] + 2.0, 0.1)
    # 蹭蹭: 毛茸茸的刷刷声
    for t0 in [0.3, 1.2, 2.1]: add(whoosh(0.5, 40), S["rub"] + t0, 0.25)
    # 喵喵叫
    for j in range(4): add(meow(0.45, 620 + j * 40, 900 + j * 60, 600), S["meow"] + 0.1 + j * 0.65, 0.14)
    # 踩奶 + 呼噜
    knead_taps(S["knead"], 3.3, 6.5); add(purr(3.2), S["knead"] + 0.2, 1.0)
    # 舔舔
    for t0 in [0.3, 0.75, 1.2, 1.65, 2.1]: add(noise(0.08, 3) * np.exp(-tt(0.08) * 40), S["groom"] + t0, 0.12)
    # 跟跟: 两种脚步
    for kk in np.arange(0.0, 2.9, 0.43): add(thump(95, 0.1), S["follow"] + kk, 0.22)
    for kk in np.arange(0.1, 2.9, 0.16): add(tap(), S["follow"] + kk, 0.05)
    # 夜里: 摇篮曲 + 大声呼噜
    lull = [76, 74, 72, 74, 76, 76, 76, 74, 74, 76, 74, 72]
    for j, m in enumerate(lull): add(note(mtof(m), 0.9, "sin", 2.0), S["sleep"] + 0.1 + j * 0.26, 0.09)
    for j, ch in enumerate([(48, 55, 64), (53, 57, 65), (48, 55, 64), (55, 59, 62)]):
        for m in ch: add(note(mtof(m), 1.4, "sin", 1.2), S["sleep"] + j * 0.8, 0.05)
    add(purr(3.1), S["sleep"] + 0.05, 1.6)
    # 高潮: 连串喵 + 踩奶 + 认证盖章
    knead_taps(S["climax"], 3.5, 11)
    for j in range(6): add(meow(0.3, 700 + j * 50, 1000 + j * 50, 700), S["climax"] + 0.1 + j * 0.5, 0.09)
    add(purr(3.4), S["climax"], 0.9)
    add(thump(70, 0.3), S["climax"] + 2.2, 0.9); chime(S["climax"] + 2.25, 96, 0.14)
    # ---- 科普: 温柔和弦
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (60, 64, 67)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.4, "sin"), S["why"] + kk * 0.9 + jj * 0.1, 0.08)
    for j in range(4): add(note(mtof(84 + [0, 4, 7, 12][j]), 0.4, "pluck"), S["why"] + 1.2 + j * 0.9, 0.1)
    # ---- 拥抱: 呼噜 + 暖和弦
    add(purr(3.4), S["hug"] + 1.1, 1.5)
    for kk, ch in enumerate([(60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77), (60, 64, 67, 72)]):
        for jj, m in enumerate(ch): add(note(mtof(m), 2.5, "sin", 1.0), S["hug"] + kk * 0.9 + jj * 0.12, 0.07)
    chime(S["hug"] + 1.6, 91, 0.08)
    # ---- 结尾: 上行琶音
    for j, m in enumerate([60, 64, 67, 72, 76, 79, 84, 88]): add(note(mtof(m), 1.2, "sin", 1.6), S["end"] + 0.2 + j * 0.22, 0.08)
    for m in (60, 64, 67, 72): add(note(mtof(m), 3.0, "sin", 0.8), S["end"] + 0.2, 0.06)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
