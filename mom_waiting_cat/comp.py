"""猫 + 真实照片背景 + 聊天气泡 + 字幕 -> 成片帧。python comp.py <猫帧目录> <输出目录> <a:b:步 或 a,b,c> ; python comp.py <猫帧目录> cover"""
import sys, os, glob, bisect, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from film import *
import bg
cv2.setNumThreads(1); HERE = os.path.dirname(os.path.abspath(__file__)); W, H = 1080, 1920; FD = HERE + '/tex/'
def font(k, s): return C_(_font, k, int(s))
def _font(k, s): return ImageFont.truetype(FD + {'serif': 'serif.ttf', 'sans': 'sans.ttf', 'fun': 'title.ttf'}[k], s)
_c = {}
def C_(f, *a):
    k = (f.__name__, *a)
    if k not in _c: _c[k] = f(*a)
    return _c[k]
# ---------- 猫帧: 关键帧之间用光流补
def keys(src):
    have = sorted(int(os.path.basename(p)[:4]) for p in glob.glob(src + '/[0-9][0-9][0-9][0-9].png')); return have
def load(src, k):
    a = cv2.imread(f'{src}/{k:04d}.png', cv2.IMREAD_UNCHANGED)[..., [2, 1, 0, 3]].astype('f4') / 255; a[..., :3] *= a[..., 3:]; return a   # 预乘
def warp(a, f, s): h, w = f.shape[:2]; x, y = np.meshgrid(np.arange(w, dtype='f4'), np.arange(h, dtype='f4')); return cv2.remap(a, x + f[..., 0] * s, y + f[..., 1] * s, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
_L = {}
def catframe(src, i):
    n, _ = shotof((i + .01) / FPS); a = round(CUT[n] * FPS); b = round((CUT[n] + DUR[n]) * FPS) - 1; K = [k for k in HAVE if a <= k <= b]; j = bisect.bisect_right(K, i); k0 = K[max(0, j - 1)]; k1 = K[min(j, len(K) - 1)]
    for k in list(_L):
        if k not in (k0, k1): del _L[k]
    for k in (k0, k1):
        if k not in _L: _L[k] = load(src, k)
    A, B = _L[k0], _L[k1]
    if k0 == k1 or i <= k0: return A
    u = (i - k0) / (k1 - k0); g = lambda z: ((z[..., :3] + (1 - z[..., 3:]) * .35).mean(-1) ** .6 * 255).clip(0, 255).astype('u1'); D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(1); ga, gb = g(A), g(B); f = D.calc(ga, gb, None); r = D.calc(gb, ga, None)
    a, b = warp(A, f, -u), warp(B, r, -(1 - u)); return a * (1 - u) + b * u
# ---------- 眼泪: 水面高度场 -> 法线 -> 折射 + 暗边 + 高光
_T = None
def tears(I, n, i, k):
    global _T; N = [state(min((i + d) / FPS, CUT[n] + DUR[n] - 1e-3))['tears'] or (0, 0) for d in range(1, 9)]; fade = [next((d / 8 for d, q in enumerate(N) if q[e] < k[e] - 1e-6), 1.) if k else 0 for e in (0, 1)]   # 滴落前淡掉, 不突然消失
    if not k or max(k) <= .01: return I
    if _T is None: q = np.load(FD + 'tears.npz'); _T = (q['k'], q['v'])
    Ks, V = _T; a = round(CUT[n] * FPS); b = round((CUT[n] + DUR[n]) * FPS) - 1; m = (Ks >= a) & (Ks <= b); Ks, V = Ks[m], V[m]; j = min(max(0, np.searchsorted(Ks, i, 'right') - 1), len(Ks) - 1); j1 = min(j + 1, len(Ks) - 1); w = (i - Ks[j]) / max(1, Ks[j1] - Ks[j]); return wet(I, V[j] * (1 - w) + V[j1] * w, k, fade)
def wet(I, P, k, fade=(1, 1)):
    for e in (0, 1):
        v = min(k[e], 1)
        if v <= .01: continue
        p, sc = P[e][:, :2], P[e][:, 2].mean(); u = v * 29; q = np.linspace(0, u, 90); C = np.stack([np.interp(q, np.arange(30), p[:, c]) for c in (0, 1)], -1); x0, y0 = np.floor(C.min(0) - sc * .09).astype(int); x1, y1 = np.ceil(C.max(0) + sc * .10).astype(int); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(W, x1), min(H, y1)
        Y, X = np.mgrid[y0:y1, x0:x1].astype('f4'); h = np.zeros_like(X); rs = sc * .0125
        for c, (cx, cy) in enumerate(C):   # 泪痕: 粗细不匀, 上淡下浓
            r = rs * (.62 + .38 * c / 89 + .16 * np.sin(c * .31 + e * 2) + .10 * np.sin(c * .83)); h = np.maximum(h, np.sqrt(np.maximum(0, 1 - ((X - cx) ** 2 + (Y - cy) ** 2) / r ** 2)) * r * .75)
        r = sc * .029 * min(1, v * 7); cx, cy = C[-1]; dy = (Y - cy) / r; wd = np.where(dy < 0, np.clip(1 + dy / 2.1, 0, 1) ** .8, 1); dd = ((X - cx) / (r * .80 * np.maximum(wd, .05))) ** 2 + np.where(dy < 0, (dy / 2.1) ** 2, dy ** 2); h = np.maximum(h, np.sqrt(np.maximum(0, 1 - dd)) * r * .9)
        h = cv2.GaussianBlur(h.astype('f4'), (0, 0), 1.3); gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=1 / 8), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=1 / 8); nz = 1 / np.sqrt(1 + gx * gx + gy * gy); nx, ny = -gx * nz, -gy * nz; al = np.clip(h / (rs * .35), 0, 1)
        R = cv2.remap(I, (X - nx * h * 1.3).astype('f4'), (Y - ny * h * 1.3).astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); s = lambda lx, ly, pw: np.clip((nx * lx + ny * ly + nz * np.sqrt(1 - lx * lx - ly * ly)), 0, 1) ** pw
        L = R * (.82 + .18 * nz ** 1.2)[..., None] * np.array([.94, .98, 1.03]) + (.95 * s(-.45, -.50, 46) + .42 * np.clip(ny * .9 + .1 * nx, 0, 1) ** 2.2 + .35 * s(.55, .25, 30))[..., None] * np.array([.92, .97, 1.]); al = (al * (1 - .35 * (1 - np.clip((Y - C[0, 1]) / (sc * .08), 0, 1))) * fade[e])[..., None]; I[y0:y1, x0:x1] = I[y0:y1, x0:x1] * (1 - al) + np.clip(L, 0, 1) * al
    return I
GR = dict(hook=(.80, 1.0), night=(.80, 1.), type=(.80, 1.), call=(.80, 1.), panic=(.82, 1.), alone=(.80, .85), sick=(.86, .75), rain=(.80, .85), car=(.92, .85), city=(.80, 1.), read=(.80, 1.))
BK = dict(hook='night', type='night', panic='night', read='city', call='hope')
def plate_(k): return bg.plate(k)
def scene(src, i):
    t = i / FPS; n, u = shotof(t + 1e-4); R = state(t + 1e-4); cam = R['cam']; P = C_(plate_, BK.get(n, n)); h, w = P.shape[:2]; f0 = state(CUT[n] + 1e-3)['cam'][2]; z = (np.tan(np.radians(f0) / 2) / np.tan(np.radians(cam[2]) / 2)) ** .6 / 1.10   # 背景跟着推近, 但比猫慢一点
    dx = -cam[0][0] * 26 + 5 * np.sin(t * .8); dy = 4 * np.sin(t * .6 + 1); M = np.array([[z, 0, W / 2 - w / 2 * z + dx], [0, z, H / 2 - h / 2 * z + dy]], 'f4'); B = cv2.warpAffine(P, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    if n == 'panic': r = ease(2.3, 2.8, u); B = B * (np.array([1.9, .55, .6], 'f4') * (1 - r) + r)
    if n == 'car': e = ease(.35, 2., u) ** 1.7; B = B * (1 + 5 * e)
    B = np.clip(B, 0, 1) ** (1 / 2.2); c = catframe(src, i); c = cv2.resize(c, (W, H), interpolation=cv2.INTER_CUBIC); a = np.clip(c[..., 3:], 0, 1); rgb = np.clip(c[..., :3], 0, 1) / np.maximum(a, 1e-3); rgb = np.clip(rgb, 0, 1); g, s = GR.get(n, (.84, 1.04)); rgb = rgb ** g; m = rgb.mean(-1, keepdims=True); rgb = np.clip(m + (rgb - m) * s * 1.06, 0, 1)
    sharp = rgb - cv2.GaussianBlur(rgb, (0, 0), 1.6); rgb = np.clip(rgb + .55 * sharp, 0, 1); wr = cv2.GaussianBlur(1 - a[..., 0], (0, 0), 9)[..., None] * a * .18; rgb = rgb * (1 - wr) + np.maximum(rgb, B) * wr; I = tears((rgb * a + B * (1 - a)).astype('f4'), n, i, R['tears'])
    if n in ('sick', 'rain', 'alone', 'car'): I = dream(I, n, u, i)
    elif n == 'memory': Y, X = C_(grid); v = np.clip(1.25 - 1.0 * ((X - .5) ** 2 * 1.6 + (Y - .5) ** 2), 0, 1); I = I * (.72 + .28 * v) + np.array([.10, .06, .0]) * (1 - v); I = I + .28 * cv2.GaussianBlur(np.maximum(I - .55, 0), (0, 0), 24) * np.array([1, .85, .6]); motes(I, t)
    else: Y, X = C_(grid); I = I * (1 - .32 * np.clip(((X - .5) ** 2 + (Y - .5) ** 2) * 1.9 - .15, 0, 1))
    return np.clip(I, 0, 1).astype('f4')
def grid(): Y, X = np.mgrid[0:H, 0:W].astype('f4'); return (Y / H)[..., None], (X / W)[..., None]
def motes(I, t):
    r = np.random.default_rng(2); L = np.zeros((H // 2, W // 2), 'f4')
    for _ in range(40): x, y, s, p, q = r.random(5); cv2.circle(L, (int((x + .03 * np.sin(t * .5 + p * 6)) * W / 2), int(((y - t * .02 * (1 + q)) % 1) * H / 2)), int(1 + 3 * s), float(.25 + .35 * np.sin(t * 1.5 + p * 9) ** 2), -1, cv2.LINE_AA)
    I += cv2.resize(cv2.GaussianBlur(L, (0, 0), 1.5), (W, H))[..., None] * np.array([1, .85, .55])
def dream(I, n, u, i):   # 脑补的画面: 发冷、边缘虚化、晃
    Y, X = C_(grid); m = I.mean(-1, keepdims=True); I = m + (I - m) * .72
    if n == 'rain':
        r = np.random.default_rng(7); L = np.zeros((H, W), 'f4')
        for _ in range(420): x, y, s, q = r.random(4); v = 1.6 + 1.6 * s; yy = ((y + u * v) % 1.1) * H; ln = 40 + 90 * s; cv2.line(L, (int(x * W * 1.1 - yy * .06), int(yy)), (int(x * W * 1.1 - (yy + ln) * .06), int(yy + ln)), float(.14 + .30 * s), 1 + int(s * 2), cv2.LINE_AA)
        for _ in range(60):   # 地上溅起的水花
            x, y, q = r.random(3); a = (u * 2.6 + q) % 1; cv2.ellipse(L, (int(x * W), int((.74 + .25 * y) * H)), (int(5 + 46 * a), int(2 + 13 * a)), 0, 0, 360, float(.35 * (1 - a)), 2, cv2.LINE_AA)
        I = I + cv2.GaussianBlur(L, (0, 0), 1.0)[..., None] * np.array([.75, .88, 1.])
    if n == 'car':
        e = ease(.35, 1.95, u) ** 1.5; g = np.zeros_like(I)
        for s in (-1, 1): x = .5 + s * (.16 + .55 * e); g += np.exp(-(((X - x)) ** 2 + ((Y - .93 + .05 * e) * 1.78) ** 2) / (.02 + .55 * e) ** 2) * (1.5 * e)
        I = I + g * np.array([1, .97, .88]); I = I + (1 - I) * ease(1.45, 1.8, u) * .96
    d = np.clip(((X - .5) * 1.75) ** 2 + ((Y - .5) * 1.55) ** 2, 0, 2); k = np.clip((d - .28) / .5, 0, 1); I = np.clip(I, 0, 1).astype('f4'); b = cv2.resize(cv2.GaussianBlur(cv2.resize(I, (W // 4, H // 4)), (0, 0), 8), (W, H)); I = I * (1 - k) + b * k; return I * (1 - .62 * np.clip((d - .38) / .55, 0, 1) * (1 if n != 'car' else 1 - ease(.8, 1.7, u)))
# ---------- 字、气泡
def pop(t, a, b=99.):
    if not a <= t < b: return 0.
    u = min((t - a) / .28, 1); return max(.01, 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2) * (1 - ease(b - .14, b, t))
def paste(im, L, cx, cy, s=1., al=1.):
    if s <= .02 or al <= .01: return
    if abs(s - 1) > .002: L = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.BICUBIC)
    if al < .995: L = L.copy(); L.putalpha(L.getchannel('A').point(lambda v: int(v * al)))
    x, y = int(cx - L.width / 2), int(cy - L.height / 2); T = Image.new('RGBA', im.size, (0, 0, 0, 0)); T.paste(L, (x, y)); im.alpha_composite(T)
def text(s, size, fill=(255, 255, 255), stroke=(34, 22, 48), sw=None, k='serif', shadow=True):
    """*重点* 变黄"""
    sw = max(3, size // 11) if sw is None else sw; F = font(k, size); runs = [(q, j % 2) for j, q in enumerate(s.split('*')) if q]; w = sum(F.getlength(q) for q, _ in runs); L = Image.new('RGBA', (int(w) + 2 * sw + 60, int(size * 1.5) + 2 * sw + 40), (0, 0, 0, 0))
    def dr(D, f, o=0):
        x = sw + 30
        for q, hl in runs: D.text((x, sw + 20 + size * 1.1 + o), q, font=F, fill=f or ((255, 221, 87) if hl else fill), stroke_width=sw, stroke_fill=f or stroke, anchor='ls'); x += F.getlength(q)
    if shadow: dr(ImageDraw.Draw(L), (0, 0, 0, 150), 5); L = L.filter(ImageFilter.GaussianBlur(7))
    dr(ImageDraw.Draw(L), None); return L
def bubble(s, mine, size=52, who=True):
    """聊天气泡: mine = 妈妈发的 (右, 绿), 否则是儿子 (左, 白)"""
    F = font('sans', size); w, h = int(F.getlength(s)) + 64, int(size * 1.85); q = 2; av = h if who else 0; T = 14; PW = w + (av + 30 if who else 0) + 40; L = Image.new('RGBA', (PW * q, (h + 40) * q), (0, 0, 0, 0)); sh = Image.new('L', L.size, 0); x0 = 20 if mine else (20 + (av + 22 if who else 0)); col = (149, 236, 105, 255) if mine else (255, 255, 255, 255)
    def shp(D, f, o=0): D.rounded_rectangle([x0 * q, (14 + o) * q, (x0 + w) * q, (14 + h + o) * q], 18 * q, fill=f); xx = x0 + w - 4 if mine else x0 + 4; D.polygon([(xx * q, (14 + h * .5 - T + o) * q), ((xx + (T + 4) * (1 if mine else -1)) * q, (14 + h * .5 + o) * q), (xx * q, (14 + h * .5 + T + o) * q)], fill=f)
    shp(ImageDraw.Draw(sh), 110, 6); L.putalpha(sh.filter(ImageFilter.GaussianBlur(9))); U = Image.new('RGBA', L.size, (0, 0, 0, 0)); shp(ImageDraw.Draw(U), col); L.alpha_composite(U); L = L.resize((PW, h + 40), Image.LANCZOS)
    ImageDraw.Draw(L).text((x0 + 32, 14 + h / 2 + size * .36), s, font=F, fill=(22, 26, 22), anchor='ls')
    if who: a = C_(avatar, 'mom' if mine else 'son', h); L.alpha_composite(a, (PW - av - 6 if mine else 6, 14))
    return L
def avatar(k, s):
    im = Image.open(f'{FD}av_{k}.jpg').convert('RGBA').resize((s, s), Image.LANCZOS); m = Image.new('L', (s * 2, s * 2), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, s * 2 - 1, s * 2 - 1], 32, fill=255); im.putalpha(m.resize((s, s), Image.LANCZOS)); return im
def chip(s, size=38, bgc=(30, 22, 44, 165), fg=(255, 255, 255)):
    F = font('sans', size); w = int(F.getlength(s)) + 52; h = int(size * 1.7); L = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); ImageDraw.Draw(L).rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], h, fill=bgc); L = L.resize((w, h), Image.LANCZOS); ImageDraw.Draw(L).text((w / 2, h / 2 + size * .36), s, font=F, fill=fg, anchor='ms'); return L
def msg(im, s, mine, y, a, t, b=99., size=52):   # 一条消息弹出来
    k = pop(t, a, b)
    if k: L = C_(bubble, s, mine, size); paste(im, L, W - 40 - L.width / 2 if mine else 40 + L.width / 2, y, k)
def cap(im, t, a, b, lines, en='', size=76, y=1600):
    for j, s in enumerate(lines):
        k = pop(t, a + .10 * j, b)
        if k: paste(im, C_(text, s, size), W / 2, y + (j - (len(lines) - 1) / 2) * size * 1.32 + 2 * np.sin(t * 2 + j), .8 + .2 * k, min(1, k))
    k = pop(t, a + .2, b)
    if en and k: paste(im, C_(text, en, 34, (255, 255, 255), (34, 22, 48), 3, 'sans'), W / 2, y + (len(lines) / 2) * size * 1.32 + 34, 1, min(1, k))
def clock(im, t, s, sub, red=False):
    k = pop(t, .0) if t else 0; paste(im, C_(text, s, 128, (255, 255, 255), (34, 22, 48), 8, 'sans'), W / 2, 175, .9 + .1 * k); paste(im, C_(chip, sub, 36, (214, 52, 60, 230) if red else (30, 22, 44, 165)), W / 2, 290, k)
def inputbar(im, s, cur, y=1420, send=False):
    w, h = 980, 128; L = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); D = ImageDraw.Draw(L); D.rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], 52, fill=(244, 244, 246, 250)); D.rounded_rectangle([44, 40, (w - 190) * 2, h * 2 - 40], 24, fill=(255, 255, 255, 255)); D.rounded_rectangle([(w - 170) * 2, 46, (w - 24) * 2, h * 2 - 46], 24, fill=(7, 193, 96, 255) if s else (206, 208, 212, 255)); L = L.resize((w, h), Image.LANCZOS); D = ImageDraw.Draw(L); F = font('sans', 46); D.text((44, h / 2 + 17), s, font=F, fill=(25, 25, 30), anchor='ls'); D.text((w - 97, h / 2 + 15), '发送', font=font('sans', 40), fill=(255, 255, 255), anchor='ms')
    if cur: x = 50 + F.getlength(s); D.rectangle([x, h / 2 - 27, x + 4, h / 2 + 27], fill=(7, 193, 96))
    sh = Image.new('RGBA', (w + 60, h + 60), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([30, 38, w + 30, h + 38], 30, fill=(0, 0, 0, 110)); sh = sh.filter(ImageFilter.GaussianBlur(12)); sh.alpha_composite(L, (30, 30)); paste(im, sh, W / 2, y, .97 if send else 1.)
TYPED = [('你吓死妈妈了！', 1.5, 2.5, 3.1, 3.6), ('妈担心得一整天没吃下饭', 3.9, 5.1, 5.6, 6.1), ('妈想你了', 6.3, 6.9, 7.5, 7.8), ('没事，妈就随便问问', 7.95, 8.5, 99, 99)]
SEND = 8.75
def typed(u):
    for s, a, b, c, d in TYPED:
        if a <= u < d: n = len(s) * np.clip((u - a) / (b - a), 0, 1) if u < c else len(s) * np.clip((d - u) / (d - c), 0, 1); return s[:int(np.ceil(n))]
    return ''
WORRY = ['发烧了？', '被骗了？', '没钱吃饭了？', '晕倒了？', '跟人吵架了？', '手机丢了？', '迷路了？', '是不是生我气了？', '我说错话了？', '被欺负了？', '没盖被子？', '出事了？？', '怎么还不回？', '再打一个？']
OLD = [('12月3日', '降温了，秋裤穿上没？'), ('12月9日', '饺子寄到了吗？'), ('12月15日', '妈学会视频了，你有空不？'), ('12月22日', '冬至了，别忘了吃饺子'), ('1月1日', '新年快乐，儿子！')]
def chat_scroll():
    """往上翻聊天记录: 全是妈妈一个人在说"""
    L = Image.new('RGBA', (W, len(OLD) * 250), (0, 0, 0, 0))
    for j, (d, s) in enumerate(OLD): y = j * 250; c = C_(chip, d, 32); L.alpha_composite(c, ((W - c.width) // 2, y + 10)); b = C_(bubble, s, True, 50); L.alpha_composite(b, (W - 40 - b.width, y + 84))
    return L
def heart(D, x, y, r, col): a = np.linspace(0, 2 * np.pi, 80); D.polygon([(x + r * 16 * np.sin(q) ** 3 / 17, y - r * (13 * np.cos(q) - 5 * np.cos(2 * q) - 2 * np.cos(3 * q) - np.cos(4 * q)) / 17) for q in a], fill=col)
def frame(i, src):
    t = i / FPS; n, u = shotof(t + 1e-4)
    if n == 'end': return ending(u, src)
    im = Image.fromarray((scene(src, i) * 255).astype('u1')).convert('RGBA'); fl = lambda s: 5 * np.sin(t * 2.1 + s)
    if n == 'hook':
        paste(im, C_(text, '儿子一天没回消息', 104), W / 2, 205 + fl(0)); paste(im, C_(text, '妈妈在脑子里', 92), W / 2, 1370, .85 + .15 * pop(u, .0001) if u else 1.); k = 1. if u < .01 else .9 + .1 * pop(u, .01); paste(im, C_(text, '*失去了他一百次*', 126), W / 2, 1530 + fl(1), k); paste(im, C_(text, 'In her mind, she lost him a hundred times', 36, (255, 255, 255), (34, 22, 48), 3, 'sans'), W / 2, 1655)
    elif n == 'morning': clock(im, u + .01, '07:32', '妈妈的第 1 条消息'); msg(im, '儿子，起床了没？', True, 450, .75, u); msg(im, '早饭一定要吃啊', True, 590, 2.05, u); cap(im, u, .3, 9, ['早上醒来第一件事', '*给儿子发消息*'], 'First thing in the morning: text my son', 72, 1610)
    elif n == 'noon': clock(im, u + .01, '12:40', '没有回复'); msg(im, '早饭一定要吃啊', True, 450, -1, u); msg(im, '中午吃的啥？拍给妈看看', True, 590, .25, u); cap(im, u, .4, 1.7, ['等了一上午'], 'She waited all morning', 76, 1630); cap(im, u, 1.75, 9, ['假装不看手机', '*只忍了一秒*'], "She tried not to look. It lasted one second", 72, 1610)
    elif n == 'dusk': clock(im, u + .01, '17:55', '没有回复'); msg(im, '是不是在忙？', True, 450, .25, u); msg(im, '忙就不用回妈', True, 590, 1.25, u); cap(im, u, .3, 1.85, ['嘴上说“不用回”'], 'She says "no need to reply"', 76, 1630); cap(im, u, 1.95, 9, ['给他留的那碗饺子', '*热了又凉，凉了又热*'], 'His dumplings went cold, again and again', 72, 1610)
    elif n == 'night':
        c = int(np.searchsorted([.45, 1.25, 2.0, 2.3, 2.6, 2.9], u, 'right')); clock(im, u + .01, '21:10', f'已拨打 {3 + c} 次，无人接听', True); msg(im, '儿子？', True, 450, .15, u); msg(im, '怎么不接电话？', True, 590, 1.15, u)
        cap(im, u, .3, 2.1, ['17条消息，9个电话', '*没有一个回应*'], '17 texts, 9 calls. Not one answer', 76, 1610); cap(im, u, 2.2, 9, ['天黑了', '*妈妈开始乱想了*'], 'Night fell. Her mind began to wander', 76, 1610)
    elif n in ('sick', 'rain', 'alone', 'car'):
        j = ('sick', 'rain', 'alone', 'car').index(n); L = (['他是不是*发烧*了', '连口热水都没人倒？'], ['是不是没带伞', '*一个人*淋在雨里？'], ['是不是受了委屈', '躲起来*偷偷哭*？'], ['是不是……', '*路上出事了？！*'])[j]; en = ('Is he sick, with no one to bring him water?', 'Is he out in the rain, all alone?', 'Was he hurt? Is he crying somewhere?', 'Did something happen on the road?!')[j]
        if n != 'car' or u < 1.75: paste(im, C_(chip, f'妈妈的脑子里', 40, (30, 22, 44, 190)), W / 2, 190, 1); cap(im, u, .05, 9, L, en, 84, 1560)
        if n == 'car' and u > 1.84: im = Image.new('RGBA', im.size, (6, 5, 10, 255))
    elif n == 'panic':
        SL = [(260, 250), (820, 170), (230, 520), (850, 430), (300, 130), (800, 300), (240, 385), (860, 555), (170, 655), (930, 680), (150, 790), (940, 810), (140, 925), (945, 940)]
        for j, s in enumerate(WORRY):   # 念头一个个冒出来, 越来越多
            k = pop(u, .05 + j * .14, 2.5 + .008 * j); x, y = SL[j]; L = C_(text, s, 50 + 6 * (j % 3) if j < 8 else 44, (255, 255, 255) if j % 3 else (255, 120, 110), (60, 10, 24)); hw = L.width / 2 - 20; paste(im, L, np.clip(x, hw, W - hw) + 8 * np.sin(u * 31 + j), y + 8 * np.cos(u * 27 + j), k, .96)
        cap(im, u, .25, 2.5, ['*呸呸呸！*', '*不许瞎想！*'], 'Stop it! Stop thinking that!', 118, 1570); cap(im, u, 2.75, 9, ['他没事的……', '他一定没事的……'], "He's fine... He has to be fine...", 76, 1600)
    elif n == 'city':
        clock(im, u + .01, '23:47', '城市的另一头')
        if u < 1.9: cap(im, u, .15, 1.85, ['而他', '*只是加了一天班*'], 'He was just working late', 80, 1600)
        else:
            k = pop(u, 2.3, 4.0)
            if k: paste(im, C_(notif), W / 2, 530, k)
            cap(im, u, 2.3, 4.0, ['忘了看手机'], 'He forgot to check his phone', 80, 1630); msg(im, '妈，没事，忙忘了', False, 470, 4.25, u); cap(im, u, 4.3, 9, ['回这一句', '他只用了*三秒*'], 'His reply took three seconds', 80, 1600)
    elif n == 'type':
        msg(im, '妈，没事，忙忘了', False, 250, .2, u)
        if u > 1.15: s = typed(u) if u < SEND else ''; inputbar(im, s, int(u * 2.4) % 2 == 0 or (1.5 < u < 7.9), 1385, SEND - .12 < u < SEND + .06)
        msg(im, '没事，妈就随便问问', True, 400, SEND, u); cap(im, u, .35, 1.4, ['看到消息那一刻'], 'The moment his message came', 76, 1610); cap(im, u, 1.6, 3.8, ['妈妈打了*好多字*'], 'She typed so many words', 80, 1610); cap(im, u, 3.95, 8.5, ['又一个字一个字', '*全删掉了*'], 'Then deleted them, one by one', 80, 1610); cap(im, u, 8.95, 99, ['最后只发出去', '*这一句*'], 'And sent only this', 80, 1610)
    elif n == 'read':
        if u < 1.15: d = '.' * (1 + int(u * 5) % 3); paste(im, C_(chip, '对方正在输入' + d.ljust(3), 46), W / 2, 190); msg(im, '妈，没事，忙忘了', False, 330, -1, u); cap(im, u, .05, 1.1, ['“正在输入”', '闪了*整整十分钟*'], '"Typing..." blinked for ten minutes', 78, 1610)
        elif u < 2.2: msg(im, '妈，没事，忙忘了', False, 330, -1, u); msg(im, '没事，妈就随便问问', True, 480, 1.2, u)
        else:
            L = C_(chat_scroll); off = (1 - ease(2.2, 5.3, u)) * (L.height - 500); c = L.crop((0, int(off), W, int(off) + 540)); g = np.ones(540); g[:70] = np.linspace(0, 1, 70); g[-70:] = np.linspace(1, 0, 70); al = np.asarray(c.getchannel('A')).astype('f4') * g[:, None] * ease(2.2, 2.45, u); c.putalpha(Image.fromarray(al.astype('u1'))); im.alpha_composite(c, (0, 70))
        cap(im, u, 2.3, 9, ['他往上翻', '全是*妈妈一个人*在说话'], 'He scrolled up. It was only ever her', 76, 1610)
    elif n == 'memory':
        ks = [.25, 1.25, 2.25, 2.75, 3.25, 3.7, 4.1]; ms = [.72, 1.72, 2.55, 3.05, 3.5, 3.95, 4.35]; KP = [(810, 830), (900, 690), (770, 590), (930, 540), (800, 430), (930, 380), (760, 300)]; MP = [(250, 560), (190, 430), (330, 330), (170, 300), (420, 230), (230, 200), (520, 150)]
        if u < 5.:
            for j, a in enumerate(ks): paste(im, C_(text, '妈妈！', 58 + 4 * j, (255, 244, 214), (150, 74, 30), 7, 'fun'), KP[j][0], KP[j][1] - 16 * (u - a), pop(u, a, 4.95))
            for j, a in enumerate(ms): paste(im, C_(text, '哎～', 64 + 5 * j, (255, 150, 150), (255, 255, 255), 7, 'fun'), MP[j][0], MP[j][1] - 16 * (u - a), pop(u, a, 4.95))
        cap(im, u, .15, 2.2, ['小时候', '你一天喊她*几百声*'], 'You called her a hundred times a day', 82, 1600); cap(im, u, 2.3, 4.85, ['她放下手里的活', '*一声一声都应你*'], 'And she answered every single one', 82, 1600); cap(im, u, 5.0, 9, ['现在她喊你一声', '*要等一整天*'], 'Now she calls once, and waits all day', 82, 1600)
        k = 1 - ease(0, .45, u)
        if k > 0: im = Image.blend(im, Image.new('RGBA', im.size, (255, 240, 214, 255)), float(k) * .9)
    elif n == 'call':
        o = kf(u, (1.35, 1.), (1.6, 0.)); paste(im, C_(text, '00:06', 128, (255, 255, 255), (34, 22, 48), 8, 'sans'), W / 2, 175, 1, o); paste(im, C_(chip, '儿子 发来新消息', 36), W / 2, 290, 1, o)   # 时间让位, 气泡上移, 不挡脸
        msg(im, '妈，我想你了', False, kf(u, (1.5, 430), (1.85, 175)), .45, u); msg(im, '周末我回家，陪你吃饺子', False, 320, 1.9, u); paste(im, C_(text, '哎！', 150, (255, 150, 150), (255, 255, 255), 12, 'fun'), 930, 455 + 5 * np.sin(u * 4), pop(u, 3.1, 5.9)); cap(im, u, .6, 2.9, ['这一次，他先开了口'], 'This time, he spoke first', 78, 1620); cap(im, u, 3.9, 9, ['她从来没怪过你', '她只是在等你*应她一声*'], 'She never blamed you. She was just waiting', 78, 1600)
    # 切镜头: 冲一下再回来; 想象段白闪
    if n in ('morning', 'noon', 'dusk', 'night', 'sick', 'rain', 'alone', 'car', 'panic', 'city') and u < .24:
        z = 1 + .05 * (1 - u / .24) ** 2; w, h = W / z, H / z; im = im.crop((int((W - w) / 2), int((H - h) / 2), int((W + w) / 2), int((H + h) / 2))).resize((W, H), Image.BICUBIC)
        if n in ('sick', 'rain', 'alone', 'car'): im = Image.blend(im, Image.new('RGBA', im.size, (225, 236, 255, 255)), float(.6 * max(0, 1 - u / .14)))
    if n == 'panic' and u < 2.3: im = im.transform(im.size, Image.AFFINE, (.98, 0, 10.8 + 7 * np.sin(u * 47), 0, .98, 19 + 7 * np.cos(u * 41)), Image.BILINEAR)
    return im
def notif():
    w, h = 900, 300; L = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); D = ImageDraw.Draw(L)
    for j in range(2): D.rounded_rectangle([0, j * 310, w * 2 - 1, j * 310 + 280], 56, fill=(250, 250, 252, 240))
    L = L.resize((w, h), Image.LANCZOS); D = ImageDraw.Draw(L)
    for j, (a, b, c) in enumerate((('妈妈', '17 条新消息', '17'), ('妈妈', '未接来电', '9'))):
        y = j * 155; L.alpha_composite(C_(avatar, 'mom', 100), (26, y + 20)); D.text((150, y + 62), a, font=font('sans', 44), fill=(20, 20, 26), anchor='ls'); D.text((150, y + 112), b, font=font('sans', 38), fill=(110, 110, 120), anchor='ls'); D.ellipse([w - 110, y + 34, w - 38, y + 106], fill=(232, 52, 60)); D.text((w - 74, y + 84), c, font=font('sans', 38), fill=(255, 255, 255), anchor='ms')
    return L
def endbg(src): a = scene(src, round(CUT['end'] * FPS) - 1); b = cv2.GaussianBlur(a, (0, 0), 20); return Image.fromarray((np.clip(b * .62 + np.array([.10, .035, .03]), 0, 1) * 255).astype('u1')).convert('RGBA')
def ending(u, src):
    im = C_(endbg, src).copy(); z = 1.02 + .012 * u; w, h = W / z, H / z; im = im.crop((int((W - w) / 2), int((H - h) / 2), int((W + w) / 2), int((H + h) / 2))).resize((W, H), Image.BICUBIC)
    for j, (s, y, sz, a) in enumerate((('看到这里', 560, 92, .15), ('先去给妈妈', 720, 120, .55), ('*回条消息吧*', 890, 132, .85))): paste(im, C_(text, s, sz), W / 2, y + 3 * np.sin(u * 2 + j), .8 + .2 * pop(u, a), min(1, pop(u, a)))
    paste(im, C_(text, 'Text your mom back. Now.', 42, (255, 255, 255), (34, 22, 48), 3, 'sans'), W / 2, 1010, 1, min(1, pop(u, 1.1))); s = '妈，我想你了'
    if u > 1.5: inputbar(im, s[:int(np.clip((u - 1.9) / 1.3, 0, 1) * len(s))], int(u * 2.4) % 2 == 0, 1200)
    D = ImageDraw.Draw(im, 'RGBA')
    for j in range(8):
        v = u - 3.0 - j * .14
        if v > 0: heart(D, 130 + (j * 397 % 820) + 22 * np.sin(v * 3 + j), 1780 - 420 * v - 50 * (j % 3), 28 + 9 * (j % 3), (255, 104, 128, int(230 * np.clip(1.6 - v, 0, 1))))
    f = ease(DUR['end'] - .55, DUR['end'] - .05, u); return Image.blend(im, Image.new('RGBA', im.size, (255, 250, 246, 255)), float(f)) if f > 0 else im
if __name__ == '__main__':
    src, out = sys.argv[1:3]; HAVE = keys(src)
    if out == 'cover': import cover; cover.run(src)
    else:
        os.makedirs(out, exist_ok=True); a = sys.argv[3]; fr = range(*map(int, a.split(':'))) if ':' in a else map(int, a.split(','))
        for i in fr: frame(i, src).convert('RGB').save(f'{out}/{i:04d}.jpg', quality=95, subsampling=0)
