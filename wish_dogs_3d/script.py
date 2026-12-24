#!/usr/bin/env python3
"""《小狗的圣诞愿望清单》台词稿 -> timeline.json. 字幕、口型、小狗语配音都读这一份. 时间 = 镜头开始 + 偏移."""
import json, os
SHOTS = [(0, "good"), (4.1, "mail"), (10, "sofa"), (17, "post"), (24, "yard"), (31.4, "wolf"), (37.4, "bath"), (43.4, "rain"), (49.4, "balls"), (56.4, "husky"), (63.4, "sigh"), (70.6, "last"), (77.6, "mine")]
DUR = 86.2
P = {"，": .2, "。": .1, "：": .25, "、": .22, "？": .1, "！": .1, "…": .26, "—": 0, "“": 0, "”": 0}
# (镜头, 偏移, 说话人, 台词, 英文, 每秒字数, 高亮词, 字幕多留几秒)
L = [
 ("good", .25, "lead", "亲爱的圣诞老人，我今年很乖。", "Dear Santa, I was a very good dog this year.", 6.2, "很乖", 1.2),
 ("mail", 3.35, "santa", "今年的狗狗愿望……有点多。", "This year's dog wishes... quite a lot.", 5.6, "有点多", .5),
 ("sofa", .3, "lead", "第一个愿望：沙发正式归我。", "Wish No.1: the sofa is officially mine.", 5.4, "沙发", .35),
 ("sofa", 3.4, "lead", "不是“可以上”，是写我名字那种。", "Not \"allowed on it\". I mean MY NAME on it.", 5.2, "写我名字", .7),
 ("post", .5, "gb", "希望邮递员今年别来了。", "I wish the mailman would stop coming.", 5.4, "别来了", .3),
 ("post", 4.0, "gb", "快递员可以来，我的零食在车上。", "The delivery guy is fine. My snacks are in his van.", 6.0, "零食", .6),
 ("yard", .25, "rel", "这狗什么品种啊？", "So what breed is this dog?", 6.0, "", .15),
 ("yard", 1.85, "cn", "希望过年别再问我什么品种。", "This New Year, please stop asking my breed.", 5.8, "什么品种", .1),
 ("yard", 4.3, "cn", "我就是中华田园犬！", "I am a Chinese village dog!", 5.8, "中华田园犬", .1),
 ("yard", 6.05, "cn", "纯的！", "PUREBRED!", 3.6, "纯的", .7),
 ("wolf", .2, "mx", "希望大家别再说我像老鼠。", "Please stop saying I look like a mouse.", 5.8, "老鼠", .15),
 ("wolf", 2.5, "mx", "我是狼。", "I am a wolf.", 3.6, "狼", .3),
 ("wolf", 4.35, "mx", "嘤——", "...eep.", 1.5, "", .7),
 ("bath", .5, "jp", "希望洗澡这件事，", "I wish the thing called \"bath\"", 4.6, "洗澡", .05),
 ("bath", 2.5, "jp", "从世界上消失。", "would vanish from this world.", 4.4, "消失", 1.0),
 ("rain", .4, "de", "希望下雨天不用出门尿尿。", "I wish I didn't have to pee outside in the rain.", 5.2, "下雨天", .3),
 ("rain", 3.4, "de", "我腿短，肚子先湿。", "Short legs. My belly gets wet first.", 4.4, "肚子先湿", .5),
 ("balls", .5, "us", "希望网球别再滚到沙发底下。", "We wish tennis balls would stop rolling under the sofa.", 5.4, "沙发底下", .3),
 ("balls", 4.75, "us2", "……还有冰箱底下。", "...and under the fridge.", 4.6, "冰箱底下", .5),
 ("husky", 1.95, "fi", "嗷呜——", "Awoooo—", 1.2, "", .4),
 ("husky", 4.4, "santa", "……这封我看不懂。", "...I can't read this one.", 5.2, "看不懂", 1.0),
 ("sigh", 1.95, "santa", "沙发、邮递员、洗澡……", "The sofa, the mailman, the bath...", 5.2, "", .15),
 ("sigh", 4.45, "santa", "这些我一个都送不了啊。", "I can't deliver a single one of these.", 5.4, "一个都送不了", .5),
 ("last", 2.3, "lead", "最后一个愿望：", "My last wish:", 4.6, "", .05),
 ("last", 4.1, "lead", "希望圣诞老人今年也开心。", "I hope Santa is happy this year, too.", 4.6, "开心", .5),
 ("mine", 4.7, "lead", "那是我的沙发。", "That's my sofa.", 4.6, "我的沙发", .15),
]
T0 = {n: t for t, n in SHOTS}; lines = []
for sh, off, who, zh, en, cps, hl, hold in L:
    t = t0 = T0[sh] + off; ch = []
    for i, c in enumerate(zh):
        if c in P: ch.append([c, round(t, 3), 0]); t += P[c]; continue
        d = 1 / cps
        if i + 1 < len(zh) and zh[i + 1] == "—": d = {"fi": 1.25, "mx": .55}[who]
        ch.append([c, round(t, 3), round(d, 3)]); t += d
    lines.append(dict(sh=sh, who=who, zh=zh, en=en, t0=round(t0, 3), t1=round(t, 3), t2=round(t + hold, 3), ch=ch, hl=hl))
FREEZE = lines[-1]["t1"] + .12            # 说完马上定格, 音乐"咔"一下停住
for a, b in zip(lines, lines[1:]): a["t2"] = min(a["t2"], b["t0"] - .02)
for l in lines: l["t2"] = min([l["t2"]] + [t for t, n in SHOTS if t > l["t0"]])      # 字幕不拖过切镜
HERE = os.path.dirname(os.path.abspath(__file__))
json.dump(dict(fps=30, dur=DUR, freeze=round(FREEZE, 3), shots=SHOTS, lines=lines), open(os.path.join(HERE, "timeline.json"), "w"), ensure_ascii=False)
if __name__ == "__main__":
    for l in lines: print(f'{l["t0"]:6.2f} {l["t1"]:6.2f} {l["t2"]:6.2f} {l["who"]:5} {l["zh"]}')
