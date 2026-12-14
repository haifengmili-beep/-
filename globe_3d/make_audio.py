#!/usr/bin/env python3
"""《假如全世界的猫咪都在唱圣诞歌 · 水晶球版》配乐 + 时间线 (进行曲 + 音乐盒).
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
    ('hook', None, 4.6),
    ('one', (0, 2), 120, 1, 0.0),
    ('sleep', None, 2.4),           # 笑点: 睡着了 (音乐停)
    ('high', (2, 4), 124, 1, 0.0),
    ('street', (4, 8), 132, 3, 0.0),  # 最后一个高音破音
    ('chase', None, 2.8),           # 笑点: 扑星星 (音乐停)
    ('market', (8, 11), 144, 8, 0.0),
    ('push', (11, 14), 144, 8, 0.0),  # 笑点: 每拍推一个礼物下桌
    ('final', (14, 16), 150, 14, 1.4),
    ('reveal', None, 3.6),
    ('paw', None, 2.8),             # 笑点: 拍玻璃
    ('why', None, 4.2),
    ('back', 'soft', 92, 1, 0.6),
    ('reply', None, 3.2),           # 笑点: 女孩学猫叫
    ('end', None, 3.4),
]
# 特殊的叫声: (场景, 秒, 时长, 音, 谁, 风格)  谁: 0 大 1 中 2 小 / 'win' 窗户猫 / 'girl' 女孩 / 'pet' 家里的猫
EXTRA = [
    ('hook', 0.55, 0.42, 60, 0, ''), ('hook', 1.0, 0.42, 64, 1, ''), ('hook', 1.45, 0.42, 67, 2, ''),
    ('hook', 2.0, 0.42, 72, 2, 'fail'), ('hook', 3.25, 1.15, 72, 2, ''),
    ('sleep', 1.55, 0.45, 76, 'win', 'startle'),
    ('chase', 2.15, 0.55, 64, 'crowd', 'muffled'),
    ('reply', 0.3, 0.7, 64, 'girl', 'girl'), ('reply', 2.05, 0.5, 72, 'pet', 'startle'),
    ('end', 0.3, 1.3, 60, 0, ''), ('end', 0.3, 1.3, 64, 1, ''), ('end', 0.3, 1.3, 67, 2, ''), ('end', 0.75, 1.0, 72, 2, ''),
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
        bar0 = bars[0] if bars != 'soft' else 100
        tt = t
        for bi, bar in enumerate(seq):
            for k, (m, b) in enumerate(bar):
                last = bi == len(seq) - 1 and k == len(bar) - 1
                d = b * spb + (extra if last else 0)
                notes.append(dict(t=round(tt, 4), d=round(d, 4), m=m, s=name, ch=chords[bi], bar=bar0 + bi, k=k))
                tt += b * spb
        dur = len(seq) * 4 * spb + extra
        scenes.append(dict(name=name, start=t, dur=dur, bpm=bpm, singers=singers, chords=chords)); t += dur
    S = {s['name']: s for s in scenes}
    for (sc, dt, d, m, who, style) in EXTRA:
        notes.append(dict(t=round(S[sc]['start'] + dt, 4), d=d, m=m, s=sc, ch='C', who=who, style=style))
    for n in notes:   # 一条街最后那个高音: 破音
        if n['s'] == 'street' and n.get('bar') == 7 and n['m'] == G: n['style'] = 'crack'
    notes.sort(key=lambda n: n['t'])
    return scenes, notes, t


# ---------------------------------------------------------------- 合成
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def sstep(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def meow(f0, dur, fscale=1.0, bright=1.0, rng=None, soft=False, style=''):
    """一声奶声奶气的小奶猫“咪～呜”: 声道很小 (共振峰偏高), 音色偏“i/e”, 软起音、带气声,
    音高先往上撒娇似地扬一下再轻轻落下, 颤音快而细 (小奶猫的声音会抖)."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    r = rng if rng is not None else np.random.default_rng(1)
    scoop = -1.6 * np.exp(-t / 0.05)                                     # 软软地滑上来
    lift = 0.9 * np.sin(np.pi * np.clip(u / 0.55, 0, 1)) ** 2            # 撒娇似地往上扬
    wob = (0.32 + 0.1 * r.random()) * np.sin(2 * np.pi * (7.2 + r.random()) * t + r.random() * 6) * sstep(0.08, 0.2, t)
    fall = -(2.4 if dur > 0.3 else 1.0) * sstep(0.6, 1.0, u)             # 尾音“呜”往下落
    extra = 0
    if style == 'crack':     # 破音: 唱到一半突然往上翻, 声音发劈
        extra = 7 * sstep(0.42, 0.47, u) + 1.2 * np.sin(2 * np.pi * 23 * t) * sstep(0.45, 0.5, u)
    if style == 'startle':   # 惊醒/惊讶: 一下子冲上去
        extra = 3 * sstep(0.0, 0.25, u) - 1.0
    if style == 'fail':      # 够不着: 往上够, 半路泄气掉下来
        extra = -3 + 2.2 * sstep(0, 0.45, u) - 6 * sstep(0.5, 1.0, u)
    f = f0 * 2 ** ((scoop + lift + wob + fall + extra) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    fs = fscale * 1.32                                                   # 小小的声道
    k1 = sstep(0.03, 0.22, u); k2 = sstep(0.6, 1.0, u)
    F1 = (480 + 260 * k1 - 260 * k2) * fs
    F2 = (1700 + 900 * sstep(0.03, 0.16, u) - 300 * sstep(0.16, 0.5, u) - 700 * k2) * fs
    F3 = 3300 * fs
    out = np.zeros(n)
    k = 1
    while k * f0 < 9000:
        fk = k * f
        a = np.exp(-((fk - F1) / 380) ** 2) + 0.85 * np.exp(-((fk - F2) / 480) ** 2) + 0.22 * bright * np.exp(-((fk - F3) / 650) ** 2)
        out += a * np.sin(k * ph + k * 1.3) / k ** 0.95                  # 高次谐波压低: 声音软、不刺
        k += 1
    breath = r.standard_normal(n)                                        # 气声 (奶味的关键)
    breath = np.convolve(breath, np.ones(5) / 5, 'same') - np.convolve(breath, np.ones(40) / 40, 'same')
    out = out + breath * 0.11 * (0.6 + 0.4 * np.exp(-t / 0.08))
    nasal = 0.45 + 0.55 * sstep(0.02, 0.14, u)                           # “m” 很短很轻
    env = sstep(0, 0.035, t) * nasal * np.minimum(1, (dur - t) / max(0.04, dur * 0.18))
    env *= 1 + 0.12 * np.sin(2 * np.pi * 9 * t) * sstep(0.1, 0.25, t)    # 一点点抖
    if style == 'crack': out *= 1 + 0.6 * np.sin(2 * np.pi * 31 * t) * sstep(0.45, 0.5, u)
    if style == 'fail': env *= 0.75
    if style == 'muffled':   # 嘴里叼着东西: “唔喵”
        out = np.convolve(out, np.ones(14) / 14, 'same') * 1.8
    return out * env * (0.65 if soft else 1)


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

    def mbox(f, d=1.2, dec=3.2):   # 音乐盒: 高音金属齿 + 轻微失谐
        t = tt(d)
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9) + 0.2 * np.sin(2 * np.pi * f * 5.2 * t) * np.exp(-t * 18)
        return s * np.minimum(1, t / 0.002) * np.exp(-t * dec)

    def snare(d=0.16):
        k = tt(d); nz = rng.standard_normal(len(k)); nz = nz - 0.6 * np.convolve(nz, np.ones(3) / 3, 'same')
        return (nz * 0.8 + 0.4 * np.sin(2 * np.pi * 190 * k)) * np.exp(-k * 28)

    # 开场: 铃铛 + 音乐盒
    for j in range(12):
        add(jingle(), 0.2 + j * 0.25, 0.08 + 0.02 * (j % 2), pan=0.3 * np.sin(j))
    for j, m in enumerate([72, 76, 79, 84]):
        add(mbox(mtof(m + 12)), 0.1 + j * 0.12, 0.06)

    # 歌曲伴奏 (进行曲: 低音号 oom-pah + 军鼓 + 铃铛 + 音乐盒旋律)
    SONG = ['one', 'high', 'street', 'market', 'push', 'final']
    for si, name in enumerate(SONG):
        sc = S[name]; spb = 60 / sc['bpm']; nb = len(sc['chords']) * 4
        lvl = si / (len(SONG) - 1)
        for b in range(nb):
            t0 = sc['start'] + b * spb; ch = CHORD[sc['chords'][b // 4]]
            root = ch[0] - 12 if ch[0] > 45 else ch[0]
            if b % 2 == 0: add(tone(mtof(root if b % 4 == 0 else root + 7), spb * 1.2, 'tri', 3.5), t0, 0.26)   # oom
            else:
                for m in ch[:3]: add(tone(mtof(m + 12), spb * 0.6, 'sin', 7), t0, 0.06)                          # pah
            add(jingle(), t0, 0.08 + 0.06 * lvl, pan=-0.2)
            if si >= 1: add(jingle(0.12), t0 + spb / 2, 0.05 + 0.05 * lvl, pan=0.25)
            if si >= 1 and b % 2 == 1: add(snare(), t0, 0.16 + 0.1 * lvl)
            if si >= 2 and b % 2 == 0: add(kick(), t0, 0.5)
            if si >= 2 and b % 4 == 3:   # 进行曲小军鼓滚奏
                for r_ in range(3): add(snare(0.08), t0 + spb * (0.25 + r_ * 0.25), 0.08 + 0.05 * lvl)
            if si >= 3 and b % 2 == 1: add(clap(), t0, 0.12 + 0.06 * lvl)
        if name not in ('one', 'push'):   # 切场景 叮
            add(tone(mtof(96), 0.5, 'bell', 5), sc['start'], 0.09); add(tone(mtof(103), 0.5, 'bell', 5), sc['start'] + 0.06, 0.07)
    add(crash(), S['market']['start'], 0.2)
    fin = S['final']; last_t = fin['start'] + fin['dur'] - 1.4 - 4 * 60 / 150
    add(crash(3.0), last_t, 0.25)
    for j in range(6):   # 长音上的烟花 嘭
        t0 = last_t + 0.2 + j * 0.3
        k = tt(0.5); add(rng.standard_normal(len(k)) * np.exp(-k * 9) * 0.6 + np.sin(2 * np.pi * 70 * k) * np.exp(-k * 12), t0, 0.1, pan=rng.uniform(-0.7, 0.7))
    # 揭晓: 音乐盒发条转完 —— 越来越慢、越来越低, 咔哒停住
    rv = S['reveal']; tcur = rv['start'] + 0.25; gap = 0.22; bend = 0.0
    for j, m in enumerate([76, 79, 72, 74, 76, 74, 72]):
        add(mbox(mtof(m + 12 - bend), 1.4, 2.4), tcur, 0.12)
        tcur += gap; gap *= 1.38; bend += 0.35
        if tcur > rv['start'] + rv['dur'] - 0.5: break
    k = tt(0.05); add(rng.standard_normal(len(k)) * np.exp(-k * 120), min(tcur, rv['start'] + rv['dur'] - 0.4), 0.25)  # 咔哒
    add(tone(mtof(96), 0.6, 'bell', 5), S['why']['start'], 0.08)

    # ------------------------------------------------ 笑点音效
    def wood(f=820, d=0.18):   # 木鱼 咚
        k = tt(d); return (np.sin(2 * np.pi * f * k) + 0.5 * np.sin(2 * np.pi * f * 2.3 * k)) * np.exp(-k * 28)
    def whoosh(d=0.5):
        k = tt(d); nz = rng.standard_normal(len(k)); nz = nz - np.convolve(nz, np.ones(8) / 8, 'same')
        return nz * np.sin(np.pi * k / d) ** 2
    def boing(d=0.5, f0=220, f1=700):
        k = tt(d); return np.sin(2 * np.pi * (f0 + (f1 - f0) * k / d) * k) * np.exp(-k * 4)
    def clink(f=2600):
        k = tt(0.35); return (np.sin(2 * np.pi * f * k) + 0.5 * np.sin(2 * np.pi * f * 1.48 * k)) * np.exp(-k * 14)
    def snore(d=0.9):   # 呼噜: 低沉的气声, 一呼一吸
        k = tt(d); nz = np.convolve(rng.standard_normal(len(k)), np.ones(60) / 60, 'same') * 6
        return (nz * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * k)) + 0.4 * np.sin(2 * np.pi * 95 * k)) * np.sin(np.pi * k / d) ** 2
    hk = S['hook']['start']
    add(boing(0.35, 300, 520), hk + 2.55, 0.12); add(boing(0.3, 360, 620), hk + 2.85, 0.12)   # 踩头往上爬
    k = tt(0.15); add(np.sin(2 * np.pi * 180 * k) * np.exp(-k * 30), hk + 3.05, 0.2)          # 踩到大哥头上 噗
    sl = S['sleep']['start']
    add(snore(0.8), sl + 0.1, 0.25); add(snore(0.7), sl + 0.95 - 0.1, 0.2)
    add(wood(), sl + 1.4, 0.35); add(wood(1300, 0.1), sl + 1.42, 0.15)
    st_ = S['street']; crack_t = [n['t'] for n in notes if n.get('style') == 'crack'][0]
    add(whoosh(0.25), crack_t + 0.75, 0.1); add(whoosh(0.25), crack_t + 0.82, 0.1)       # 邻居齐刷刷转头
    ch_ = S['chase']['start']
    add(whoosh(0.35), ch_ + 0.35, 0.35); k = tt(0.06); add(rng.standard_normal(len(k)) * np.exp(-k * 80), ch_ + 0.5, 0.4)  # 啪
    add(whoosh(0.7), ch_ + 0.6, 0.18)
    for j in range(3): add(boing(0.4, 250 + 60 * j, 600 + 80 * j), ch_ + 1.35 + j * 0.15, 0.13)
    k = tt(0.2); add(np.sin(2 * np.pi * 90 * k) * np.exp(-k * 15), ch_ + 1.85, 0.4)       # 叠罗汉 噗通
    ps = S['push']; spb = 60 / ps['bpm']
    for b in range(int(len(ps['chords']) * 4)):
        if b % 2 == 0:   # 每两拍推下一个礼物: 先“嗖”再“咚”
            add(whoosh(0.18), ps['start'] + b * spb - 0.12, 0.07)
            k = tt(0.25); add(np.sin(2 * np.pi * (140 - 60 * k) * k) * np.exp(-k * 18), ps['start'] + b * spb, 0.3); add(wood(500, 0.1), ps['start'] + b * spb, 0.09)
    pw = S['paw']['start']
    for j, dt in enumerate([0.35, 0.7, 1.0, 1.25, 1.5, 1.7]): add(clink(2400 + 300 * (j % 3)), pw + dt, 0.12)
    add(whoosh(1.2), pw + 0.5, 0.06)
    rp = S['reply']['start']
    k = tt(0.35); add(np.sin(2 * np.pi * (900 + 1600 * k / 0.35) * k) * np.exp(-k * 3), rp + 1.15, 0.08)  # 愣住: 上滑音

    # 猫的合唱: 每个场景歌手数不同 (主旋律 + 三度和声 + 低八度), 越往后越多
    for ni, nt in enumerate(notes):
        sc = S[nt['s']]; singers = max(1, sc.get('singers', 0) or 1)
        soft = nt['s'] in ('back',)
        if 'who' in nt:   # 单独的叫声: 三只小奶猫 / 惊醒 / 叼着东西 / 女孩学猫叫 / 家里的猫
            who, style = nt['who'], nt.get('style', '')
            if who == 'girl':   # 女孩学猫叫: 人的嗓子, 低一些、宽一些
                sig = meow(mtof(nt['m']), nt['d'], 0.72, bright=0.6, rng=rng, style='')
                add(sig, nt['t'], 0.3, pan=0.2, vox=True); continue
            if isinstance(who, int): fsc, gain, pan = [0.95, 1.12, 1.32][who], [0.3, 0.27, 0.25][who], [-0.4, 0.0, 0.4][who]
            else: fsc, gain, pan = 1.15, 0.32, 0.0
            sig = meow(mtof(nt['m'] + 12), nt['d'] * 0.92, fsc, bright=1.2, rng=rng, style=style)
            add(sig, nt['t'], gain, pan=pan, vox=True); continue
        for v in range(singers):
            part = 0 if v == 0 else (1 if v % 3 == 1 else (2 if v % 3 == 2 else 0))
            m = nt['m'] + 12
            if part == 1: m = THIRD_BELOW.get(nt['m'], nt['m'] - 3) + 12
            if part == 2: m = nt['m']
            vr = np.random.default_rng(v * 31 + 5 + (ni * 7 if v == 0 else 0))
            fsc = (0.95 + 0.3 * vr.random()) if v == 0 else [1.0, 1.12, 0.9][part] * (1 + 0.06 * vr.standard_normal())   # 每个音符是另一只猫
            if soft: fsc = 1.15
            det = 0 if v == 0 else vr.uniform(-14, 14)
            jit = 0 if v == 0 else vr.uniform(0, 0.025)
            d = min(nt['d'] * 0.92, nt['d'] - 0.03) if nt['d'] < 1 else nt['d'] * 0.95
            sig = meow(mtof(m + det / 100), d, fsc, bright=1 + 0.3 * part, rng=rng, soft=soft, style=nt.get('style', '') if v == 0 else '')
            gain = (0.30 if v == 0 else 0.2 / np.sqrt(1 + 0.15 * v))
            pan = (vr.uniform(-0.3, 0.3) if v == 0 else vr.uniform(-0.8, 0.8))
            add(sig, nt['t'] + jit, gain, pan=pan, vox=True)
        add(mbox(mtof(nt['m'] + 24)), nt['t'], 0.07 if nt['s'] != 'back' else 0.05)   # 音乐盒一直跟着旋律

    # 科普: 温柔和弦; 反转: 柔和铺底; 结尾: 明亮大和弦
    wy = S['why']
    for c, dt in [('C', 0), ('Am', 1.05), ('F', 2.1), ('G', 3.15)]:
        for j, m in enumerate(CHORD[c][:3]): add(tone(mtof(m + 12), 2.2, 'sin', 1.4), wy['start'] + dt + j * 0.08, 0.10)
    bk = S['back']
    for c, dt in [('C', 0), ('F', 1.3), ('C', 2.6), ('G', 3.9)]:
        for j, m in enumerate(CHORD[c][:3]): add(tone(mtof(m + 12), 2.0, 'sin', 1.3), bk['start'] + dt + j * 0.1, 0.08)
    for j in range(8): add(jingle(), bk['start'] + j * 0.65, 0.035)
    en = S['end']
    for j, m in enumerate([60, 64, 67, 72, 74, 76]): add(tone(mtof(m + 12), 3.0, 'sin', 1.0), en['start'] + 0.2 + j * 0.08, 0.08)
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
