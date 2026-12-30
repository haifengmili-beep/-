"""《回家》母女同框封面 (女儿含泪唱 + 妈妈流泪)。
python sing_cover2.py girl <目录>; python sing_cover2.py mom <目录>; python sing_cover2.py comp <目录> <输出目录>
脸和标题都放在正中 1080x810 里, 抖音怎么裁都在。"""
import sys, os, json
MODE, D = sys.argv[1:3]; os.makedirs(D, exist_ok=True)
if MODE in ('girl', 'mom'):
    import sing; from sing import *
    if MODE == 'girl':
        t0 = 20.6; hy, hp, ht = .06, -.05, float(EV('HT', '.10')); hs = .350; Rh = rot(hy, hp, ht); M = Rh @ (A(-.40, -1.22, -.60) * hs) + A(0, -.02, 1.565) + A(-.012, -.045, -.02); d = norm(A(-.50, .0, -.86)); H0 = M + d * .125 + A(-.012, .03, -.01)
        P = dict(act(t0)[1], t=t0, pos=(0, 0, 0), lean=0, yaw=0, hy=hy, hp=hp, ht=ht, hoff=(0, 0, 0), twist=(0, 0), hands=(tuple(H0), (.105, -.225, 1.055)), lid=(.8, -.42), look=(.06, .10), sing=(.150, .72, .38), mic=(M, d), ears=0, sway=(0, 0), swirl=.1)
        r = ('front', P, 1.12, 0., .0, dict(slant=-.22, well=1, drops=[(0, .33, 1.15), (1, .30, 1.05)], trail=(.33, .30))); sing.act = lambda t: r
    else:
        t0 = 29.9
        P = dict(mact(t0)[1], yaw=-.30, lean=0, hy=float(EV('HY', '-.10')), hp=-.10, ht=-.06, hoff=(0, 0, 0), lid=(.86, -.46), look=(float(EV('LX', '-.10')), .12), smile=-.75, ears=.35)
        r = ('mom', P, .80, 0., .0, dict(slant=-.22, well=1, drops=[(0, .42, 1.25), (1, .26, 1.15)], trail=(.42, .26))); sing.mact = lambda t: r
    sys.argv = ['', 'still', str(t0), D]; i = int(round(1000 * t0)) + 90000; [os.path.exists(f'{D}/c_{i:05d}.{e}') and os.remove(f'{D}/c_{i:05d}.{e}') for e in ('png', 'json')]; sing.main(); os.replace(f'{D}/c_{i:05d}.png', f'{D}/{MODE}.png'); os.replace(f'{D}/c_{i:05d}.json', f'{D}/{MODE}.json')
else:
    import sing_comp; from sing_comp import *; O_ = sys.argv[3]; os.makedirs(O_, exist_ok=True)
    json.dump(dict(t=20.6, view='front', z=1.5, cx=0, cy=.03), open(D + '/bg.json', 'w')); Image.new('RGBA', (W, H), (0, 0, 0, 0)).save(D + '/bg.png')
    far = petals; sing_comp.petals = lambda im, t, near: None if near else far(im, t, near); im = frame('out/pl_', D + '/bg.png', False).convert('RGBA')
    def put(n, x, y, w, soft=0):   # 头部 (alpha 最上面那段) 对到 x 中心, y 顶, 整张缩放到 w 倍
        c = Image.open(f'{D}/{n}.png').convert('RGBA').resize((W, H), Image.LANCZOS); a = c.getchannel('A'); c = ImageEnhance.Color(ImageEnhance.Brightness(c.convert('RGB')).enhance(1.10)).enhance(1.02).convert('RGBA'); c.putalpha(a); c = c.resize((int(W * w), int(H * w)), Image.LANCZOS)
        ramp = Image.fromarray((np.clip(np.minimum(np.arange(c.width), c.width - 1 - np.arange(c.width)) / 110, 0, 1)[None].repeat(c.height, 0) * 255).astype('u1')); c.putalpha(ImageChops.multiply(c.getchannel('A'), ramp))   # 地面影子在图边上不要露出直边
        b = c.getchannel('A').point(lambda v: 255 * (v > 150)).crop((0, 0, c.width, int(c.height * .5))).getbbox(); ox, oy = int(x - (b[0] + b[2]) / 2), int(y - b[1]); L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L.paste(c, (ox, oy))
        if soft: s = L.getchannel('A').filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * soft)); sh = Image.new('RGBA', (W, H), (92, 36, 66, 0)); sh.putalpha(s); im.alpha_composite(sh)
        im.alpha_composite(L); print(n, b, ox, oy)
    e = lambda k, v: [float(q) for q in os.environ.get(k, v).split(',')]
    put('mom', *e('M', '788,560,.84')); put('girl', *e('G', '322,405,1'))
    def line(s, y, fs, fill, st):
        f = F(fs); g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(g); d.text((W / 2, y + 10), s, font=f, anchor='mm', fill=(60, 16, 48, 150), stroke_width=int(fs * .16), stroke_fill=(60, 16, 48, 150)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(12))); d = ImageDraw.Draw(im); [d.text((W / 2, y), s, font=f, anchor='mm', fill=fill, stroke_width=int(fs * k), stroke_fill=c) for k, c in ((.15, (74, 24, 58)), (.05, st), (0, st))]
    line('女儿一开口', 1076, 92, (255, 255, 255), (232, 90, 140)); line('妈妈哭了', 1226, 196, (255, 222, 70), (255, 246, 190)); r = im.convert('RGB')
    r.save(O_ + '/cover_duo_9x16.jpg', quality=94, subsampling=0); r.crop((0, 240, 1080, 1680)).save(O_ + '/cover_duo_3x4.jpg', quality=94, subsampling=0); r.crop((0, 555, 1080, 1365)).save(D + '/band.jpg')
