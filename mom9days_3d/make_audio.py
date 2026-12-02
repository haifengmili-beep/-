#!/usr/bin/env python3
"""程序合成配乐 (无旁白).
雨夜: 稀疏的钢琴 + 雨声 → 第 2 天: 妈妈哼的那首歌 (全片主旋律) → 慢慢变暖 →
第 8 天: 深夜做饼的拨弦小调 (打蛋器/滋滋/翻饼), 饼扣头上 boing + 一拍静音 → 第 9 天: 主旋律大调铃声 →
旧照片: 同一首歌的八音盒版 (原来外婆也哼过) → 结尾和弦淡出. 每段开头 叮."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("open", 3.8), ("d1", 6.0), ("d2", 4.8), ("d3", 4.4), ("d4", 4.8), ("d5", 4.6), ("d6", 4.2), ("d7", 6.2),
        ("d8", 11.4), ("d9", 6.4), ("reveal", 7.4), ("photo", 6.0), ("end", 5.6)]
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
        i0 = int(t0 * SR)
        if i0 >= n: return
        e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def piano(f, d, dec=2.2):
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t * 5)
        return s * np.minimum(1, t / 0.006) * np.exp(-t * dec)

    def bell(f, d):   # 八音盒 / 铃
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 9)
        return s * np.minimum(1, t / 0.003) * np.exp(-t * 3.2)

    def pad(fs, d, vol=1.0):   # 柔和的弦乐垫底
        t = tt(d); s = np.zeros(len(t))
        for f in fs:
            for det in (0.997, 1.003):
                s += np.sin(2 * np.pi * f * det * t + 0.3 * np.sin(2 * np.pi * 0.3 * t))
        env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)
        return s / (2 * len(fs)) * env * vol

    def hum(f, d):   # 妈妈哼歌: 带颤音的柔和人声感
        t = tt(d); vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.3)
        ph = 2 * np.pi * np.cumsum(f * vib) / SR
        s = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)
        return s * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.12)

    def pluck(f, d=0.35):
        t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 11) * np.minimum(1, t / 0.003)

    def noise(d, sm=20):
        return np.convolve(rng.standard_normal(int(d * SR)), np.ones(sm) / sm, "same")

    chime = lambda t0, v=0.10: (add(bell(mtof(96), 0.8), t0, v), add(bell(mtof(103), 0.8), t0 + 0.07, v * 0.8))

    # ---------------- 主旋律 ("妈妈哼的那首歌"), 以拍为单位: (midi, 拍数)
    SONG = [(64, 1), (67, 1), (69, 1), (67, 1), (64, 1), (62, 1), (60, 2),
            (64, 1), (67, 1), (69, 1), (72, 1), (71, 1), (69, 1), (67, 2)]
    def play_song(t0, beat, fn, vol, transpose=0, upto=None):
        t = t0
        for k, (m, b) in enumerate(SONG):
            if upto is not None and t >= upto: break
            add(fn(mtof(m + transpose), b * beat * 1.4), t, vol); t += b * beat
        return t

    # ---------------- 雨 (夜里的段落)
    def rain(a, b, vol=0.05):
        d = b - a; r = noise(d, 6) * np.minimum(1, tt(d) / 0.5) * np.minimum(1, (d - tt(d)) / 0.5)
        add(r, a, vol)
        for j in range(int(d * 14)):   # 窗上的雨滴
            add(pluck(2400 + rng.random() * 1800, 0.05), a + rng.random() * d, 0.015)
    rain(0, S["d2"], 0.06); rain(S["d3"], S["d4"], 0.04); rain(S["d6"], S["d7"], 0.03)

    # ---------------- open + d1: 稀疏钢琴 (Am - F - C - G), 心碎的低音
    beat = 60 / 72
    prog = [(57, 60, 64), (53, 57, 60), (48, 55, 60), (55, 59, 62)]
    t, k = 0.3, 0
    while t < S["d2"] - 0.3:
        ch = prog[(k // 4) % 4]
        add(piano(mtof(ch[0] - 12), beat * 4), t, 0.10) if k % 4 == 0 else None
        add(piano(mtof(ch[k % 3] + 12), beat * 2, 2.6), t, 0.05)
        t += beat; k += 1
    k = tt(0.6); add(np.sin(2 * np.pi * (mtof(52) - 30 * k) * k) * np.exp(-k * 4), S["open"] + 1.7, 0.10)   # 手机滑落 咚

    # ---------------- d2: 天亮, 妈妈在门外哼歌
    add(pad([mtof(60), mtof(64), mtof(67)], S["d3"] - S["d2"] + 0.3), S["d2"], 0.05)
    play_song(S["d2"] + 0.25, 0.30, hum, 0.06, upto=S["d3"] - 0.2)

    # ---------------- d3 ~ d5: 钢琴主旋律 (慢), 和弦 C - Am - F - G
    prog2 = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    beat = 60 / 84
    t, k = S["d3"] + 0.2, 0
    while t < S["d6"] - 0.2:
        ch = prog2[(k // 4) % 4]
        if k % 4 == 0:
            for m in ch: add(piano(mtof(m), beat * 4, 1.4), t, 0.05)
        t += beat; k += 1
    play_song(S["d3"] + 0.4, 0.36, piano, 0.07, upto=S["d4"] + 2.4)
    play_song(S["d5"] + 0.2, 0.32, piano, 0.07, upto=S["d6"] - 0.2)
    for j in range(3):   # 空盘子 叮叮叮
        add(bell(mtof(84 + j * 4), 0.5), S["d4"] + 0.65 + j * 1.15, 0.06)
    for j in range(5):   # 妈妈走开的脚步
        add(noise(0.05, 30) * np.exp(-tt(0.05) * 60), S["d3"] + 0.4 + j * 0.42, 0.25)

    # ---------------- d6 ~ d7: 暖暖的弦乐垫底 + 钢琴, 第 7 天 "嗯，妈妈在。" 一个温柔的和弦
    for j, ch in enumerate([(53, 60, 65, 69), (48, 55, 64, 67), (55, 62, 67, 71), (57, 64, 69, 72)]):
        add(pad([mtof(m) for m in ch], 2.8), S["d6"] + j * 2.6, 0.07)
    play_song(S["d6"] + 0.5, 0.42, piano, 0.06, transpose=-12, upto=S["d7"] + 3.3)
    for jj, m in enumerate((60, 64, 67, 72, 76)):
        add(piano(mtof(m), 3.0, 1.0), S["d7"] + 4.4 + jj * 0.09, 0.06)

    # ---------------- d8: A 凌晨一点 (钟表滴答 + 门吱呀) / B 做饼拨弦小调 / C boing + 静音 / D 噗
    for j in range(5):
        add(pluck(1800, 0.04), S["d8"] + 0.1 + j * 0.5, 0.05)
    k = tt(0.7); add(np.sin(2 * np.pi * (220 + 160 * np.sin(np.pi * k / 0.7) + 40 * np.sin(2 * np.pi * 23 * k)) * k) * np.sin(np.pi * k / 0.7) ** 2, S["d8"] + 0.9, 0.05)   # 门 吱——
    b0 = S["d8"] + 2.5; beat = 60 / 132
    bass = [48, 55, 53, 55, 45, 52, 53, 55]
    t, k = b0, 0
    while t < S["d8"] + 6.4:
        add(pluck(mtof(bass[(k // 2) % 8] - 12), 0.3), t, 0.16) if k % 2 == 0 else None
        m = SONG[(k // 1) % len(SONG)][0] + 12
        add(pluck(mtof(m), 0.25), t, 0.09 if k % 2 == 0 else 0.06)
        add(noise(0.03, 3) * np.exp(-tt(0.03) * 120), t + beat / 2, 0.05)   # 打蛋器 嚓嚓
        t += beat / 2 * 2 if False else beat / 2; k += 1
    add(noise(3.2, 2) * 0.5, S["d8"] + 3.6, 0.03)                                # 饼铛 滋滋
    k = tt(0.5); add(noise(0.5, 4) * np.sin(np.pi * k / 0.5) ** 2, S["d8"] + 4.75, 0.25)   # 翻饼 嗖
    k = tt(0.8); add(np.sin(2 * np.pi * (180 + 520 * k) * k) * np.exp(-k * 4), S["d8"] + 7.1, 0.30)   # 饼扣头上 boing
    k = tt(0.3); add(np.sin(2 * np.pi * 70 * k) * np.exp(-k * 12), S["d8"] + 7.1, 0.4)
    for j, m in enumerate((72, 76, 79)):   # 妈妈 "ta-da"
        add(pluck(mtof(m), 0.4), S["d8"] + 7.5 + j * 0.1, 0.10)
    # (9.0 ~ 9.9 静一拍) → 噗: 一个小小的上扬音
    k = tt(0.25); add(np.sin(2 * np.pi * (500 + 900 * k) * k) * np.exp(-k * 10), S["d8"] + 9.9, 0.14)
    for jj, m in enumerate((65, 69, 72)):
        add(piano(mtof(m), 2.0, 1.5), S["d8"] + 10.1 + jj * 0.08, 0.05)

    # ---------------- d9: 金色早晨, 主旋律大调铃声 + 和弦
    chime(S["d9"] + 0.3, 0.06)
    for j, ch in enumerate([(48, 60, 64, 67), (53, 60, 65, 69), (55, 62, 67, 71), (48, 60, 64, 72)]):
        add(pad([mtof(m) for m in ch], 1.9), S["d9"] + j * 1.6, 0.08)
        add(piano(mtof(ch[0] - 12), 1.6, 1.2), S["d9"] + j * 1.6, 0.08)
    play_song(S["d9"] + 0.2, 0.36, bell, 0.08, transpose=12, upto=S["reveal"] - 0.1)

    # ---------------- reveal: 慢下来的钢琴
    for j, ch in enumerate([(53, 57, 60, 64), (52, 55, 60, 64), (50, 57, 60, 65), (55, 59, 62, 67)]):
        for jj, m in enumerate(ch): add(piano(mtof(m), 2.4, 1.0), S["reveal"] + 0.2 + j * 1.8 + jj * 0.1, 0.05)
    add(pad([mtof(60), mtof(64), mtof(67)], 3.6), S["reveal"] + 3.6, 0.05)

    # ---------------- photo: 胶片 咔嚓 + 同一首歌的八音盒版
    k = tt(0.12); add(noise(0.12, 2) * np.exp(-k * 40), S["photo"] + 0.05, 0.3)
    for j in range(int(6.0 * 8)):   # 胶片底噪噼啪
        add(pluck(3000 + rng.random() * 2000, 0.02), S["photo"] + rng.random() * 6.0, 0.02)
    play_song(S["photo"] + 0.5, 0.36, bell, 0.09, transpose=12, upto=S["end"] + 0.2)

    # ---------------- end: 温暖的终止和弦
    for jj, m in enumerate((48, 55, 60, 64, 67, 72, 76)):
        add(piano(mtof(m), 4.5, 0.7), S["end"] + 0.2 + jj * 0.12, 0.05)
    add(pad([mtof(60), mtof(64), mtof(67), mtof(72)], 5.0), S["end"] + 0.2, 0.06)

    for name in [d[0] for d in DURS[1:]]:   # 切场景 叮
        chime(S[name])
    fade, end = int(1.2 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
