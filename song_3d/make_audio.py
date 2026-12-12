#!/usr/bin/env python3
"""《故乡的灯》音频: 人声 (TTS 逐字合成 -> WORLD 声码器改成旋律音高/节拍) + 程序合成伴奏 + 口型数据.

输出:
  output/_vocal.wav   干人声
  output/_audio.wav   最终混音 (立体声 44.1k)
  web/mouth.json      每帧 (30fps) 的嘴型: [张开度 0..1, 嘴型 A/O/U/E/I]  —— 直接由同一份音符+人声包络算出, 保证对口型
依赖: numpy scipy soundfile pyworld sherpa-onnx pypinyin; TTS 模型 .cache/kokoro (build.sh 会下载)
"""
import os, json
import numpy as np, soundfile as sf, pyworld as pw
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
import song
from pypinyin import pinyin, Style

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'output')
SR = 44100
TTS_SR = 24000
FP = 5.0                    # WORLD 帧长 ms
VOICE_SID = int(os.environ.get('VOICE_SID', 50))   # kokoro zm_yunxi (年轻男声)
TRIM = float(os.environ.get('TRIM', 0.02))          # 裁静音阈值
CONS_MAX = float(os.environ.get('CONS_MAX', 0.16))  # 辅音最长 (秒)
TONE = float(os.environ.get('TONE', 0.0))           # 保留多少原字声调 (0..1), 提高咬字清晰度
SPEED = float(os.environ.get('SPEED', 0.9))
HEAD_T = float(os.environ.get('HEAD_T', 0.05))     # 字头静音裁剪阈值
TAIL_T = float(os.environ.get('TAIL_T', 0.18))     # 字尾衰减裁剪阈值
TOTAL = song.TOTAL
N = int(TOTAL * SR)
rnd = np.random.default_rng(7)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

# ------------------------------------------------------------------ TTS
def load_tts():
    import sherpa_onnx
    d = os.path.join(HERE, '.cache', 'kokoro') + '/'
    cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
        kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
            model=d + 'model.onnx', voices=d + 'voices.bin', tokens=d + 'tokens.txt', data_dir=d + 'espeak-ng-data',
            dict_dir=d + 'dict', lexicon=d + 'lexicon-us-en.txt,' + d + 'lexicon-zh.txt'), num_threads=4))
    return sherpa_onnx.OfflineTts(cfg)

def syllable(tts, ch, cache={}):
    """单字 -> (f0, sp, ap, 起音帧(第一个浊音帧), 结束帧) 已裁掉前后静音"""
    if ch in cache: return cache[ch]
    for txt, spd in [(ch, SPEED), (ch, SPEED + 0.03), (ch + '。', SPEED), (ch, 1.0)]:   # TTS 偶尔给出空/坏音频: 换参数重试
        a = tts.generate(txt, sid=VOICE_SID, speed=spd)
        x = np.nan_to_num(np.asarray(a.samples, dtype=np.float64))
        if len(x) > TTS_SR * 0.15 and np.abs(x).max() > 0.02: break
    f0, t = pw.harvest(x, TTS_SR, frame_period=FP, f0_floor=70, f0_ceil=400)
    sp = pw.cheaptrick(x, f0, t, TTS_SR); ap = pw.d4c(x, f0, t, TTS_SR)
    hop = int(TTS_SR * FP / 1000)
    xp = np.concatenate([x, np.zeros(hop * (len(f0) + 1))])
    rms = np.array([np.sqrt(np.mean(xp[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(len(f0))])
    on = np.where(rms > rms.max() * TRIM)[0]
    s, e = on[0], on[-1] + 1
    loud = np.where(rms > rms.max() * 0.05)[0]                       # 字头: 跳过静音/憋气, 最多留 25ms 闭气 (爆破音)
    if HEAD_T > 0: s = max(s, np.where(rms > rms.max() * HEAD_T)[0][0] - 5)
    v = np.where(f0[s:e] > 0)[0]
    v0 = s + (v[0] if len(v) else 0)
    v1 = s + (v[-1] + 1 if len(v) else e - s)
    nasal = pinyin(ch, style=Style.NORMAL)[0][0].endswith('n') or pinyin(ch, style=Style.NORMAL)[0][0].endswith('ng')
    strong = np.where(rms[:e] > rms.max() * (TAIL_T * 0.5 if nasal else TAIL_T))[0]   # 去掉单字念完时 "慢慢收掉" 的尾巴 (鼻音韵尾 -n/-ng 多留一点)
    if TAIL_T > 0 and len(strong) and strong[-1] + 3 > v0 + 4: v1 = min(v1, strong[-1] + 3)
    e = min(e, v1 + 2)
    cache[ch] = (f0[s:e], sp[s:e], ap[s:e], v0 - s, v1 - s)
    return cache[ch]

def stretch_idx(n_in, n_out, keep_head, keep_tail):
    """把 n_in 帧映射到 n_out 帧: 头尾各保留原速 (辅音过渡/韵尾), 中间元音拉长"""
    if n_out <= n_in or n_in < keep_head + keep_tail + 2:
        return np.linspace(0, n_in - 1, n_out)
    mid_in = n_in - keep_head - keep_tail
    mid_out = n_out - keep_head - keep_tail
    head = np.arange(keep_head, dtype=float)
    mid = keep_head + np.linspace(0, mid_in - 1, mid_out)
    tail = n_in - keep_tail + np.arange(keep_tail, dtype=float)
    return np.concatenate([head, mid, tail])

def sing(tts):
    """整句连唱 (legato): 一句里所有字的 WORLD 参数 (音高/频谱/气声) 拼成一条连续的流, 一次合成, 字与字之间不断开.
    - 下一个字的辅音占用上一个字元音的末尾, 让元音正好落在拍点上
    - 音高是一条连续曲线: 音符之间滑音 (提前 40ms 开始滑, 过冲一点再回), 长音后半段颤音
    - 频谱在字与字交界处交叉过渡; 每个字的音量用平滑的增益曲线拉平, 不会忽大忽小"""
    fpms = FP / 1000
    notes = [n for n in song.notes() if n['who'] == 'man']
    voc = np.zeros(int(TOTAL * TTS_SR) + TTS_SR)
    lines = sorted(set(n['line'] for n in notes))
    for li in lines:
        ns = [n for n in notes if n['line'] == li]
        syl = [syllable(tts, n['tts']) for n in ns]
        cons = [min(s_[3], int(CONS_MAX / fpms)) for s_ in syl]          # 每个字辅音帧数
        start = ns[0]['t0'] - cons[0] * fpms                              # 句子起点 (第一个辅音)
        end = ns[-1]['t1'] - 0.04
        nfr = int(round((end - start) / fpms))
        tt = start + np.arange(nfr) * fpms
        F0 = np.zeros(nfr); SP = None; AP = None; VOW = np.zeros(nfr, bool); GAIN = np.ones(nfr)
        seg = []    # (帧起, 帧止, 第k个字, 源帧索引)
        for k, (n, (f0, sp, ap, v0, v1)) in enumerate(zip(ns, syl)):
            c_n = cons[k]
            c_idx = np.linspace(max(0, v0 - c_n), v0 - 1, c_n) if c_n > 0 else np.zeros(0)
            v_end_t = (ns[k + 1]['t0'] - cons[k + 1] * fpms) if k + 1 < len(ns) else end
            fa = int(round((n['t0'] - start) / fpms)); fb = int(round((v_end_t - start) / fpms))
            fa_c = fa - c_n
            n_out = max(3, fb - fa)
            vf = max(2, v1 - v0 + min(len(f0) - v1, 6))
            v_idx = v0 + stretch_idx(vf, n_out, min(6, vf // 4), min(14, vf // 3))
            idx = np.concatenate([c_idx, v_idx])
            seg.append((fa_c, fa_c + len(idx), k, idx))
        SP = np.zeros((nfr, syl[0][1].shape[1])) + 1e-12; AP = np.ones((nfr, syl[0][2].shape[1]))
        # 1) 频谱/气声: 逐字填入, 交界处 6 帧 (30ms) 对数域交叉过渡
        prev_end = None
        for (a, b, k, idx) in seg:
            f0, sp, ap, v0, v1 = syl[k]
            ii = np.clip(np.round(idx).astype(int), 0, len(f0) - 1)
            a2, b2 = max(a, 0), min(b, nfr); off = a2 - a
            if b2 <= a2: continue
            src_sp = np.log(sp[ii][off:off + b2 - a2]); src_ap = ap[ii][off:off + b2 - a2]
            # 音量拉平: 这个字元音段的平均能量 -> 目标
            vs = cons[k]
            lv = np.mean(np.log(np.sum(sp[ii][vs:], 1) + 1e-12)) if len(ii) > vs else 0
            g = -lv
            X = 6
            if prev_end is not None and a2 < prev_end:      # 与上一个字重叠的部分做过渡
                ov = prev_end - a2
                w = np.clip((np.arange(b2 - a2) + 1) / max(1, min(X, ov + X)), 0, 1)[:, None]
                SP[a2:b2] = np.where(w < 1, (1 - w) * SP[a2:b2] + w * src_sp, src_sp)
            else:
                SP[a2:b2] = src_sp
                if prev_end is not None and a2 - X > 0:   # 和上一个字的尾巴平滑接上
                    w = np.linspace(0, 1, X)[:, None]
                    SP[a2:a2 + X] = (1 - w) * SP[a2 - 1] + w * src_sp[:X] if b2 - a2 >= X else SP[a2:a2 + X]
            AP[a2:b2] = src_ap
            GAIN[a2:b2] = g
            fo = f0[ii][off:off + b2 - a2]
            # 元音段一律浊音; 辅音段保留原来的清/浊
            voiced = np.ones(b2 - a2, bool); cn = max(0, cons[k] - off)
            ini = pinyin(ns[k]['tts'], style=Style.INITIALS, strict=False)[0][0]
            if ini not in ('m', 'n', 'l', 'r', ''):
                voiced[:cn] = fo[:cn] > 0
            VOW[a2:b2] = voiced
            prev_end = b2
        # 增益曲线平滑 (60ms) -> 不会一个字一个音量
        GAIN = np.convolve(np.pad(GAIN, 12, mode='edge'), np.ones(25) / 25, mode='same')[12:-12]
        SP = np.exp(SP + (GAIN - GAIN.mean())[:, None]) 
        # 2) 连续音高曲线
        tgt = np.zeros(nfr)
        for k, n in enumerate(ns):
            a = int(round((n['t0'] - 0.04 - start) / fpms)); a = max(a, 0)
            tgt[a:] = n['midi']
        first = int(round((ns[0]['t0'] - start) / fpms)); tgt[:first] = ns[0]['midi']
        # 滑音: 平滑 (~70ms) + 过冲
        sm = np.convolve(np.pad(tgt, 14, mode='edge'), np.hanning(29) / np.hanning(29).sum(), mode='same')[14:-14]
        d = np.gradient(sm); over = -np.convolve(d, np.ones(16) / 16, mode='same') * 4.0
        pitch = sm - over * 0.0 + np.convolve(np.diff(tgt, prepend=tgt[0]), np.exp(-np.arange(40) / 8) * 0.12, mode='full')[:nfr]
        # 颤音: 每个音符开始 0.3s 后渐入
        vib = np.zeros(nfr)
        for n in ns:
            a = int(round((n['t0'] - start) / fpms)); b = min(nfr, int(round((n['t1'] - start) / fpms)))
            u = np.arange(max(0, b - a)) * fpms
            if n['t1'] - n['t0'] > 0.5:
                vib[a:b] = np.clip((u - 0.3) / 0.35, 0, 1) * 0.28 * np.sin(2 * np.pi * 5.3 * u)
        pitch = pitch + vib[:nfr] + np.cumsum(rnd.normal(0, 0.004, nfr)) * 0.3
        F = np.where(VOW, hz(pitch), 0.0)
        AP = np.where(VOW[:, None] & (AP > 0.6), 0.6, AP)
        # 句子动态: 开头轻起, 句尾收
        y = pw.synthesize(np.ascontiguousarray(F), np.ascontiguousarray(SP), np.ascontiguousarray(AP), TTS_SR, FP)
        env = np.ones(len(y)); r = int(0.12 * TTS_SR); a_ = int(0.01 * TTS_SR)
        env[:a_] = np.linspace(0, 1, a_); env[-r:] = np.linspace(1, 0, r) ** 1.3
        y *= env; y /= np.sqrt(np.mean(y ** 2) + 1e-9) * 8
        st = int(start * TTS_SR)
        voc[st:st + len(y)] += y
    voc = voc[:int(TOTAL * TTS_SR)]
    return resample_poly(voc, 147, 80)[:N]

# ------------------------------------------------------------------ 伴奏乐器
T = np.arange(N) / SR
def add(buf, x, t0, gain=1.0):
    s = int(t0 * SR)
    if s >= len(buf): return
    x = x[:len(buf) - s]; buf[s:s + len(x)] += gain * x

def piano(m, dur, vel=0.5):
    f = hz(m); n = int((dur + 1.6) * SR); t = np.arange(n) / SR
    y = np.zeros(n)
    for k, a in enumerate([1, .55, .3, .18, .1, .06], 1):
        fk = f * k * (1 + 0.0004 * k * k)
        y += a * np.sin(2 * np.pi * fk * t) * np.exp(-t * (1.2 + 0.9 * k))
    y *= np.minimum(1, t / 0.004)
    rel = np.clip((t - dur) / 0.5, 0, 1); y *= (1 - rel) ** 2
    return vel * y

def strings(ms, dur, vel=0.12, att=1.2):
    n = int((dur + 1.0) * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for m in ms:
        for det in (-0.08, 0.0, 0.07):
            f = hz(m + det)
            for k in range(1, 9):
                y += np.sin(2 * np.pi * f * k * t + rnd.uniform(0, 6)) / k ** 1.3
    y *= 1 + 0.06 * np.sin(2 * np.pi * 0.25 * t)
    env = np.minimum(1, t / att) * np.clip(1 - (t - dur) / 1.0, 0, 1)
    return vel * y * env / (len(ms) * 3)

def cello(m, dur, vel=0.25):
    f = hz(m); n = int((dur + 0.6) * SR); t = np.arange(n) / SR
    vib = 1 + 0.003 * np.sin(2 * np.pi * 5 * t) * np.clip(t / 0.5, 0, 1)
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    y = sum(np.sin(k * ph) / k ** 1.6 for k in range(1, 10))
    env = np.minimum(1, t / 0.25) * np.clip(1 - (t - dur) / 0.6, 0, 1)
    return vel * y * env

def erhu(seq, vel=0.2):
    """二胡音色: 连续弓弦 + 滑音 + 颤音. seq = [(midi, t0, dur)] 相对时间"""
    end = max(t0 + d for _, t0, d in seq) + 0.4
    n = int(end * SR); t = np.arange(n) / SR
    fcur = np.full(n, hz(seq[0][0])); amp = np.zeros(n)
    for i, (m, t0, d) in enumerate(seq):
        s, e = int(t0 * SR), int((t0 + d) * SR)
        fprev = hz(seq[i - 1][0]) if i else hz(m)
        u = np.arange(e - s) / SR
        g = np.clip(u / 0.09, 0, 1)
        fcur[s:e] = fprev * (hz(m) / fprev) ** (g * g * (3 - 2 * g))
        fcur[s:e] *= 2 ** (0.35 * np.clip((u - 0.2) / 0.3, 0, 1) * np.sin(2 * np.pi * 5.6 * u) / 12)
        amp[s:e] = np.minimum(1, u / 0.08) * (0.85 + 0.15 * np.sin(np.pi * np.clip(u / d, 0, 1)))
        amp[s:e] *= np.clip((d - u) / 0.12, 0, 1) ** 0.5
    ph = 2 * np.pi * np.cumsum(fcur) / SR
    y = np.zeros(n)
    for k in range(1, 14):
        # 鼻音感的共振峰: 1k / 2.6k 附近加强
        fk = fcur * k
        w = 0.5 + np.exp(-((fk - 1000) / 380) ** 2) + 0.6 * np.exp(-((fk - 2600) / 600) ** 2)
        y += w * np.sin(k * ph) / k ** 0.9
    y += 0.02 * rnd.normal(0, 1, n)   # 弓毛摩擦声
    return vel * y * amp / 3

def guzheng(m, vel=0.3, bend=False):
    f = hz(m); n = int(2.2 * SR); t = np.arange(n) / SR
    fb = f * (1 + (0.035 * np.clip((t - 0.25) / 0.2, 0, 1) * np.exp(-(t - 0.45).clip(0) * 2) if bend else 0))
    ph = 2 * np.pi * np.cumsum(fb) / SR
    y = sum((0.9 ** k) * np.sin(k * ph) * np.exp(-t * (1.5 + 1.4 * k)) for k in range(1, 8))
    return vel * y * np.minimum(1, t / 0.002)

def noise(n): return rnd.normal(0, 1, n)
def lp(x, fc, order=2): return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)
def hp(x, fc, order=2): return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)

def kick(vel=0.5):
    n = int(0.5 * SR); t = np.arange(n) / SR
    f = 45 + 70 * np.exp(-t * 30); ph = 2 * np.pi * np.cumsum(f) / SR
    return vel * np.sin(ph) * np.exp(-t * 7)
def brush(vel=0.12):
    n = int(0.35 * SR); t = np.arange(n) / SR
    return vel * bp(noise(n), 1500, 7000) * np.exp(-t * 9) * np.minimum(1, t / 0.02)
def shaker(vel=0.03):
    n = int(0.12 * SR); t = np.arange(n) / SR
    return vel * hp(noise(n), 6000) * np.exp(-t * 35) * np.minimum(1, t / 0.01)
def chime(m, vel=0.12):
    f = hz(m); n = int(3 * SR); t = np.arange(n) / SR
    return vel * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3)) * np.exp(-t * 1.4)
def rain_bed(n):
    y = hp(lp(noise(n), 5000), 600) * 0.012
    drops = np.zeros(n)
    for _ in range(int(n / SR * 25)):
        p = rnd.integers(0, n - 2000); dt = np.arange(1500) / SR
        drops[p:p + 1500] += rnd.uniform(0.005, 0.02) * np.sin(2 * np.pi * rnd.uniform(2000, 5000) * dt) * np.exp(-dt * 120)
    return y + drops

def reverb(x, sec=2.2, wet=0.25, seed=3):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR
    ir = r.normal(0, 1, n) * np.exp(-t * 6.9 / sec); ir = lp(ir, 6000); ir[:int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
    ir /= np.sqrt(np.sum(ir ** 2))
    return x + wet * fftconvolve(x, ir)[:len(x)]

# ------------------------------------------------------------------ 编曲
def accompaniment():
    B, Bt = song.BAR, song.BEAT
    tr = song.TRANSPOSE
    L = np.zeros(N); R = np.zeros(N)
    pad = np.zeros(N); pno = np.zeros(N); bass = np.zeros(N); drum = np.zeros(N); lead = np.zeros(N); fx = np.zeros(N)
    sec = {s: (b, b + n) for s, b, n in song.SECTIONS}
    for bi, c in enumerate(song.CHORDS):
        t0 = bi * B; ms = [m + tr for m in song.CH[c]]
        name = next(s for s, (a, b) in sec.items() if a <= bi < b)
        root = ms[0] if c != 'E' else 40 + tr
        # 钢琴分解和弦 (8 分音符, 低-五-八-三...)
        pat = [ms[0], ms[2], ms[0] + 12, ms[1] + 12, ms[2] + 12, ms[1] + 12, ms[0] + 12, ms[2]]
        if name == 'end':
            if bi == sec['end'][0]:
                for j, m in enumerate([ms[0], ms[2], ms[0] + 12, ms[1] + 12, ms[2] + 12, ms[0] + 24]):
                    add(pno, piano(m, 5.5, 0.32), t0 + j * 0.18)
            continue
        vel = {'intro': 0.22, 'verse': 0.26, 'chorus': 0.3, 'bridge': 0.22, 'outro': 0.24}[name]
        for j, m in enumerate(pat):
            add(pno, piano(m, Bt * 0.9, vel * (1.15 if j % 4 == 0 else 0.85)), t0 + j * Bt / 2 + rnd.uniform(0, 0.008))
        # 弦乐铺底
        if name in ('verse', 'chorus', 'bridge', 'outro') and not (name == 'verse' and bi < 4):
            sv = {'verse': 0.09, 'chorus': 0.15, 'bridge': 0.1, 'outro': 0.12}[name]
            add(pad, strings([ms[0] + 12, ms[1] + 12, ms[2] + 12] + ([ms[1] + 24] if name == 'chorus' else []), B, sv, att=0.8), t0)
        # 大提琴低音
        if name != 'intro':
            add(bass, cello(root - 12 if root > 40 else root, B * 0.95, 0.2 if name != 'chorus' else 0.26), t0)
        # 副歌: 轻鼓 (底鼓 + 刷子军鼓 + 沙锤) + 古筝点缀
        if name == 'chorus':
            for b in range(4):
                if b in (0, 2): add(drum, kick(0.45), t0 + b * Bt)
                if b in (1, 3): add(drum, brush(0.13), t0 + b * Bt)
                for h in range(2): add(drum, shaker(0.025 if h else 0.018), t0 + b * Bt + h * Bt / 2)
            for j, m in enumerate([ms[2] + 24, ms[0] + 24, ms[1] + 24]):
                add(lead, guzheng(m, 0.13, bend=j == 2), t0 + 2.5 * Bt + j * Bt / 3)
        if name == 'bridge':
            add(lead, guzheng(ms[2] + 24, 0.12, True), t0 + 3 * Bt)
    # 二胡: 前奏旋律 + 段落之间的过门 + 尾声 (a 小调五声音阶, 有故乡味)
    E = lambda seq, t0, v=0.2: add(lead, erhu([(m + tr, a, d) for m, a, d in seq], v), t0)
    hook = [(60, .5, .5), (65, 1, .5), (64, 1.5, .25), (65, 1.75, .25), (69, 2, 1.5), (67, 4, .5), (69, 4.5, .5), (67, 5, .5), (62, 5.5, 2.25)]
    E([(m, a * Bt, d * Bt) for m, a, d in hook], 0.0, 0.2)                 # 前奏: 二胡先拉一遍副歌主旋律 (记忆点)
    E([(64, 0, 0.5), (62, 0.5, 0.5), (60, 1.0, 1.4)], 8 * B - 1.4, 0.1)     # 主歌中间回应
    E([(69, 0, 0.6), (72, 0.6, 0.6), (74, 1.2, 1.0)], 10 * B - 2.0, 0.13)  # 进副歌
    E([(76, 0, 1.2), (74, 1.2, 0.6), (72, 1.8, 0.6), (69, 2.4, 1.6)], 18 * B - 1.2, 0.15)
    E([(69, 0, 1.0), (67, 1.0, 0.6), (64, 1.6, 0.8), (62, 2.4, 0.6), (64, 3.0, 2.6)], 24 * B + 0.3, 0.17)
    # 每个段落切换: 风铃 "叮" (和画面白闪同步)
    for s, b, n in song.SECTIONS[1:]:
        add(fx, chime(84 + tr, 0.08), b * B)
    # 雨声: 主歌/桥段/尾声在外面下雨 (副歌是回忆, 雨停)
    rb = rain_bed(N)
    rain_g = np.ones(N)
    c0, c1 = sec['chorus'][0] * B, sec['chorus'][1] * B
    rain_g[(T > c0) & (T < c1)] = 0.15
    rain_g = np.convolve(rain_g, np.ones(SR) / SR, mode='same')
    fx += rb * rain_g
    pno = reverb(pno, 2.4, 0.3, 1); pad = reverb(pad, 3.0, 0.35, 2); lead = reverb(lead, 2.6, 0.35, 4)
    L = 0.9 * pno + pad + bass + drum + 0.8 * lead + fx
    R = 0.8 * pno + pad + bass + drum + 1.0 * lead + fx
    # 立体声小错位, 让钢琴/弦乐宽一点
    R = np.concatenate([np.zeros(int(0.007 * SR)), R[:-int(0.007 * SR)]])
    return L, R

# ------------------------------------------------------------------ 口型 (30fps)
def mouth_track(vocal):
    FPS = 30; nf = int(round(TOTAL * FPS))
    hop = SR // FPS
    env = np.array([np.sqrt(np.mean(vocal[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(nf)])
    env = np.convolve(env, [0.25, 0.5, 0.25], mode='same'); env = env / (np.percentile(env, 98) + 1e-9)
    notes = song.notes()
    out = {'man': [], 'cat': []}
    for fi in range(nf):
        t = fi / FPS
        res = {'man': [0.0, 'M'], 'cat': [0.0, 'M']}
        for n in notes:
            if not (n['t0'] - 0.08 <= t <= n['t1'] + 0.06): continue
            a = np.clip((t - (n['t0'] - 0.07)) / 0.11, 0, 1)        # 张嘴略早于拍点 (辅音先出来)
            if n['closed'] and t < n['t0'] + 0.01: a = 0.0           # b/p/m/f: 先闭唇
            rel = np.clip((n['t1'] + 0.06 - t) / 0.12, 0, 1)
            amt = {'A': 1.0, 'O': 0.8, 'U': 0.45, 'E': 0.7, 'I': 0.5}[n['shape']]
            o = a * rel * amt * (0.65 + 0.35 * min(1.2, env[fi])) + 0.04 * np.sin(t * 31)   # 跟着人声音量微动
            if o > res[n['who']][0]: res[n['who']] = [round(float(max(0, o)), 3), n['shape']]
        for k in out: out[k].append(res[k])
    return out

def main():
    os.makedirs(OUT, exist_ok=True)
    tts = load_tts()
    vocal = sing(tts)
    sf.write(os.path.join(OUT, '_vocal.wav'), vocal / (np.abs(vocal).max() + 1e-9) * 0.9, SR)
    # 人声处理: 去低频 + 轻微提亮 + 温柔压缩 + 混响
    v = hp(vocal, 110)
    v = v + 0.25 * hp(v, 3500)
    env = np.sqrt(np.convolve(v ** 2, np.ones(441) / 441, mode='same')) + 1e-6
    thr = np.percentile(env[env > 1e-3], 60)
    v = v * np.minimum(1, (thr / env) ** 0.35)
    v = v / (np.abs(v).max() + 1e-9) * 0.5
    vL = reverb(v, 2.6, 0.32, 11); vR = reverb(v, 2.6, 0.32, 12)
    L, R = accompaniment()
    # 伴奏在人声处稍微让一让
    duck = np.convolve((np.abs(v) > 0.02).astype(float), np.ones(SR // 8) / (SR // 8), mode='same')
    acc_g = 1 - 0.25 * np.clip(duck * 3, 0, 1)
    acc_norm = max(np.abs(L).max(), np.abs(R).max()) + 1e-9
    L = 0.55 * L / acc_norm * acc_g + 0.9 * vL
    R = 0.55 * R / acc_norm * acc_g + 0.9 * vR
    st = np.stack([L, R], 1)
    st = np.tanh(st * 1.2) / np.tanh(1.2)
    fade = np.clip((TOTAL - T) / 2.5, 0, 1)[:, None]; st *= fade
    st = st / np.abs(st).max() * 0.89
    sf.write(os.path.join(OUT, '_audio.wav'), st.astype(np.float32), SR)
    json.dump(mouth_track(vocal), open(os.path.join(HERE, 'web', 'mouth.json'), 'w'), separators=(',', ':'))
    song.export(os.path.join(HERE, 'web', 'song.json'))
    print('audio ok', TOTAL)

def demo():
    """旋律试听: 二胡拉人声旋律 + 完整伴奏 (不含人声) -> output/melody_demo.mp3"""
    os.makedirs(OUT, exist_ok=True)
    L, R = accompaniment()
    mel = np.zeros(N)
    ns = [n for n in song.notes() if n['who'] == 'man']
    for li in sorted(set(n['line'] for n in ns)):
        cs = [n for n in ns if n['line'] == li]; t0 = cs[0]['t0']
        add(mel, erhu([(n['midi'] + 12 * (n['midi'] < 60), n['t0'] - t0, n['t1'] - n['t0']) for n in cs], 0.32), t0)
    mel = reverb(mel, 2.4, 0.3, 21)
    n_ = max(np.abs(L).max(), np.abs(R).max())
    st = np.stack([0.55 * L / n_ + 0.6 * mel, 0.55 * R / n_ + 0.6 * mel], 1)
    st *= np.clip((TOTAL - T) / 2.5, 0, 1)[:, None]; st = st / np.abs(st).max() * 0.89
    wav = os.path.join(OUT, '_demo.wav'); sf.write(wav, st.astype(np.float32), SR)
    os.system(f'ffmpeg -y -v error -i {wav} -b:a 192k {os.path.join(OUT, "melody_demo.mp3")}')
    print('demo ok')

if __name__ == '__main__':
    import sys
    demo() if sys.argv[1:] == ['demo'] else main()
