#!/usr/bin/env python3
"""程序合成的狗叫声 (声源-滤波器模型, 不用任何录音素材).

声源 = 带限的声门脉冲串 (基频随时间变化, 带抖动/粗糙度) + 气声噪声,
滤波 = 随时间变化的几个共振峰 (嘴张开 F1 升高, 合上回落), 再套振幅包络.
每个函数返回一段 numpy 数组 (采样率 SR), 峰值约 1.

参考的声学特征 (Yin 2002; Pongrácz 2005 等对狗叫声的分析):
- 警戒吠: 中低音, 粗糙 (噪声多), 一声接一声间隔短
- 玩耍/打招呼: 音调高, 更像“音”, 单声短促
- 低吼: 基频很低 (约 80-130 Hz), 粗糙, 持续
- 呜咽: 高音 (约 700-1500 Hz) 的滑音, 接近纯音
- 嚎叫: 长、平稳的“呜——”, 音调先升后落, 带颤音
- 尖叫 (yelp): 很高、很短、急降
"""
import numpy as np
from scipy.signal import lfilter

SR = 44100
_rng = np.random.default_rng(7)


def _t(d):
    return np.arange(int(d * SR)) / SR


def _interp(keys, n):
    """keys: [(u0, v0), (u1, v1), ...], u in 0..1 -> 长度 n 的曲线 (平滑插值)."""
    u = np.linspace(0, 1, n)
    xs, ys = zip(*keys)
    return np.interp(u, xs, ys)


def _source(f0, rough=0.0, jitter=0.0, tilt=1.25, fmax=9000):
    """带限脉冲串: 谐波叠加, 每条谐波按 1/k^tilt 衰减; rough = 次谐波粗糙度; jitter = 基频随机抖动."""
    n = len(f0)
    if jitter:
        j = np.convolve(_rng.standard_normal(n), np.ones(220) / 220, "same")
        f0 = f0 * (1 + jitter * j / (np.abs(j).max() + 1e-9))
    ph = 2 * np.pi * np.cumsum(f0) / SR
    out = np.zeros(n)
    kmax = int(fmax / max(60, f0.min()))
    for k in range(1, kmax + 1):
        mask = np.clip((fmax - k * f0) / 400, 0, 1)
        out += mask * np.sin(k * ph) / k ** tilt
    if rough:   # 次谐波调制 = 嗓子“沙沙”的粗糙感
        out *= 1 + rough * np.sin(ph / 2 + 0.6 * np.sin(ph / 3))
    return out / (np.abs(out).max() + 1e-9)


def _noise(n, smooth=1):
    x = _rng.standard_normal(n)
    if smooth > 1:
        x = np.convolve(x, np.ones(smooth) / smooth, "same")
    return x / (np.abs(x).max() + 1e-9)


def _formants(x, tracks, hop=64):
    """时变共振峰滤波: tracks = [(freq_curve, bw, gain), ...], 每 hop 个采样更新一次系数 (并联带通)."""
    n = len(x)
    y = np.zeros(n)
    for fc, bw, g in tracks:
        fc = np.broadcast_to(fc, (n,)) if np.ndim(fc) == 0 else fc
        zi = np.zeros(2)
        for i in range(0, n, hop):
            f = float(fc[i])
            w0 = 2 * np.pi * min(f, SR * 0.45) / SR
            q = max(0.5, f / bw)
            al = np.sin(w0) / (2 * q)
            b = np.array([al, 0, -al]); a = np.array([1 + al, -2 * np.cos(w0), 1 - al])
            seg, zi = lfilter(b / a[0], a / a[0], x[i:i + hop], zi=zi)
            y[i:i + hop] += g * seg
    return y


def _env(n, attack=0.008, release=0.04, shape=None):
    t = np.arange(n) / SR; d = n / SR
    e = np.minimum(1, t / attack) * np.minimum(1, np.maximum(0, d - t) / release)
    if shape is not None:
        e *= _interp(shape, n)
    return e


def _norm(x):
    return x / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------------ 吠叫 (汪)
def bark(f0=420, d=0.2, size=1.0, rough=0.35, noise=0.25, bright=1.0):
    """一声“汪”. f0 = 起始基频, size 越大共振峰越低 (大狗), rough/noise 越大越凶越沙.
    基频: 起音冲高 -> 回落; F1: 嘴张开升高 -> 合上下降 (“wuh-OF” 的形状)."""
    n = int(d * SR)
    f = _interp([(0, f0 * 0.9), (0.15, f0 * 1.12), (0.55, f0 * 0.95), (1, f0 * 0.62)], n)
    src = _source(f, rough=rough, jitter=0.03 + 0.05 * rough)
    src = (1 - noise) * src + noise * _noise(n, 2)
    s = 1 / size
    F1 = _interp([(0, 420 * s), (0.25, 900 * s), (0.6, 780 * s), (1, 450 * s)], n)
    F2 = _interp([(0, 1150 * s), (0.3, 1550 * s), (1, 1250 * s)], n)
    y = _formants(src, [(F1, 160, 1.0), (F2, 220, 0.75 * bright), (2600 * s, 380, 0.4 * bright), (3600 * s, 600, 0.15 * bright)])
    burst = _noise(n, 3) * np.exp(-np.arange(n) / SR * 90) * 0.5   # 起音的气流冲击
    y = _norm(y) + burst * noise
    return _norm(y * _env(n, 0.006, d * 0.45, [(0, 0.7), (0.12, 1), (0.5, 0.85), (1, 0.3)]))


def bark_alert(k=0):      # 警戒: 中低音, 偏粗糙, 每声略不同
    return bark(f0=380 + 25 * np.sin(k * 1.7), d=0.19, size=1.05, rough=0.45, noise=0.3)


def bark_warn():          # 威胁性的低沉吠: 更低, 更长, 更沙
    return bark(f0=230, d=0.3, size=1.3, rough=0.6, noise=0.4, bright=0.8)


def bark_greet(k=0):      # 打招呼: 高, 短, 干净
    return bark(f0=640 + 40 * k, d=0.13, size=0.85, rough=0.08, noise=0.1, bright=1.1)


def bark_play(k=0):       # 想玩: 更高更短更急
    return bark(f0=720 + 30 * np.sin(k * 2.3), d=0.1, size=0.8, rough=0.12, noise=0.12, bright=1.15)


def bark_demand():        # 有要求: 中高音, 单声, 清楚
    return bark(f0=520, d=0.17, size=0.95, rough=0.2, noise=0.18)


def bark_lonely():        # 无聊/孤单: 中音, 平平的, 有点哑
    return bark(f0=450, d=0.17, size=1.0, rough=0.3, noise=0.25, bright=0.8)


# ------------------------------------------------------------------ 低吼
def growl(d=1.3, f0=105, swell=True):
    n = int(d * SR)
    f = f0 * (1 + 0.08 * np.sin(2 * np.pi * 1.3 * _t(d)[:n]))
    src = _source(f, rough=0.7, jitter=0.12, tilt=1.0, fmax=5000)
    # 声带“颤”: 25-35 Hz 的不规则振幅颤动
    flutter = 0.55 + 0.45 * np.sin(2 * np.pi * (28 + 4 * np.sin(2 * np.pi * 0.7 * _t(d)[:n])) * _t(d)[:n])
    src = (0.6 * src + 0.4 * _noise(n, 2)) * flutter
    y = _formants(src, [(380, 140, 1.0), (1000, 220, 0.6), (2300, 400, 0.25)])
    shape = [(0, 0.35), (0.3, 0.8), (0.8, 1.0), (1, 0.8)] if swell else None
    return _norm(y * _env(n, 0.12, 0.15, shape))


# ------------------------------------------------------------------ 呜咽 / 哼唧
def whine(d=0.7, f_lo=850, f_hi=1300):
    n = int(d * SR); t = _t(d)[:n]
    f = _interp([(0, f_lo), (0.35, f_hi), (0.7, f_hi * 0.95), (1, f_lo * 0.9)], n) * (1 + 0.025 * np.sin(2 * np.pi * 6.5 * t))
    src = _source(f, tilt=2.2, fmax=6000)
    y = _formants(src, [(1200, 500, 1.0), (2600, 700, 0.35)]) + 0.35 * src
    y = y + 0.05 * _formants(_noise(n), [(1800, 900, 1.0)])   # 一点鼻息
    return _norm(y * _env(n, 0.05, 0.12, [(0, 0.5), (0.3, 1), (1, 0.6)]))


# ------------------------------------------------------------------ 嚎叫 (嗷呜——)
def howl(d=2.4, f0=440):
    n = int(d * SR); t = _t(d)[:n]
    f = _interp([(0, f0 * 0.85), (0.2, f0 * 1.35), (0.7, f0 * 1.4), (1, f0 * 0.95)], n)
    f *= 1 + 0.03 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.4) / 0.5, 0, 1)   # 越到后面颤音越明显
    src = _source(f, tilt=1.7, fmax=7000, jitter=0.01)
    # “呜 -> 嗷 -> 呜”: 嘴从圆到开再到圆
    F1 = _interp([(0, 380), (0.3, 700), (0.75, 650), (1, 380)], n)
    F2 = _interp([(0, 850), (0.3, 1200), (1, 850)], n)
    y = _formants(src, [(F1, 150, 1.0), (F2, 220, 0.55), (2500, 400, 0.15)])
    return _norm(y * _env(n, 0.15, 0.5, [(0, 0.4), (0.25, 1.0), (0.85, 0.85), (1, 0.4)]))


# ------------------------------------------------------------------ 尖叫 (嗷!)
def yelp(d=0.2, f0=1150):
    n = int(d * SR)
    f = _interp([(0, f0), (0.15, f0 * 1.35), (1, f0 * 0.55)], n)
    src = _source(f, tilt=1.5, fmax=8000, rough=0.1)
    y = _formants(src, [(_interp([(0, 1300), (0.2, 1700), (1, 1000)], n), 400, 1.0), (3000, 700, 0.4)]) + 0.3 * src
    return _norm(y * _env(n, 0.004, d * 0.5, [(0, 1), (0.25, 1), (1, 0.3)]))


# ------------------------------------------------------------------ 喷气式喘 (玩耍时的“笑声”) / 叹气 / 嗅
def play_pant(n_breaths=6, rate=3.6):
    out = np.zeros(int((n_breaths / rate + 0.3) * SR))
    for i in range(n_breaths):
        d = 0.13 + 0.03 * (i % 2); n = int(d * SR)
        x = _formants(_noise(n), [(1300 + 200 * (i % 2), 500, 1.0), (2600, 800, 0.5), (600, 300, 0.4)])
        x = _norm(x) * _env(n, 0.012, 0.07, [(0, 0.6), (0.3, 1), (1, 0.4)]) * (1.0 if i % 2 == 0 else 0.65)
        i0 = int(i / rate * SR); out[i0:i0 + n] += x
    return _norm(out)


def sigh(d=1.1):
    n = int(d * SR)
    x = _formants(_noise(n), [(_interp([(0, 900), (1, 500)], n), 400, 1.0), (1800, 700, 0.35)])
    return _norm(x * _env(n, 0.15, 0.5, [(0, 0.3), (0.2, 1), (1, 0.15)]))


# ------------------------------------------------------------------ 组合: 一串叫声 -> (起点秒, 音频) 列表
def seq(items):
    """items: [(t, sig, vol), ...] -> 混成一段."""
    end = max(t + len(s) / SR for t, s, _ in items) + 0.05
    out = np.zeros(int(end * SR) + 1)
    for t, s, v in items:
        i0 = int(t * SR); out[i0:i0 + len(s)] += s * v
    return out


if __name__ == "__main__":   # 试听: python3 dogvoice.py -> output/_voices.wav (每种叫声之间空 0.6 秒)
    import os, wave
    demo = [bark_alert(0), bark_alert(1), bark_alert(2), bark_warn(), bark_greet(), bark_play(), bark_demand(), bark_lonely(),
            growl(), whine(), howl(), yelp(), play_pant(), sigh()]
    gap = np.zeros(int(0.6 * SR))
    x = np.concatenate([np.concatenate([s, gap]) for s in demo]) * 0.8
    os.makedirs("output", exist_ok=True)
    with wave.open("output/_voices.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    print("ok", len(x) / SR)
