#!/usr/bin/env python3
"""《狗狗不同的叫声，分别在说什么？》 配乐 + 狗叫声 + timeline.json.
时间线只在这里定义一次: 段落时长 + 每一声狗叫 (时间/种类/时长), 再算出狗叫声轨每帧的响度 (vox),
画面 (web/scene.js) 读 timeline.json: 狗嘴开合、声波、翻译机的波形条都跟真实的叫声对齐.
配乐全部程序合成, 不配旁白; 狗叫声来自 dogvoice.py (声源-滤波器合成, 无录音素材)."""
import os, json, wave
import numpy as np
import dogvoice as V

HERE = os.path.dirname(os.path.abspath(__file__))
SR = V.SR
FPS = 30
DURS = [("hook", 3.2), ("title", 3.0), ("alert", 3.6), ("greet", 3.0), ("play", 3.2), ("demand", 3.0), ("whine", 3.0),
        ("growl", 3.6), ("howl", 3.6), ("alone", 4.6), ("why", 6.0), ("home", 5.0), ("end", 3.6)]
S, acc = {}, 0.0
for n_, d_ in DURS:
    S[n_] = acc; acc += d_
TOTAL = round(acc, 3)

# ------------------------------------------------------------------ 每一声狗叫: (段落, 段内时间, 种类, 参数)
EV = []
def ev(scene, lt, kind, **kw): EV.append(dict(s=scene, t=round(S[scene] + lt, 3), k=kind, **kw))
# 钩子: 同一只狗, 三秒里换四种叫法
for j, lt in enumerate([0.15, 0.4, 0.65]): ev("hook", lt, "alert", i=j)
for j, lt in enumerate([1.1, 1.27, 1.44]): ev("hook", lt, "play", i=j)
ev("hook", 1.8, "whine", d=0.55, lo=900, hi=1300)
ev("hook", 2.45, "howl", d=0.75)
ev("title", 1.25, "greet", i=0)
for j, lt in enumerate([0.75, 0.98, 1.21, 1.44, 2.05, 2.28, 2.51, 2.74]): ev("alert", lt, "alert", i=j)
ev("greet", 1.35, "greet", i=0); ev("greet", 1.6, "greet", i=1)
for j, lt in enumerate([0.6, 0.76, 0.92, 1.65, 1.81, 1.97, 2.13]): ev("play", lt, "play", i=j)
ev("demand", 0.55, "demand"); ev("demand", 1.95, "demand")
ev("whine", 0.3, "whine", d=0.7, lo=850, hi=1250); ev("whine", 1.15, "whine", d=0.55, lo=950, hi=1400); ev("whine", 1.9, "whine", d=0.9, lo=800, hi=1350)
ev("growl", 0.2, "growl", d=1.5)
ev("growl", 1.85, "warn"); ev("growl", 2.25, "warn")
ev("growl", 2.85, "yelp")
ev("howl", 0.7, "howl", d=2.6)
for j, lt in enumerate([2.4, 3.05, 3.7, 4.35]): ev("alone", lt, "lonely", i=j)
ev("why", 1.45, "greet", i=1)                                 # 音调高
ev("why", 2.3, "warn")                                        # 音调低
for j, lt in enumerate([3.15, 3.33, 3.51, 3.69]): ev("why", lt, "alert", i=j)   # 越快越激动
ev("home", 0.75, "greet", i=0); ev("home", 0.97, "greet", i=2)
ev("home", 1.4, "pant", n=6)
ev("home", 3.7, "sigh", d=1.1)
ev("end", 0.6, "greet", i=1); ev("end", 0.8, "greet", i=2)


def voice(e):
    k = e["k"]
    if k == "alert": return V.bark_alert(e.get("i", 0)), 0.9
    if k == "play": return V.bark_play(e.get("i", 0)), 0.85
    if k == "greet": return V.bark_greet(e.get("i", 0)), 0.85
    if k == "demand": return V.bark_demand(), 0.9
    if k == "lonely": return V.bark_lonely(), 0.7
    if k == "warn": return V.bark_warn(), 1.0
    if k == "growl": return V.growl(e["d"]), 0.9
    if k == "whine": return V.whine(e["d"], e["lo"], e["hi"]), 0.55
    if k == "howl": return V.howl(e["d"]), 0.75
    if k == "yelp": return V.yelp(), 0.8
    if k == "pant": return V.play_pant(e["n"]), 0.55
    if k == "sigh": return V.sigh(e["d"]), 0.5
    raise ValueError(k)


def main():
    n = int(TOTAL * SR) + SR
    mus = np.zeros(n); vox = np.zeros(n); sfx = np.zeros(n)
    tt = lambda d: np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(9)
    mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(buf, sig, t0, vol=1.0):
        i0 = int(t0 * SR); e = min(n, i0 + len(sig))
        if e > i0: buf[i0:e] += sig[: e - i0] * vol

    def note(f, d, kind="tri", decay=None):
        t = tt(d)
        if kind == "tri": s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == "sq": s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5
        elif kind == "pluck": s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)
        else: s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
        dk = decay if decay is not None else {"tri": 3.5, "sq": 3.5, "pluck": 9, "sin": 2.2}[kind]
        return s * np.minimum(1, t / 0.008) * np.exp(-t * dk)

    def thump(f=80, d=0.18):
        k = tt(d); return np.sin(2 * np.pi * (f * np.exp(-k * 18)) * k * 6) * np.exp(-k * 22)

    def hat():
        k = tt(0.04); return rng.standard_normal(len(k)) * np.exp(-k * 80)

    def groove(t0, t1, bpm0, bpm1, mel, chords, vol=1.0, kick=True, lead=True, octave=0):
        t, step = t0, 0
        while t < t1 - 0.05:
            bpm = bpm0 + (bpm1 - bpm0) * ((t - t0) / max(0.01, t1 - t0)); beat = 60 / bpm / 2
            add(mus, note(mtof(mel[step % len(mel)] + octave), beat * 1.8, "sin"), t, 0.10 * vol)
            if lead: add(mus, note(mtof(mel[(step + 2) % len(mel)] + 12 + octave), beat * 1.1, "sq"), t, 0.022 * vol)
            if step % 4 == 0:
                for m in chords[(step // 8) % len(chords)]: add(mus, note(mtof(m), beat * 4, "tri"), t, 0.07 * vol)
                if kick: add(mus, thump(90, 0.12), t, 0.3 * vol)
            if kick and step % 2 == 0: add(mus, hat(), t + beat, 0.035 * vol)
            t += beat; step += 1

    def ding(t0):
        add(sfx, note(mtof(96), 0.5, "sin"), t0, 0.10); add(sfx, note(mtof(103), 0.5, "sin"), t0 + 0.07, 0.08)

    mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 77, 74]
    ch = [(48, 55, 64), (53, 57, 65), (55, 59, 62), (48, 55, 64)]
    tense = [60, 63, 67, 63, 62, 65, 68, 65]
    tch = [(45, 52, 60), (44, 51, 60)]

    # ---- 音乐: 钩子快 → 标题拨弦 → 翻译段一段比一段快 → 低吼段紧张小调 → 嚎叫段警笛 → 出门静音 → 科普温柔 → 傍晚暖和弦 → 结尾琶音
    groove(0, S["title"], 150, 158, mel, ch, 0.9)
    for j, m in enumerate([72, 76, 79, 76, 74, 77, 81, 79]):
        add(mus, note(mtof(m), 0.4, "pluck"), S["title"] + 0.1 + j * 0.3, 0.15)
    groove(S["alert"], S["growl"], 112, 150, mel, ch, 0.8)
    groove(S["growl"], S["howl"], 96, 120, tense, tch, 0.8, lead=False, octave=-12)
    for j in range(8): add(mus, note(mtof(36), 0.4, "sin", 4), S["growl"] + j * 0.45, 0.25)   # 心跳低音
    groove(S["howl"], S["alone"] + 0.5, 150, 160, mel, ch, 0.45, kick=True, lead=False)
    # 出门: 门一关, 音乐全停, 只剩几个低音
    for j, m in enumerate([67, 64, 60]): add(mus, note(mtof(m), 1.4, "sin", 1.5), S["alone"] + 0.2 + j * 0.45, 0.06)
    add(mus, note(mtof(45), 2.4, "sin", 0.9), S["alone"] + 2.0, 0.12)
    for kk, c in enumerate([(64, 67, 72), (62, 65, 69), (60, 64, 67), (60, 64, 67, 72), (65, 69, 72), (64, 67, 72)]):
        for jj, m in enumerate(c): add(mus, note(mtof(m), 2.4, "sin"), S["why"] + kk * 1.0 + jj * 0.1, 0.07)
    for kk, c in enumerate([(60, 64, 67), (65, 69, 72), (64, 67, 72), (65, 69, 72, 77), (60, 64, 67, 72)]):
        for m in c: add(mus, note(mtof(m), 1.8, "sin", 1.2), S["home"] + 0.3 + kk * 0.95, 0.06)
    for j, m in enumerate([72, 76, 79, 84, 79, 76]): add(mus, note(mtof(m), 0.35, "pluck"), S["home"] + 1.3 + j * 0.22, 0.10)
    for j, m in enumerate([60, 64, 67, 72, 76, 79, 84, 88]): add(mus, note(mtof(m), 1.2, "sin", 1.6), S["end"] + 0.2 + j * 0.22, 0.08)
    for m in (60, 64, 67, 72): add(mus, note(mtof(m), 3.0, "sin", 0.8), S["end"] + 0.2, 0.06)

    # ---- 音效: 切场景叮, 门铃, 脚步, 扫地机, 警笛, 关门, 开门
    for name in [d[0] for d in DURS[1:]]: ding(S[name])
    add(sfx, note(mtof(88), 0.7, "sin", 2.5), S["alert"] + 0.2, 0.16); add(sfx, note(mtof(84), 0.9, "sin", 2.5), S["alert"] + 0.45, 0.16)   # 叮咚
    for kk in np.arange(0.1, 1.2, 0.3): add(sfx, thump(140, 0.06), S["greet"] + kk, 0.12)   # 脚步
    k_ = tt(3.0)   # 扫地机器人的嗡嗡声 (越来越近)
    add(sfx, (np.sin(2 * np.pi * 118 * k_) + 0.4 * np.sin(2 * np.pi * 236 * k_) + 0.3 * V._noise(len(k_), 30)) * np.minimum(1, k_ / 1.5) * np.minimum(1, (3.0 - k_) / 0.1), S["growl"], 0.06)
    add(sfx, thump(120, 0.1), S["growl"] + 2.82, 0.5)   # 轻轻撞到
    k_ = tt(3.6)   # 救护车: 两音交替 (远处, 先小后大)
    f = np.where((k_ % 1.0) < 0.5, 950, 760)
    add(sfx, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, k_ / 1.2) * np.minimum(1, (3.6 - k_) / 0.3), S["howl"], 0.09)
    k_ = tt(0.06); click = np.sin(2 * np.pi * 1500 * k_) * np.exp(-k_ * 80) + rng.standard_normal(len(k_)) * np.exp(-k_ * 120) * 0.5
    add(sfx, click, S["alone"] + 1.95, 0.5); add(sfx, thump(50, 0.3), S["alone"] + 1.95, 0.5)
    add(sfx, click, S["home"] + 0.1, 0.4)
    add(sfx, note(mtof(88), 0.8, "sin"), S["home"] + 0.05, 0.08)

    # ---- 狗叫声轨
    for e in EV:
        sig, vol = voice(e)
        e["d"] = round(len(sig) / SR, 3)
        add(vox, sig, e["t"], vol)

    # 狗叫时音乐让一让 (ducking), 出门那段门一关音乐停
    env = np.convolve(np.abs(vox), np.ones(int(0.03 * SR)) / int(0.03 * SR), "same")
    duck = np.convolve(np.minimum(1, env * 4), np.ones(int(0.12 * SR)) / int(0.12 * SR), "same")
    mus *= 1 - 0.6 * duck
    cut0, cut1 = int((S["alone"] + 1.95) * SR), int(S["why"] * SR)
    mus[cut0:cut1] = 0   # 门关上: 音乐全停, 只留一个低音
    k_ = tt(2.4); mus[int((S["alone"] + 2.0) * SR):int((S["alone"] + 2.0) * SR) + len(k_)] += note(mtof(45), 2.4, "sin", 0.9) * 0.12
    out = mus * 0.85 + sfx + vox * 0.75
    fade, end = int(1.0 * SR), int(TOTAL * SR)
    out[end - fade:end] *= np.linspace(1, 0, fade); out = out[:end]
    out = out / (np.abs(out).max() + 1e-9) * 0.9
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

    # ---- timeline.json: 每帧狗叫响度 (0..1), 画面用来开嘴 / 画波形
    hop = SR // FPS
    nf = int(round(TOTAL * FPS))
    rms = np.array([np.sqrt(np.mean(vox[i * hop:(i + 1) * hop] ** 2)) for i in range(nf)])
    rms = np.clip(rms / (np.percentile(rms[rms > 0.01], 95) + 1e-9), 0, 1)
    # 再细一点 (每帧 4 个子块), 给翻译机的波形条用
    sub = hop // 4
    fine = np.array([np.sqrt(np.mean(vox[i * sub:(i + 1) * sub] ** 2)) for i in range(nf * 4)])
    fine = np.clip(fine / (np.percentile(fine[fine > 0.01], 95) + 1e-9), 0, 1)
    tl = dict(fps=FPS, dur=TOTAL, scenes=[dict(name=a, start=round(S[a], 3), dur=b) for a, b in DURS], events=EV,
              vox=[round(float(x), 3) for x in rms], voxFine=[round(float(x), 3) for x in fine])
    with open(os.path.join(HERE, "timeline.json"), "w") as f:
        json.dump(tl, f, ensure_ascii=False, separators=(",", ":"))
    print("audio ok", TOTAL, "events", len(EV))


if __name__ == "__main__":
    main()
