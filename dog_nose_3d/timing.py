#!/usr/bin/env python3
"""script.json (字幕全稿; "|" 断行, "*词*" 高亮) -> timeline.json: 镜头起止 = 对应句子的起止 (按语速估算).
画面、字幕、配乐都读 timeline.json."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "script.json")))
CPS, PAUSE = S["cps"], S["pause"]
size = lambda s: len(re.sub(r"[，。？！、：；·“”《》—\s*|]", "", s))
t, shots, caps = 0.1, [], []
for b in S["beats"]:
    zh, en = b["zh"].split("|"), b["en"].split("|")
    assert len(zh) == len(en), b["zh"]
    d = size(b["zh"]) / CPS + PAUSE + b.get("hold", 0)
    if not shots or shots[-1][1] != b["shot"]: shots.append([round(t if shots else 0, 3), b["shot"], []])
    shots[-1][2].append(abs(round(t - shots[-1][0], 3)))
    w = [size(c) + 1.5 for c in zh]; u = t
    for i, (c, e) in enumerate(zip(zh, en)):
        dd = (d - PAUSE - b.get("hold", 0)) * w[i] / sum(w); last = i == len(zh) - 1
        assert size(c) <= 14, c
        caps.append([round(u, 3), round(u + dd + (PAUSE + b.get("hold", 0) if last else 0), 3), re.sub(r"[，。、：；](\*?)$", r"\1", c), e]); u += dd
    t += d
dur = round(t + S["tail"], 2)
json.dump({"fps": 30, "dur": dur, "shots": shots, "caps": caps}, open(os.path.join(HERE, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print("dur", dur)
for s in shots: print(f"{s[0]:7.2f} {s[1]} {s[2]}")
