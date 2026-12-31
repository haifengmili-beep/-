"""05 儿子带我坐飞机 (20.5 秒): 安检不让带奶茶 -> 妈妈一口气喝光 -> 包/护照/电脑放托盘 -> X 光机里全是妈妈塞的吃的 -> 探测仪扫到肚子 -> 牵着手远行。
妈妈在左, 儿子在右。security/belt/xray 三个机位共用机场大厅; 桌子、托盘、X 光机跟猫一起渲 (有前后遮挡)。"""
from movie import *
import sets
from sets import box, lathe, quad, hang, signimg, R
from phone import rbox, solid
from PIL import ImageFont
A1, A2, A3, A4, A5, END = 2.6, 5.0, 8.6, 10.8, 13.6, 20.; SH = .5   # X 光机多停半秒, 后面整体顺延
TZ = .60; T1, T2 = A(-.30, -.60, TZ), A(.36, -.60, TZ)      # 桌面高, 两个托盘的位置
WY, WOFF = 3.3, 3.9      # 走路镜头: 起点离画面中心多远, 用机场大厅的哪一段
def jump(t, a, h=.05, d=.35): return h * max(0, sin(pi * np.clip((t - a) / d, 0, 1)))
# ---------------------------------------------------------------- 动作
def security(t): return shotA(t) if t < A2 else shotC(t) if t < A3 else shotD(t) if t < A4 + SH else shotE(t - SH) if t < A5 + SH else shotF(t - SH)
def shotA(t):
    """0-2.6 被拦下来; 2.6-5 吨吨吨喝光"""
    c = t >= A1; q = sin(t * 5); lv = 1 - .97 * np.clip((t - 2.95) / 1.25, 0, 1); sip = seg(t, 2.35, 2.75) * (1 - seg(t, 4.2, 4.45)); full = seg(t, 3.0, 4.3); gulp = sin(t * 24) * sip * (t > 2.95)
    see = win(t, .45, .65, 1.25, 1.45); dn = win(t, 1.3, 1.5, 2.1, 2.3); sh = win(t, .45, .6, 2.1, 2.3)
    mp = (-.30, -.04, jump(t, .45, .035)); sq = .050 * full + .010 * gulp; cup = mixp((0, -.375, .52), (0, -.455 - .02 * sin(pi * sip), 1.003 - 1.15 * sq - .27), sip); cup = mixp(cup, (.0, -.40, .56), seg(t, 4.2, 4.45))
    m = dict(t=t, pos=mp, smile=lerp(1, -.7, sh) if not c else 1, hy=.30 * see, hp=-.10 * see + .16 * dn - .05 * sip, look=(.75 * see, .25 * see - .8 * dn), mouth=.75 * see + .35 * dn, lid=mixp((.74, -.62), (1.1, -.85), sh), squash=.050 * full + .010 * gulp, noblink=t < 4.2, hands=[(cup[0] + e * .078, cup[1] - .005, cup[2] + .05) for e in (-1, 1)], ht=.03 * q * (1 - sip))
    if sip > .97: m['suck'] = True; m['mouth'] = 0
    if sip > .6: m['lid'] = (.82 + .06 * gulp, -.70); m['look'] = (0, -.7)
    bp = win(t, 4.45, 4.55, 4.75, 4.9)
    if t > 4.35: m['eyes'] = 'happy'; m['mouth'] = .8 * bp; m['hoff'] = (0, 0, .015 * bp); m['hp'] = -.12 * bp
    gl = win(t, 1.0, 1.25, 2.2, 2.4) + win(t, 3.0, 3.2, 9, 9.1)
    s = dict(t=t, pos=(.36, .06, 0), smile=-1, lid=(.40, -.5), hands=[(-.30, -.08, .76), (.41, .07, .905)], look=(.7 * win(t, .3, .5, .95, 1.15) - .85 * gl, -.5 * gl), hy=.18 * win(t, .3, .5, .95, 1.15) - .20 * gl, hp=.05 * gl); rollup(s, t, 4.0, 4.7, 9, 9.1, -1)
    st = seg(t, .15, .5) * (1 - seg(t, 2.45, 2.75)); P = dict(cup=(cup, lv, sip), pack=1, bag=1, case=(.77, .10), arm=((lerp(1.25, .02, st), -.50, .74 + .012 * sin(t * 6)), (1.25, -.42, 1.02)) if st > 0 else None)
    z = 1.0 + .03 * seg(t, 0, 2.6) + .30 * seg(t, 2.45, 3.0) + .015 * max(0, t - 3); k = seg(t, 2.45, 3.0)
    return 'security', s, m, dict(zoom=z, cx=-.045 * k, cy=.012 * k, pz=1.), P
def shotC(t):
    """5-8.6 摘包放托盘, 掏护照和钥匙; 儿子把背包和电脑也放上来"""
    up = seg(t, 5.0, 5.55); fw = seg(t, 5.6, 6.2); rel = seg(t, 6.28, 6.55); mp = (-.30, 0, 0)
    h = [mixp((q * .20, -.20, .84), (q * .29, -.16, 1.20), up) for q in (-1, 1)]; tl = T1 + A(-.17, .04, .04); dw = locp(tl, mp); h = [mixp(h[i], (dw[0] + (i * 2 - 1) * .11, dw[1] - .0, dw[2] + .12), fw) for i in (0, 1)]
    # 放护照 (右手), 放钥匙 (左手)
    rest = [(-.20, -.30, TZ + .10), (.20, -.30, TZ + .10)]; chest = [(-.12, -.31, .72), (.12, -.31, .72)]; pp, ky = seg(t, 6.85, 7.2), seg(t, 7.3, 7.65); pa, ka = A(*T1) + A(-.17, -.092, .022), A(*T1) + A(.01, -.115, .022); hh = [mixp(h[i], chest[i], rel) for i in (0, 1)]
    hh[0] = mixp(mixp(hh[0], locp(pa + A(0, .03, .05), mp), pp), rest[0], seg(t, 7.3, 7.6)); hh[1] = mixp(mixp(hh[1], locp(ka + A(0, .03, .06), mp), ky), rest[1], seg(t, 7.75, 8.0))
    wk = seg(t, 7.8, 8.05); m = dict(t=t, pos=mp, hands=hh, smile=1, hp=.10 * win(t, 5.1, 5.3, 5.5, 5.7) + .20 * seg(t, 5.8, 6.1) * (1 - .8 * wk), hy=.30 * wk, look=(.7 * wk, -.75 * seg(t, 5.8, 6.1) * (1 - wk) + .4 * wk), ears=.8 * win(t, 5.15, 5.35, 5.6, 5.8), squash=.045, lid=(.74, -.62), ht=.04 * sin(t * 4))
    if 5.1 < t < 5.7: m['eyes'] = 'shut'
    # 儿子
    sp = (.36, .05, 0); bk = T2 + A(0, .02, .03); dr = seg(t, 5.1, 5.6); pk = A(*mixp(bk + A(.02, .06, .24), bk, dr ** 1.6)); lp0, lp1 = bk + A(-.02, .10, .33), T1 + A(.135, .025, .030); a, b = seg(t, 6.55, 6.95), seg(t, 7.05, 7.6); lap = A(*mixp(lp0 - A(0, 0, .10 * (1 - a)), lp1, b)) + A(0, 0, .10 * sin(pi * b)); lh = [(-.12, -.40, TZ + .28), (.20, -.38, TZ + .30)]; ho = [locp(pk + A(q * .05, .0, .40), sp) for q in (-1, 1)]; gb = locp(lap + A(.10, .06, .06), sp); idle = [(-.17, -.40, TZ + .33), (.17, -.38, TZ + .33)]
    r = seg(t, 5.7, 6.1); hs = [mixp(mixp(mixp(ho[0], idle[0], r), gb, seg(t, 6.3, 6.6)), idle[0], seg(t, 7.75, 8.05)), mixp(ho[1], idle[1], r)]
    s = dict(t=t, pos=sp, lean=-.05 * b * (1 - seg(t, 7.75, 8.1)), hands=hs, smile=-1, lid=(.36, -.5), look=(-.15 - .5 * b, -.8), hy=-.05 - .22 * b, hp=.16); rollup(s, t, 8.0, 8.5, 9, 9.1, -1)
    return 'belt', s, m, dict(zoom=1.10 + .02 * (t - A2) + .10 * seg(t, 5.9, 6.8), cx=-.01 - .02 * seg(t, 5.9, 6.8), cy=.062 - .012 * seg(t, 5.9, 6.8), pz=1.), dict(table=1, bagfree=(up, fw), pport=pp if t > 6.6 else None, key=ky if t > 7.15 else None, lap=(lap, b) if t > 6.45 else None, packat=pk, ph=(pa, ka), bump=win(t, 5.56, 5.6, 5.62, 5.8))
def shotD(t):
    k = t - A3; z = 1.0 + .05 * min(k, 1.4) + .012 * max(0, k - 1.4) + .60 * seg(t, 9.3, 9.8); c = seg(t, 9.3, 9.8); s = dict(t=t); m = dict(t=t)
    return 'xray', s, m, dict(zoom=z, cx=.0, cy=.135 * c, pz=1.), dict(xray=(k, float(np.clip((t - 9.2) / .75, 0, 1))))
def shotE(t):
    """10.8-13.6 张开胳膊扫一扫, 扫到肚子响了"""
    b = seg(t, 11.65, 11.75); bo = np.exp(-max(0, t - 11.7) * 2.2) * sin((t - 11.7) * 17) * b; tk = win(t, 12.55, 12.7, 13.3, 13.5); mp = (-.05, -.08, jump(t, 11.68, .05, .3)); sp_ = seg(t, 10.7, 10.95) - .55 * seg(t, 12.3, 12.6); hd = [mixp((q * .20, -.28, .50), (q * .57, -.14, .73 + .02 * sin(t * 7 + q)), sp_) for q in (-1, 1)]
    if t > 12.3: hd = [mixp(hd[i], ((i * 2 - 1) * .13, -.345, .55 + .01 * sin(t * 9)), seg(t, 12.3, 12.65)) for i in (0, 1)]
    m = dict(t=t, pos=mp, hands=hd, smile=lerp(.8, -.6, b * (1 - seg(t, 12.5, 12.7))), mouth=.8 * b * (1 - seg(t, 12.1, 12.3)) + .7 * tk * talk(t), lid=mixp((.80, -.66), (1.15, -.9), b * (1 - seg(t, 12.6, 12.9))), look=(-.6 * (1 - b) - .1 * seg(t, 12.5, 12.7), -.5 * (1 - b) - .75 * b * (1 - seg(t, 12.4, 12.6)) + .2 * seg(t, 12.5, 12.7)), hy=-.16 * (1 - b), hp=.14 * b * (1 - seg(t, 12.4, 12.6)), squash=.05 + .028 * bo, noblink=t < 12.8, ht=.03 * sin(t * 4))
    if t > 13.0: m['eyes'] = 'happy'
    s = dict(t=t, pos=(.44, .55, 0), smile=-1, lid=(.38, -.5), hands=ARM(0), look=(-.8, -.4), hy=-.25, hp=.04, ht=.0); rollup(s, t, 12.6, 13.2, 14, 14.1, -1)
    u = np.clip((t - 10.8) / .95, 0, 1); w = A(-.20 + .10 * sin(u * 9) + .10 * u, -.50, lerp(.80, .56, smooth(0, 1, u))); w = A(*mixp(w, (-.12 + .008 * sin(t * 50) * (t < 12.2), -.50, .56), b)); w = A(*mixp(w, (-1.25, -.50, .62), seg(t, 12.4, 12.85)))
    return 'security', s, m, dict(zoom=1.12 + .08 * b + .01 * (t - A4), cx=-.004, cy=-.01 - .01 * b, pz=1.), dict(pack=1, wand=(w, b * (1 - seg(t, 12.3, 12.4)) * (sin(t * 26) > -.3)))
def shotF(t):
    """13.6-20 牵着手往前走: 镜头不动, 两只猫从大厅远处一步步走近 (镜头跟着退会像原地踏步)"""
    V, LS, LM = .62, .36, .27; d = V * (t - A5); Y = WY - d; bs, ss = bobs(d, LS, .016); bm, sm = bobs(d + .06, LM, .016); q = sin(t * 5.2); tk, ts = win(t, 13.9, 14.05, 15.2, 15.35), win(t, 15.55, 15.65, 16.2, 16.3); sp, mp = (.27, .02, bs), (-.36, -.03, bm); hold = A(-.075 + .004 * q, -.14 + .035 * ss, .665 + .4 * bm); joy = seg(t, 17.6, 17.8); g = win(t, 16.9, 17.3, 19.0, 19.4)
    m = dict(t=t, pos=mp, lean=.014 * sm, feet=gait(d + .06, LM, .065), smile=1, hy=.34, hp=-.22, ht=.02 * q + .06 * joy, look=(.6, .6), mouth=.7 * tk * talk(t) + .45 * win(t, 18.2, 18.4, 25, 26), lid=(.86, -.70), hands=[(-.27, -.12 - .05 * sm, .46), locp(hold + A(-.012, -.02, -.02), mp, 0, .014 * sm)])
    if joy > .5: m['eyes'] = 'happy'
    s = dict(t=t, pos=sp, lean=.010 * ss, feet=gait(d, LS, .085), smile=lerp(-1, .35, seg(t, 17.2, 17.7)), lid=mixp((.38, -.5), (.44, -.42), g), look=(-.8 * (tk + g) + .5 * ts, -.55 * (tk + g) + .3 * ts), hy=-.20 * (tk * .7 + g) + .14 * ts, hp=.06 * g, mouth=.5 * ts * talk(t), hands=[locp(hold + A(.02, .02, .035), sp, 0, .010 * ss), (.47, .08, .905)])
    for D in (s, m): D['pos'] = (D['pos'][0], D['pos'][1] + Y, D['pos'][2])
    return 'walk', s, m, dict(zoom=1. + .004 * (t - A5), cx=0., cy=0., pz=1.), dict(pack=1, bag=1, case=(.74, .12 + Y), sw=sm)
# ---------------------------------------------------------------- 道具
def ribbon(c, n, w, th):
    """扁带子: 中心线 c, 外法线 n"""
    c = np.asarray(c, 'f8'); t = norm(np.gradient(c, axis=0)); n = norm(n - (n * t).sum(-1, keepdims=True) * t); b = np.cross(t, n); a = np.arange(10) / 10 * 2 * pi; ca, sa = np.cos(a), sin(a); ca, sa = np.sign(ca) * abs(ca) ** .5, np.sign(sa) * abs(sa) ** .7; return (c[:, None] + w / 2 * ca[:, None] * b[:, None] + th / 2 * sa[:, None] * n[:, None]).reshape(-1, 3)
def spline(P, n):
    P = np.asarray(P, 'f8'); P = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; u = np.linspace(0, len(P) - 3 - 1e-6, n); i = u.astype(int); f = (u - i)[:, None]; a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def torso(cat, off):
    k = cat.k; hz, nz, b, c = k['hip'], k['neck'], k['belly'], k['chest']; th = nz - hz; return lambda p: smin(ell(p, (0, 0, hz + th * .30), (b, b * .92, th * .50)), ell(p, (0, .01, hz + th * .74), (c, c * .88, th * .42)), .12) - off
def hit(f, p, d):
    p = A(*p); d = norm(A(*d))
    for _ in range(80): p = p + d * .8 * max(float(f(p[None])[0]), 0)
    return p
def emo(e, z):
    q = Image.new('RGBA', (140, 140)); ImageDraw.Draw(q).text((70, 70), e, font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109), embedded_color=True, anchor='mm'); return q.resize((z, z), Image.LANCZOS)
def xrayimg():
    """X 光屏幕: 背包轮廓里全是吃的"""
    W_, H_ = 2000, 620; im = Image.new('RGB', (W_, H_), (214, 230, 228)); d = ImageDraw.Draw(im, 'RGBA'); x0 = 1000
    d.rounded_rectangle([x0 + 60, 70, x0 + 940, 590], 120, fill=(255, 196, 120, 150), outline=(214, 120, 40), width=14); d.arc([x0 + 400, 10, x0 + 600, 150], 180, 360, fill=(214, 120, 40), width=16); d.rounded_rectangle([x0 + 100, 400, x0 + 900, 575], 60, outline=(214, 130, 50, 200), width=8)
    def tint(e, z, c, x, y, r=0): a = np.asarray(emo(e, z).convert('RGBA')).astype('f4'); l = a[..., :3].mean(-1, keepdims=True) / 255; o = np.concatenate([A(*c) * (.45 + .75 * l), a[..., 3:] * .92], -1).clip(0, 255).astype('u1'); q = Image.fromarray(o).rotate(r, expand=True, resample=Image.BICUBIC); im.paste(q, (x0 + x, y), q)
    for e, z, c, x, y, r in (('🐟', 230, (240, 120, 30), 120, 90, 20), ('🐟', 210, (240, 130, 40), 300, 120, -15), ('🥫', 190, (40, 110, 220), 520, 95, 8), ('🥫', 180, (40, 120, 220), 690, 130, -10), ('🍗', 200, (230, 110, 30), 150, 290, 0), ('🥛', 180, (50, 160, 90), 350, 300, 5), ('🍊', 170, (240, 140, 30), 520, 310, 0), ('🍪', 170, (60, 170, 100), 680, 320, 0), ('🐟', 190, (240, 120, 30), 200, 430, 10), ('🧣', 180, (240, 150, 50), 420, 440, 0), ('🥫', 160, (40, 110, 220), 620, 445, 12)): tint(e, z, c, x, y, r)
    return im
class Props:
    def __init__(s, son, mom, n=1.):
        s.son, s.mom = son, mom; hid = s.hid = {}; reg = lambda k, ds: hid.setdefault(k, group([getattr(o, 'o', o) for o in ds]))
        gold = mat('gold', (.95, .68, .28), rough=.22, spec=.8); gold.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .9; steel = mat('stl', (.66, .68, .70), rough=.28); steel.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .9; blk = mat('blk', (.035, .038, .045), rough=.55); grey = mat('gry', (.50, .52, .55), rough=.4, coat=.2)
        # ---- 粉色小挎包
        pk = mat('pbag', (.93, .42, .50), rough=.38, spec=.5, coat=.25); pk2 = mat('pbag2', (.86, .34, .43), rough=.36, spec=.5, coat=.25)
        reg('bag', [solid(lambda p: rbox(p, (0, 0, .062), (.092, .034, .062), .022), (-.11, -.05, -.01), (.11, .05, .14), .0055, pk), solid(lambda p: rbox(p, (0, -.008, .088), (.096, .036, .040), .018), (-.11, -.06, .03), (.11, .05, .14), .0055, pk2), box(gold, (0, -.047, .058), (.030, .010, .034), .005), *[obj(lathe([(.010, -.003), (.014, 0), (.010, .003), (.006, 0), (.010, -.003)], gold, 16), (q * .094, 0, .112), 0, 1, 0, pi / 2) for q in (-1, 1)]])
        # ---- 背包: 正面朝 -y
        cv = mat('cv', (.085, .095, .12), rough=.75, sheen=.3); cv2 = mat('cv2', (.12, .135, .17), rough=.7, sheen=.3); bd = Image.new('RGB', (300, 300), (240, 170, 60)); ImageDraw.Draw(bd).ellipse([10, 10, 290, 290], fill=(252, 236, 200)); e = emo('🐾', 190); bd.paste(e, (55, 55), e); w = np.linspace(0, pi, 14)
        reg('packg', [solid(lambda p: rbox(p, (0, 0, .20), (.150, .078, .20), .065), (-.18, -.10, -.02), (.18, .10, .42), .010, cv), solid(lambda p: rbox(p, (0, -.075, .125), (.120, .032, .095), .030), (-.15, -.13, .01), (.15, -.02, .25), .008, cv2), Mesh('hd', tube(np.stack([.045 * np.cos(w), w * 0, .395 + .045 * sin(w)], -1), .009, 8), tubef(14, 8), blk), Mesh('zip', tube(np.stack([.112 * np.cos(w), w * 0 - .080, .245 + .10 * sin(w)], -1), .0035, 6), tubef(14, 6), steel), box(steel, (0, -.110, .185), (.16, .004, .006)), box(cv2, (0, -.111, .115), (.075, .008, .075), .008, tmat(bd, rough=.6))])
        # ---- 粉色行李箱
        cs = mat('case', (.93, .60, .62), rough=.30, coat=.5); L = [solid(lambda p: rbox(p, (0, 0, .33), (.165, .100, .265), .035), (-.19, -.12, .04), (.19, .12, .62), .010, cs)]; L += [box(mat('case2', (.84, .48, .52), rough=.35), (x, -.101, .33), (.012, .008, .43), .003) for x in (-.10, -.05, 0, .05, .10)]; L += [box(steel, (q * .07, .05, .74), (.012, .012, .32)) for q in (-1, 1)] + [box(blk, (0, .05, .90), (.17, .026, .026), .010)] + [obj(lathe([(0, -.012), (.032, -.012), (.032, .012), (0, .012)], blk, 18), (x, y, .034), 0, 1, 0, pi / 2) for x in (-.12, .12) for y in (-.07, .07)]; reg('case', L)
        # ---- 奶茶: 透明杯, 茶会越喝越少
        cl = mat('clr', (.96, .95, .92), rough=.06, spec=.7, alpha=.20); ld = mat('lid', (.98, .97, .95), rough=.15, coat=.6); wl = Image.new('RGB', (900, 200), (250, 236, 214)); d = ImageDraw.Draw(wl); [d.text((x, 100), '喵喵奶茶', font=F(96), fill=(196, 60, 54), anchor='mm') for x in (0, 450, 900)]
        s.cup = reg('cup', [obj(lathe([(0, 0), (.042, 0), (.055, .155)], cl, 36)), obj(lathe([(.058, .152), (.060, .162), (.052, .168), (0, .172)], ld, 36)), obj(lathe([(.0475, .058), (.0508, .100)], mat('x', (1, 1, 1)), 36, label=(tmat(wl, rough=.5), .058, .100))), Mesh('straw', tube(np.array([[0, .004 - .02 * q, .01 + .28 * q] for q in np.linspace(0, 1, 6)]), .0065, 10, (1, 0, 0)), tubef(6, 10), mat('straw', (.92, .22, .30), rough=.3))]); s.tea = obj(lathe([(0, .002), (.0405, .002), (.0525, 1.), (0, 1.)], mat('tea', (.74, .47, .27), rough=.2, coat=.6), 36)); s.tea.parent = s.cup; pr = mat('pearl2', (.05, .02, .015), rough=.2, coat=1); s.prl = []
        for i in range(14): a = R.random() * 6.28; o = obj(lathe([(0, .0075), (.0065, .004), (.0075, 0), (.0065, -.004), (0, -.0075)], pr, 10), (.036 * np.cos(a), .036 * sin(a), .010 + .016 * R.random())); o.parent = s.cup; s.prl.append(o)
        # ---- 安检员的手 (深蓝袖子 + 白手套), 沿 -x 伸出
        nv = mat('navy', (.035, .06, .15), rough=.8, sheen=.3); gv = mat('glove', (.93, .92, .89), rough=.75, sheen=.2)
        def paw(p):
            d = smin(cap(p, (.16, 0, 0), (.03, 0, 0), .040, .046), ell(p, (-.03, 0, 0), (.070, .030, .056)), .03)
            for j in range(4): d = smin(d, cap(p, (-.05, 0, -.042 + .028 * j), (-.120 + .012 * abs(j - 1.6), .0, -.050 + .033 * j), .0165, .0145), .008)
            return smin(d, cap(p, (0, -.01, .045), (-.045, -.020, .088), .019, .015), .012)
        sl = lambda p: cap(p, (.17, 0, 0), (1.2, 0, 0), .062, .092); pat = [box(gold, (.215 + i * .03, 0, 0), (.010, .137, .137), .06) for i in ()]
        reg('arm', [solid(paw, (-.17, -.07, -.10), (.22, .07, .13), .006, gv), solid(sl, (.08, -.12, -.12), (1.3, .12, .12), .014, nv), Mesh('cf', tube(np.array([[.125, 0, 0], [.150, 0, 0]]), .069, 24, (0, 0, 1)), tubef(2, 24), gold)] + pat)
        fist = lambda p: smin(cap(p, (.16, 0, 0), (.03, 0, 0), .038, .042), min_(p), .02)
        def min_(p):
            d = ell(p, (-.01, 0, 0), (.055, .046, .050))
            for j in range(4): d = smin(d, cap(p, (.018, -.030, -.036 + .024 * j), (-.030, -.034, -.036 + .024 * j), .0135, .0135), .006)
            return d
        reg('arm2', [solid(fist, (-.09, -.08, -.08), (.22, .08, .08), .006, gv), solid(sl, (.08, -.12, -.12), (1.3, .12, .12), .014, nv)])
        s.led = mat('led', (1, .06, .04), emit=0); yl = mat('ylw', (.95, .74, .10), rough=.4); reg('wand', [solid(lambda p: rbox(p, (.13, 0, 0), (.080, .016, .062), .015), (.03, -.03, -.08), (.23, .03, .08), .006, blk), solid(lambda p: rbox(p, (.13, -.012, 0), (.058, .010, .042), .008), (.05, -.03, -.06), (.21, .01, .06), .005, yl), box(s.led, (.13, -.024, 0), (.050, .006, .030), .003), solid(lambda p: cap(p, (.06, 0, 0), (-.10, 0, 0), .020, .021), (-.14, -.04, -.04), (.10, .04, .04), .006, blk)])
        # ---- 传送带桌 + 托盘
        def tray(w, dd): return [solid(lambda p: np.maximum(rbox(p, (0, 0, .030), (w / 2, dd / 2, .034), .020), -rbox(p, (0, 0, .062), (w / 2 - .016, dd / 2 - .016, .048), .014)), (-w / 2 - .02, -dd / 2 - .02, -.015), (w / 2 + .02, dd / 2 + .02, .075), .006, grey)]
        s.t1, s.t2 = reg('t1', tray(.60, .40)), reg('t2', tray(.46, .40)); tb = [box(blk, (0, -.60, TZ - .02), (4, .56, .03)), box(steel, (0, -.90, TZ - .06), (4, .05, .13), .012), box(steel, (0, -.31, TZ - .03), (4, .03, .07), .01), box(mat('pn', (.60, .64, .69), rough=.35, coat=.3), (0, -.88, .26), (4, .03, .53))]
        tb += [obj(lathe([(.022, -.27), (.022, .27)], steel, 16), (x, -.60, TZ - .010), 0, 1, pi / 2) for x in np.arange(-1.6, 1.61, .10)]; tb += [box(mat('bl', (.10, .30, .62), rough=.4), (0, -.90, .485), (4, .02, .035)), box(mat('bl2', (1, 1, 1)), (.0, -.905, .335), (.84, .02, .188), 0, tmat(signimg('请把物品放入托盘', '', (24, 78, 150), 2100, 470), emit=.25))]; reg('table', tb)
        im = Image.new('RGB', (360, 500), (112, 22, 34)); d = ImageDraw.Draw(im); d.text((180, 90), '喵星护照', font=F(66), fill=(240, 200, 110), anchor='mm'); d.text((180, 430), 'PASSPORT', font=F(44), fill=(240, 200, 110), anchor='mm'); d.ellipse([90, 160, 270, 340], outline=(240, 200, 110), width=8); e = emo('🐾', 120); g_ = Image.new('RGB', e.size, (240, 200, 110)); im.paste(g_, (120, 188), e)
        def flat(w, h, th, m, img): b = box(m, (0, 0, th / 2), (w, h, th), .003); q = quad([(-w / 2 + .003, -h / 2 + .003, th + .001), (w / 2 - .003, -h / 2 + .003, th + .001), (w / 2 - .003, h / 2 - .003, th + .001), (-w / 2 + .003, h / 2 - .003, th + .001)], tmat(img, rough=.45)); return [b, q]
        reg('pport', flat(.105, .145, .012, mat('pp', (.30, .02, .05), rough=.5), im)); li = Image.new('RGB', (900, 640), (196, 200, 206)); e = emo('🐱', 170); a_ = np.asarray(e).copy(); a_[..., :3] = 120; e = Image.fromarray(a_); li.paste(e, (365, 235), e); reg('lap', flat(.29, .205, .016, steel, li))
        reg('key', [Mesh('rg', tube(np.array([[.018 * np.cos(a), .018 * sin(a), .004] for a in np.linspace(0, 2 * pi, 20)]), .0022, 6, (0, 0, 1)), tubef(20, 6), steel), box(gold, (.040, .004, .004), (.050, .010, .005), .002), box(gold, (.035, -.016, .004), (.044, .009, .005), .002), solid(lambda p: smin(ell(p, (-.045, 0, .010), (.028, .016, .010)), ell(p, (-.078, 0, .010), (.012, .020, .006)), .012), (-.10, -.03, -.005), (-.01, .03, .025), .003, mat('fish', (.98, .50, .16), rough=.35, coat=.6))])
        # ---- X 光机
        cr = mat('mc', (.76, .73, .67), rough=.35, coat=.3); X = [box(cr, (q * .50, .755, .575), (.24, 1.49, 1.15), .02) for q in (-1, 1)] + [box(cr, (0, .75, 1.32), (1.24, 1.5, .34), .04), box(blk, (0, 1.45, .90), (.8, .04, .7)), box(blk, (0, -1.2, TZ - .02), (.72, 5.4, .04)), box(mat('pn2', (.72, .75, .78), rough=.35, coat=.3), (0, -1.2, .29), (.86, 5.4, .56), .02)] + [box(steel, (q * .40, -1.2, TZ + .005), (.05, 5.4, .06), .012) for q in (-1, 1)]
        X += [box(cr, (0, -.02, 1.30), (.90, .03, .20), .01, tmat(signimg('请勿伸爪', '🐾', (226, 150, 30), 1300, 290), emit=.35)), obj(lathe([(0, .10), (.030, .095), (.042, .05), (.042, 0)], mat('orl', (1, .34, .06), emit=3), 24), (-.50, .15, 1.49)), box(blk, (0, .20, 1.53), (.10, .10, .12)), box(blk, (0, .17, 1.80), (.80, .06, .53), .02)]; s.scr = quad([(-.37, .135, 1.565), (.37, .135, 1.565), (.37, .135, 2.035), (-.37, .135, 2.035)], tmat(xrayimg(), emit=.42, rough=.6, spec=.1, rep=(.5, 1))); s.map = next(n_ for n_ in s.scr.data.materials[0].node_tree.nodes if n_.type == 'MAPPING'); reg('xray', X + [s.scr]); s.fl = []
        for i in range(9): o = obj(sets.boxd(mat('flp', (.05, .05, .055), rough=.6)), (-.31 + i * .0775, .01, 1.15)); o.parent = hid['xray']; s.fl.append(o)
        # ---- 带子: 在休息姿势的身体上找好位置, 每帧跟着身体走
        f = torso(mom, .036 + .012); P_ = [hit(f, (.115, .02, 1.2), (0, 0, -1))] + [hit(f, (lerp(.115, -.195, u), -.6, lerp(.775, .46, u)), (0, 1, 0)) for u in np.linspace(0, 1, 9)]; c = spline(P_, 40); s.xb = ribbon(c, grad(f, c), .020, .007); s.st = Mesh('strap', s.xb, tubef(40, 10), pk2)
        s.lps = Mesh('loop', np.zeros((600, 3)), tubef(60, 10), pk2); f = torso(son, .044 + .010); s.ps = []
        for q in (-1, 1): P_ = [A(q * .10, .17, 1.17), hit(f, (q * .105, .03, 1.6), (0, 0, -1))] + [hit(f, (q * lerp(.108, .150, u), -.6, lerp(1.16, .84, u)), (0, 1, 0)) for u in np.linspace(0, 1, 7)] + [hit(f, (q * .6, .02, .76), (-q, 0, 0))]; c = spline(P_, 44); v = ribbon(c, grad(f, c), .046, .014); s.ps.append((v, Mesh('ps', v, tubef(44, 10), cv2)))
        bc = [sum(v_[i * 10:(i + 1) * 10].mean(0) for i in (24,)) for v_, _ in s.ps]; s.bk = [obj(sets.boxd(steel), tuple(b_), 0, (.052, .012, .020)) for b_ in bc]; s.bc = bc
        s.cats = None
    def show(s, k, M=None):
        s.hid[k].matrix_world = Matrix(np.asarray(M).tolist()) if M is not None else Matrix.Translation((0, 0, -50))
    def place(s, st, S, M, P, t):
        w3 = lambda c, p: c.world(c.body(np.array([p], 'f8')))[0]; Tr = lambda p, r=np.eye(3): np.block([[np.asarray(r), A(*p)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); far = A(0, 0, -50)
        for k in s.hid: s.show(k)
        son, mom = s.son, s.mom; yw = lambda D: rot(D.get('yaw', 0)) @ rot(0, 0, D.get('lean', 0))
        w = 'bag' in P; s.st.set(mom.world(mom.body(s.xb)) if w else s.xb + far)
        if w: sw = .10 * sin(t * 4.2) * (1 if 'sw' in P else .15); s.show('bag', Tr(w3(mom, (-.245, -.165, .335)), yw(M) @ rot(-.55, 0, .10 + sw)))
        w = 'pack' in P
        for (v, m_), b_, c_ in zip(s.ps, s.bk, s.bc): m_.set(son.world(son.body(v)) if w else v + far); b_.location = son.world(son.body(c_[None]))[0] if w else far
        if w: s.show('packg', Tr(w3(son, (0, .265, .78)), yw(S) @ rot(pi)))
        if 'case' in P: x, y = P['case']; s.show('case', Tr((x, y, 0), rot(.0)))
        if 'cup' in P: c, lv, u = P['cup']; r = yw(M) @ rot(0, lerp(.10, -.40, u)); c = mom.world(np.array([c]))[0]; c = mixp(c, mom.suckp + A(0, -.006, .004) - r @ A(0, -.016, .29), u ** 3); s.show('cup', Tr(c, r)); s.tea.scale = (1, 1, max(.012, .148 * lv))
        def aim(k, h, e): a = norm(A(*e) - A(*h)); b = norm(np.cross(A(0, 0, 1), a)); s.show(k, Tr(h, np.stack([a, b, np.cross(a, b)], -1)))
        if P.get('arm'): aim('arm', *P['arm'])
        if 'wand' in P: h, on = P['wand']; h = h + A(-.12, 0, 0); s.show('wand', Tr(h, rot(0, 0, -.10))); aim('arm2', h + A(-.05, 0, .005), h + A(-.9, .10, -.22)); next(n for n in s.led.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = 9 * on
        s.lps.set(np.zeros((600, 3)) + far)
        if 'table' in P:
            s.show('table', np.eye(4)); s.show('t1', Tr(T1 + A(0, 0, .006))); s.show('t2', Tr(T2 + A(0, 0, .006 + .012 * P['bump']))); s.show('packg', Tr(P['packat'] + A(0, 0, .010 * P['bump']), rot(.06)))
            up, fw = P['bagfree']; h = mom.hand; mid = (h[0] + h[1]) / 2; tl = T1 + A(-.17, .055, .032); b0 = A(-.30, -.36, lerp(.52, .74, up)); bg = A(*mixp(b0, tl, fw)) + A(0, 0, .10 * sin(pi * fw)); s.show('bag', Tr(bg, rot(.10 * fw))); r0, r1 = [bg + A(q * .096, 0, .112) for q in (-1, 1)]; dn = seg(t, 6.25, 6.6); tp = mid + A(0, lerp(.26, .02, seg(t, 5.5, 5.8)), lerp(.10, .30, up) * (1 - .8 * fw)); hh = [mixp(h[0] + A(0, -.02, .02), bg + A(-.10, -.02, .15), dn), mixp(h[1] + A(0, -.02, .02), bg + A(.10, -.02, .15), dn)]; hh = [mixp(hh[0], bg + A(-.125, -.03, .03), dn), mixp(hh[1], bg + A(.125, -.03, .03), dn)]; tp = mixp(tp, bg + A(0, -.075, .012), dn); c = spline([r0, hh[0], tp, hh[1], r1], 60); s.lps.set(ribbon(c, np.tile(A(0, -1., .3), (60, 1)), .018, .006))
            pa, ka = P['ph']
            if P['pport'] is not None: q = P['pport']; s.show('pport', Tr(pa if q > .99 else h[0] + (pa - (pa + A(0, .03, .05))) * 1. + A(0, -.03, .02 * (1 - q)), rot(.18) @ rot(0, .9 * (1 - q))))
            if P['key'] is not None: q = P['key']; s.show('key', Tr(ka if q > .99 else h[1] + A(0, -.03, -.06), rot(-.4) @ rot(0, 1.2 * (1 - q)) * 1.))
            if P['lap'] is not None: p, q = P['lap']; s.show('lap', Tr(p, rot(-.05) @ rot(0, 1.35 * (1 - q))))
        if 'xray' in P:
            k, u = P['xray']; s.show('xray', np.eye(4)); y2 = -1.15 + .95 * k; y1 = y2 - .75; Tz = lambda y: A(0, y, TZ + .012); s.show('t2', Tr(Tz(y2))); s.show('packg', Tr(Tz(y2) + A(0, 0, .02), rot(.10))); s.show('bag', Tr(Tz(y1) + A(-.17, .06, .02), rot(.1)))
            if y1 < -.1: s.show('t1', Tr(Tz(y1))); s.show('lap', Tr(Tz(y1) + A(.13, .02, .02))); s.show('pport', Tr(Tz(y1) + A(-.17, -.10, .02), rot(.2)))
            for i, o in enumerate(s.fl):
                x = -.31 + i * .0775; e = max(0, y2 + .16) if abs(x) < .23 else 0; a = min(1.15, e * 3.2) * (1 - .8 * seg(y2, .35, .6)) + .03 * sin(t * 9 + i); o.matrix_world = Matrix.Translation((x, .01, 1.16)) @ Matrix.Rotation(-a if 0 else a, 4, 'X') @ Matrix.Translation((0, 0, -.27)) @ Matrix.Diagonal((.074, .008, .54, 1))
            s.map.inputs['Location'].default_value = (.5 * (u * u * (3 - 2 * u)) , 0, 0)
# ---------------------------------------------------------------- 背景
def hall():
    sets.airport()
    hang('安检', '🛂', (24, 84, 160), -.62, 4.2, 2.62, .92, .37, 4.2); hang('Security', '', (24, 84, 160), .62, 4.6, 2.62, .95, .30, 4.2)
    me = mat('pst', (.10, .10, .12), rough=.3, coat=.5); bl = mat('blt', (.10, .32, .70), rough=.5)
    for y in (2.2, 3.6):
        xs = (-1.05, -.35, .35, 1.05)
        for x in xs: obj(lathe([(0, .02), (.13, .02), (.14, 0)], me, 24), (x, y, 0)); obj(lathe([(.025, 0), (.025, .88), (.036, .89), (.036, .96), (0, .97)], me, 20), (x, y, 0))
        for a, b in ((-1.05, -.35), (.35, 1.05)): box(bl, ((a + b) / 2, y, .90), (b - a, .006, .055))
def walkhall():
    sets.airport()
    for o in list(bpy.data.objects):
        x, y, z = o.location
        if .8 < x < 1.6 and 2.5 < y < 3.45 and z < 1.1: bpy.data.objects.remove(o)   # 挡路的行李箱
        elif x < -1 and 1.8 < y < 2: bpy.data.objects.remove(o)   # 左前方的绿植会和猫前后穿帮
        elif o.type == 'MESH': o.location.y -= WOFF
for n_ in ('security', 'belt', 'xray'): sets.SETS[n_] = hall
sets.SETS['walk'] = walkhall
