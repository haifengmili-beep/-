#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 俏皮的“泡泡”小旋律, 越往后越快越紧张; 切场景 叮;
放水声(门外发闷)/哼歌/咕噜咕噜/“咦”/甩水/警报喵/扑通/大水花/呼噜等音效;
第5分钟“人呢？！” 唱片刹车急停; 高潮犹豫段音乐抽空只剩心跳; 科普段硬切静音后转温柔和弦, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 4.5), ("m1", 6.0), ("m3", 6.0), ("m5", 6.0), ("m8", 6.0), ("climax", 7.5),
        ("why", 7.5), ("back", 7.0), ("end", 4.5)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100
# 事件时间 (与 web/scene.js 的 EV 保持一致)
EV = dict(tEnter=2.3, tClose=3.5, m1Water=0.2, m1Paw=2.5, m1Meow=4.4, m3Push=0.3, m3Jump=1.9, m3Tap=4.4,
          m5Sink=1.0, m5Freeze=2.0, m5Up=4.4, m8Sink=0.15, m8Siren=1.8, m8Toss=4.0, m8Plop=4.55,
          cxPaw=0.4, cxLeap=3.0, cxSplash=4.6, cxUp=4.75, blink=3.0)


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(7)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    def lowpass(s, k):
        return np.convolve(s, np.ones(k) / k, "same")

    def noise(d, decay=20, smooth=1):
        k = tt(d); s = rng.standard_normal(len(k))
        if smooth > 1: s = lowpass(s, smooth)
        return s * np.exp(-k * decay)

    def thud(f0=110):
        k = tt(0.35); return np.sin(2 * np.pi * (f0 * np.exp(-k * 6)) * k * 3) * np.exp(-k * 10)

    def glide(f0, f1, d, vib=0.0):
        k = tt(d); f = f0 + (f1 - f0) * np.sin(np.pi * k / d * 0.5) ** 2 + vib * np.sin(2 * np.pi * 6 * k)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.sin(np.pi * k / d) ** 0.7

    def meow(t0, vol=0.12, hi=1.0, d=0.55, vib=0.0):
        k = tt(d); f = (520 + 380 * np.sin(np.pi * k / d) ** 1.5) * hi + vib * np.sin(2 * np.pi * 9 * k)
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * np.sin(np.pi * k / d) ** 0.6
        add(s, t0, vol)

    def blip(t0, f0, vol=0.08):   # 泡泡破掉的“啵”
        k = tt(0.07); add(np.sin(2 * np.pi * np.cumsum(f0 * (1 + 3 * k / 0.07)) / SR) * np.exp(-k * 50), t0, vol)

    def gurgle(t0, d, vol=0.07, dens=9):
        for j in range(int(d * dens)): blip(t0 + j / dens + rng.random() * 0.05, 300 + rng.random() * 500, vol * (0.6 + 0.4 * rng.random()))

    def splash(t0, vol=0.5, d=0.9):
        add(noise(d, 4.5, 3), t0, vol * 0.35); add(thud(80), t0, vol)
        for j in range(14): blip(t0 + 0.1 + rng.random() * 0.7, 500 + rng.random() * 900, 0.05)

    def plop(t0, vol=0.3):
        k = tt(0.18); add(np.sin(2 * np.pi * np.cumsum(260 * (1 + 4 * k)) / SR) * np.exp(-k * 25), t0, vol); add(noise(0.25, 12, 4), t0 + 0.03, 0.08)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    # 音乐空白: 5B 唱片刹车急停, 高潮犹豫段 (只剩心跳) 到慢动作结束
    holes = [(STARTS["m5"] + EV["m5Freeze"], STARTS["m5"] + EV["m5Up"] - 0.2),
             (STARTS["climax"], STARTS["climax"] + EV["cxSplash"])]
    in_hole = lambda t: any(a <= t < b for a, b in holes)
    # 俏皮的“泡泡”旋律 (F 大调, 跳音)
    melody = [77, 81, 84, 81, 79, 0, 76, 79, 77, 81, 84, 89, 86, 84, 81, 0]
    chords = [(53, 60, 69), (50, 57, 65), (46, 53, 62), (48, 55, 64)]
    t, step = 0.0, 0
    while t < calm - 0.12:
        bpm = 92 + 46 * (t / calm) ** 1.4; beat = 60 / bpm / 2
        if not in_hole(t):
            tense = t > STARTS["m8"]
            m = melody[step % 16]
            if m:
                add(note(mtof(m), beat * 1.3, "sin"), t, 0.09)
                add(note(mtof(m + 12), beat * 0.8, "sq"), t, 0.02)
            if step % 4 == 0:
                for c in chords[(step // 8) % 4]: add(note(mtof(c - (1 if tense and (step // 8) % 2 else 0)), beat * 4, "tri"), t, 0.065)
            if step % 4 == 0:
                k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
            if step % 2 == 1 or tense:
                add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t, 0.035)
        t += beat; step += 1
    for name in ["m1", "m3", "m5", "m8", "climax", "back", "end"]:   # 切场景 叮 (why 是硬切静音)
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

    def door(t0, close=False):
        add(noise(0.05, 80), t0, 0.25)
        if close: add(thud(140), t0, 0.5); return
        k = tt(0.5); add(np.sin(2 * np.pi * np.cumsum(300 + 120 * np.sin(k * 9)) / SR) * np.sin(np.pi * k / 0.5) * 0.4, t0 + 0.05, 0.08)

    def steps(t0, nstep, gap, vol=0.35):
        for j in range(nstep): add(thud(150), t0 + j * gap, vol); add(noise(0.03, 90), t0 + j * gap, 0.08)

    def water_run(t0, d, vol, muffle=1):   # 持续的放水声
        k = tt(d); s = lowpass(rng.standard_normal(len(k)), 6 * muffle) * (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * k))
        env = np.minimum(1, k / 0.3) * np.minimum(1, (d - k) / 0.3)
        add(s * env, t0, vol)

    # 开场: 脚步 + 关门
    steps(EV["tEnter"], 4, 0.28, 0.15); door(EV["tClose"] + 0.45, close=True)
    # 第1分钟: 门外发闷的放水声 -> 耳朵 boing; 门缝爪子 “摸摸”; “喵？”
    S = STARTS["m1"]
    water_run(S + EV["m1Water"], 6.0 - EV["m1Water"], 0.05, muffle=4)
    add(glide(300, 900, 0.18), S + EV["m1Water"] + 0.6, 0.10)
    for j in range(3): add(noise(0.06, 40, 8), S + EV["m1Paw"] + 0.2 + j * 0.35, 0.12)
    meow(S + EV["m1Meow"], 0.12, 1.15, 0.45)
    # 第3分钟: 门吱呀, 起跳落地, 哼歌, 碰水 “咦”, 甩水
    S = STARTS["m3"]
    water_run(S, 6.0, 0.03, 2)
    door(S + EV["m3Push"]); add(thud(200), S + EV["m3Jump"] + 0.45, 0.25)
    for j, m in enumerate([72, 74, 76, 79, 76, 74, 72]): add(glide(mtof(m), mtof(m) * 1.01, 0.26), S + 2.0 + j * 0.27, 0.035)   # 哼歌
    blip(S + EV["m3Tap"], 600, 0.12)
    add(glide(900, 1300, 0.22), S + EV["m3Tap"] + 0.2, 0.08)
    for j in range(8): add(noise(0.04, 60, 2), S + EV["m3Tap"] + 0.25 + j * 0.12, 0.08)
    # 第5分钟: 沉下去咕噜咕噜 -> 唱片刹车 + “人呢？！” 的刺耳和弦 -> 冒出来 “噗哈” -> 松口气
    S = STARTS["m5"]
    water_run(S, 6.0, 0.03, 2)
    add(noise(0.5, 6, 3), S + EV["m5Sink"], 0.1); gurgle(S + EV["m5Sink"] + 0.3, EV["m5Up"] - EV["m5Sink"] - 0.4)
    k = tt(0.35); add(np.sin(2 * np.pi * np.cumsum(900 * np.exp(-k * 8)) / SR) * np.exp(-k * 4), S + EV["m5Freeze"] - 0.05, 0.12)   # 唱片刹车
    for m in [71, 72, 77]: add(note(mtof(m), 1.0, "sq"), S + EV["m5Freeze"] + 0.2, 0.05)
    add(glide(400, 1200, 0.15), S + EV["m5Freeze"] + 0.15, 0.08)
    splash(S + EV["m5Up"], 0.25, 0.5)
    add(glide(700, 300, 0.6), S + EV["m5Up"] + 0.55, 0.06)
    # 第8分钟: 沉下去, 警报喵 (长 + 颤音), 丢小鱼 -> 扑通
    S = STARTS["m8"]
    water_run(S, 6.0, 0.03, 2)
    add(noise(0.5, 6, 3), S + EV["m8Sink"], 0.1); gurgle(S + EV["m8Sink"] + 0.3, 5.5, 0.06)
    meow(S + EV["m8Siren"], 0.2, 1.35, 1.4, vib=60)
    for j in range(6): add(note(mtof(84 if j % 2 else 79), 0.22, "sq"), S + EV["m8Siren"] + j * 0.25, 0.03)
    add(glide(500, 900, 0.2), S + EV["m8Toss"], 0.07); plop(S + EV["m8Plop"])
    # 高潮: 心跳 + 长音 (犹豫) -> 起跳的上升音 (慢动作) -> 扑通大水花 + 大和弦 -> 湿漉漉的喵
    S = STARTS["climax"]
    for j in range(8):
        tb = S + 0.15 + j * 0.42
        add(thud(60), tb, 0.45); add(thud(55), tb + 0.14, 0.3)
    add(np.sin(2 * np.pi * mtof(62) * tt(3.0)) * np.sin(np.pi * tt(3.0) / 3.0), S + 0.1, 0.03)
    gurgle(S + 0.2, 4.2, 0.04, 5)
    k = tt(1.6); add(np.sin(2 * np.pi * np.cumsum(220 + 560 * k / 1.6) / SR) * np.sin(np.pi * k / 1.6) * 0.5, S + EV["cxLeap"], 0.13)
    splash(S + EV["cxSplash"], 0.7, 1.2)
    for m in [53, 60, 65, 69, 72, 77, 81]: add(note(mtof(m), 2.4, "sin"), S + EV["cxSplash"] + 0.05, 0.08)
    for j in range(10): add(note(mtof(89 + (j * 5) % 12), 0.3, "sin"), S + EV["cxSplash"] + 0.1 + j * 0.06, 0.04)
    meow(S + 5.4, 0.13, 0.95, 0.6); add(glide(500, 900, 0.3), S + 6.2, 0.05)
    # 科普 / 反转 / 结尾: 温柔和弦
    soft = [(65, 69, 72), (62, 65, 69), (60, 64, 67), (65, 69, 72, 77), (58, 62, 65), (60, 64, 67), (62, 65, 69), (65, 69, 72), (65, 69, 72, 77)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.6, "sin"), calm + 0.35 + kk * 2.3 + jj * 0.15, 0.09)
    for j in range(3): add(note(mtof(84 + j * 3), 0.5, "sin"), calm + 0.6 + j * 1.4, 0.05)   # 卡片弹出
    for j in range(3): add(noise(0.3, 10, 2), calm + 2.0 + j * 2.6, 0.05)                    # 甩水
    S = STARTS["back"]
    k = tt(2.4); add(noise(2.4, 0, 40) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * k)) * np.sin(np.pi * k / 2.4), S + 0.4, 0.45)   # 呼噜
    for j, m in enumerate([81, 77, 72]): add(note(mtof(m), 0.9, "sin"), S + EV["blink"] + j * 0.3, 0.05)   # 慢眨眼
    water_run(S + 4.8, 2.2, 0.025, 4)
    add(glide(660, 880, 0.3), S + 5.1, 0.06); add(glide(880, 740, 0.4), S + 5.4, 0.06)
    meow(S + 6.1, 0.07, 1.2, 0.4)
    out[int(calm * SR):int((calm + 0.35) * SR)] = 0
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
