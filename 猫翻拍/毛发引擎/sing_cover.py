"""《回家》封面。 python sing_cover.py pose <目录>  专门摆的姿势 (唱高音 + 泪光 + 伸手) ; python sing_cover.py comp <目录> <输出目录>  出 9:16 和 3:4
标题和脸都放在正中 1080x810 里, 抖音怎么裁都在。"""
import sys, os, json
D = sys.argv[2]; os.makedirs(D, exist_ok=True); PNG = D + '/c_cover.png'; Z, CX, CY = 1.56, 0., .058
if sys.argv[1] == 'pose':
    import sing; from sing import *
    T_ = dict(slant=float(EV('SL', '-.22')), well=1, drops=[(0, float(EV('D0', '.33')), 1.15), (1, float(EV('D1', '.40')), .95)], trail=(float(EV('D0', '.33')), float(EV('D1', '.40')))); base = act(20.6)[1]; mouth = (.150, .72, .38); hy, hp, ht = -.04, -.04, -.13; hoff = (0, 0, 0); tw = (0, 0)
    hs = .350; Rh = rot(hy, hp, ht); M = Rh @ (A(-.40, -1.22, -.60) * hs) + A(0, -.02, 1.565) + A(-.012, -.045, -.02); d = norm(A(-.50, .0, -.86)); H0 = M + d * .125 + A(-.012, .03, -.01)
    P = dict(base, t=20.6, pos=(0, 0, 0), lean=0, yaw=0, hy=hy, hp=hp, ht=ht, hoff=hoff, twist=tw, hands=(tuple(H0), (.43, -.26, 1.27)), lid=(float(EV('LU','.8')), float(EV('LO','-.42'))), look=(0, .10), sing=mouth, mic=(M, d), ears=0, sway=(0, 0), swirl=.1)
    act = lambda t: ('front', P, Z, CX, CY, dict(T_)); sing.act = act; sys.argv = ['', 'still', '20.6', D]; sing.main(); os.replace(D + '/c_110600.png', PNG); os.replace(D + '/c_110600.json', PNG[:-3] + 'json')
else:
    import sing_comp; from sing_comp import *; far = petals; sing_comp.petals = lambda im, t, near: None if near else far(im, t, near)   # 封面不要近处花瓣, 免得压脸
    im = frame('out/pl_', PNG, False).convert('RGBA'); O_ = sys.argv[3]
    def tear(im, x, y, r, rot_):   # 平面泪珠 (默认不用, 已改成 3D 眼泪; 要加就设 TEAR)
        s = 4; n = int(r * 4 * s); m = Image.new('L', (n, n), 0); q = ImageDraw.Draw(m); c = n / 2; R = r * s; q.ellipse([c - R, c - R * .6, c + R, c + R * 1.4], fill=255); q.polygon([(c - R * .86, c + R * .0), (c + R * .86, c + R * .0), (c, c - R * 1.9)], fill=255); m = m.filter(ImageFilter.GaussianBlur(R * .08)); e = ImageChops.subtract(m, m.filter(ImageFilter.GaussianBlur(R * .45)).point(lambda v: int(max(0, v - 60) * 1.3)))
        L = Image.new('RGBA', (n, n), (225, 243, 255, 0)); L.putalpha(m.point(lambda v: int(v * .62))); ed = Image.new('RGBA', (n, n), (120, 170, 215, 0)); ed.putalpha(e.point(lambda v: int(v * .8))); L.alpha_composite(ed); h = Image.new('L', (n, n), 0); ImageDraw.Draw(h).ellipse([c - R * .55, c - R * .15, c - R * .1, c + R * .45], fill=255); w = Image.new('RGBA', (n, n), (255, 255, 255, 0)); w.putalpha(h.filter(ImageFilter.GaussianBlur(R * .06))); L.alpha_composite(w); L = L.rotate(rot_, Image.BICUBIC).resize((n // s, n // s), Image.LANCZOS); im.alpha_composite(L, (int(x - n / s / 2), int(y - n / s / 2)))
    for a in json.loads(os.environ.get('TEAR', '[]')): tear(im, *a)
    def line(s, y, fs, fill, st):
        f = F(fs); g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(g); d.text((W / 2, y + 10), s, font=f, anchor='mm', fill=(60, 16, 48, 150), stroke_width=int(fs * .16), stroke_fill=(60, 16, 48, 150)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(12))); d = ImageDraw.Draw(im); d.text((W / 2, y), s, font=f, anchor='mm', fill=fill, stroke_width=int(fs * .15), stroke_fill=(74, 24, 58)); d.text((W / 2, y), s, font=f, anchor='mm', fill=fill, stroke_width=int(fs * .05), stroke_fill=st); d.text((W / 2, y), s, font=f, anchor='mm', fill=fill)
    line('她一开口', 1078, 104, (255, 255, 255), (232, 90, 140)); line('我想家了', 1244, 206, (255, 222, 70), (255, 246, 190)); r = im.convert('RGB')
    r.save(O_ + '/cover_9x16.jpg', quality=94, subsampling=0); r.crop((0, 240, 1080, 1680)).save(O_ + '/cover_3x4.jpg', quality=94, subsampling=0); r.crop((0, 555, 1080, 1365)).save(D + '/band.jpg')
