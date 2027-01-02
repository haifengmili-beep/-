"""猫 + 墨尔本实拍海景 + 字幕 -> 成片帧。python comp.py <猫帧目录> <输出目录> <总帧 a:b:步> ; python comp.py cover"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import map_coordinates, gaussian_filter
from film import *
HERE = os.path.dirname(os.path.abspath(__file__)); W, H = 1080, 1920; lin = lambda p: p
BG = np.asarray(Image.open(HERE + '/tex/melbourne.jpg').convert('RGB')).astype('f4') / 255
g = BG.mean(-1, keepdims=True); BG = np.clip(g + (BG - g) * 1.32, 0, 1); BG = np.clip(BG ** .84 * np.array([1.035, 1.0, .985]), 0, 1); BH, BW = BG.shape[:2]
def font(s): return ImageFont.truetype(HERE + '/tex/title.ttf', s)
DIG = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
def dig(s): return ImageFont.truetype(DIG, s)
def sea(cx, sky, scale, sig, t):
    """照片裁一块: cx = 画面中心对着照片的哪一列, sky = 海平线落在画面的高度。海面轻轻晃, 云慢慢飘。"""
    y = (np.arange(H) - sky) / scale + 336; x = (np.arange(W) - W / 2) / scale + cx; X, Y = np.meshgrid(x, y); hi = BH - 2; Y = np.where(Y > hi, 2 * hi - Y, Y)
    d = np.clip((Y - 342) / 340, 0, 1); pole = ((np.abs(X - 224) < 14) | (np.abs(X - 765) < 13)) & (Y > 395) & (Y < 535); a = d * np.where(pole, 0, 1)
    dx = a * 2.6 * np.sin(Y * (.55 - .3 * d) + t * 2.6 + .9 * np.sin(X * .021 + t * .7)); dy = a * 1.5 * np.sin(X * .045 + Y * .16 - t * 2.1) + .5 * np.sin(t * 1.5 + X * .012) * np.clip((Y - 345) / 60, 0, 1) * np.where(pole, 0, 1)
    dx = dx - 1.5 * t * np.clip((205 - Y) / 60, 0, 1)
    o = np.stack([map_coordinates(BG[..., c], [np.clip(Y + dy, 0, BH - 1), np.clip(X + dx, 0, BW - 1)], order=3 if sig < 2 else 1) for c in range(3)], -1); o = np.clip(o, 0, 1)
    if sig: o = np.stack([gaussian_filter((o[..., c]) ** 2.2, sig) for c in range(3)], -1) ** (1 / 2.2)
    return o
def catlayer(path, bg):
    im = Image.open(path).convert('RGBA').resize((W, H), Image.LANCZOS); I = np.asarray(im).astype('f4') / 255; a = I[..., 3:]; c = np.clip(I[..., :3], 0, 1) ** .80; m = c.mean(-1, keepdims=True); c = np.clip(m + (c - m) * 1.14, 0, 1) * np.array([1.02, 1., .985])
    wrap = gaussian_filter(1 - a[..., 0], 9)[..., None] * a * .16; c = c * (1 - wrap) + np.maximum(c, bg) * wrap   # 背景光漫到毛边
    return np.clip(c * a + bg * (1 - a), 0, 1)
def pop(t, a, b=99): 
    if not a <= t < b: return 0.
    u = (t - a) / .26; s = 1 + 2.2 * (min(u, 1) - 1) ** 3 + 1.2 * (min(u, 1) - 1) ** 2; return max(.01, s) * (1 - ease(b - .12, b, t))
def paste(im, layer, cx, cy, s=1., rot=0.):
    if s <= .02: return
    if s != 1 or rot: layer = layer.resize((max(1, int(layer.width * s)), max(1, int(layer.height * s))), Image.BICUBIC); layer = layer.rotate(rot, expand=True, resample=Image.BICUBIC) if rot else layer
    im.alpha_composite(layer, (int(cx - layer.width / 2), int(cy - layer.height / 2))) if cx - layer.width / 2 >= 0 and cy - layer.height / 2 >= 0 else im.paste(layer, (int(cx - layer.width / 2), int(cy - layer.height / 2)), layer)
def textlayer(s, size, fill=(255, 255, 255), stroke=(38, 44, 92), sw=None):
    sw = size // 7 if sw is None else sw; runs = []; 
    for ch in s:
        k = ch in '0123456789' and size > 250; 
        if runs and runs[-1][0] == k: runs[-1][1] += ch
        else: runs.append([k, ch])
    F = {False: font(size), True: dig(int(size * 1.02))}; w = sum(F[k].getlength(q) for k, q in runs); L = Image.new('RGBA', (int(w) + 2 * sw + 20, int(size * 1.35) + 2 * sw), (0, 0, 0, 0)); d = ImageDraw.Draw(L); x = sw + 10
    for k, q in runs: d.text((x, sw + size * 1.08), q, font=F[k], fill=fill, stroke_width=sw, stroke_fill=stroke, anchor='ls'); x += F[k].getlength(q)
    return L
def bubble(s, size, tail, col=(255, 255, 255), fg=(52, 46, 74)):
    """tail: 尾巴尖相对气泡中心的 x 偏移"""
    t = textlayer(s, size, fg, fg, 1); w, h = t.width + 64, int(size * 1.2) + 50; k = 2; P = 24; L = Image.new('RGBA', ((w + 2 * P) * k, (h + 2 * P + 46) * k), (0, 0, 0, 0)); sh = Image.new('L', L.size, 0)
    def shape(d, o, f): d.rounded_rectangle([(P) * k, (P + o) * k, (P + w) * k, (P + h + o) * k], h * k * .46, fill=f); cx = P + w / 2 + tail; d.polygon([((cx - 26) * k, (P + h - 8 + o) * k), ((cx + 22) * k, (P + h - 8 + o) * k), ((cx + np.sign(tail) * 20) * k, (P + h + 38 + o) * k)], fill=f)
    shape(ImageDraw.Draw(sh), 8, 90); L.putalpha(sh.filter(ImageFilter.GaussianBlur(14))); s2 = Image.new('RGBA', L.size, (0, 0, 0, 0)); shape(ImageDraw.Draw(s2), 0, (*col, 255)); L.alpha_composite(s2); L = L.resize((L.width // k, L.height // k), Image.LANCZOS); L.alpha_composite(t, (P + (w - t.width) // 2, P + (h - t.height) // 2 - int(size * .02))); return L
_c = {}
def C(f, *a):
    k = (f.__name__, *a)
    if k not in _c: _c[k] = f(*a)
    return _c[k]
def proj(p, cam):
    loc, at, fov = map(np.array, cam[:3]); f = at - loc; f = f / np.linalg.norm(f); r = np.cross(f, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, f); d = np.array(p) - loc; k = H / 2 / np.tan(np.radians(fov) / 2) / (d @ f); return W / 2 + d @ r * k, H / 2 - d @ u * k
LOOKS = dict(A=(500, 700, 2.55, 1.6), B=(470, 690, 2.8, 3.2), C=(560, 660, 2.75, 3.6), E=(440, 680, 2.8, 3.2))
def shotof(t): return 'A' if t < CUT['B'] else 'B' if t < CUT['C'] else 'C' if t < CUT['E'] else 'E'
def plate(t, src, still=False):
    k = shotof(t); S, M, ph, cam = state(t); q0 = state(CUT[k] if k != 'C' else 6.)[3]; cx, sky, sc, sg = LOOKS[k]; zoom = 1.; px = 1920 / cam[2]   # 背景跟着镜头轻轻平移
    yaw = np.degrees(np.arctan2(cam[1][0] - cam[0][0], cam[1][1] - cam[0][1])); pit = np.degrees(np.arctan2(cam[1][2] - cam[0][2], cam[1][1] - cam[0][1])); y0 = np.degrees(np.arctan2(q0[1][0] - q0[0][0], q0[1][1] - q0[0][1])); p0 = np.degrees(np.arctan2(q0[1][2] - q0[0][2], q0[1][1] - q0[0][1]))
    bg = sea(cx + (yaw - y0) * px / sc, sky + (pit - p0) * px, sc, sg, t); return catlayer(f'{src}/{round(t * FPS):04d}.png', bg), cam
def toim(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).convert('RGBA')
def near(src, f):
    import glob; L = sorted(glob.glob(src + '/[0-9][0-9][0-9][0-9].png')); return min(L, key=lambda p: abs(int(p[-8:-4]) - f))
P1F, P2F = round(CUT['P1'] * FPS) - 1, round(CUT['P2'] * FPS) - 1
def photo(which, src):
    f = (P1F, P2F)[which]; return plate(f / FPS, src)[0]
def polaroid(a, cap, w=820):
    """相纸: 裁 4:5 左右的照片 + 手写标题"""
    im = toim(a).crop((0, 500, 1080, 500 + 1210)).resize((w - 70, int((w - 70) * 1210 / 1080)), Image.LANCZOS); L = Image.new('RGBA', (w + 80, im.height + 260), (0, 0, 0, 0)); s = Image.new('L', L.size, 0); ImageDraw.Draw(s).rectangle([40, 52, 40 + w, im.height + 212], fill=120); L.putalpha(s.filter(ImageFilter.GaussianBlur(18))); ImageDraw.Draw(L).rectangle([40, 36, 40 + w, im.height + 196], fill=(253, 251, 246, 255)); L.paste(im, (75, 71)); t = textlayer(cap, 62, (66, 58, 84), (66, 58, 84), 1); L.alpha_composite(t, ((L.width - t.width) // 2, im.height + 82)); return L
def phoneui(im, t, n, cam):
    d = ImageDraw.Draw(im, 'RGBA'); 
    for x in (W / 3, 2 * W / 3): d.line([(x, 0), (x, H)], fill=(255, 255, 255, 60), width=2)
    for y in (H / 3, 2 * H / 3): d.line([(0, y), (W, y)], fill=(255, 255, 255, 60), width=2)
    for c, r, s in (((-.95, -.5, 3.15), 205, 0), ((.55, -.6, 2.72), 185, 1)):
        x, y = proj(c, cam); r = r * (1 + .25 * (1 - ease(.1, .45, t))); q = r * .36
        for a in (-1, 1):
            for b in (-1, 1): d.line([(x + a * r, y + b * (r - q)), (x + a * r, y + b * r), (x + a * (r - q), y + b * r)], fill=(255, 214, 80, 235), width=6, joint='curve')
    d.ellipse([W / 2 - 78, 1700 - 78, W / 2 + 78, 1700 + 78], outline=(255, 255, 255, 235), width=10); d.ellipse([W / 2 - 60, 1700 - 60, W / 2 + 60, 1700 + 60], fill=(255, 255, 255, 235))
    if n: a, k = n; u = ease(0, .2, a); paste(im, C(textlayer, str(k), 300), W / 2, 330, 1.35 - .35 * u)
def frame(i, src):
    t = i / FPS; near_ = lambda: None
    def card(which, t0, cap, rot):
        u = t - t0; a = C(photo, which, src); b = C(lambda_blur, which, src); im = b.copy(); s = 1.22 - .24 * ease(0, .22, u) + .03 * u; r = rot * ease(0, .25, u); paste(im, C(pol, which, src, cap), W / 2, 930, s, r)
        fl = np.clip(1 - u / .16, 0, 1) * .85; return Image.blend(im, Image.new('RGBA', im.size, (255, 255, 255, 255)), fl) if fl > 0 else im
    if CUT['P1'] <= t < CUT['D']: return card(0, CUT['P1'], '第1张：笑得好勉强', -4)
    if CUT['P2'] <= t < CUT['E']: return card(1, CUT['P2'], '第2张：认真拍了个鬼脸', 4)
    if t >= CUT['F']: return lockscreen(t - CUT['F'], src)
    a, cam = plate(t, src); im = toim(a); fl = lambda s: 7 * np.sin(t * 2.2 + s)
    if t < CUT['C']: paste(im, C(textlayer, '和儿子合张影有多难', 96), W / 2, 200 + fl(0) * .6)
    if t < CUT['B']:
        for s, p in (('儿子', (-.98, -.2, 4.42)), ('妈妈', (1.12, -.3, 3.62))):
            pass
        paste(im, C(bubble, '儿子，来合个影！', 62, 130), 400, 445 + fl(1), pop(t, .22, 1.85)); paste(im, C(bubble, '不拍。', 70, -60), 400, 440 + fl(2), pop(t, 2.0, 3.16))
    elif t < CUT['C']: u = t - CUT['B']; paste(im, C(bubble, '就一张嘛～', 66, 60), 700, 500 + fl(1), pop(u, 1.02, 2.15)); paste(im, C(bubble, '唉……', 70, -50), 330, 440 + fl(2), pop(u, 2.1, 2.76))
    elif t < CUT['P1']:
        u = t - CUT['C']; k = [(u - a, n) for a, n in ((.25, 3), (1.0, 2), (1.75, 1)) if a <= u < a + .72]; phoneui(im, u, k[0] if k else None, cam)
    elif t < CUT['P2']: u = t - CUT['D']; phoneui(im, 1., None, cam); paste(im, C(bubble, '再来一张！', 66, 70), 700, 400 + fl(1), pop(u, .08, 1.25))
    else: u = t - CUT['E']; paste(im, C(bubble, '哈哈哈 就要这张！', 64, 120), 620, 400 + fl(1), pop(u, .25, 1.75))
    for c in ('B', 'E'):   # 切镜头: 先冲一点再回来
        u = t - CUT[c]
        if 0 <= u < .25: z = 1 + .05 * (1 - u / .25) ** 2; w, h = W / z, H / z; im = im.crop((int((W - w) / 2), int((H - h) / 2), int((W + w) / 2), int((H + h) / 2))).resize((W, H), Image.BICUBIC)
    return im
def lambda_blur(which, src): a = photo(which, src); return toim(np.stack([gaussian_filter(a[..., c], 26) for c in range(3)], -1) * .72 + .08)
def pol(which, src, cap): return polaroid(C(photo, which, src), cap)
def heart(r, col): x = np.linspace(0, 2 * np.pi, 80); return [(r * 16 * np.sin(a) ** 3 / 17, -r * (13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a)) / 17) for a in x]
def phonecard(src):
    w, h = 760, 1420; a = toim(C(photo, 1, src)); c = a.crop((60, 190, 1020, 190 + 1730)).resize((w - 36, h - 36), Image.LANCZOS); k = np.linspace(.30, 0, 520)[:, None, None]; z = np.asarray(c).astype('f4').copy(); z[:520, :, :3] *= 1 - k; c = Image.fromarray(z.astype('u1'), 'RGBA')
    d = ImageDraw.Draw(c); dt = textlayer('1月2日 星期六', 40, (255, 255, 255), (255, 255, 255), 0); c.alpha_composite(dt, ((c.width - dt.width) // 2, 70)); d.text((c.width / 2, 215), '10:24', font=dig(150), fill=(255, 255, 255, 245), anchor='mm'); d.rounded_rectangle([c.width / 2 - 110, h - 36 - 26, c.width / 2 + 110, h - 36 - 17], 5, fill=(255, 255, 255, 235))
    m = Image.new('L', c.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, c.width, c.height], 76, fill=255); L = Image.new('RGBA', (w + 120, h + 120), (0, 0, 0, 0)); s = Image.new('L', L.size, 0); ImageDraw.Draw(s).rounded_rectangle([60, 84, 60 + w, 84 + h], 92, fill=130); L.putalpha(s.filter(ImageFilter.GaussianBlur(24))); dd = ImageDraw.Draw(L); dd.rounded_rectangle([60, 60, 60 + w, 60 + h], 92, fill=(244, 156, 172, 255)); dd.rounded_rectangle([68, 68, 52 + w, 52 + h], 86, fill=(18, 18, 24, 255)); L.paste(c, (78, 78), m); ImageDraw.Draw(L).rounded_rectangle([60 + w / 2 - 88, 96, 60 + w / 2 + 88, 136], 20, fill=(10, 10, 14, 255)); return L
def lockscreen(u, src):
    im = C(lambda_blur, 1, src).copy(); paste(im, C(phonecard, src), W / 2, 1075 + 60 * (1 - ease(0, .3, u)), .93 + .05 * ease(0, .3, u) + .012 * u, 1.2 * np.sin(u * 1.5)); paste(im, C(textlayer, '从此成了妈妈的屏保', 92), W / 2, 215, pop(u, .35))
    d = ImageDraw.Draw(im, 'RGBA')
    for j in range(7):
        v = u - .5 - j * .12
        if v > 0: x = 140 + (j * 397 % 800) + 24 * np.sin(v * 3 + j); y = 1700 - 520 * v - 60 * (j % 3); r = 30 + 9 * (j % 3); al = int(235 * np.clip(1.5 - v, 0, 1)); d.polygon([(x + a, y + b) for a, b in heart(r, 0)], fill=(255, 104, 128, al))
    return im
if __name__ == '__main__':
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); a = sys.argv[3]; fr = range(*map(int, a.split(':'))) if ':' in a else map(int, a.split(','))
    if os.environ.get('NEAR'):   # 小样: 缺的帧用最近的代替
        _p = plate
        def plate(t, s): import shutil; p = f'{s}/{round(t * FPS):04d}.png'; q = near(s, round(t * FPS)); (os.path.exists(p) or os.symlink(os.path.abspath(q), p)); return _p(t, s)
    for i in fr: frame(i, src).convert('RGB').save(f'{out}/{i:04d}.jpg', quality=95, subsampling=0)
