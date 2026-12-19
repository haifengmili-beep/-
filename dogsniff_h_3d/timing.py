#!/usr/bin/env python3
"""由 script.json (口播稿, 一拍一镜) 生成 timeline.json: 镜头起止 = 对应口播句的起止 (按语速估算),
字幕逐句切块, 章节标题跟着句子走. 画面、字幕、配乐都读 timeline.json, 保证声画对位."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "script.json")))
CPS, PAUSE = S["cps"], S["pause"]


def chunks(zh):
    cl = [re.sub(r"[，。、：；]$", "", c) for c in re.findall(r"[^，。？！、：；]+[，。？！、：；]?", zh)]
    merged = []
    for c in cl:
        if merged and len(merged[-1] + c) <= 15 and not re.search(r"[？！]$", merged[-1]): merged[-1] += "，" + c
        else: merged.append(c)
    out = []
    for c in merged:
        if len(c) > 22: m = (len(c) + 1) // 2; out += [c[:m], c[m:]]
        else: out.append(c)
    return out


t, shots, caps, chapters = 0.4, [], [], []
for b in S["beats"]:
    n = len(re.sub(r"[，。？！、：；·\s]", "", b["zh"]))
    d = n / CPS + PAUSE
    if not shots or shots[-1]["name"] != b["shot"]: shots.append({"name": b["shot"], "t0": round(t if shots else 0, 3), "beats": []})
    shots[-1]["beats"].append(round(t - (shots[-1]["t0"]), 3))
    if "chapter" in b: chapters.append([round(t, 3), b["chapter"]])
    cs = chunks(b["zh"]); w = [len(c) + 1.5 for c in cs]; tot = sum(w); u = t
    for c, wi in zip(cs, w):
        dd = (d - PAUSE) * wi / tot; caps.append([round(u, 3), round(u + dd + (PAUSE * 0.7 if c == cs[-1] else 0), 3), c, b["en"]]); u += dd
    t += d
dur = round(t + S["tail"], 2)
json.dump({"fps": 30, "dur": dur, "shots": [[s["t0"], s["name"], s["beats"]] for s in shots], "caps": caps, "chapters": chapters},
          open(os.path.join(HERE, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print("dur", dur, "shots", len(shots))
for s in shots: print(f'{s["t0"]:7.2f} {s["name"]}')
