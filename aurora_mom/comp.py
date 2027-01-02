"""合成: 背景 + 猫 + 哈气 + 字幕。python comp.py <猫帧目录> <输出目录> <宽> <帧号表>"""
import sys, os, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter; from scipy.ndimage import gaussian_filter
import sky; from film import *
IN, OUT, W = sys.argv[1], sys.argv[2], int(sys.argv[3]); H = W * 16 // 9; os.makedirs(OUT, exist_ok=True); NF = int(FPS * DUR); FR = list(range(*map(int, sys.argv[4].split(':')))) if ':' in sys.argv[4] else list(map(int, sys.argv[4].split(',')))
CAP = [(.35, 2.5, '妈，快到了', 0), (2.75, 4.4, '你抬头看', 0), (6.2, 8.55, '哇～', 1), (9.5, 11.7, '小时候 你带我看星星', 0), (12.0, 14.9, '长大了 我带你看极光', 0)]
def font(px, wt): f = ImageFont.truetype(sky.HERE + '/tex/title.ttf', px); return f
def caption(im, t):
    for a, b, s, big in CAP:
        k = ss(a, a + .3, t) * (1 - ss(b - .25, b, t))
        if k <= 0: continue
        u = W / 1080; f = font(int((104 if big else 84) * u), 800); d = ImageDraw.Draw(im); w = d.textlength(s, font=f); y = int(H * .145 - 14 * u * ss(a, a + .5, t)); x = (W - w) / 2
        sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).text((x, y + 3 * u), s, font=f, fill=255, stroke_width=int(7 * u), stroke_fill=255); sh = sh.filter(ImageFilter.GaussianBlur(7 * u)).point(lambda v: int(v * .75 * k)); im.paste((8, 14, 40), (0, 0), sh)
        m = Image.new('L', im.size, 0); ImageDraw.Draw(m).text((x, y), s, font=f, fill=255, stroke_width=int(4 * u), stroke_fill=0); st = Image.new('L', im.size, 0); ImageDraw.Draw(st).text((x, y), s, font=f, fill=255, stroke_width=int(4 * u), stroke_fill=255)
        im.paste((24, 28, 66), (0, 0), st.point(lambda v: int(v * k))); im.paste((255, 240, 176), (0, 0), m.point(lambda v: int(v * k)))
    return im
def load(f): return np.asarray(Image.open(f'{IN}/{f:04d}.png').convert('RGBA')).astype('f4')
def cat(f):
    """缺的帧用前后帧光流补"""
    p = f'{IN}/{f:04d}.png'
    if os.path.exists(p): I = load(f)
    else:
        import cv2
        a, b = load(f - 1), load(f + 1); pm = lambda q: np.dstack([q[..., :3] * q[..., 3:] / 255, q[..., 3:]]); a, b = pm(a), pm(b); g = lambda q: np.clip(q[..., :3].mean(-1) + q[..., 3] * .3, 0, 255).astype('u1'); D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); F, G = D.calc(g(a), g(b), None), D.calc(g(b), g(a), None); h, w = g(a).shape; X, Y = np.meshgrid(np.arange(w, dtype='f4'), np.arange(h, dtype='f4'))
        rm = lambda q, v: cv2.remap(q, X - .5 * v[..., 0], Y - .5 * v[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); I = np.clip((rm(a, F) + rm(b, G)) / 2, 0, 255); I[..., :3] = np.clip(I[..., :3] / np.maximum(I[..., 3:] / 255, 1e-3), 0, 255)
    bx = box(f / FPS); h, w = I.shape[:2]; gx, gy = (np.arange(w) + .5) / w, 1 - (np.arange(h) + .5) / h; e1 = lambda v, p, q: (ss(p, p + .07, v) if p > 0 else 1) * (1 - ss(q - .07, q, v) if q < 1 else 1); ft = (e1(gx, bx[0], bx[1]) * np.ones(w))[None] * (e1(gy, bx[2], 2) * np.ones(h))[:, None]   # 影子边缘化开
    sh = (I[..., :3].max(-1) < 12) & (I[..., 3] < 235); I = I.copy(); I[..., 3] = np.where(sh, I[..., 3] * ft, I[..., 3])
    import cv2   # 预乘后再放大 (PIL 会对 RGBA 重复预乘, 边缘冒白点)
    pr = cv2.resize(np.dstack([I[..., :3] * I[..., 3:] / 255, I[..., 3:]]) / 255, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1); a = pr[..., 3:]; c = np.minimum(pr[..., :3], a)
    if shot(f / FPS) == 'A': c = c * np.array([.76, .82, .9], 'f4')   # 远景猫压暗偏蓝, 融进夜色
    return c, a
def breath(t, a, R, k):
    """嘴边的哈气"""
    o = np.zeros((H, W), 'f4')
    if shot(t) == 'C': return o
    for i, (w, c) in enumerate(a.items()):
        sc = .9 if w == 'mom' else 1.; hd = A(0, -c.get('d', 0) - (2.9 if shot(t) == 'A' else 1.25) * sc, (2.75 if shot(t) == 'A' else 3.0) * sc) + A(*c['pos']); yw = c['head'][0]
        for n in range(-1, 9):
            t0 = .5 + i * .8 + n * 1.9; q = t - t0
            if not 0 < q < 1.5: continue
            p = hd + A(np.sin(yw) * .5, -.25, .12) * q * 1.5 + A(.12 * q, 0, .42 * q); v = p @ R; x, y, r = v[0] / -v[2] / k + W / 2, H / 2 - v[1] / -v[2] / k, (.16 + .42 * q) / -v[2] / k
            s = 1; X, Y = np.meshgrid(np.arange(W), np.arange(H)); n1 = .75 + .5 * sky.noise(1, X / W * .28 + n * .3, Y / W * .28 - q * .03 + i * .4) * .5
            o += .34 * np.sin(np.pi * min(1, q / 1.5) ** .45) * np.exp(-((X - x) ** 2 + (Y - y) ** 2) / (2 * r * r * .36)) * np.clip(n1, 0, 1.4)
    return o
if __name__ == '__main__':
    for f in FR:
        p = f'{OUT}/{f:04d}.jpg'
        if os.path.exists(p) and not os.environ.get('FORCE'): continue
        t = f / FPS; s = shot(t); R, fov = cam(t); sky.setaz(AZ[s]); g = .62 + .38 * ss(2.6, 4.2, t) if s == 'A' else 1.05 if s == 'B' else 1 + .22 * ss(CUT[1], 12, t); B = sky.background(R, fov, W, H, t + 4, AZ[s], g)
        if s == 'B': B = np.stack([gaussian_filter(B[..., i], 5 * W / 1080) for i in range(3)], -1)   # 近景: 背景虚化
        B = sky.tone(B * 1.15); C, a = cat(f); o = B * (1 - a) + C; br = breath(t, acts(t), R, np.tan(fov / 2) / (H / 2))[..., None]; o = o * (1 - br) + np.array([.72, .95, .92]) * br
        y, x = np.mgrid[0:H, 0:W]; o *= (1 - .20 * (((x / W - .5) * 1.5) ** 2 + ((y / H - .5) * 1.35) ** 2))[..., None]; o += np.random.default_rng(f).normal(0, .006, (H, W, 1))
        if t > DUR - .5: o *= 1 - .9 * ss(DUR - .5, DUR, t)
        caption(Image.fromarray((np.clip(o, 0, 1) * 255).astype('u1')), t).save(p, quality=95)
