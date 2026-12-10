#!/usr/bin/env python3
"""程序合成配乐 (无旁白): 蹦蹦跳跳的“毛球”小旋律, 越往后越快越满; 切场景 叮;
噗(毛长一圈)/咔嚓/小跑脚步/咚(撞桌腿)+金星/梳子卡住/嗷/汪/弹跳/扑通/电推子嗡嗡/东西掉地/抖毛 等音效;
高潮前段音乐变薄 (她在找狗), 慢动作拉长上升音; 科普段硬切静音后转温柔和弦, 最后淡出."""
import os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DURS = [("hook", 3.0), ("o_intro", 4.5), ("o_water", 5.5), ("o_clip", 5.0), ("o_size", 5.0), ("o_bear", 5.0), ("m1", 6.0), ("m3", 6.0), ("m6", 6.0), ("climax", 7.5), ("why", 7.5), ("back", 10.0), ("end", 4.5)]
STARTS, acc = {}, 0.0
for n, d in DURS:
    STARTS[n] = acc; acc += d
TOTAL = acc
SR = 44100
# 事件时间 (与 web/scene.js 的 EV 保持一致)
EV = dict(tCall=0.9, tDrop=1.0, tRun=2.3, m1Pop=0.9, m1Snap1=3.7, m1Snap2=4.5, m3Bonk=1.5, m3Search=2.4, m3Reveal=4.3,
          m6Stuck=1.0, m6Ouch=1.6, m6Mag=2.8, cxCall=0.6, cxTail=2.5, cxWoof=3.2, cxRoll=3.8, cxHit=5.4,
          cutStart=0.3, cutRemote=0.9, cutSock=1.6, cutBall=2.3, paw=3.0, pawTrim=3.4, reveal=5.0, shake=5.3, dressOn=6.4, mirror=7.6)


def main(path):
    n = int(TOTAL * SR) + SR
    out = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(11)

    def add(sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig)); out[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri"):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.01) * np.exp(-t * (3.5 if kind != "sin" else 2.2))

    lowpass = lambda s, k: np.convolve(s, np.ones(k) / k, "same")

    def noise(d, decay=20, smooth=1):
        k = tt(d); s = rng.standard_normal(len(k))
        if smooth > 1: s = lowpass(s, smooth)
        return s * np.exp(-k * decay)

    def thud(f0=110, d=0.35):
        k = tt(d); return np.sin(2 * np.pi * (f0 * np.exp(-k * 6)) * k * 3) * np.exp(-k * 10)

    def glide(f0, f1, d):
        k = tt(d); f = f0 + (f1 - f0) * (k / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.sin(np.pi * k / d) ** 0.7

    def woof(t0, vol=0.22, hi=1.0):   # 小狗“汪”: 短促的上滑 + 噪声
        k = tt(0.22); f = (420 + 520 * np.sin(np.pi * k / 0.22)) * hi
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)) * np.sin(np.pi * k / 0.22) ** 0.5
        add(s, t0, vol); add(noise(0.12, 25, 3), t0, vol * 0.25)

    def yelp(t0, vol=0.18):   # “嗷”: 高音下滑
        k = tt(0.45); f = 1300 - 700 * k / 0.45
        ph = 2 * np.pi * np.cumsum(f) / SR
        add((np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.sin(np.pi * k / 0.45) ** 0.6, t0, vol)

    def boing(t0, vol=0.2, f0=180, f1=520, d=0.35):
        k = tt(d); add(np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * np.sin(np.pi * k / d)) / SR) * np.exp(-k * 5), t0, vol)

    def poof(t0, vol=0.3):    # 毛“噗”地蓬起来
        add(noise(0.35, 9, 6), t0, vol); boing(t0, vol * 0.5, 300, 700, 0.25)

    def click(t0, vol=0.3):   # 相机快门 咔嚓
        add(noise(0.03, 120), t0, vol); add(noise(0.05, 80), t0 + 0.07, vol * 0.8)

    def steps(t0, nstep, gap, vol=0.12):
        for j in range(nstep): add(thud(260, 0.12), t0 + j * gap, vol); add(noise(0.02, 120), t0 + j * gap, 0.05)

    def buzz(t0, d, vol=0.12):   # 电推子 嗡嗡
        k = tt(d); s = np.sign(np.sin(2 * np.pi * 120 * k)) * 0.5 + 0.3 * np.sin(2 * np.pi * 240 * k) + 0.15 * rng.standard_normal(len(k))
        add(lowpass(s, 4) * np.minimum(1, k / 0.1) * np.minimum(1, (d - k) / 0.15) * (0.8 + 0.2 * np.sin(2 * np.pi * 5 * k)), t0, vol)

    def clatter(t0, f=900, vol=0.25):   # 东西掉地上
        k = tt(0.15); add(np.sin(2 * np.pi * f * k) * np.exp(-k * 40), t0, vol); add(noise(0.08, 50), t0, vol * 0.4)
        add(np.sin(2 * np.pi * f * 1.1 * k) * np.exp(-k * 50), t0 + 0.16, vol * 0.4)

    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    calm = STARTS["why"]
    cx = STARTS["climax"]
    thin = (cx, cx + EV["cxRoll"])                 # 她在找狗: 音乐变薄 (只剩轻轻的拨弦)
    # 蹦蹦跳跳的旋律 (G 大调, 跳音)
    melody = [79, 83, 86, 83, 81, 79, 76, 0, 74, 78, 81, 86, 84, 81, 79, 0]
    chords = [(55, 62, 71), (52, 59, 67), (48, 55, 64), (50, 57, 66)]
    t, step = 0.0, 0
    while t < calm - 0.12:
        bpm = 100 + 50 * (t / calm) ** 1.3; beat = 60 / bpm / 2
        th = thin[0] <= t < thin[1]
        m = melody[step % 16]
        if m: add(note(mtof(m), beat * 1.3, "sin"), t, 0.05 if th else 0.09)
        if m and not th: add(note(mtof(m + 12), beat * 0.7, "sq"), t, 0.02)
        if step % 4 == 0:
            for c in chords[(step // 8) % 4]: add(note(mtof(c), beat * 4, "tri"), t, 0.04 if th else 0.065)
        if not th:
            if step % 4 == 0:
                k = tt(0.12); add(np.sin(2 * np.pi * (90 * np.exp(-k * 25)) * k * 6) * np.exp(-k * 30), t, 0.3)
            if step % 2 == 1 or t > STARTS["m6"]:
                add(rng.standard_normal(int(0.04 * SR)) * np.exp(-tt(0.04) * 80), t, 0.035)
        t += beat; step += 1
    for name in ["o_intro", "o_water", "o_clip", "o_size", "o_bear", "m1", "m3", "m6", "climax", "back", "end"]:   # 切场景 叮
        add(note(mtof(96), 0.5, "sin"), STARTS[name], 0.12); add(note(mtof(103), 0.5, "sin"), STARTS[name] + 0.07, 0.10)

    # 开场: 呼唤 (两个上扬音) -> 豆豆落地 boing boing -> 小跑 -> 汪
    # 前三秒钩子: 云蹦蹦蹦冲过来 -> 汪 -> 扑通 -> 倒带
    for j, tb in enumerate([0.02, 0.57, 1.13]): boing(tb, 0.16, 160, 420, 0.3); add(thud(120), tb, 0.25)
    woof(0.55, 0.2, 1.1); add(thud(90), 1.7, 0.5); poof(1.72, 0.35)
    add(glide(1400, 180, 0.6), 2.35, 0.06); add(noise(0.6, 20, 3), 2.35, 0.05)
    # 泰迪的身世 (科普 5 段)
    S = STARTS["o_intro"]; add(thud(140), S + 0.15 + 0.62, 0.35); boing(S + 0.8, 0.15); woof(S + 1.3, 0.16, 1.3)
    for j, m in enumerate([84, 88, 91]): add(note(mtof(m), 0.4, "sin"), S + 0.9 + j * 0.06, 0.05)   # 名片弹出
    boing(S + 2.6, 0.1, 300, 700, 0.25)   # ？
    S = STARTS["o_water"]; steps(S + 0.1, 5, 0.16); add(noise(0.6, 6, 4), S + 1.35, 0.45); add(thud(80), S + 1.35, 0.3)   # 哗啦
    for j in range(10): add(noise(0.12, 25, 3), S + 1.9 + j * 0.24, 0.06)   # 划水
    k_ = tt(0.12); add(np.sign(np.sin(2 * np.pi * 330 * k_)) * np.exp(-k_ * 18), S + 1.8, 0.05); add(np.sign(np.sin(2 * np.pi * 300 * k_)) * np.exp(-k_ * 18), S + 1.95, 0.05)   # 嘎嘎
    woof(S + 3.4, 0.14, 1.1)
    S = STARTS["o_clip"]; buzz(S + 1.1, 3.2, 0.07)
    for j in range(3): add(note(mtof(86 + j * 2), 0.3, "sin"), S + 0.5 + j * 0.8, 0.05)
    S = STARTS["o_size"]
    for j in range(3): add(thud(160 + j * 60), S + 0.3 + j * 0.5 + 0.6, 0.3); boing(S + 0.3 + j * 0.5 + 0.62, 0.12, 180 + j * 80, 500 + j * 150)
    woof(S + 2.0, 0.15, 0.8); woof(S + 2.3, 0.13, 1.1); woof(S + 2.55, 0.12, 1.5)
    S = STARTS["o_bear"]; boing(S + 0.25, 0.14); boing(S + 2.0, 0.12, 300, 650, 0.3); woof(S + 2.4, 0.14, 1.3)
    # 第1个月: 噗! 咔嚓咔嚓
    S = STARTS["m1"]
    poof(S + EV["m1Pop"])
    for c in [EV["m1Snap1"], EV["m1Snap2"]]: click(S + c)
    woof(S + 5.0, 0.12, 1.3)
    # 第3个月: 小跑 -> 咚! + 金星叮叮 ; 翻靠垫 ; 揭晓 叮~
    S = STARTS["m3"]
    steps(S, 10, 0.15)
    add(thud(90), S + EV["m3Bonk"], 0.6); add(noise(0.1, 30, 2), S + EV["m3Bonk"], 0.2)
    for j in range(4): add(note(mtof(96 + (j % 2) * 4), 0.25, "sin"), S + EV["m3Bonk"] + 0.15 + j * 0.13, 0.05)
    for j in range(5): add(noise(0.12, 25, 6), S + EV["m3Search"] + 0.1 + j * 0.3, 0.08)
    for j, m in enumerate([84, 88, 91]): add(note(mtof(m), 0.4, "sin"), S + EV["m3Reveal"] + j * 0.08, 0.07)
    # 第6个月: 梳子刷刷 -> 卡住 (嘎) -> 嗷 ; 放大镜 叮 + 打结的“乱线”音
    S = STARTS["m6"]
    for j in range(3): add(noise(0.18, 12, 3), S + 0.1 + j * 0.3, 0.1)
    k = tt(0.25); add(np.sign(np.sin(2 * np.pi * 70 * k)) * np.exp(-k * 8) * 0.5, S + EV["m6Stuck"], 0.12)
    yelp(S + EV["m6Ouch"])
    add(glide(500, 1200, 0.3), S + EV["m6Mag"], 0.05)
    for j in range(6): add(note(mtof(70 + (j * 7) % 12), 0.2, "tri"), S + EV["m6Mag"] + 2.2 + j * 0.06, 0.04)
    # 高潮: 呼唤 -> 摇尾巴 (沙沙) -> 汪! -> 慢动作上升音 + 弹跳 -> 扑通 + 大和弦
    S = cx
    add(glide(660, 880, 0.3), S + EV["cxCall"], 0.05); add(glide(880, 760, 0.35), S + EV["cxCall"] + 0.32, 0.05)
    for j in range(6): add(noise(0.06, 40, 4), S + EV["cxTail"] + j * 0.11, 0.08)
    woof(S + EV["cxWoof"], 0.25, 0.9)
    k = tt(1.6); add(np.sin(2 * np.pi * np.cumsum(200 + 500 * k / 1.6) / SR) * np.sin(np.pi * k / 1.6) * 0.5, S + EV["cxRoll"], 0.12)
    for j in range(3): boing(S + EV["cxRoll"] + 0.25 + j * 0.53, 0.12, 120, 300, 0.4)
    add(thud(70, 0.6), S + EV["cxHit"], 0.8); add(noise(0.5, 6, 8), S + EV["cxHit"], 0.3)
    for m in [55, 62, 67, 71, 74, 79, 83]: add(note(mtof(m), 2.0, "sin"), S + EV["cxHit"] + 0.05, 0.08)
    woof(S + EV["cxHit"] + 0.6, 0.15, 1.1); woof(S + EV["cxHit"] + 0.9, 0.13, 1.2)
    # 科普 / 反转 / 结尾: 温柔和弦
    out[int(calm * SR):int((calm + 0.3) * SR)] = 0
    soft = [(67, 71, 74), (64, 67, 71), (60, 64, 67), (62, 66, 69), (67, 71, 74, 79), (64, 67, 71), (60, 64, 67), (62, 66, 69), (67, 71, 74, 79)]
    for kk, ch in enumerate(soft):
        for jj, m in enumerate(ch): add(note(mtof(m), 3.6, "sin"), calm + 0.3 + kk * 2.2 + jj * 0.15, 0.09)
    for j in range(3): add(note(mtof(84 + j * 3), 0.5, "sin"), calm + 0.6 + j * 1.4, 0.05)   # 卡片弹出
    S = STARTS["back"]
    buzz(S + EV["cutStart"], 2.6, 0.1)
    clatter(S + EV["cutRemote"] + 0.5, 700); clatter(S + EV["cutSock"] + 0.5, 400, 0.12); boing(S + EV["cutBall"] + 0.5, 0.15, 300, 600, 0.3)
    buzz(S + EV["pawTrim"], 1.4, 0.08)   # 剃脚毛器
    for j in range(6): add(noise(0.05, 40, 2), S + EV["shake"] + j * 0.14, 0.08)   # 冷得打哆嗦
    for j, m in enumerate([84, 88, 91, 96, 100]): add(note(mtof(m), 0.5, "sin"), S + EV["dressOn"] + j * 0.06, 0.05)   # 换裙子 叮铃
    boing(S + EV["dressOn"], 0.12, 400, 800, 0.25)
    for j, m in enumerate([79, 83, 86, 91]): add(note(mtof(m), 0.6, "sin"), S + EV["reveal"] + 0.1 + j * 0.1, 0.06)
    woof(S + EV["dressOn"] + 0.1, 0.12, 1.4)
    for j, m in enumerate([86, 83, 79]): add(note(mtof(m), 0.9, "sin"), S + EV["mirror"] - 0.2 + j * 0.3, 0.05)
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(os.path.join(HERE, "output", "_audio.wav"))
    print("audio ok", TOTAL)
