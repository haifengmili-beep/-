#!/usr/bin/env python3
"""《Jingle Bells》副歌 (J. L. Pierpont 1857, 公有领域) x3 + 哈士奇间奏 -> timeline.json
画面口型、卡拉OK字幕、狗叫合成都读这一份. 120 BPM, 一拍 0.5 秒, 每句 4 秒."""
import json, os
B = 0.5
# (拍位, 拍长, MIDI 音)  每句 8 拍; 第 4 句的 In a 是前一句末尾的弱起 (负拍位)
P1 = [(0, 1, 76), (1, 1, 76), (2, 2, 76), (4, 1, 76), (5, 1, 76), (6, 2, 76)]
P2 = [(0, 1, 76), (1, 1, 79), (2, 1.5, 72), (3.5, .5, 74), (4, 3.6, 76)]
P3 = [(0, 1, 77), (1, 1, 77), (2, 1.5, 77), (3.5, .5, 77), (4, 1, 77), (5, 1, 76), (6, 1, 76)]
P4a = [(-1, .5, 76), (-.5, .5, 76), (0, 1, 76), (1, 1, 74), (2, 1, 74), (3, 1, 76), (4, 2, 74)]     # 第一结尾 (停在 G)
P4b = [(-1, .5, 76), (-.5, .5, 76), (0, 1, 79), (1, 1, 79), (2, 1, 77), (3, 1, 74), (4, 2, 72)]     # 第二结尾 (回到 C)
notes, lines = [], []
def phrase(t0, ns, who, hey=None, txt=None):
    i0 = len(notes)
    for b, d, m in ns: notes.append(dict(t=round(t0 + b * B, 3), d=d * B, m=m, who=who, k="wang"))
    if hey: notes.append(dict(t=t0 + 6 * B, d=.8 if hey != "fi" else 2.35, m=79 if who != "all" else 72, who=hey, k="hey" if hey != "fi" else "awoo"))
    lines.append(dict(n=[i0, len(notes)], txt=txt, t0=notes[i0]["t"], t1=t0 + 4))
W1, W2, W3, W4 = "汪汪汪，汪汪汪", "汪汪汪汪汪", "汪汪汪汪汪汪汪", "汪汪汪汪汪汪汪，嘿！"
for t0, who, end in [(15, ["cn", "jp", "gb", "fr"], P4a), (31, ["de", "us", "mx", "au"], P4b)]:
    for i, (p, w) in enumerate(zip([P1, P2, P3, end], [W1, W2, W3, W4])): phrase(t0 + 4 * i, p, who[i], who[i] if i == 3 else None, w)
t0 = 55
for i, (p, w) in enumerate(zip([P1, P2, P3, P4b], [W1, W2, W3, "汪汪汪汪汪汪汪，嗷呜~"])): phrase(t0 + 4 * i, p, "all", "fi" if i == 3 else None, w)
for t, d, m in [(47.25, 3.0, 69), (57.0, .9, 72), (61.0, 1.7, 72)]: notes.append(dict(t=t, d=d, m=m, who="fi", k="awoo"))
notes += [dict(t=14.0, d=.45, m=79, who="lead", k="wang"), dict(t=79.3, d=.4, m=79, who="lead", k="wang"), dict(t=79.75, d=.4, m=84, who="lead", k="wang")]
ho = [(53.25, .3), (53.65, .3), (54.05, .7)] + [(63 + .5 * i * 2, .4) for i in range(4)] + [(57.0, .35), (57.5, .35), (58, .6)] + [(80.7 + .3 * i, .24) for i in range(6)]
for t, d in ho: notes.append(dict(t=t, d=d, m=48, who="santa", k="ho"))
shots = [(0, "pole"), (5, "globe"), (10, "home"), (15, "cn"), (19, "jp"), (23, "gb"), (26.42, "fr"), (31, "de"), (35, "us"), (39, "mx"), (42.42, "au"), (47, "fi"), (51, "lift"), (55, "grid"), (63, "earth"), (73.5, "gift")]
json.dump(dict(fps=30, dur=85.0, shots=shots, notes=notes, lines=lines), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "timeline.json"), "w"), ensure_ascii=False)
