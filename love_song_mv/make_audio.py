#!/usr/bin/env python3
"""从用户的录屏里取歌曲音频 (0–167.7s, 原视频在此循环), 淡入淡出; 同时导出音量包络 web/env.json 驱动喷泉/灯光.
用法: python3 make_audio.py <录屏或音频文件>"""
import json, os, subprocess, sys, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DUR, SR, FPS = 167.7, 44100, 30


def main(src):
    raw = os.path.join(HERE, "output", "_raw.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-ac", "2", "-ar", str(SR), "-t", str(DUR), raw], check=True)
    w = wave.open(raw); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float64) / 32768
    n = len(a); env_in = np.minimum(1, np.arange(n) / (0.3 * SR)); fo = int(3.5 * SR)
    g = env_in.copy(); g[-fo:] *= np.linspace(1, 0, fo)
    a = a * g[:, None]
    with wave.open(os.path.join(HERE, "output", "_audio.wav"), "wb") as o:
        o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    # 包络: 每帧 RMS (整体) + 低频冲击 (鼓点)
    m = a.mean(1); hop = SR // FPS; nf = int(DUR * FPS)
    rms = np.array([np.sqrt((m[i * hop:(i + 1) * hop] ** 2).mean() + 1e-12) for i in range(nf)])
    k = np.exp(-np.arange(200) / 40.0); low = np.convolve(m, k / k.sum(), "same")
    lr = np.array([np.sqrt((low[i * hop:(i + 1) * hop] ** 2).mean() + 1e-12) for i in range(nf)])
    sm = lambda x, w: np.convolve(x, np.ones(w) / w, "same")
    loud = sm(rms, 15); loud = (loud - loud.min()) / (loud.max() - loud.min())
    on = np.maximum(0, lr - sm(lr, 9)); on = np.minimum(1, on / (np.percentile(on, 98) + 1e-9))
    json.dump({"fps": FPS, "loud": [round(float(x), 3) for x in loud], "beat": [round(float(x), 3) for x in on]},
              open(os.path.join(HERE, "web", "env.json"), "w"))
    print("audio + env ok", nf)


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "output"), exist_ok=True)
    main(sys.argv[1])
