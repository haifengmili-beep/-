#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 轻快的 “回家” 小旋律, 越往后越快越激动; 切场景 叮;
开门/汪汪/喵/声波/摄像头/呼噜/脚步声/重逢大和弦等音效; 科普段硬切静音后转温柔和弦, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("title", 4.5), ("day1", 6.0), ("day7", 6.0), ("day30", 6.0), ("day180", 5.5), ("climax", 7.0),
        ("why", 7.5), ("back", 7.0), ("end", 4.5)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100
# 事件时间 (与 web/scene.js 的 EV 保持一致)
EV = dict(tExit=2.6, tClose=3.7, d1Door=0.6, d1Glance=4.6, d7Voice=0.5, d7Door=2.8, d30Voice=2.6, d180Door=0.4,
          cxSteps=[0.5, 0.95, 1.4], cxDoor=2.1, cxLeap=3.05, cxLand=4.55, blink1=2.9, blink2=4.9)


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

    def noise(d, decay=20, smooth=1):
        k = tt(d); s = rng.standard_normal(len(k))
        if smooth > 1: s = np.convolve(s, np.ones(smooth) / smooth, "same")
        return s * np.exp(-k * decay)

    def thud(f0=110):
        k = tt(0.35); return np.sin(2 * np.pi * (f0 * np.exp(-k * 6)) * k * 3) * np.exp(-k * 10)

    def glide(f0, f1, d, vib=0.0):   # 滑音 (喵 / 汪 / 声波)
        k = tt(d); f = f0 + (f1 - f0) * np.sin(np.pi * k / d * 0.5) ** 2 + vib * np.sin(2 * np.pi * 6 * k)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.sin(np.pi * k / d) ** 0.7

    def meow(t0, vol=0.12, hi=1.0):
        k = tt(0.55); f = (520 + 380 * np.sin(np.pi * k / 0.55) ** 1.5) * hi
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * np.sin(np.pi * k / 0.55) ** 0.6
        add(s, t0, vol)

    def woof(t0, vol=0.25):
        k = tt(0.16); f = 260 * np.exp(-k * 4); ph = 2 * np.pi * np.cumsum(f) / SR
        s = (np.sign(np.sin(ph)) * 0.4 + np.sin(ph)) * np.exp(-k * 14) + 0.3 * rng.standard_normal(len(k)) * np.exp(-k * 30)
        add(s, t0, vol)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    # 轻快的大调“回家”旋律
    melody = [72, 76, 79, 76, 77, 0, 74, 71, 72, 76, 79, 84, 81, 79, 77, 0]
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    t, step = 0.0, 0
    while t < calm - 0.12:
        bpm = 84 + 44 * (t / calm) ** 1.5; beat = 60 / bpm / 2
        night = STARTS["day30"] <= t < STARTS["day180"]
        m = melody[step % 16]
        if m:
            add(note(mtof(m - (12 if night else 0)), beat * 1.6, "sin"), t, 0.10 if not night else 0.07)
            if not night: add(note(mtof(m + 12), beat * 1.0, "sq"), t, 0.025)
        if step % 4 == 0:
            for c in chords[(step // 8) % 4]: add(note(mtof(c), beat * 4, "tri"), t, 0.07)
        if step % 4 == 0 and not night:
            k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
        if (step % 2 == 1 and not night) or t > STARTS["climax"]:
            add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t, 0.04)
        t += beat; step += 1
    for name in ["day1", "day7", "day30", "day180", "climax", "back", "end"]:   # 切场景 叮 (why 是硬切静音)
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

    def door(t0):   # 门把手咔哒 + 吱呀
        add(noise(0.05, 80), t0, 0.25); k = tt(0.5)
        add(np.sin(2 * np.pi * np.cumsum(300 + 120 * np.sin(k * 9)) / SR) * np.sin(np.pi * k / 0.5) * 0.4, t0 + 0.05, 0.08)

    def steps(t0, nstep, gap, vol=0.35):
        for j in range(nstep): add(thud(150), t0 + j * gap, vol); add(noise(0.03, 90), t0 + j * gap, 0.08)

    # 开场: 出门的脚步 + 关门
    steps(EV["tExit"], 4, 0.28, 0.15); add(thud(140), EV["tClose"] + 0.55, 0.5); add(noise(0.05, 80), EV["tClose"] + 0.55, 0.2)
    # 第1天: 开门, 狗汪汪汪, 猫冷淡的短“喵”
    S = STARTS["day1"]; door(S + EV["d1Door"])
    steps(S + 0.9, 4, 0.3, 0.2)
    for j, d in enumerate([1.2, 1.4, 2.6, 2.8, 3.3]): woof(S + d, 0.22)
    add(glide(420, 380, 0.25), S + 5.2, 0.08)            # “哦。”
    # 第7天: 门外的声音 (两音呼唤) -> 耳朵转动 boing, 开门, 狗叫, 猫开心喵
    S = STARTS["day7"]
    add(glide(660, 880, 0.35), S + EV["d7Voice"], 0.08); add(glide(880, 700, 0.4), S + EV["d7Voice"] + 0.35, 0.08)
    add(glide(300, 900, 0.18), S + EV["d7Voice"] + 0.3, 0.10)       # 耳朵 boing
    door(S + EV["d7Door"]); steps(S + 3.0, 4, 0.28, 0.2)
    add(noise(1.0, 2, 30) * 0.4, S + 3.0, 0.08)   # 行李箱轱辘
    woof(S + 3.2, 0.2); woof(S + 3.4, 0.2); meow(S + 4.6, 0.12)
    # 第30天: 夜里, 摄像头提示音 + 呼唤, 猫“?!”
    S = STARTS["day30"]
    for j, m in enumerate([84, 88]): add(note(mtof(m), 0.3, "sin"), S + EV["d30Voice"] - 0.25 + j * 0.1, 0.06)
    add(glide(700, 900, 0.3), S + EV["d30Voice"], 0.07); add(glide(900, 760, 0.45), S + EV["d30Voice"] + 0.3, 0.07)
    add(glide(400, 1000, 0.12), S + 4.0, 0.08); meow(S + 4.6, 0.1, 1.15)
    # 第180天: 开门, 狗叫, 呼噜呼噜 (低频颤音)
    S = STARTS["day180"]; door(S + EV["d180Door"]); steps(S + 0.6, 4, 0.28, 0.18); woof(S + 1.0, 0.18); woof(S + 1.2, 0.18)
    k = tt(2.8); purr = noise(2.8, 0, 40) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * k)) * np.sin(np.pi * k / 2.8)
    add(purr, S + 2.6, 0.5)
    # 高潮: 脚步声 -> 猫冲刺 -> 开门 -> 扑进怀里 (大和弦 + 彩带)
    S = STARTS["climax"]
    for s in EV["cxSteps"]: add(thud(130), S + s, 0.5)
    add(glide(300, 1100, 0.15), S + 1.5, 0.1)
    for j in range(12): add(thud(180), S + 1.95 + j * 0.085, 0.2)        # 小爪子哒哒哒
    door(S + EV["cxDoor"])
    k = tt(1.5); add(np.sin(2 * np.pi * np.cumsum(220 + 500 * k / 1.5) / SR) * np.sin(np.pi * k / 1.5) * 0.5, S + EV["cxLeap"], 0.12)   # 慢动作: 拉长的上升音
    for m in [60, 64, 67, 72, 76, 79, 84]: add(note(mtof(m), 2.4, "sin"), S + EV["cxLand"], 0.08)
    add(thud(90), S + EV["cxLand"], 0.6); add(noise(0.6, 5, 4), S + EV["cxLand"], 0.12)
    for j in range(10): add(note(mtof(88 + (j * 5) % 12), 0.3, "sin"), S + EV["cxLand"] + 0.05 + j * 0.06, 0.04)
    woof(S + 5.0, 0.2); woof(S + 5.2, 0.2); meow(S + 5.9, 0.12, 1.1)
    # 科普 / 反转 / 结尾: 温柔和弦
    soft = [(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72), (62, 65, 69), (65, 69, 72), (60, 64, 67, 72)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch):
            add(note(mtof(m), 3.6, "sin"), calm + 0.35 + kk * 2.3 + jj * 0.15, 0.09)
    for j in range(3): add(note(mtof(84 + j * 3), 0.5, "sin"), calm + 0.6 + j * 1.4, 0.05)   # 卡片弹出
    S = STARTS["back"]
    for j, m in enumerate([79, 76, 72]): add(note(mtof(m), 0.9, "sin"), S + EV["blink1"] + j * 0.3, 0.05)   # 慢眨眼
    for j, m in enumerate([72, 76, 79]): add(note(mtof(m), 0.9, "sin"), S + EV["blink2"] + j * 0.3, 0.05)
    meow(S + 5.7, 0.08, 1.2)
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
