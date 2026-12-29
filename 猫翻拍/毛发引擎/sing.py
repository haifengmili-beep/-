"""粉猫唱《回家》副歌 (对口型)。 python sing.py frames <k> <n> <目录> | still <t,..> <目录> | plate <front|side> <文件> <倍率>
时间 = 录屏 66.0 秒往后数; 成片从 T0 开始。口型关键帧是对着人声频谱 (声母的气音、拖音、滑音) 一个字一个字标的。"""
import sys, os, json
from singer import *
FPS, T0, END = 24, .10, 30.3; sin, cos, pi = np.sin, np.cos, np.pi; EV = os.environ.get
seg = lambda t, a, b: float(smooth(a, b, t)); win = lambda t, a, b, c, d: seg(t, a, b) * (1 - seg(t, c, d)); lerp = lambda a, b, k: a + (b - a) * k; mixp = lambda a, b, k: tuple(lerp(np.array(a, 'f8'), np.array(b, 'f8'), k))
# 口型: 张开, 宽, 圆
X = (0, .62, 0); U = (.055, .22, 1.); EI = (.105, .92, .1); I = (.062, 1.05, 0); AA = (.225, .98, .08); AO = (.13, .52, .75); O = (.125, .36, .95); YU = (.060, .16, 1.); E_ = (.085, .72, .15); N = (.030, .80, 0); BR = (.055, .60, .2); SH = (.040, .50, .55); half = lambda m, k: (m[0] * k, m[1], m[2])
def jia(b, a, e, melt=0): return [(b - .09, I), (b + .02, I), (b + .17, AA), (b + .32, half(AA, 1.05)), ((a + e) / 2, half(AA, .92)), (e - .25, half(AA, .72)), (e, N), (e + .25, X)]
def hui(b, e): return [(b - .16, BR), (b - .03, U), (b + .10, U), (b + .30, EI), (e - .22, half(EI, .95)), (e - .06, I)]
KEY = [(-1, X), (.05, X), (.22, BR)] + hui(.45, 1.62) + jia(1.80, 1.9, 3.05) + hui(3.92, 5.18) + jia(5.32, 5.4, 6.85) \
  + [(7.40, X), (7.62, BR), (7.76, U), (7.90, O), (8.25, half(O, 1.1)), (8.55, half(O, .7)), (8.68, SH), (8.88, YU), (9.2, half(YU, 1.15)), (10.0, YU), (10.9, half(YU, 1.1)), (11.18, I), (11.38, AA), (11.62, half(AA, .9)), (11.85, AO), (12.02, U), (12.14, N), (12.30, I), (12.6, half(I, 1.15)), (13.1, I), (13.45, N), (13.75, X), (14.2, BR)] \
  + hui(14.66, 15.86) + jia(16.05, 16.1, 17.45) + [(17.95, BR)] + hui(18.25, 19.52) + [(19.62, I), (19.72, I), (19.88, AA), (20.1, half(AA, 1.1)), (20.7, AA), (21.1, half(AA, 1.05)), (21.35, half(AA, .8)), (21.6, N), (21.85, BR), (22.04, X), (22.12, X), (22.26, half(AA, .95)), (22.6, AA), (22.88, half(AA, .6)), (23.0, SH), (23.14, SH), (23.28, half(AA, 1.05)), (23.6, half(AA, .95)), (24.0, half(AA, .55)), (24.45, N), (24.72, half(I, .6)), (24.80, half(I, .7)), (24.94, AA), (25.12, half(EI, .9)), (25.20, U), (25.32, O), (25.50, half(O, .8)), (25.62, half(I, .7)), (25.76, E_), (25.96, half(E_, .8)), (26.06, SH), (26.22, SH), (26.36, E_), (26.62, E_), (26.78, N), (26.90, X), (26.95, X), (27.05, I), (27.24, half(AA, .74)), (27.7, half(AA, .68)), (28.2, half(AA, .55)), (28.55, half(E_, .7)), (28.85, N), (29.15, half(E_, .5)), (29.45, half(E_, .6)), (29.75, N), (30.0, X), (40, X)]
KT = np.array([k for k, _ in KEY]); KV = np.array([v for _, v in KEY]); assert (np.diff(KT) > 0).all(), KT[1:][np.diff(KT) <= 0]
def lips(t):
    t = t + .035; i = int(np.clip(np.searchsorted(KT, t) - 1, 0, len(KT) - 2)); u = np.clip((t - KT[i]) / (KT[i + 1] - KT[i]), 0, 1); u = u * u * (3 - 2 * u); m = KV[i] * (1 - u) + KV[i + 1] * u
    if m[0] > .09: m = m + [.007 * sin(t * 34) * (m[0] > .12), 0, 0]   # 拖长音时微微颤
    return tuple(m)
CUTS = [T0, 3.62, 7.42, 14.30, 18.02, 21.86, END]   # 中景 | 全身 | 近景 | 侧面中景 | 侧面全身 | 近景收尾
def shot(t): return int(np.clip(np.searchsorted(CUTS, t, 'right') - 1, 0, 5))
CAM = dict(front=((0, -6.4, 1.12), (0, 0, 1.12), 27.), side=((3.0, -5.55, .98), (0, 0, 1.12), 27.4))
def act(t):
    n = shot(t); a, b = CUTS[n], CUTS[n + 1]; u = (t - a) / (b - a); BT = 60 / 66.5; w = 2 * pi * t / (BT * 4); sw = sin(w); bob = abs(sin(w * 2)); h, wd, r = lips(t); loud = h / .225
    long_ = win(t, 9.0, 9.5, 10.8, 11.1); you = win(t, 11.9, 12.4, 13.7, 14.2); high = win(t, 19.8, 20.2, 21.2, 21.6); wide = win(t, 1.8, 2.1, 2.9, 3.3) + win(t, 5.35, 5.7, 6.7, 7.1) + win(t, 16.1, 16.4, 17.2, 17.6) + high; come = win(t, 22.1, 22.7, 24.2, 24.8); me = win(t, 24.9, 25.4, 29.4, 30.2); need = win(t, 7.7, 8.3, 11.6, 12.1); fin = seg(t, 28.7, 29.4)
    hy = .10 * sin(w * .5 + .6) - .10 * need + .08 * come; hp = .02 - .05 * loud - .10 * high - .07 * long_ + .10 * me * (1 - fin) + .03 * bob; ht = .055 * sw + .06 * need - .05 * you; tw = (.022 * sw, -.010 * loud); lean = .018 * sw; pos = (.012 * sw, 0, .004 * bob); hoff = (.006 * sw, -.008 * loud, 0)
    # 眼神: 高音和拖音闭眼, 唱“你”看镜头
    shut = win(t, 2.2, 2.35, 2.95, 3.15) or win(t, 5.9, 6.05, 6.9, 7.1) or win(t, 9.35, 9.55, 10.85, 11.1) or win(t, 16.6, 16.75, 17.3, 17.5) or win(t, 20.1, 20.25, 21.35, 21.6) or win(t, 27.3, 27.5, 28.4, 28.7); up = .74 - .06 * sin(t * 1.1) - .12 * me; lo = -.62 + .10 * loud; up, lo = lerp(up, -.34, shut), lerp(lo, -.42, shut); bk = max([max(0, 1 - abs(t - q) / .085) for q in (1.25, 3.75, 4.9, 7.55, 8.6, 11.7, 13.35, 14.45, 15.5, 18.2, 19.3, 22.0, 23.1, 24.6, 26.1, 29.6)]); up = lerp(up, -.38, bk); lo = lerp(lo, -.40, bk)
    look = (-.10 * need + .30 * sin(t * .8) * (1 - you - come) * (n in (0, 1, 3)), .22 * wide + .10 * need - .10 * me); side = n in (3, 4); hy += .32 * side
    # 手: 0 (画面左) 拿话筒跟着嘴走, 1 按胸口 / 伸出去 / 招手
    Rh = rot(hy, hp, ht); hs = .350; hc = A(tw[0], tw[1] - .02, 1.565) + A(*hoff); M = Rh @ (A(-.17, -1.12, -.74) * hs) + hc + A(-.012, -.045, -.020); d = norm(A(-.40, .05 - .10 * loud, -.90)); H0 = M + d * .125 + A(-.012, .030, -.01)
    chest = (.105, -.225, 1.055); out = (.40, -.26, 1.17 + .02 * sin(t * 2)); lift = (.36, -.20, 1.34); skirt = (.30, -.10, .80); beck = (.17 + .05 * sin(t * 4.5), -.42, 1.10 + .05 * cos(t * 4.5)); fwd = (.16, -.46, 1.10)
    H1 = mixp(skirt, out, min(1, wide)); H1 = mixp(H1, lift, high); H1 = mixp(H1, chest, max(need, me)); H1 = mixp(H1, fwd, you); H1 = mixp(H1, beck, come)
    P = dict(t=t, pos=pos, lean=lean, yaw=.06 * sin(w * .5), hy=hy, hp=hp, ht=ht, hoff=hoff, twist=tw, hands=(tuple(H0), tuple(H1)), lid=(up, lo), look=look, noblink=True, sing=(h, wd, r), smile=0, ears=.25 * long_ + .2 * me, tail=.12 * sin(w), mic=(M, d), sway=(-.055 * sin(w - .7) , .015 * sin(w * 2)), swirl=.16 * sin(w * .5 - .5) + .10 * high)
    # 镜头: 推近为主, 换镜头先冲一下再回弹
    pn = .045 * np.exp(-(t - a) * 7) * (n > 0); z, cy = [(1.62 + .14 * u, .062 + .012 * u), (1.22 + .10 * u, .000 + .015 * u), (2.12 + .28 * u, .098 + .008 * u), (1.62 + .16 * u, .066 + .01 * u), (1.22 + .12 * u, .0 + .02 * u), (1.80 + .62 * u, .080 + .030 * u)][n]; z *= 1 + pn; cx = [0, 0, -.004, .004, 0, 0][n] + .0035 * sin(t * 1.3); cy += .0025 * sin(t * 1.7 + 1)
    return ('side' if side else 'front'), P, z, cx, cy
# ---------------------------------------------------------------- 车站
def station(view):
    import sets; from sets import box, lathe, quad, tmat, tile, signimg, obj, tree, F, sky; from PIL import Image, ImageDraw
    sky(-2.15, e=.95); [setattr(o.data, 'color', (1, .84, .66)) for o in bpy.data.objects if o.type == 'LIGHT']; X0, X1, Y0, Y1, H = -2.0, 1.75, -8, 24, 3.5; cr = mat('cream', (.95, .86, .77), rough=.38, coat=.2); pk = mat('pk', (.93, .52, .58), rough=.45); mt = mat('mint', (.52, .82, .72), rough=.4); em = mat('lamp', (1, .80, .54), emit=5.5); br = mat('brass', (.88, .66, .38), rough=.3)
    quad([(X0 - .4, Y0, 0), (X1, Y0, 0), (X1, Y1, 0), (X0 - .4, Y1, 0)], tmat(tile((240, 224, 212), (222, 200, 190), 4, var=3), rough=.16, spec=.5, rep=(2.2, 18))); quad([(X1 - .62, Y0, .004), (X1 - .28, Y0, .004), (X1 - .28, Y1, .004), (X1 - .62, Y1, .004)], tmat(tile((250, 206, 104), (232, 180, 80), 4, var=3), rough=.5, rep=(1, 60), bump=200)); box(pk, (X1 - .06, (Y0 + Y1) / 2, .012), (.12, Y1 - Y0, .03))
    # 拱柱 + 弧形顶
    ar = np.linspace(0, pi, 34); W2, xc = (X1 - X0 + .5) / 2, (X0 + X1) / 2
    for y in np.arange(-3.6, Y1, 2.9):
        for q in (-1, 1):
            if q > 0 and y < 1: continue
            x = xc + q * W2; obj(lathe([(.23, 0), (.23, .10), (.19, .14), (.19, .62)], pk, 32), (x, y, 0)); obj(lathe([(.155, .62), (.18, .64), (.145, .70), (.13, 2.2), (.16, 2.55), (.24, 2.72), (.26, 2.8)], cr, 32), (x, y, 0))
        c = np.stack([xc - W2 * np.cos(ar), 0 * ar + y, 2.75 + 1.15 * np.sin(ar)], -1); Mesh('arch', tube(c, .085, 10, (0, 1, 0)), tubef(34, 10), cr)
        obj(lathe([(.012, 0), (.012, .62)], br, 10), (xc - .1, y + .2, 3.2)); obj(lathe([(.001, 0), (.10, .015), (.155, .08), (.17, .16), (.155, .24), (.10, .30), (.06, .31)], em, 32), (xc - .1, y + .2, 2.88)); obj(lathe([(.17, .165), (.182, .18), (.17, .20)], br, 32), (xc - .1, y + .2, 2.88))
    for a_ in np.linspace(.0, pi, 9): x, z = xc - W2 * cos(a_), 2.80 + 1.15 * sin(a_); box(cr, (x, (Y0 + Y1) / 2, z), (.05, Y1 - Y0, .06))
    ys = np.array([Y0, Y1]); c2 = np.linspace(.0, pi * .36, 10); 
    for s0, s1 in ((0, .34), (.66, 1)): a2 = np.linspace(s0 * pi, s1 * pi, 12); v = np.array([[xc - (W2 + .04) * cos(q), y, 2.82 + 1.19 * sin(q)] for y in ys for q in a2]); f = [(i, i + 1, i + 13, i + 12) for i in range(11)]; Mesh('roof', v, f, mat('roofm', (.97, .82, .78), rough=.7))
    a2 = np.linspace(.34 * pi, .66 * pi, 12); v = np.array([[xc - (W2 + .04) * cos(q), y, 2.82 + 1.19 * sin(q)] for y in ys for q in a2]); Mesh('glass', v, [(i, i + 1, i + 13, i + 12) for i in range(11)], mat('gl', (.85, .95, 1), rough=.05, alpha=.10))
    # 花槽 + 长椅
    R = sets.R; lf = [mat('leaf', c, rough=.55, spec=.25) for c in ((.30, .56, .20), (.42, .68, .28), (.22, .46, .17))]; fl = [mat('fl', c, rough=.6) for c in ((.96, .42, .58), (.98, .74, .80), (1, .93, .88))]
    def bush(x, y, z, s, flowers=1):
        for m, n_, sz, sq in [(q, 1500, .040, 1.) for q in lf] + ([(q, 90, .034, 1.06) for q in fl] if flowers else []): p = norm(R.normal(size=(n_, 3))) * (R.uniform(.6, 1, (n_, 1)) ** .4) * sq; p[:, 2] = np.abs(p[:, 2]) * .85; p = p * (1 + .16 * wob(p, 4, 2)[:, None]); a = norm(R.normal(size=p.shape)) * sz; b = norm(np.cross(a, R.normal(size=p.shape))) * sz * .75; v = np.stack([p - a, p - b, p + a, p + b], 1).reshape(-1, 3) * s + A(x, y, z); Mesh('bush', v, np.arange(len(v)).reshape(-1, 4), m)
    for i, y in enumerate(np.arange(.9, Y1 - 2, 2.9)): m = (mt, pk, cr)[i % 3]; obj(lathe([(0, .02), (.26, .02), (.36, .10), (.43, .34), (.42, .56), (.38, .60), (.35, .56), (.34, .5), (0, .5)], m, 40), (X0 + .12, y, 0)); bush(X0 + .12, y, .50, .46)
    for y in np.arange(2.2, Y1 - 2, 2.9): box(pk, (X0 + .30, y, .40), (.44, 1.25, .13), .06); b_ = box(pk, (X0 + .08, y, .68), (.12, 1.25, .46), .06); box(cr, (X0 + .30, y, .18), (.34, .95, .32), .04)
    # 右边: 停着的粉色小火车
    tb = mat('train', (.95, .60, .66), rough=.25, coat=.7); tc = mat('trc', (.98, .92, .84), rough=.25, coat=.7); gls = mat('tgl', (.30, .42, .50), rough=.06, spec=.9, coat=.5); wl = mat('twarm', (1, .80, .52), emit=2.2); tx = X1 + 1.18; ty0, ty1 = 3.4, 22
    box(tb, (tx, (ty0 + ty1) / 2, .78), (2.0, ty1 - ty0, 1.35), .22); box(tc, (tx, (ty0 + ty1) / 2, 1.95), (1.98, ty1 - ty0, 1.35), .26); box(mt, (tx, (ty0 + ty1) / 2, 1.34), (2.03, ty1 - ty0 - .3, .10), .02)
    for y in np.arange(ty0 + .8, ty1, 1.15): box(cr, (tx - .98, y, 1.92), (.06, .88, .74), .10); box(wl, (tx - 1.0, y, 1.92), (.05, .76, .62), .08)
    box(gls, (tx, ty0 - .0, 1.98), (1.35, .06, .62), .10); [box(em, (tx + q * .62, ty0 - .02, .86), (.24, .06, .24), .11) for q in (-1, 1)]; im = signimg('回家号', '', (232, 110, 140), 700, 200); box(tb, (tx, ty0 - .02, 1.46), (.86, .06, .24), .03, tmat(im, emit=.35)); box(mat('rail', (.62, .56, .56), rough=.8), (X1 + 1.6, 8, -.34), (3.2, 34, .1))
    # 吊牌 + 钟
    def hang(t, x, y, z, w, h, c): m = mat('sgn', tuple((A(*c) / 255) ** 2.2), rough=.4); im = Image.new('RGB', (int(1000 * w), int(1000 * h)), c); t and ImageDraw.Draw(im).text((500 * w, 500 * h), t, font=F(int(560 * h)), fill=(255, 255, 255), anchor='mm'); box(m, (x, y, z), (w, .07, h), .035, tmat(im, rough=.4, emit=.12)); [box(br, (x + q * w * .36, y, z + h / 2 + .35), (.014, .014, .7)) for q in (-1, 1)]
    hang('回家方向 →', -.95, 3.4, 2.62, 1.15, .28, (240, 140, 165)); hang('1 站台', .95, 6.2, 2.72, .95, .27, (130, 190, 215))
    cy_ = 9.2; ck = Image.new('RGB', (500, 500), (255, 252, 244)); d = ImageDraw.Draw(ck); [d.line([(250 + 200 * sin(a), 250 - 200 * cos(a)), (250 + 225 * sin(a), 250 - 225 * cos(a))], fill=(120, 80, 90), width=10) for a in np.arange(12) * pi / 6]; d.line([(250, 250), (250 + 110 * sin(5.2), 250 - 110 * cos(5.2))], fill=(90, 60, 80), width=18); d.line([(250, 250), (250 + 170 * sin(1.6), 250 - 170 * cos(1.6))], fill=(90, 60, 80), width=11); obj(lathe([(0, -.05), (.33, -.05), (.36, 0), (.33, .05), (.28, .05)], br, 48), (.0, cy_, 2.45), 0, 1, pi / 2); th = np.arange(48) / 48 * 2 * pi; o = box(cr, (0, cy_, 2.95), (.03, .03, .5)); dd = bpy.data.meshes.new('ck'); dd.from_pydata([(.3 * cos(a), 0, .3 * sin(a)) for a in th], [], [tuple(range(48))]); u_ = dd.uv_layers.new(); u_.data.foreach_set('uv', np.stack([.5 + .5 * np.cos(th), .5 + .5 * np.sin(th)], -1).ravel()); dd.materials.append(tmat(ck, emit=.3)); obj(dd, (0, cy_ - .075, 2.45))
    # 外面: 草坡, 圆圆的马卡龙小城, 树
    quad([(-90, -30, -.35), (X0 - .4, -30, -.35), (X0 - .4, 140, -.35), (-90, 140, -.35)], mat('grass', (.42, .66, .26), rough=.9)); quad([(-90, Y1 + 1, -.36), (90, Y1 + 1, -.36), (90, 160, -.36), (-90, 160, -.36)], mat('grass2', (.46, .68, .30), rough=.9)); sv, sf = sph(40, 24)
    for x, y, r_, c in ((-34, 70, 9, (.50, .74, .46)), (-16, 84, 9, (.60, .78, .56)), (-52, 54, 9, (.62, .78, .46)), (2, 96, 8, (.66, .80, .60)), (20, 90, 9, (.55, .76, .50))): Mesh('hill', sv * A(r_ * 1.5, r_, r_ * .62) + A(x, y, -2), sf, mat('hill', c, rough=.9))
    cs = [(.96, .66, .68), (.98, .84, .62), (.62, .84, .82), (.80, .72, .92), (.97, .78, .74), (.70, .82, .94)]
    for i in range(52): far = i >= 34; x = (-9 + R.random() * 16) if far else -13 - R.random() * 26; y = (44 + R.random() * 14) if far else 14 + R.random() * 34; w = R.uniform(1.5, 2.6); h = R.uniform(1.2, 3.1) * (1.25 if far else 1); c = cs[i % 6]; m = mat('hs', c, rough=.7); box(m, (x, y, h / 2 - .3), (w, w, h), .22); Mesh('dome', sv * A(w * .52, w * .52, w * .5) + A(x, y, h - .35), sf, mat('dm', tuple(A(*c) * .86), rough=.6)); [box(wl, (x + (k - .5) * w * .42, y - w / 2, z), (w * .18, .06, .34), .05) for k in (0, 1) for z in np.arange(.7, h - .5, .95)]
    for k in range(22): x = -5.2 - R.random() * 6; y = 1.5 + k * 1.3; z = R.uniform(1.0, 1.7); box(mat('trunk', (.45, .30, .22), rough=.8), (x, y, z / 2 - .3), (.14, .14, z), .03); bush(x, y, z - .35, R.uniform(.75, 1.15), 1)
    for k in range(9): bush(-3.5 + k * .95, Y1 + 3 + (k % 3), -.35, R.uniform(.7, 1.2), 1)
    for k in range(20): bush(X0 - 1.6 - R.random() * 5.5, -2 + k * 1.25, -.35, R.uniform(.6, 1.25), k % 2)
def plate(view, out, k):
    sc = setup(int(1080 * k), int(1920 * k), int(EV('PS', 40)), 5); sc.cycles.adaptive_threshold = .03; station(view); l, a, f = CAM[view]; world_ = bpy.context.scene.world; area((-1.5, -4, 3.3), (0, 2, 1), 2.6, 260, (1, .86, .74)); camera(l, a, 2 * np.degrees(np.arctan(np.tan(np.radians(f / 2)) * 1.06))); render(out)
# ---------------------------------------------------------------- 渲染猫
def main():
    mode, out = sys.argv[1], sys.argv[-1]
    if mode == 'plate': return plate(sys.argv[2], sys.argv[3], float(sys.argv[4]))
    os.makedirs(out, exist_ok=True); W, H = int(EV('RW', 720)), int(EV('RH', 1280)); ts = [(i, T0 + i / FPS) for i in range(int(sys.argv[2]), round((END - T0) * FPS), int(sys.argv[3]))] if mode == 'frames' else [(int(round(1000 * float(q))) + 90000, float(q)) for q in sys.argv[2].split(',')]
    sc = setup(W, H, int(EV('SPP', 5)), 2); sc.cycles.adaptive_threshold = .06; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.compression = 30
    if EV('TH'): sc.render.threads_mode = 'FIXED'; sc.render.threads = int(EV('TH'))
    sc.cycles_curves.subdivisions = 1; sc.cycles.denoising_quality = 'FAST'; sc.cycles.denoising_prefilter = 'FAST'   # 看不出差别, 快四成
    world((1, .93, .90), .95); g = Girl(float(EV('HN', .8)), EV('DECO', 'hat')); fl = Mesh('floor', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], mat('fl', (.8, .72, .66), rough=.6)); fl.o.is_shadow_catcher = True; L = {}
    for v, a in (('front', 0), ('side', .50)): Rz = rot(a); L[v] = [area(tuple(Rz @ A(*p)), (0, 0, q), sz, e, c) for p, q, sz, e, c in (((-1.9, -3.6, 3.0), 1.1, 1.9, 235, (1, .93, .86)), ((2.3, 2.2, 2.7), 1.2, 1.3, 190, (1, .74, .60)), ((-2.3, 2.2, 2.7), 1.2, 1., 125, (1, .86, .80)))]
    for i, t in ts:
        f = f'{out}/c_{i:05d}.png'
        if os.path.exists(f) and os.path.exists(f[:-3] + 'json'): continue
        view, P, z, cx, cy = act(t); [setattr(o, 'hide_render', v != view) for v in L for o in L[v]]; g.pose(**P); g.commit(); loc, at, fov = CAM[view]; camera(loc, at, fov); cd = sc.camera.data; cd.angle = 2 * np.arctan(np.tan(np.radians(fov / 2)) / z); cd.shift_x = cx * z; cd.shift_y = cy * z; render(f[:-4] + '_t.png'); os.replace(f[:-4] + '_t.png', f); json.dump(dict(t=t, view=view, z=z, cx=cx, cy=cy), open(f[:-3] + 'json', 'w'))
if __name__ == '__main__': main()
