"""08 带妈妈去海边 (15 秒): 累不累? 不累! -> 渴不渴? 不渴! -> 上来, 我背你. 不用! -> 夕阳里背着走: 妈重不重? 不重。 (儿子也学会说反话了)
妈妈在左, 儿子在右。"""
from movie import *
import sets, security
from sets import box, lathe, quad, signimg, tile, R
from phone import rbox, solid
B1, B2, B3, END = 3.3, 7.0, 9.8, 15.
MS, RZ = .84, .88      # 妈妈整体缩小; 儿子胳膊自然垂下时手的高度
def restyle():
    """用户 2026-12-31: 儿子高一点、帅一点, 妈妈小一点"""
    import furcat
    furcat.KIND['son'].update(leg=.74, hip=.75, neck=1.45, hs=.315, hx=.93, head=1.725, belly=.190, chest=.172, arm=.56, armr=.056, legr=.080, legx=.098, sh=.158, eye=.195, ex=.40, slant=.21, iris=((.38, .72, .95), (.05, .22, .48)), base=(.60, .63, .69), dark=(.15, .165, .205))
    furcat.KIND['mama'].update(base=(.96, .88, .77), dark=(.74, .55, .39), white=(1., .97, .92), iris=((.42, .22, .07), (.12, .05, .015)))   # 毛色也换: 儿子银灰虎斑蓝眼睛, 妈妈奶茶奶油白
    furcat.JK.update(hood=True, casual=True, body=(.90, .93, .95), rib=(.06, .30, .56), line=(.96, .45, .36))   # 现在穿母子帽衫 (hood); hood=False 就是花衬衫 + 条纹 T 恤
def ml_(w, pos, yaw=0, lean=0): return tuple(A(*locp(w, pos, yaw, lean)) / MS)   # 世界坐标 -> 缩小版妈妈的手
def sea(t): return walkA(t) if t < B1 else drinkB(t) if t < B2 else squatC(t) if t < B3 else carryD(t)
def walkA(t):
    """0-3.3 儿子大包小包走在前面, 妈妈喘着气跟在后面, 嘴上说不累"""
    V, LS, LM = .52, .33, .22; d = V * t; Y = 1.75 - d; bs, ss = bobs(d, LS, .015); bm, sm = bobs(d * .97 + .05, LM, .018); a, b = win(t, .25, .4, 1.1, 1.25), win(t, 1.3, 1.45, 2.75, 2.95); pant = abs(sin(t * 8))
    s = dict(t=t, pos=(.30, Y, bs), lean=.010 * ss, feet=gait(d, LS, .08), smile=-1, lid=(.40, -.5), look=(-.85 * (a + b), -.4 * (a + b)), hy=-.24 * max(a, b), mouth=.5 * a * talk(t), hands=[(-.31, -.13 + .03 * ss, .90), (.43, .08, .91)]); rollup(s, t, 2.55, 3.05, 4, 4.1, -1)
    yes = win(t, 1.3, 1.5, 2.8, 3.0)
    m = dict(t=t, pos=(-.36, Y + .30, bm - .01), lean=.045 * sm, feet=gait(d * .97 + .05, LM, .05), twist=(0, -.06 * (1 - yes)), hoff=(0, -.03 * (1 - yes), -.035 * pant * (1 - yes)), smile=lerp(-.6, 1, yes), mouth=lerp(.35 + .3 * pant, .85 * talk(t), yes), lid=mixp((.42 + .1 * pant, -.40), (.95, -.75), yes), look=(.5 * yes, .5 * yes - .3 * (1 - yes)), hy=.26 * yes, hp=lerp(.13, -.14, yes), ht=.05 * sm, noblink=True, hands=[mixp((-.29, -.16 - .05 * sm, .40), (-.10, -.36, .66 + .02 * sin(t * 16)), yes), (.28, -.16 + .05 * sm, .40)])
    return 'seawalk', s, m, dict(zoom=1.04 + .012 * t, cx=0, cy=0, pz=1.), dict(pack=1, case=(.75, Y + .12), load=1)
def drinkB(t):
    """3.3-7 递椰子: 不渴不渴! 眼睛却一直瞟 -> 一口气吸光 -> 儿子翻白眼"""
    of = seg(t, 3.35, 3.75); no = win(t, 4.05, 4.25, 5.15, 5.35); pk = win(t, 4.75, 4.85, 5.2, 5.35); sip = seg(t, 5.3, 5.62) * (1 - seg(t, 6.45, 6.65)); gu = sin(t * 24) * sip * (t > 5.6); full = seg(t, 5.6, 6.4); sq = .035 * full + .008 * gu; mp = (-.31, -.05, jump(t, 6.62, .03)); sp = (.31, -.09, 0)
    off = A(.36, -.44, .79 + .012 * sin(t * 5)); cup = A(*mixp(mixp((.55, -.40, .84), off, of), (0, -.47 - .02 * sin(pi * sip), 1.003 - 1.15 * sq - .27), seg(t, 5.3, 5.62))); cup = A(*mixp(cup, (0, -.42, .57), seg(t, 6.45, 6.65))); take = seg(t, 5.22, 5.42); w1 = sin(t * 17) * no
    wave = [(-.17 + .05 * w1, -.35, .70), (.08 + .05 * w1, -.37, .74)]; idle = [(-.25, -.14, .43), (.22, -.20, .46)]
    m = dict(t=t, pos=mp, squash=sq, hands=[mixp(mixp(idle[i], wave[i], no), (cup[0] + (i * 2 - 1) * .088, cup[1] - .005, cup[2] + .075), take) for i in (0, 1)], hy=.24 * (1 - no) * (1 - sip) - .20 * no + .10 * pk, hp=-.05 - .03 * sip + .05 * no, ht=.05 * w1 * (1 - sip), look=(.7 * (1 - no) * (1 - take) - .5 * no * (1 - pk) + 1.35 * pk * no, -.35 * (1 - take) * (1 - no) - .5 * pk + (-.7) * sip), lid=(.86, -.7), smile=1, mouth=.8 * no * talk(t) * (1 - pk), noblink=t < 6.45)
    if sip > .97: m['suck'] = True; m['mouth'] = 0
    if sip > .6: m['lid'] = (.95 + .06 * gu, -.75)
    if t > 6.62: m['eyes'] = 'happy'; m['mouth'] = .55 * win(t, 6.62, 6.7, 9, 9.1); m['hp'] = -.08
    rel = seg(t, 5.45, 5.75); q = win(t, 3.35, 3.5, 4.0, 4.1); sl = -.07 * of * (1 - rel); hold = locp(A(*mp) + cup * MS + A(.085, .02, .06), sp, 0, sl); 
    s = dict(t=t, pos=sp, lean=sl, smile=-1, lid=(.40, -.5), look=(-.85, -.5), hy=-.22, hp=.05, mouth=.5 * q * talk(t), hands=[mixp(hold, (-.31, -.08, RZ), rel), (.31, -.08, RZ)]); rollup(s, t, 5.75, 6.45, 9, 9.1, -1)
    lv = 1 - .97 * np.clip((t - 5.6) / .8, 0, 1); k = seg(t, 5.2, 5.6)
    return 'seadrink', s, m, dict(zoom=1.10 + .010 * (t - B1) + .10 * k, cx=-.010 - .012 * k, cy=.004, pz=1.), dict(coco=(cup, sip))
def squatC(t):
    """7-9.8 儿子放下行李蹲下: 上来. 妈妈摆手说走得动, 两条腿直打颤"""
    dn = seg(t, 7.12, 7.6); q = win(t, 7.5, 7.65, 8.3, 8.45); no = win(t, 8.35, 8.55, 9.55, 9.75); bz = -.30 * dn - .02 * jump(t, 7.55, 1, .3); sh = seg(t, 8.3, 8.6) * sin(t * 46) * .016; w1 = sin(t * 17) * no; pat = win(t, 7.75, 7.85, 8.3, 8.45) * abs(sin(t * 13))
    s = dict(t=t, pos=(.23, -.32, bz), knee=(.07 * dn, .24 * dn), feet=((.02 * dn, -bz, -.06 * dn), (.02 * dn, -bz, .06 * dn)), twist=(0, -.12 * dn), smile=-1, lid=(.42, -.5), look=(-.95 * dn, .45 * dn), hy=-.34 * dn, hp=-.06 * dn, ht=-.05 * dn, mouth=.55 * q * talk(t), hands=[mixp((-.31, -.08, RZ), (-.38, .10 + .02 * pat, .93 + .05 * pat), dn), mixp((.31, -.08, RZ), (.38, .10, .93), dn)]); rollup(s, t, 8.95, 9.45, 10, 10.1, -1)
    m = dict(t=t, pos=(-.35, .10, .004 * abs(sin(t * 46)) * no), lean=.02 * w1, feet=((0, 0, sh), (0, 0, -sh)), smile=lerp(.5, 1, no), mouth=.5 * win(t, 7.55, 7.7, 8.1, 8.3) + .85 * no * talk(t), lid=mixp((1.0, -.78), (.80, -.66), no), hy=.22, hp=.10 * (1 - no) - .03, ht=.06 * w1, look=(.75, -.6 * (1 - no) - .1), noblink=t < 9, hands=[mixp((-.27, -.13, .44), (-.20 + .06 * w1, -.35, .72), no), mixp((.27, -.13, .44), (.09 + .06 * w1, -.37, .76), no)])
    return 'seasquat', s, m, dict(zoom=1.06 + .012 * (t - B2) + .05 * seg(t, 8.2, 8.7), cx=0, cy=-.005, pz=1.), dict(packat2=(.70, .10), case=(.68, .55))
def carryD(t):
    """9.8-15 夕阳里背着妈妈, 从远处一步步走近 (镜头不动)"""
    V, L = .50, .34; d = V * (t - B3); Y = 2.35 - d; b, ss = bobs(d, L, .020); q = sin(t * 4.6); a, c = win(t, 10.15, 10.3, 11.3, 11.45), win(t, 11.75, 11.85, 12.35, 12.5); joy = seg(t, 12.6, 12.9); eff = 1 - seg(t, 12.5, 13.0); gl = win(t, 10.5, 10.7, 11.5, 11.7)
    sp = (.13, Y, b - .02); ln = .022 * ss; mp = (-.06, Y + .27, b + .80 + .006 * q); ml = -.27 + .016 * ss
    s = dict(t=t, pos=sp, lean=ln, feet=gait(d, L, .08), twist=(0, -.05), hoff=(.05, -.03, 0), ht=.07 + .012 * q, hp=.05 * eff - .05 * joy, hy=-.10 * gl + .05, smile=lerp(-1, .55, seg(t, 12.9, 13.5)), lid=mixp((.34, -.46), (.42, -.42), joy), look=(-.7 * gl + .45 * c, -.1 * gl + .45 * c), mouth=.45 * c * talk(t), hands=[(-.32, -.15, .93), (.32, -.15, .93)])
    hd = [A(*sp) + A(-.085, -.275, 1.20), A(*sp) + A(.085, -.28, 1.17)]
    m = dict(t=t, pos=mp, lean=ml, elb=(.05, -.10, .22), feet=((-.50, .10, -.20), (-.62, -.12, .50)), smile=1, lid=(.86, -.70), hy=.16 + .10 * a, hp=-.05, ht=.20 + .02 * q, hoff=(-.05, -.16, .0), look=(.75 * a + .2, .1 * a), mouth=.7 * a * talk(t) + .35 * joy, hands=[ml_(h, mp, 0, ml) for h in hd])
    if joy > .5: m['eyes'] = 'happy'
    return 'seadusk', s, m, dict(zoom=1.03 + .004 * (t - B3), cx=0, cy=0, pz=1.), dict()
jump = security.jump
# ---------------------------------------------------------------- 道具
class Props(security.Props):
    def __init__(s, son, mom, n=1.):
        super().__init__(son, mom, n); g = mat('coco', (.36, .58, .13), rough=.38, spec=.5, coat=.35); w = mat('cocow', (.97, .95, .88), rough=.6); wt = mat('cocowt', (.85, .90, .86), rough=.08, coat=.8); st = mat('cstraw', (.95, .22, .34), rough=.3); y = mat('cumb', (1., .74, .16), rough=.6); r = mat('cumb2', (.95, .30, .36), rough=.6)
        f = lambda p: np.maximum(ell(p, (0, 0, .090), (.092, .092, .098)), p[..., 2] - .160); L = [solid(f, (-.11, -.11, -.02), (.11, .11, .19), .006, g), obj(lathe([(.062, .158), (.060, .166), (.044, .166), (.042, .154), (0, .154)], w, 32)), obj(lathe([(.0425, .157), (0, .157)], wt, 32)), Mesh('straw', tube(np.array([[0, .004 - .02 * q, .02 + .27 * q] for q in np.linspace(0, 1, 6)]), .0065, 10, (1, 0, 0)), tubef(6, 10), st)]
        L.append(obj(lathe([(.0022, 0), (.0022, .12)], w, 8), (.040, .02, .135), 0, 1, 0, .45)); a = np.linspace(0, 2 * pi, 17); T = np.array([.040, .02, .135]) + rot(0, 0, .45) @ A(0, 0, .12)
        for i in range(8): P_ = [T + rot(0, 0, .45) @ A(.052 * np.cos(q), .052 * sin(q), -.024) for q in (a[2 * i], a[2 * i + 2])]; L.append(Mesh('um', [T, *P_], [(0, 1, 2)], y if i % 2 else r))
        s.hid['coco'] = group([getattr(o, 'o', o) for o in L]); mom.sc = MS
        # 草帽 (妈妈头的局部坐标)
        def lat(prof, n=64): a = np.arange(n) / n * 2 * pi; P_ = np.array(prof); v = np.stack([np.outer(P_[:, 0], sin(a)), -np.outer(P_[:, 0], np.cos(a)), np.repeat(P_[:, 1:], n, 1)], -1).reshape(-1, 3); return v, tubef(len(P_), n)
        cr = [(.02, 1.17), (.20, 1.165), (.36, 1.13), (.45, 1.05), (.49, .92), (.51, .78), (.52, .70)]; br = [(.52 + .46 * u, .70 - .05 * u + .05 * u * u) for u in np.linspace(.06, 1, 12)]; v, f_ = lat(cr + br + [(.985, .675)] + [(.52 + .46 * u, .665 - .05 * u + .05 * u * u) for u in np.linspace(1, .06, 6)]); rr = np.hypot(v[:, 0], v[:, 1]); an = np.arctan2(v[:, 0], v[:, 1]); wv = .5 + .5 * sin(rr * 95 + v[:, 2] * 60) * np.sign(sin(an * 32)); Rt = rot(0, -.20); s.hv = [v @ Rt.T + A(0, .10, .0)]; s.hm = [Mesh('hat', v, f_, mat('straw_', rough=.8, attr=True), A(.93, .72, .40) * (.78 + .30 * wv)[:, None])]
        v, f_ = lat([(.525, .705), (.540, .72), (.532, .80), (.515, .875), (.49, .88)]); s.hv.append(v @ Rt.T + A(0, .10, 0)); s.hm.append(Mesh('band', v, f_, mat('band', (.93, .26, .38), rough=.5)))
        # 儿子额头上的墨镜
        sp_, sf_ = sph(28, 18); s.gv, s.gm = [], []; ln = mat('lens', (.012, .014, .022), rough=.05, spec=.8, coat=1); fr = mat('gfr', (.02, .02, .025), rough=.25, coat=.6); Rg = rot(0, -.62); C = A(0, -.80, .66); w = np.linspace(0, 2 * pi, 33)
        for q in (-1, 1):
            Rq = Rg @ rot(q * .30); c = C + A(q * .29, .055, 0); sup = lambda a, k: np.sign(a) * abs(a) ** k
            s.gv.append((np.stack([sup(sp_[:, 0], .8) * .235, sp_[:, 1] * .05, sup(sp_[:, 2], .8) * .165 - .02 * np.abs(sp_[:, 0])], -1)) @ Rq.T + c); s.gm.append(Mesh('lens', s.gv[-1], sf_, ln)); rim = np.stack([sup(np.cos(w), .8) * .240, 0 * w, sup(sin(w), .8) * .170], -1) @ Rq.T + c; s.gv.append(tube(rim, .022, 8)); s.gm.append(Mesh('rim', s.gv[-1], tubef(33, 8), fr)); u = np.linspace(0, 1, 10)[:, None]; arm = c + Rq @ A(q * .235, 0, .06) + A(q * .42, .75, -.02) * u + A(q * .10, 0, 0) * sin(pi * u); s.gv.append(tube(arm, .020, 8)); s.gm.append(Mesh('tmp', s.gv[-1], tubef(10, 8), fr))
        s.gv.append(tube(np.array([C + Rg @ A(x, -.02 - .03 * (1 - (x / .09) ** 2), .05) for x in np.linspace(-.09, .09, 7)]), .022, 8)); s.gm.append(Mesh('brg', s.gv[-1], tubef(7, 8), fr))
    def place(s, st, S, M, P, t):
        super().place(st, S, M, P, t); Tr = lambda p, r=np.eye(3): np.block([[np.asarray(r), A(*p)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); mom, son = s.mom, s.son
        [m_.set(mom.head(v)) for m_, v in zip(s.hm, s.hv)]; [m_.set(son.head(v)) for m_, v in zip(s.gm, s.gv)]
        if 'coco' in P:
            c, u = P['coco']; r = rot(0, lerp(.06, -.36, u)); c = A(*M['pos']) + A(*c) * MS; c = A(*mixp(c, mom.suckp + A(0, -.006, .004) - r @ A(0, -.016, .29), u ** 3)); s.show('coco', Tr(c, r))
        if 'packat2' in P: x, y = P['packat2']; s.show('packg', Tr((x, y, .0), rot(-.25)))
        if 'load' in P:   # 妈妈的小挎包也在儿子手里
            h = son.hand[0]; sw = .05 * sin(t * 9); b = h + A(sw * .6, -.02, -.34); s.show('bag', Tr(b, rot(-.35, 0, sw))); r0, r1 = b + rot(-.35) @ A(-.094, 0, .112), b + rot(-.35) @ A(.094, 0, .112); top = h + A(0, -.01, -.025); c = security.spline([r0, mixp(r0, top, .55), top, mixp(r1, top, .55), r1], 60); s.lps.set(security.ribbon(c, np.tile(A(0, -1., .1), (60, 1)), .016, .006))
# ---------------------------------------------------------------- 海边栈道
def skyimg(dusk):
    W, H = 2400, 1500; r = np.random.default_rng(5); y = np.linspace(0, 1, H)[:, None, None]; st = [(0, (74, 92, 176)), (.35, (168, 120, 190)), (.62, (250, 138, 128)), (.85, (252, 168, 112)), (1, (255, 196, 128))] if dusk else [(0, (14, 92, 206)), (.45, (44, 140, 232)), (.8, (104, 184, 244)), (1, (164, 214, 246))]
    im = np.concatenate([np.interp(y, [a for a, _ in st], [c[i] for _, c in st]) for i in range(3)], -1); im = np.repeat(im, W, 1); X, Y = np.meshgrid(np.arange(W), np.arange(H)); n = np.zeros((H, W))
    for k, a in ((5, 1.), (11, .55), (24, .3), (55, .16), (120, .08)): n += a * (np.asarray(Image.fromarray((r.random((k, k * 2)) * 255).astype('u1')).resize((W, H), Image.BICUBIC)).astype('f4') / 255 - .5)
    cl = np.zeros((H, W))
    for i in range(15):   # 一团团的云: 平底, 蓬松的顶
        cx, cy, sz = r.uniform(0, W), r.uniform(.42, .93) * H, r.uniform(90, 210); 
        for j in range(9): u = r.uniform(-1, 1); rr = sz * (.55 - .3 * abs(u)) * r.uniform(.7, 1.1); dx, dy = X - cx - u * sz * 1.25, (Y - cy + rr * .35) * 1.5; cl = np.maximum(cl, 1 - (dx * dx + dy * dy) / rr ** 2)
    a = np.clip((cl + n * .75 - .18) / .45, 0, 1)[..., None]; a = a * a * (3 - 2 * a); sh = np.clip(.5 + n[..., None] * .9 + .25, 0, 1); c = (A(255, 176, 150) * (1 - sh) + A(255, 236, 200) * sh) if dusk else (A(206, 224, 242) * (1 - sh) + A(255, 255, 255) * sh); im = im * (1 - a * .88) + c * a * .88
    if dusk: d = np.hypot(X - W * .455, Y - H * .885); im += np.exp(-(d / 330) ** 1.3)[..., None] * A(60, 62, 40); s_ = np.clip((62 - d) / 5, 0, 1)[..., None]; im = im * (1 - s_) + A(255, 250, 214) * s_
    return Image.fromarray(np.clip(im, 0, 255).astype('u1'))
def palm(x, y, s=1., seed=0, bend=.5):
    r = np.random.default_rng(seed); tk = mat('ptk', (.44, .30, .19), rough=.85); u = np.linspace(0, 1, 40); c = np.stack([x + bend * s * u ** 2, y + 0 * u, 3.3 * s * u - .5], -1); rad = s * (.115 - .05 * u + .012 * np.abs(sin(u * 60))); Mesh('ptr', tube(c, rad, 12), tubef(40, 12), tk); T = c[-1]
    for i in range(3): obj(lathe([(0, .09 * s), (.06 * s, .06 * s), (.085 * s, 0), (.06 * s, -.07 * s), (0, -.09 * s)], mat('pco', (.36, .24, .10), rough=.6), 14), tuple(T + A(.10 * np.cos(i * 2.1), .10 * sin(i * 2.1), -.10) * s))
    for i in range(13):
        az = i * 2.4 + r.uniform(-.2, .2); el = r.uniform(.15, .95); L = s * r.uniform(1.35, 1.75); n = 22; w = np.linspace(0, 1, n); h = A(np.cos(az), sin(az), 0); ax = T + h * (L * w * np.cos(el * .6))[:, None] + A(0, 0, 1) * (L * (el * w - 1.05 * w ** 2))[:, None]; sd = np.cross(h, A(0, 0, 1)); V, Fc = [], []; g = tuple(A(.13, .40, .09) * r.uniform(.75, 1.35))
        for j in range(1, n):
            for q in (-1, 1): ll = L * .36 * sin(pi * min(1, w[j] * .86 + .14)) ** .7; k = len(V); p = ax[j]; V += [p - h * .012 * s, p + h * .020 * s, p + sd * q * ll + h * ll * .55 - A(0, 0, ll * .55)]; Fc.append((k, k + 1, k + 2))
        Mesh('leaf', V, Fc, mat('leaf', g, rough=.45, spec=.4)); Mesh('rib', tube(ax, .010 * s, 5), tubef(n, 5), mat('ribm', (.40, .52, .16), rough=.5))
def parasol(x, y, c1, c2, s=1., h=2.1, z0=-.45, tilt=.12):
    wh = mat('ppole', (.94, .93, .90), rough=.4); obj(lathe([(.022, 0), (.022, h)], wh, 12), (x, y, z0)); n = 10
    for i in range(n):
        a = np.linspace(i, i + 1, 5) / n * 2 * pi; rr = np.linspace(0, 1, 7); V = np.array([[s * q * np.cos(b), s * q * sin(b), -.42 * s * q ** 1.8] for q in rr for b in a]) @ rot(0, 0, tilt).T + A(x, y, z0 + h); Fc = [(k * 5 + j, k * 5 + j + 1, k * 5 + j + 6, k * 5 + j + 5) for k in range(6) for j in range(4)]; Mesh('par', V, Fc, mat('pc', c1 if i % 2 else c2, rough=.7))
def stall(x, y, name, ic, c, rz=0.):
    """木头小摊: 条纹棚 + 招牌 + 台面上的椰子"""
    wd = mat('swd', (.62, .40, .22), rough=.6); wh = mat('swh', (.97, .94, .88), rough=.6); col = mat('sc', tuple(A(*c) / 255 * .85), rough=.6); os = [box(col, (0, 0, .45), (.7, 1.9, .9), .02), box(wd, (-.03, 0, .93), (.86, 2.05, .06), .015)] + [box(wd, (a, b, 1.2), (.06, .06, 2.4)) for a in (-.32, .55) for b in (-.92, .92)] + [box(wd, (.55, 0, 1.3), (.04, 1.9, 1.5))]
    for z in np.arange(.18, .85, .16): os.append(box(wh, (-.355, 0, z), (.012, 1.88, .02)))
    for i in range(10): a, b = -1.05 + i * .21, -1.05 + (i + 1) * .21; m = wh if i % 2 else col; os += [quad([(-.72, b, 2.12), (-.72, a, 2.12), (.62, a, 2.62), (.62, b, 2.62)], m), quad([(-.72, b, 1.95), (-.72, a, 1.95), (-.72, a, 2.12), (-.72, b, 2.12)], m)]
    os.append(quad([(-.74, .85, 2.16), (-.74, -.85, 2.16), (-.74, -.85, 2.58), (-.74, .85, 2.58)], tmat(signimg(name, ic, c, 1300, 320), emit=.35, rough=.5))); g = mat('scoco', (.36, .58, .13), rough=.4, coat=.3); cd = lathe([(0, .19)] + [(.09 * sin(a), .095 - .095 * np.cos(a)) for a in np.linspace(2.6, .05, 12)], g, 20)
    for i in range(6): os.append(obj(cd, (-.25 + .2 * (i % 2), -.75 + .13 * i, .96)))
    fr = [((1, .45, .08), .055), ((.98, .80, .12), .06), ((.92, .16, .18), .05)]
    for i in range(12): cc, r_ = fr[i % 3]; os.append(obj(lathe([(0, r_)] + [(r_ * sin(a) + 1e-4, r_ * np.cos(a)) for a in np.linspace(.2, 3.1, 9)], mat('sf', cc, rough=.35, coat=.3), 16), (-.28 + .13 * (i // 4), .25 + .14 * (i % 4), .96 + r_)))
    bpy.context.view_layer.update(); Mx = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz, 4, 'Z')
    for o in os: o.matrix_world = Mx @ o.matrix_basis
def shore(dusk=False):
    lam = bpy.data.lights.new('sun', 'SUN'); lam.energy = 2.4 if dusk else 3.4; lam.angle = .03; lam.color = (1, .62, .34) if dusk else (1, .95, .86); so = bpy.data.objects.new('sun', lam); bpy.context.scene.collection.objects.link(so); from mathutils import Vector; so.rotation_euler = (Vector((.30, -1., -.42)) if dusk else Vector((.55, .55, -1.))).to_track_quat('-Z', 'Y').to_euler(); world((.98, .74, .70) if dusk else (.74, .88, 1), .62 if dusk else .80)
    quad([(-62, 72, -3), (62, 72, -3), (62, 72, 60), (-62, 72, 60)], tmat(skyimg(dusk), emit=.80 if dusk else .95, rough=1, spec=0))
    # 海: 细碎波纹
    m = mat('sea', (.10, .20, .34) if dusk else (.02, .34, .47), rough=.16, spec=.6); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 1.5, 1); no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 5; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .12; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], no.inputs[0]); L.new(no.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); quad([(-62, -12, -.9), (62, -12, -.9), (62, 72, -.9), (-62, 72, -.9)], m)
    # 沙滩在右边, 浪花边
    u = np.linspace(-12, 60, 80); xe = 1.9 + .35 * sin(u * .5) + .012 * np.clip(u, 0, 99) ** 1.75; sd = tmat(tile((244, 218, 168), (242, 214, 164), 2, var=2), rough=.95, bump=40, rep=(1, 1)); V = np.r_[np.c_[xe, u, u * 0 - .93], np.c_[xe + 1.6, u, u * 0 - .62], np.c_[xe * 0 + 60, u, u * 0 - .40]]; Fc = [(k * 80 + j, (k + 1) * 80 + j, (k + 1) * 80 + j + 1, k * 80 + j + 1) for k in (0, 1) for j in range(79)]; Mesh('sand', V, Fc, mat('sand', (.93, .78, .54), rough=.95)); fo = mat('foam', (.98, .99, 1), rough=.8)
    for k, o in enumerate((0, -.55, -1.3)): w = (.16, .08, .05)[k]; x_ = xe + o + .12 * sin(u * 1.7 + k * 2); Mesh('foam', np.r_[np.c_[x_ - w, u, u * 0 - .885], np.c_[x_ + w * (1 + .5 * sin(u * 3)), u, u * 0 - .875]], [(j, 80 + j, 81 + j, j + 1) for j in range(79)], fo)
    # 木栈道
    r = np.random.default_rng(4); pal = [mat('pl%d' % i, tuple(A(.52, .32, .18) * k), rough=.62, spec=.3) for i, k in enumerate((.82, .92, 1., 1.1, 1.2))]
    for y in np.arange(-7, 34, .185): box(pal[r.integers(0, 5)], (0, y, -.03), (3.3, .172, .06), .008)
    [box(pal[0], (x, 13, -.14), (.12, 41, .18)) for x in (-1.6, 1.6)]
    wh = mat('rail', (.96, .95, .92), rough=.45)
    for q, y0 in ((-1, -7), (1, 13.6)):
        for y in np.arange(y0, 33, 1.45): box(wh, (q * 1.55, y, .47), (.09, .09, .94), .012); obj(lathe([(0, .07), (.045, .05), (.06, .01), (.045, -.02), (0, -.02)], wh, 14), (q * 1.55, y, .97)); box(pal[0], (q * 1.55, y, -.6), (.12, .12, 1.1))
        for z in (.84, .55, .26): box(wh, (q * 1.55, (y0 + 33) / 2, z), (.045, 33 - y0, .06), .01)
    # 救生圈 + 灯 + 彩旗
    a = np.linspace(0, 2 * pi, 41); rc, w_ = mat('lbr', (.93, .20, .16), rough=.4, coat=.4), mat('lbw', (.98, .97, .94), rough=.4, coat=.4)
    for y in (2.6, 11.):
        for i in range(8): b_ = np.linspace(i, i + 1, 9) / 8 * 2 * pi; Mesh('lb', tube(np.stack([b_ * 0 - 1.46, y + .23 * np.cos(b_), .56 + .23 * sin(b_)], -1), .058, 12, (1, 0, 0)), tubef(9, 12), rc if i % 2 else w_)
    pm = mat('lpost', (.12, .26, .32), rough=.4, coat=.3); gl = mat('lglow', (1, .86, .58), emit=9 if dusk else 1.2); ys = (3.9, 9.7, 15.5, 21.3); FL = [mat('fg%d' % i, c, rough=.7) for i, c in enumerate(((.95, .26, .30), (1, .76, .16), (.16, .62, .72), (.98, .52, .62), (.98, .96, .92)))]
    for y in ys:
        for q in (-1, 1): obj(lathe([(.07, 0), (.045, .12), (.028, .3), (.024, 2.75), (.05, 2.78)], pm, 16), (q * 1.72, y, 0)); obj(lathe([(0, .27), (.085, .24), (.125, .13), (.085, .02), (.04, 0)], gl, 20), (q * 1.72, y, 2.78))
        w = np.linspace(-1, 1, 23); c = np.stack([w * 1.72, w * 0 + y, 2.76 - .34 * (1 - w ** 2)], -1); Mesh('wr', tube(c, .006, 5), tubef(23, 5), w_)
        for i in range(1, 22, 2): p = c[i]; Mesh('fl', [p + A(-.085, 0, 0), p + A(.085, 0, 0), p + A(0, .02, -.21)], [(0, 1, 2)], FL[(i // 2) % 5])
    stall(2.32, 7.4, '鲜椰子', '🥥', (30, 150, 120)); stall(2.36, 11.2, '烤鱼串', '🐟', (232, 104, 60))
    for i, (x, y, s_, b_) in enumerate(((2.5, 5.2, .98, -.55), (3.4, 9.4, 1.25, -.5), (3.1, 14.5, 1.2, -.7), (5.6, 11, 1.3, .6), (6.0, 18, 1.3, -.6), (8.5, 24, 1.5, .7), (3.9, 1.2, 1.05, .4))): palm(x, y, s_, i, b_)
    for x, y, c1, c2 in ((4.2, 9.8, (.95, .28, .32), (.98, .96, .92)), (5.0, 15.4, (.10, .52, .74), (.98, .96, .92)), (7.2, 14, (1, .74, .18), (.98, .96, .92)), (6.6, 21, (.96, .45, .58), (.98, .96, .92)), (9.5, 19, (.2, .62, .5), (.98, .96, .92))): parasol(x, y, c1, c2, 1.05)
    # 灯塔 + 礁石 + 帆船 + 海鸥
    lx, ly = -9.5, 44; rk = mat('rock', (.34, .31, .32), rough=.95)
    for i in range(16): z = r.uniform(.8, 1.9); obj(lathe([(0, z * .7), (z * .6, z * .5), (z, 0), (z * 1.1, -.6)], rk, 7), (lx + r.uniform(-3, 3), ly + r.uniform(-1.5, 1.5), -1), r.uniform(0, 6))
    for i in range(6): k0, k1 = i / 6, (i + 1) / 6; obj(lathe([(1.0 - .4 * k0, 7 * k0), (1.0 - .4 * k1, 7 * k1)], rc if i % 2 else w_, 28), (lx, ly, 0))
    obj(lathe([(.85, 7), (.85, 7.15), (0, 7.15)], w_, 28), (lx, ly, 0)); obj(lathe([(.42, 7.1), (.42, 8.0)], mat('lhl', (1, .9, .6), emit=7 if dusk else 2), 24), (lx, ly, 0)); obj(lathe([(.62, 8.0), (.3, 8.45), (0, 8.7)], rc, 24), (lx, ly, 0))
    for x, y, s_ in ((-3.6, 40, 1.), (-15, 52, 1.2), (-6.5, 30, .7), (3., 58, 1.2)): obj(lathe([(0, -.15), (.5, -.1), (.62, .28), (0, .28)], w_, 20), (x, y, -.8), 0, (1.7 * s_, .6 * s_, s_)); box(pm, (x, y, .9 * s_), (.05, .05, 3.6 * s_)); Mesh('sail', [A(x + .1, y, -.2), A(x + 1.05 * s_, y, -.1), A(x + .1, y, 2.6 * s_)], [(0, 1, 2)], w_); Mesh('sail', [A(x - .1, y, -.2), A(x - .7 * s_, y, -.1), A(x - .1, y, 2.2 * s_)], [(0, 1, 2)], FL[1])
    for x, y, z, s_ in ((-1.0, 16, 4.2, .5), (-2.2, 18, 4.8, .42), (.5, 21, 5.6, .5), (-3.2, 15, 3.6, .4)): Mesh('gull', [A(x, y, z), A(x - .5 * s_, y, z + .30 * s_), A(x - 1.1 * s_, y, z + .1 * s_), A(x - .5 * s_, y, z + .17 * s_), A(x + .5 * s_, y, z + .30 * s_), A(x + 1.1 * s_, y, z + .1 * s_), A(x + .5 * s_, y, z + .17 * s_), A(x, y, z - .12 * s_)], [(0, 1, 2), (0, 2, 3), (0, 3, 7), (0, 5, 4), (0, 6, 5), (0, 7, 6)], w_)
for n_ in ('seawalk', 'seadrink', 'seasquat'): sets.SETS[n_] = shore
sets.SETS['seadusk'] = lambda: shore(True)
