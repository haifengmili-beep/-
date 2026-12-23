#!/usr/bin/env python3
"""script.json (字幕全稿; "|" 断行, "*词*" 高亮) -> timeline.json: 镜头起止 = 对应句子的起止 (按语速估算).
画面、字幕、配乐都读 timeline.json."""
import json, os, random, re
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "script.json")))
CPS, PAUSE = S["cps"], S["pause"]
size = lambda s: len(re.sub(r"[，。？！、：；·\s*|]", "", s))
t, shots, caps = 0.4, [], []
for b in S["beats"]:
    zh, en = b["zh"].split("|"), b["en"].split("|")
    assert len(zh) == len(en), b["zh"]
    d = size(b["zh"]) / CPS + PAUSE
    if not shots or shots[-1][1] != b["shot"]: shots.append([round(t if shots else 0, 3), b["shot"], []])
    shots[-1][2].append(round(t - shots[-1][0], 3))
    w = [size(c) + 1.5 for c in zh]; u = t
    for i, (c, e) in enumerate(zip(zh, en)):
        dd = (d - PAUSE) * w[i] / sum(w); last = i == len(zh) - 1
        assert size(c) <= 20, c
        caps.append([round(u, 3), round(u + dd + (PAUSE if last else 0), 3), re.sub(r"[，。、：；](\*?)$", r"\1", c), e]); u += dd
    t += d
dur = round(t + S["tail"], 2)
# 烟花 [时刻, x, y (窗内 0..1), 颜色号, 大小] 和闪电时刻: 画面和音效共用. 每秒最多约两次, 不做频闪
r = random.Random(7); fw = []; END = {s[1]: (shots[i + 1][0] if i + 1 < len(shots) else dur) for i, s in enumerate(shots)}; T0 = {s[1]: s[0] for s in shots}
for nm, gap in [("party", 0.55), ("under", 0.85), ("where", 1.15), ("prep", 0.8), ("hide", 1.0), ("end", 0.7)]:
    u, i = T0[nm] + 0.3 - (1.0 if nm in ("hide", "end") else 0), 0
    while u < END[nm] - 0.25:
        x = (0.17 if i % 2 == 0 else 0.83) if nm == "where" else [0.5, 0.2, 0.78, 0.36, 0.64][i % 5] + r.uniform(-0.05, 0.05)
        fw.append([round(u, 3), round(x, 3), round(r.uniform(0.42, 0.6), 3), i % 5, round(r.uniform(0.85, 1.2), 2)]); u += gap * r.uniform(0.92, 1.1); i += 1
bolt = [round(T0["storm"] + d, 3) for d in (0.9, 3.0, 4.9) if d < END["storm"] - T0["storm"] - 0.4] + [round(T0["tub"] + 2.6, 3)]
json.dump({"fps": 30, "dur": dur, "shots": shots, "caps": caps, "fw": fw, "bolt": bolt}, open(os.path.join(HERE, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print("dur", dur)
for s in shots: print(f"{s[0]:7.2f} {s[1]} {s[2]}")
