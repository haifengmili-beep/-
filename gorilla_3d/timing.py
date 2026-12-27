#!/usr/bin/env python3
"""script.json (字幕全稿: "|" 换一屏, "/" 换行, "*词*" 高亮) -> timeline.json: 镜头起止 = 对应句子的起止 (按阅读速度估算).
画面、字幕、鼓声、配乐都读 timeline.json. hits = 每次捶胸的命中时间 (镜头内秒数), 画面和声音共用."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "script.json")))
size = lambda s: len(re.sub(r"[，。？！、：；·“”\s*|/]", "", s))
t, shots, caps = 0.05, [], []
for b in S["beats"]:
    zh, en = b["zh"].split("|"), b["en"].split("|")
    assert len(zh) == len(en), b["zh"]
    hold = S["pause"] + b.get("hold", 0); d = size(b["zh"]) / S["cps"] + hold
    if not shots or shots[-1][1] != b["shot"]: shots.append([round(t if shots else 0, 3), b["shot"], []])
    shots[-1][2].append(abs(round(t - shots[-1][0], 3)))
    w = [size(c) + 1.5 for c in zh]; u = t
    for i, (c, e) in enumerate(zip(zh, en)):
        dd = (d - hold) * w[i] / sum(w)
        for ln in c.split("/"): assert size(ln) <= 11, ln
        caps.append([round(u, 3), round(u + dd + (hold if i == len(zh) - 1 else 0), 3), re.sub(r"[，。；](\*?)$", r"\1", re.sub(r"，(\*?)/", r"\1/", c)), e]); u += dd
    t += d
dur = round(t + S["tail"], 2)
json.dump({"fps": 30, "dur": dur, "shots": shots, "caps": caps, "hits": S["hits"]}, open(os.path.join(HERE, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print("dur", dur)
for i, s in enumerate(shots): print(f"{s[0]:7.2f} {s[1]} {s[2]} len {(shots[i+1][0] if i+1<len(shots) else dur)-s[0]:.2f}", [round(c[0]-s[0],2) for c in caps if s[0]-.01<=c[0]<(shots[i+1][0] if i+1<len(shots) else dur)-.01])
