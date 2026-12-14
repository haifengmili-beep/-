#!/usr/bin/env python3
"""《假如全世界的猫咪都在唱圣诞歌》配乐 + 时间线.
曲子: Jingle Bells 副歌 (1857, 公有领域). 歌词全部是“喵”, 程序合成猫叫声来唱旋律.
一只猫 → 三声部 → 一条街 → 全城 → 全世界 → 雪橇上天 (高潮) → 拖长音; 越往后越快、人越多.
同时写出 timeline.json (场景起止 + 每个音符的时间), 画面里的猫按它张嘴、点头.
"""
import json, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
FPS = 30

# ---------------------------------------------------------------- 旋律 (C 大调, MIDI; 猫唱高一个八度)
E, F, G, C, D = 64, 65, 67, 60, 62
BARS = [
    [(E, 1), (E, 1), (E, 2)], [(E, 1), (E, 1), (E, 2)], [(E, 1), (G, 1), (C, 1.5), (D, .5)], [(E, 4)],
    [(F, 1), (F, 1), (F, 1.5), (F, .5)], [(F, 1), (E, 1), (E, 1), (E, .5), (E, .5)], [(E, 1), (D, 1), (D, 1), (E, 1)], [(D, 2), (G, 2)],
    [(E, 1), (E, 1), (E, 2)], [(E, 1), (E, 1), (E, 2)], [(E, 1), (G, 1), (C, 1.5), (D, .5)], [(E, 4)],
    [(F, 1), (F, 1), (F, 1), (F, 1)], [(F, 1), (E, 1), (E, 1), (E, .5), (E, .5)], [(G, 1), (G, 1), (F, 1), (D, 1)], [(C, 4)],
]
CHORD = {'C': (48, 52, 55), 'F': (53, 57, 60), 'D': (50, 54, 57), 'G': (43, 47, 50, 53), 'Am': (45, 48, 52)}
BAR_CH = ['C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C']
THIRD_BELOW = {64: 60, 67: 64, 60: 57, 62: 59, 65: 62}

# 场景: (名字, 小节区间, bpm, 歌手数, 额外拖长秒数) ; 非唱歌段: (名字, None, 时长)
PLAN = [
    ('title', None, 3.0),
    ('one', (0, 2), 120, 1, 0.0),
    ('trio', (2, 4), 126, 3, 0.0),
    ('street', (4, 6), 132, 6, 0.0),
    ('city', (6, 8), 140, 8, 0.0),
    ('world', (8, 10), 148, 10, 0.0),
    ('sky', (10, 14), 154, 12, 0.0),
    ('finale', (14, 16), 160, 14, 1.3),
    ('why', None, 4.6),
    ('back', 'soft', 96, 1, 0.5),
    ('end', None, 3.6),
]


def build_timeline():
    scenes, notes, t = [], [], 0.0
    for p in PLAN:
        name = p[0]
        if p[1] is None:
            scenes.append(dict(name=name, start=t, dur=p[2], bpm=0, singers=0)); t += p[2]; continue
        _, bars, bpm, singers, extra = p
        spb = 60 / bpm
        if bars == 'soft':   # 温柔版: “jingle all the way” 慢唱
            seq = [[(E, 1), (G, 1), (C, 1.5), (D, .5)], [(E, 4)]]; chords = ['C', 'C']
        else:
            seq = BARS[bars[0]:bars[1]]; chords = BAR_CH[bars[0]:bars[1]]
        tt = t
        for bi, bar in enumerate(seq):
            for k, (m, b) in enumerate(bar):
                last = bi == len(seq) - 1 and k == len(bar) - 1
                d = b * spb + (extra if last else 0)
                notes.append(dict(t=round(tt, 4), d=round(d, 4), m=m, s=name, ch=chords[bi]))
                tt += b * spb
        dur = len(seq) * 4 * spb + extra
        scenes.append(dict(name=name, start=t, dur=dur, bpm=bpm, singers=singers, chords=chords)); t += dur
    # 结尾卡片上最后一声“喵～”
    end = scenes[-1]
    notes.append(dict(t=round(end['start'] + 0.35, 4), d=1.1, m=72, s='end', ch='C'))
    return scenes, notes, t


# ---------------------------------------------------------------- 合成
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def sstep(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def meow(f0, dur, fscale=1.0, bright=1.0, rng=None, soft=False):
    """一声“喵”: m → i → a → o 的共振峰滑动 + 起音上滑 + 颤音 + 尾音下坠."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    scoop = -2.2 * np.exp(-t / 0.035)                                   # 起音从下面滑上来
    vib = 0.25 * np.sin(2 * np.pi * 5.6 * t) * sstep(0.15, 0.3, t)     # 颤音
    fall = -(1.8 if dur > 0.3 else 0.8) * sstep(0.72, 1.0, u)           # “ow” 往下掉
    f = f0 * 2 ** ((scoop + vib + fall) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    # 共振峰轨迹 (猫的声道小, 整体偏高)
    k1 = sstep(0.04, 0.25, u); k2 = sstep(0.65, 1.0, u)
    F1 = (420 + (1050 - 420) * k1 - (1050 - 650) * k2) * fscale
    F2 = (1500 + (2600 - 1500) * sstep(0.04, 0.14, u) - (2600 - 1750) * sstep(0.14, 0.4, u) - (1750 - 1150) * k2) * fscale
    F3 = 3200 * fscale
    out = np.zeros(n)
    k = 1
    while k * f0 < 7500:
        fk = k * f
        a = np.exp(-((fk - F1) / 420) ** 2) + 0.75 * np.exp(-((fk - F2) / 520) ** 2) + 0.25 * bright * np.exp(-((fk - F3) / 700) ** 2)
        out += a * np.sin(k * ph + (k * 1.3)) / k ** 0.45
        k += 1
    nasal = 0.35 + 0.65 * sstep(0.03, 0.16, u)                          # “m” 闭着嘴, 小声
    env = np.minimum(1, t / 0.012) * nasal * np.minimum(1, (dur - t) / max(0.03, dur * 0.12))
    if rng is not None:
        out += rng.standard_normal(n) * 0.04 * np.exp(-((F2 - 2000) / 2000) ** 2)
    out *= env * (0.6 if soft else 1)
    return out


def main():
    scenes, notes, total = build_timeline()
    S = {s['name']: s for s in scenes}
    n = int(total * SR) + SR
    L = np.zeros(n); R = np.zeros(n); VOX_L = np.zeros(n); VOX_R = np.zeros(n)
    rng = np.random.default_rng(7)
    tt = lambda d: np.arange(int(d * SR)) / SR

    def add(sig, t0, vol=1.0, pan=0.0, vox=False):
        i0 = int(t0 * SR)
        if i0 < 0: sig = sig[-i0:]; i0 = 0
        e = min(n, i0 + len(sig)); s = sig[: e - i0] * vol
        l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
        if vox: VOX_L[i0:e] += s * l; VOX_R[i0:e] += s * r
        else: L[i0:e] += s * l; R[i0:e] += s * r

    def tone(f, d, kind='tri', dec=3.5):
        t = tt(d)
        if kind == 'tri': s = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        elif kind == 'bell': s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
        else: s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.006) * np.exp(-t * dec)

    def jingle(d=0.18):   # 雪橇铃
        t = tt(d); s = np.zeros(len(t))
        for f in rng.uniform(4800, 9500, 6): s += np.sin(2 * np.pi * f * t + rng.uniform(0, 6))
        nz = rng.standard_normal(len(t)); nz = nz - np.convolve(nz, np.ones(4) / 4, 'same')
        return (s * 0.15 + nz * 0.5) * np.exp(-t * 26) * np.minimum(1, t / 0.002)

    def kick():
        k = tt(0.25); return np.sin(2 * np.pi * (55 + 90 * np.exp(-k * 30)) * k * 1.0 + 0) * np.exp(-k * 14)

    def clap():
        k = tt(0.2); nz = rng.standard_normal(len(k)); nz = nz - np.convolve(nz, np.ones(6) / 6, 'same')
        return nz * np.exp(-k * 22)

    def crash(d=2.2):
        k = tt(d); nz = rng.standard_normal(len(k)); nz = nz - np.convolve(nz, np.ones(3) / 3, 'same')
        return nz * np.exp(-k * 2.2) * np.minimum(1, k / 0.004)

    # 开场: 铃铛 + 音乐盒琶音 (先空一拍, 让标题落地)
    for j in range(10):
        add(jingle(), 0.4 + j * 0.25, 0.10 + 0.02 * (j % 2), pan=0.3 * np.sin(j))
    for j, m in enumerate([72, 76, 79, 84, 79, 76, 79, 84]):
        add(tone(mtof(m + 12), 0.8, 'bell', 4), 0.5 + j * 0.3, 0.09)

    # 歌曲伴奏 (按场景的拍子走)
    SONG = ['one', 'trio', 'street', 'city', 'world', 'sky', 'finale']
    for si, name in enumerate(SONG):
        sc = S[name]; spb = 60 / sc['bpm']; nb = len(sc['chords']) * 4
        lvl = si / (len(SONG) - 1)
        for b in range(nb):
            t0 = sc['start'] + b * spb; ch = CHORD[sc['chords'][b // 4]]
            root = ch[0] - 12 if ch[0] > 45 else ch[0]
            if b % 2 == 0: add(tone(mtof(root if b % 4 == 0 else root + 7), spb * 1.5, 'tri', 3.0), t0, 0.22)   # oom
            else:
                for m in ch[:3]: add(tone(mtof(m + 12), spb * 0.8, 'sin', 6), t0, 0.06)                          # pah
            add(jingle(), t0, 0.12 + 0.06 * lvl, pan=-0.2)
            if si >= 1: add(jingle(0.12), t0 + spb / 2, 0.07 + 0.05 * lvl, pan=0.25)
            if si >= 2 and b % 2 == 0: add(kick(), t0, 0.55)
            if si >= 3 and b % 2 == 1: add(clap(), t0, 0.16 + 0.08 * lvl)
            if si >= 5: add(kick(), t0 + spb / 2, 0.25) if b % 4 == 3 else None
        if name in ('trio', 'street', 'city', 'world', 'sky', 'finale'):   # 切场景 叮
            add(tone(mtof(96), 0.5, 'bell', 5), sc['start'], 0.10); add(tone(mtof(103), 0.5, 'bell', 5), sc['start'] + 0.06, 0.08)
    add(crash(), S['sky']['start'], 0.22); add(crash(3.0), S['finale']['start'] + S['finale']['dur'] - 1.3 - 4 * 60 / 160, 0.25)
    for j in range(7):   # 结尾长音上的烟花 嘭
        t0 = S['finale']['start'] + 1.6 + j * 0.3
        k = tt(0.5); add(rng.standard_normal(len(k)) * np.exp(-k * 9) * 0.6 + np.sin(2 * np.pi * 70 * k) * np.exp(-k * 12), t0, 0.12, pan=rng.uniform(-0.7, 0.7))
    add(tone(mtof(96), 0.6, 'bell', 5), S['why']['start'], 0.10)

    # 猫的合唱: 每个场景歌手数不同 (主旋律 + 三度和声 + 低八度), 越往后越多
    for nt in notes:
        sc = S[nt['s']]; singers = max(1, sc['singers'])
        soft = nt['s'] in ('back', 'end')
        for v in range(singers):
            part = 0 if v == 0 else (1 if v % 3 == 1 else (2 if v % 3 == 2 else 0))
            if nt['s'] == 'trio': part = v
            m = nt['m'] + 12
            if part == 1: m = THIRD_BELOW.get(nt['m'], nt['m'] - 3) + 12
            if part == 2: m = nt['m']
            if soft: m = nt['m'] + 12
            vr = np.random.default_rng(v * 31 + 5)
            fsc = [1.0, 1.12, 0.9][part] * (1 + 0.06 * vr.standard_normal()) if v else 1.0
            det = 0 if v == 0 else vr.uniform(-14, 14)
            jit = 0 if v == 0 else vr.uniform(0, 0.025)
            d = min(nt['d'] * 0.92, nt['d'] - 0.03) if nt['d'] < 1 else nt['d'] * 0.95
            sig = meow(mtof(m + det / 100), d, fsc, bright=1 + 0.3 * part, rng=rng, soft=soft)
            gain = (0.30 if v == 0 else 0.22 / np.sqrt(1 + 0.15 * v))
            pan = 0 if v == 0 else vr.uniform(-0.8, 0.8)
            add(sig, nt['t'] + jit, gain, pan=pan, vox=True)
        # 钢片琴跟着旋律 (第二段以后)
        if nt['s'] in ('trio', 'street', 'city', 'world', 'sky', 'finale', 'back'):
            add(tone(mtof(nt['m'] + 24), 0.6, 'bell', 5), nt['t'], 0.05)

    # 温柔段: 科普 + 反转, 柔和和弦
    soft_ch = [('C', 0), ('Am', 1.15), ('F', 2.3), ('G', 3.45)]
    for c, dt in soft_ch:
        for j, m in enumerate(CHORD[c][:3]): add(tone(mtof(m + 12), 2.4, 'sin', 1.4), S['why']['start'] + dt + j * 0.08, 0.10)
    for j, m in enumerate([72, 76, 79, 84, 83, 79, 76, 72]): add(tone(mtof(m + 12), 0.7, 'bell', 4), S['why']['start'] + 0.3 + j * 0.55, 0.04)
    bk = S['back']
    for c, dt in [('C', 0), ('F', 1.25), ('C', 2.5), ('G', 3.75)]:
        for j, m in enumerate(CHORD[c][:3]): add(tone(mtof(m + 12), 2.0, 'sin', 1.3), bk['start'] + dt + j * 0.1, 0.09)
    for j in range(8): add(jingle(), bk['start'] + j * 0.625, 0.04)
    en = S['end']
    for j, m in enumerate([60, 64, 67, 72, 74, 76]): add(tone(mtof(m + 12), 3.2, 'sin', 1.0), en['start'] + j * 0.1, 0.08)
    for j in range(6): add(jingle(), en['start'] + 0.2 + j * 0.3, 0.05)

    # 混响 (只给人声多一点) + 混音
    ir_n = int(1.1 * SR); irt = np.arange(ir_n) / SR
    ir = rng.standard_normal(ir_n) * np.exp(-irt * 4.5); ir[:int(0.02 * SR)] = 0
    def conv(x):
        N = 1 << int(np.ceil(np.log2(len(x) + ir_n)))
        return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]
    wetL, wetR = conv(VOX_L + 0.4 * L), conv(VOX_R + 0.4 * R)
    sc = 0.5 / (np.abs(wetL).max() + 1e-9)
    outL = L + VOX_L + wetL * sc * 0.35; outR = R + VOX_R + wetR * sc * 0.35
    end = int(total * SR); fade = int(1.0 * SR)
    st = np.stack([outL[:end], outR[:end]], 1)
    st[end - fade:] *= np.linspace(1, 0, fade)[:, None]
    st = np.tanh(st / (np.abs(st).max() + 1e-9) * 1.3) / np.tanh(1.3) * 0.9
    with wave.open(os.path.join(HERE, 'output', '_audio.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
    with open(os.path.join(HERE, 'timeline.json'), 'w') as fp:
        json.dump(dict(fps=FPS, dur=round(total, 3), scenes=scenes, notes=notes), fp, ensure_ascii=False, indent=0)
    print('audio ok', round(total, 2), 's,', len(notes), 'notes')


if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'output'), exist_ok=True)
    main()
