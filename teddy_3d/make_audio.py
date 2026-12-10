#!/usr/bin/env python3
"""程序合成配乐: 欢快的拨弦 + 柔和和弦, 切场 '叮', 结尾淡出.
   python3 make_audio.py                -> 10 秒展示片 (output/_audio.wav)
   python3 make_audio.py styles         -> 16.4 秒卷毛造型片 (output/_audio_styles.wav)"""
import os, sys, wave, numpy as np
STYLES = len(sys.argv) > 1 and sys.argv[1] == 'styles'
SR, DUR = 44100, (16.4 if STYLES else 10.0)
t = np.arange(int(SR * DUR)) / SR
out = np.zeros_like(t)
def note(f, t0, d, amp, kind='pluck'):
    i0, n = int(t0 * SR), int(d * SR); n = min(n, len(t) - i0)
    if n <= 0: return
    tt = np.arange(n) / SR
    env = np.exp(-tt * (6 if kind == 'pluck' else 1.2)) * np.minimum(1, tt / 0.01)
    w = np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt) + (0.15 * np.sin(6 * np.pi * f * tt) if kind == 'pluck' else 0)
    out[i0:i0 + n] += amp * env * w
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]   # C Am F G
mel = [72, 76, 79, 76, 74, 72, 74, 76, 77, 76, 72, 69, 71, 74, 79, 77]
beat = 0.3125   # 96 bpm 八分音符
for b in range(int(DUR / beat)):
    tb = b * beat; c = chords[(b // 8) % 4]
    if b % 8 == 0:
        for m in c: note(hz(m - 12), tb, 2.6, 0.05, 'pad')
    note(hz(mel[b % len(mel)]), tb, 0.4, 0.09)
    if b % 2 == 0: note(hz(c[0] - 24), tb, 0.3, 0.12)
for td in ([i * 2.6 for i in range(6)] if STYLES else [0.0]): note(hz(96), td, 1.2, 0.25); note(hz(91), td + 0.05, 1.0, 0.12)   # 叮
for k, m in enumerate([84, 88, 91, 96]): note(hz(m), (14.4 if STYLES else 7.5) + k * 0.08, 0.6, 0.08)   # 蹦跳时的小琶音
out *= np.clip((DUR - t) / 1.0, 0, 1)
out = out / np.abs(out).max() * 0.8
os.makedirs(os.path.join(os.path.dirname(__file__), 'output'), exist_ok=True)
with wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output', '_audio_styles.wav' if STYLES else '_audio.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('audio ok')
