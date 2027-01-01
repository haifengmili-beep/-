"""第 08 条的时间表 (2026-12 用户: 太快看不懂, 放慢加长)。每帧 = (第几段, 段内第几帧); 关键动作用 .6 倍速放慢。
ot = 字幕/音效沿用的"老时间", at(段, ot) 换算成成片里的秒数。画面 (seaside.py)、字幕 (json 里的 ot/sh)、音效 (make_audio.py) 都看这张表。"""
import numpy as np
OFF = (0, -30, 127.2, 163.2, 199.2, 312)
def seq(a, b, v=1.): n = int(round((b - a) / v)); return [round(a + i * v, 4) for i in range(n)]
SH = [seq(8, 52, 1.4) + seq(52, 108, 1.6) + seq(108, 130, 1.4) + seq(130, 158), seq(78, 119, .9) + seq(119, 155, .6) + seq(155, 170), seq(.8, 58.8, .85), seq(.8, 56.8, .85), seq(.8, 49.8, .85) + seq(49.8, 91.8, .6) + seq(91.8, 123.8), seq(0, 72)]
TL = [(k, u) for k, s in enumerate(SH) for u in s]; START = [sum(len(s) for s in SH[:k]) / 24 for k in range(6)]; DUR = len(TL) / 24
def at(k, ot): return START[k] + float(np.interp(ot * 24 - OFF[k], SH[k], np.arange(len(SH[k])))) / 24
if __name__ == '__main__': print('总长', DUR, '各段', START)
