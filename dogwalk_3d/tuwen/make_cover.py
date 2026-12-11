#!/usr/bin/env python3
"""图文封面: 3D 干净画面 (render.js clean 6.3) + 标题卡 -> tuwen/cover.jpg (1080x1920, 9:16)"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
INK, ORANGE, PINK = (66, 38, 63), (238, 122, 60), (232, 88, 138)
src = Image.open(os.path.join(HERE, '..', 'output', 'stills', 'clean_6.3.png')).convert('RGB')
im = src.convert('RGBA')
W, H = im.size
font = lambda s: ImageFont.truetype(F, s)

def text(d, xy, s, size, fill, stroke=0, sc=None, anchor='mm'):
    d.text(xy, s, font=font(size), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sc)

# 底部标题卡 (带阴影)
x0, y0, x1, y1 = 70, 1470, W - 70, 1790
sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((x0, y0 + 10, x1, y1 + 10), 44, fill=(66, 38, 63, 90))
im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(16)))
d = ImageDraw.Draw(im)
d.rounded_rectangle((x0, y0, x1, y1), 44, fill=(255, 255, 255, 245))
text(d, (W / 2, y0 + 95), '狗狗一听到“走”', 82, INK, 2, INK)
text(d, (W / 2, y0 + 205), '为什么就疯了？', 96, ORANGE, 2, ORANGE)
# 标签
d.rounded_rectangle((W / 2 - 200, y1 - 32, W / 2 + 200, y1 + 32), 32, fill=PINK)
text(d, (W / 2, y1), '4个原因 · 最后一个最戳心', 34, 'white', 1, 'white')
# “走～” 气泡 (主人头旁)
bx, by = 600, 250
d.rounded_rectangle((bx - 100, by - 52, bx + 100, by + 52), 48, fill='white')
d.polygon([(bx + 40, by + 46), (bx + 90, by + 92), (bx + 5, by + 48)], fill='white')
text(d, (bx, by + 2), '走～', 60, INK, 1, INK)
# 狗头上的 “！”
text(d, (330, 560), '！', 120, (255, 61, 110), 8, 'white')
im.convert('RGB').save(os.path.join(HERE, 'cover.jpg'), quality=95)
print('ok')
