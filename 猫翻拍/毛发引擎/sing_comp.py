"""合成: python sing_comp.py <背景前缀> <猫帧目录> <输出目录> <k> <n>   背景按同一个变焦窗口裁切 + 虚化, 叠猫, 花瓣, 逐字变色歌词"""
import sys, os, json, glob, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
W, H, OV = 1080, 1920, 1.06; HERE = os.path.dirname(os.path.abspath(__file__)); F = lambda s: ImageFont.truetype(HERE + '/out/Heavy.otf', s); sin, cos = np.sin, np.cos
# (显示起, 显示止, [(字, 开始唱, 唱完)])
LY = [(-21.1, -13.95, [('我', -20.86, -20.5), ('觉', -20.4, -19.95), ('得', -19.92, -19.55), ('我', -19.52, -18.95), ('会', -18.9, -18.3), ('离', -17.88, -17.25), ('不', -17.18, -16.96), ('开', -16.94, -15.55), ('你', -15.47, -14.3)]), (-13.86, -7.1, [('可', -13.62, -12.95), ('惜', -12.92, -11.5), ('我', -11.0, -10.66), ('丢', -10.6, -9.6), ('了', -9.5, -8.9), ('你', -8.85, -7.9)]), (-6.4, .0, [('慢', -5.5, -5.12), ('慢', -5.06, -4.6), ('我', -4.5, -4.2), ('的', -4.16, -3.98), ('眼', -3.95, -3.5), ('泪', -3.46, -2.9), ('流', -2.6, -2.25), ('下', -2.15, -1.55), ('来', -1.5, -.6)]), (.1, 3.62, [('回', .45, 1.7), ('家', 1.78, 3.1)]), (3.62, 7.42, [('回', 3.92, 5.2), ('家', 5.3, 6.8)]), (7.42, 14.3, [('我', 7.8, 8.6), ('需', 8.72, 11.05), ('要', 11.2, 12.05), ('你', 12.12, 13.4)]), (14.3, 18.02, [('回', 14.66, 15.9), ('家', 16.0, 17.4)]), (18.02, 21.86, [('回', 18.25, 19.55), ('家', 19.7, 21.6)]), (21.86, 29.3, [('马', 22.1, 22.9), ('上', 23.05, 24.4), ('来', 24.8, 25.18), ('我', 25.2, 25.58), ('的', 25.6, 26.02), ('身', 26.1, 26.8), ('边', 26.9, 28.7)])]
def lyric(im, t):
    for a, b, ws in LY:
        if not a <= t < b: continue
        fs = 150 if len(ws) == 2 else 132 if len(ws) == 4 else 112 if len(ws) < 9 else 88; gap = fs * (1.55 if len(ws) == 2 else 1.18); f = F(fs); y0 = 1630; x0 = W / 2 - gap * (len(ws) - 1) / 2; fade = min(1, (b - t) / .18)
        lay = Image.new('RGBA', (W, 460), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        for i, (c, s, e) in enumerate(ws):
            if t - a - .05 * i + (.5 if a < -21 else 0) < .06: continue   # 还没弹出来的字不画, 免得露出小圆点
            age = t - a - .05 * i + (.5 if a < -21 else 0); k = np.clip(age / .28, 0, 1) - 1; k = 1 + 2.7 * k ** 3 + 1.7 * k * k; on = t >= s; pop = .13 * np.exp(-max(0, t - s) * 6) if on else 0; ff = F(max(8, int(fs * k * (1 + pop)))); x = x0 + i * gap; y = 230 + 5 * sin(t * 2.4 + i * .8) - 60 * pop
            d.text((x, y + 6), c, font=ff, anchor='mm', fill=(74, 24, 58, 255), stroke_width=int(fs * .13 * min(1, k)), stroke_fill=(74, 24, 58, 255)); d.text((x, y), c, font=ff, anchor='mm', fill=(255, 255, 255, 255), stroke_width=int(fs * .085 * min(1, k)), stroke_fill=(214, 62, 118, 255) if on else (120, 60, 110, 255)); u = np.clip((t - s) / (min(e, s + 1.1) - s), 0, 1)
            if u > 0: q = Image.new('RGBA', lay.size, (0, 0, 0, 0)); ImageDraw.Draw(q).text((x, y), c, font=ff, anchor='mm', fill=(255, 226, 92, 255)); bx = [int(x - fs * .56), 0, int(x - fs * .56 + fs * 1.12 * u), 460]; bx[2] = max(bx[2], bx[0] + 1); lay.alpha_composite(q.crop(bx), (max(0, bx[0]), 0))
        if fade < 1: lay.putalpha(lay.getchannel('A').point(lambda v: int(v * fade)))
        im.alpha_composite(lay, (0, y0 - 230))
rg = np.random.default_rng(5); PT = [(rg.random(), rg.random(), rg.uniform(.5, 1.5), rg.uniform(0, 6.3), i % 3) for i in range(30)]
def petals(im, t, near):
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for i, (x, y, s, ph, c) in enumerate(PT):
        if (s > 1.12) != near: continue
        if near: x = .16 * x if i % 2 else 1 - .16 * x   # 近处的花瓣只在两边, 不挡脸
        yy = (y + t * (.055 + .035 * s)) % 1.1 - .05; xx = (x + .05 * sin(t * .9 + ph) - (0 if near else t * .022 * s)) % 1.1 - .05; r = int(24 * s); w = abs(cos(t * 1.8 * s + ph)) * .7 + .3; col = [(255, 176, 200), (255, 208, 220), (250, 146, 180)][c]; q = Image.new('L', (r * 4, r * 4), 0); dq = ImageDraw.Draw(q); dq.ellipse([r * 2 - r * w, r, r * 2 + r * w, r * 3], fill=235); dq.polygon([(r * 2 - r * .28 * w, r * .95), (r * 2 + r * .28 * w, r * .95), (r * 2, r * 1.5)], fill=0); q = q.rotate(np.degrees(t * .9 * (1 if i % 2 else -1) + ph), Image.BICUBIC); q = q.filter(ImageFilter.GaussianBlur(3.2 if near else 1.1)); q = Image.merge('RGBA', [Image.new('L', q.size, v) for v in col] + [q]); lay.alpha_composite(q.crop((0, 0, r * 4, r * 4)), (int(np.clip(xx * W, 0, W - r * 4)), int(np.clip(yy * H, 0, H - r * 4)))) if 0 <= xx * W < W - r * 4 and 0 <= yy * H < H - r * 4 else None
    im.alpha_composite(lay)
_b = {}
def bokeh(im, t):   # 光斑闪烁
    lay = np.zeros((H // 8, W // 8), 'f4'); yy, xx = np.mgrid[:H // 8, :W // 8]
    for i in range(16): x, y, r = (i * .379 + .1) % 1, (i * .237 + .05) % .62, 5 + 7 * ((i * .61) % 1); lay += np.clip(r + .5 - np.hypot(xx - x * W / 8, yy - y * H / 8 - 3 * sin(t * .7 + i)), 0, 1) * (.10 + .10 * sin(t * 1.6 + i * 2.1))
    m = Image.fromarray((np.clip(lay, 0, .35) * 255).astype('u1')).resize((W, H), Image.BICUBIC); im.paste(Image.new('RGBA', (W, H), (255, 232, 196, 255)), (0, 0), m)
vy, vx = np.mgrid[:240, :135]; VG = Image.fromarray((np.clip((np.hypot((vx - 67) / 120, (vy - 120) / 160) - .55), 0, 1) * 150).astype('u1')).resize((W, H), Image.BICUBIC)
def frame(pre, png, words=True):
    d = json.load(open(png[:-3] + 'json')); v, z, cx, cy, t = d['view'], d['z'], d['cx'], d['cy'], d['t']
    if v not in _b: _b[v] = ImageEnhance.Color(ImageEnhance.Brightness(Image.open(f'{pre}{v}.png').convert('RGB')).enhance(1.10)).enhance(1.10)
    p = _b[v]; w, h = p.width / (z * OV), p.height / (z * OV); x, y = p.width * (.5 + cx * H / W / OV) - w / 2, p.height * (.5 - cy / OV) - h / 2; bg = p.transform((W, H), Image.EXTENT, (x, y, x + w, y + h), Image.BICUBIC); bg = bg.filter(ImageFilter.GaussianBlur(max(0, 5.5 * (z - 1.12)))).convert('RGBA'); bokeh(bg, t); petals(bg, t, False)
    c = Image.open(png).convert('RGBA'); a = c.getchannel('A'); c = ImageEnhance.Color(ImageEnhance.Brightness(c.convert('RGB')).enhance(1.10)).enhance(1.02).convert('RGBA'); c.putalpha(a); bg.alpha_composite(c.resize((W, H), Image.LANCZOS)); petals(bg, t, True); bg.paste(Image.new('RGBA', (W, H), (70, 26, 58, 255)), (0, 0), VG)
    if words: lyric(bg, t)
    return bg.convert('RGB')
if __name__ == '__main__':
    pre, cd, od, k, n = sys.argv[1:6]; os.makedirs(od, exist_ok=True)
    for f in sorted(glob.glob(cd + '/c_?????*.png'))[int(k)::int(n)]:
        if f.endswith('_t.png'): continue
        frame(pre, f).save(od + '/' + os.path.basename(f)[:-3] + 'jpg', quality=95, subsampling=0)
