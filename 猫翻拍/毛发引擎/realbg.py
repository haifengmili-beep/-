"""第 08 条的实景背景 (2026-12 用户: 背景最好全部都是真实的)。python realbg.py <照片目录> <输出目录>
照片是 Ubuntu / Ubuntu Budgie 壁纸包里的真实摄影, 作者和授权见 ../08_带妈妈去海边/照片来源.md。
竖着裁一条, 海平线放到猫的镜头对应的高度: 天和地各自竖向缩放 (地面竖向拉伸 = 机位升高), 远处略虚。*_sea.png = 会动的海面 (白 = 动)。"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1296, 2304
Q = dict(  # 名字: (照片, 裁切中心 x (负 = 左右翻转), 照片里海平线 y, 成片海平线 y, 亮度, 饱和, 海面多边形)
 seawalk=('P1310728_by_Ferran_Reyes', -.376, .722, .60, 1., 1.12, None),
 seadrink=('beachrock_by_jacob_vlijm', .40, .410, .47, 1.42, 1.10, [[(0,.474),(1,.47),(1,.60),(.78,.635),(.78,.70),(.3,.71),(0,.70)],[(.47,.46),(.68,.46),(.68,.498),(.47,.498)],[(.30,.595),(.38,.595),(.38,.63),(.30,.63)],[(0,.52),(.08,.52),(.08,.605),(0,.605)]]),
 seaphoto=('beach_by_siddharth_arya', .22, .632, .48, 1.10, .84, [[(0,.486),(1,.486),(1,.755),(0,.755)]]),
 seacrowd=('P1310728_by_Ferran_Reyes', .42, .722, .58, 1., 1.12, None),
 seadusk=('sundown_beach_by_quino_al', .20, .477, .50, 1.5, 1.15, [[(0,.502),(1,.502),(1,.81),(.3,.78),(0,.78)],[(.42,.785),(.5,.72),(.62,.70),(.63,.63),(1,.585),(1,.80),(.6,.79)]]))
def make(n, src, out):
    f, cx, h0, h1, br, sat, poly = Q[n]; im = Image.open(f'{src}/{f}.jpg').convert('RGB'); im = im.transpose(0) if cx < 0 else im; cx = abs(cx); w, h = im.size; s = h1 * H / (h0 * h); cw = W / s; x0 = min(max(0, cx * w - cw / 2), w - cw); hy = round(h1 * H)
    o = Image.new('RGB', (W, H)); o.paste(im.resize((W, hy), 3, (x0, 0, x0 + cw, h0 * h)), (0, 0)); o.paste(im.resize((W, H - hy), 3, (x0, h0 * h, x0 + cw, h)), (0, hy))
    a = np.asarray(o, 'f4') / 255; l = a.mean(-1, keepdims=True); a = np.clip(l + (a - l) * sat, 0, 1) ** (1 / br); o = Image.fromarray((a * 255).round().astype('u1')); b = o.filter(ImageFilter.GaussianBlur(3.2)); y = np.arange(H) / H; m = np.clip((y - .70) / .14, 0, 1); o = Image.composite(o, b, Image.fromarray(np.repeat((m * 255).astype('u1')[:, None], W, 1))); o.save(f'{out}/{n}.png')
    p = f'{out}/{n}_sea.png'
    if poly: q = Image.new('L', (W, H)); ImageDraw.Draw(q).polygon([(x * W, y * H) for x, y in poly[0]], 255); [ImageDraw.Draw(q).polygon([(x * W, y * H) for x, y in r], 0) for r in poly[1:]]; q = q.filter(ImageFilter.GaussianBlur(7)); z = Image.new('RGBA', (W, H), (255,) * 4); z.putalpha(q); z.save(p)
if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True); [make(n, *sys.argv[1:3]) for n in Q]
