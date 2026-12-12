#!/usr/bin/env python3
"""原创歌曲《故乡的灯》(在国外想家的忧郁抒情歌): 歌词 + 旋律 + 和弦 + 段落.
唯一数据源: 配乐 / 人声 / 口型 / 字幕都从这里生成.

换歌只需改这个文件: LINES 里每个字 = [字, MIDI音高, 起拍(相对本句), 时值(拍)], 可选第5项 = TTS 读音替身字
(多音字用, 比如 "还"->"孩" 读 hái). 运行 `python3 song.py` 导出 song.json 给 3D 场景用.
"""
import json, os
from pypinyin import pinyin, Style

BPM = 76                   # 慢速抒情
BEAT = 60 / BPM
BAR = 4 * BEAT             # ~3.16 s
TRANSPOSE = int(os.environ.get('TRANSPOSE', -4))   # 整首移调 (男声 -4 = 升f小调; 女声 0 = a小调)
TOTAL_BARS = 26
TOTAL = TOTAL_BARS * BAR   # ~82 s

# 段落: (名字, 起始小节, 小节数)
SECTIONS = [('intro', 0, 2), ('verse', 2, 8), ('chorus', 10, 8), ('bridge', 18, 4), ('outro', 22, 2), ('end', 24, 2)]
# 和弦 (a 小调写法; 根音在低八度)
CH = {'Am': [45, 48, 52], 'F': [41, 45, 48], 'C': [48, 52, 55], 'G': [43, 47, 50], 'E': [40, 44, 47],
      'Em': [40, 43, 47], 'Dm': [38, 41, 45]}
CHORDS = (['Am', 'F'] +                                    # intro
          ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'] +       # verse
          ['F', 'G', 'Em', 'Am', 'F', 'G', 'Am', 'Am'] +     # chorus
          ['Dm', 'Em', 'F', 'E'] +                          # bridge
          ['F', 'G'] + ['Am', 'Am'])                        # outro + end
assert len(CHORDS) == TOTAL_BARS

# 歌词: (起始小节, 演唱者, 英文翻译, 音符列表)  每句 2 小节 = 8 拍
LINES = [
    # 主歌: 每句从弱拍进 (先吸口气), 旋律顺着字调走; 前两句 A / A' 呼应, 句尾落在长音上
    (2, 'man', 'Streetlights of a foreign town flicker on, one by one', [
        ['异', 64, .5, .5], ['乡', 62, 1, .5], ['的', 60, 1.5, .5, '德'], ['街', 62, 2, .5], ['灯', 64, 2.5, 1.5],
        ['一', 60, 4, .5], ['盏', 57, 4.5, .5], ['盏', 57, 5, .5], ['亮', 60, 5.5, .5], ['起', 57, 6, 1.75]]),
    (4, 'man', 'But not a single one calls me home for dinner', [
        ['没', 55, .5, .5], ['有', 57, 1, .5], ['一', 60, 1.5, .5], ['盏', 55, 2, 1.5],
        ['叫', 64, 3.5, .5], ['我', 59, 4, .5], ['回', 62, 4.5, .5], ['家', 67, 5, .75], ['吃', 64, 5.75, .25], ['饭', 62, 6, 1.75]]),
    (6, 'man', "On the phone, Mom says everything's fine", [
        ['电', 64, .5, .5], ['话', 62, 1, .5], ['那', 60, 1.5, .5], ['头', 64, 2, 1.5],
        ['妈', 60, 4, .5], ['妈', 60, 4.5, .5], ['说', 62, 5, .5], ['都', 60, 5.5, .5], ['好', 57, 6, 1.75]]),
    (8, 'man', 'But I can hear her quietly sigh', [
        ['我', 59, .5, .5], ['却', 62, 1, .5], ['听', 62, 1.5, .5], ['见', 59, 2, 1.5],
        ['她', 59, 4, .5], ['轻', 64, 4.5, .5], ['轻', 64, 5, .5], ['叹', 62, 5.5, .5], ['气', 59, 6, 1.75]]),
    # 副歌: C1 / C3 同一个节奏型 (记忆点), 高音落在 "月亮" "隔着海"
    (10, 'man', 'Is the moon back home still as round?', [
        ['故', 60, .5, .5], ['乡', 65, 1, .5], ['的', 64, 1.5, .25, '德'], ['月', 65, 1.75, .25], ['亮', 69, 2, 1.5],
        ['还', 67, 4, .5, '孩'], ['圆', 69, 4.5, .5], ['不', 67, 5, .5], ['圆', 62, 5.5, 2.25]]),
    (12, 'man', 'Is the old tree by the alley still there?', [
        ['巷', 67, .5, .5], ['口', 64, 1, .5], ['那', 67, 1.5, .25], ['棵', 67, 1.75, .25], ['老', 64, 2, .5], ['树', 67, 2.5, 1],
        ['还', 64, 4, .5, '孩'], ['在', 69, 4.5, .75], ['不', 67, 5.25, .25], ['在', 64, 5.5, 2.25]]),
    (14, 'man', 'An ocean and a time zone between us', [
        ['隔', 60, .5, .5], ['着', 65, 1, .5, '遮'], ['时', 64, 1.5, .5], ['差', 69, 2, 1.5],
        ['隔', 67, 4, .5], ['着', 71, 4.5, .5, '遮'], ['海', 74, 5, 2.75]]),
    (16, 'man', 'Every night I go home in my dreams', [
        ['我', 64, .5, .5], ['每', 67, 1, .5], ['天', 69, 1.5, .5], ['都', 67, 2, .5], ['在', 64, 2.5, 1.5],
        ['梦', 64, 4, .5], ['里', 62, 4.5, .25], ['回', 60, 4.75, .75], ['家', 57, 5.5, 2.25]]),
    # 桥段: 情绪收回来, 句尾停在不安定的音上, 引出尾声
    (18, 'man', "One jar of Mom's chili sauce I can't bear to finish", [
        ['一', 57, .5, .5], ['瓶', 60, 1, .5], ['辣', 62, 1.5, .5], ['酱', 65, 2, 1.5],
        ['我', 64, 3.5, .5], ['舍', 67, 4, .5], ['不', 64, 4.5, .5], ['得', 62, 5, .5, '德'], ['吃', 64, 5.5, .5], ['完', 59, 6, 1.75]]),
    (20, 'man', 'Once it is gone, only longing will remain', [
        ['吃', 60, .5, .5], ['完', 65, 1, .75], ['了', 64, 1.75, .75],
        ['就', 60, 2.5, .5], ['只', 62, 3, .25], ['剩', 64, 3.25, .25], ['下', 65, 3.5, .5], ['想', 64, 4, 1], ['念', 64, 5, 2.75]]),
    # 尾声: "家" 落回主音, 拖进结尾和弦
    (22, 'man', 'Wait for me to come home', [
        ['等', 64, .5, 1], ['我', 62, 1.5, 1.5], ['回', 62, 4, 1.5], ['家', 57, 6, 4]]),
]

# 口型: 韵母主元音 -> 嘴型 (A 大张, O 圆, U 嘟, E 半开, I 咧开); 声母 b/p/m/f -> 起音先闭嘴
def viseme(ch, tts=None):
    src = tts or ch
    py = pinyin(src, style=Style.NORMAL)[0][0]
    ini = pinyin(src, style=Style.INITIALS, strict=False)[0][0]
    fin = py[len(ini):] if py.startswith(ini) else py
    v = fin.replace('v', 'u')
    if 'a' in v: shape = 'A'
    elif 'o' in v: shape = 'O'
    elif 'e' in v: shape = 'E'
    elif v.startswith('u'): shape = 'U'
    else: shape = 'I'
    return py, shape, ini in ('b', 'p', 'm', 'f')

def notes():
    """展开成绝对时间的音符"""
    out = []
    for li, (bar, who, en, ns) in enumerate(LINES):
        for n in ns:
            ch, m, st, du = n[:4]; tts = n[4] if len(n) > 4 else ch
            py, shape, closed = viseme(ch, tts)
            t0 = bar * BAR + st * BEAT
            out.append(dict(line=li, who=who, char=ch, tts=tts, midi=m + TRANSPOSE, t0=t0, t1=t0 + du * BEAT,
                            py=py, shape=shape, closed=closed))
    return out

def export(path):
    ns = notes()
    lines = []
    for li, (bar, who, en, _) in enumerate(LINES):
        cs = [n for n in ns if n['line'] == li]
        lines.append(dict(who=who, en=en, text=''.join(n['char'] for n in cs), t0=round(cs[0]['t0'], 3), t1=round(cs[-1]['t1'], 3),
                          bar=bar, chars=[[n['char'], round(n['t0'], 3), round(n['t1'], 3)] for n in cs]))
    secs = [dict(name=s, t0=round(b * BAR, 3), t1=round((b + n) * BAR, 3)) for s, b, n in SECTIONS]
    json.dump(dict(bpm=BPM, bar=BAR, total=TOTAL, sections=secs, lines=lines), open(path, 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    export(os.path.join(here, 'song.json'))
    print(f'total {TOTAL:.2f}s')
    print(' '.join(f"{n['char']}{n['py']}/{n['shape']}{'M' if n['closed'] else ''}" for n in notes()))
