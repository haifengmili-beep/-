"""08 带妈妈去旅游 (15 秒): 累不累? 不累! -> 妈妈怎么都拧不开瓶盖, 儿子啵一下就开了 (不说话, 全靠动作)
-> 回忆: 小时候拧不开就举起来找妈妈 -> 现在换我来。妈妈在左, 儿子在右。"""
from movie import *
import sets, security
from sets import box, lathe, quad, signimg, tile, tmat, R
from phone import rbox, solid
B1, B2, B3, END = 3.0, 7.2, 11., 15.
MS, RZ, KS = .84, .88, .68      # 妈妈整体缩小; 儿子胳膊自然垂下时手的高度
def restyle():
    """用户 2026-12-31: 儿子高一点、帅一点, 妈妈小一点"""
    import furcat
    furcat.KIND['son'].update(leg=.74, hip=.75, neck=1.45, hs=.315, hx=.93, head=1.725, belly=.190, chest=.172, arm=.56, armr=.056, legr=.080, legx=.098, sh=.158, eye=.195, ex=.40, slant=.21, iris=((.38, .72, .95), (.05, .22, .48)), base=(.60, .63, .69), dark=(.15, .165, .205))
    furcat.KIND['mama'].update(base=(.96, .88, .77), dark=(.74, .55, .39), white=(1., .97, .92), iris=((.42, .22, .07), (.12, .05, .015)))   # 毛色也换: 儿子银灰虎斑蓝眼睛, 妈妈奶茶奶油白
    furcat.JK.update(hood=True, casual=True, body=(.90, .93, .95), rib=(.06, .30, .56), line=(.96, .45, .36))   # 现在穿母子帽衫 (hood); hood=False 就是花衬衫 + 条纹 T 恤
    k = furcat.KIND['son']; furcat.KIND['kid'] = dict(furcat.KIND['mom'], base=k['base'], dark=k['dark'], white=k['white'], iris=k['iris'], eye=.27, fl=1.1); furcat.KNIT['kid'] = furcat.HOOD['kid'] = furcat.HOOD['son']
def ml_(w, pos, yaw=0, lean=0): return tuple(A(*locp(w, pos, yaw, lean)) / MS)   # 世界坐标 -> 缩小版妈妈的手
def sea(t): return walkA(t) if t < B1 else bottleB(t) if t < B2 else pastC(t) if t < B3 else duskD(t)
def walkA(t):
    """0-3.3 儿子大包小包走在前面, 妈妈喘着气跟在后面, 嘴上说不累"""
    V, LS, LM = .52, .33, .22; d = V * t; Y = 1.75 - d; bs, ss = bobs(d, LS, .015); bm, sm = bobs(d * .97 + .05, LM, .018); a, b = win(t, .25, .4, 1.1, 1.25), win(t, 1.3, 1.45, 2.75, 2.95); pant = abs(sin(t * 8))
    s = dict(t=t, pos=(.30, Y, bs), lean=.010 * ss, feet=gait(d, LS, .08), smile=-1, lid=(.40, -.5), look=(-.85 * (a + b), -.4 * (a + b)), hy=-.24 * max(a, b), mouth=.5 * a * talk(t), hands=[(-.31, -.13 + .03 * ss, .90), (.43, .08, .91)]); rollup(s, t, 2.55, 3.05, 4, 4.1, -1)
    yes = win(t, 1.3, 1.5, 2.8, 3.0)
    m = dict(t=t, pos=(-.36, Y + .30, bm - .01), lean=.045 * sm, feet=gait(d * .97 + .05, LM, .05), twist=(0, -.06 * (1 - yes)), hoff=(0, -.03 * (1 - yes), -.035 * pant * (1 - yes)), smile=lerp(-.6, 1, yes), mouth=lerp(.35 + .3 * pant, .85 * talk(t), yes), lid=mixp((.42 + .1 * pant, -.40), (.95, -.75), yes), look=(.5 * yes, .5 * yes - .3 * (1 - yes)), hy=.26 * yes, hp=lerp(.13, -.14, yes), ht=.05 * sm, noblink=True, hands=[mixp((-.29, -.16 - .05 * sm, .40), (-.10, -.36, .66 + .02 * sin(t * 16)), yes), (.28, -.16 + .05 * sm, .40)])
    return 'seawalk', s, m, dict(zoom=1.04 + .012 * t, cx=0, cy=0, pz=1.), dict(pack=1, case=(.75, Y + .12), load=1)
def bottleB(t):
    """3-7.4 妈妈怎么拧都拧不开, 嘴上说不用帮 -> 儿子拿过来, 啵一下就开了 -> "那是妈先拧松的!" """
    a = 1 - seg(t, 3.95, 4.2); hv = abs(sin((t - 3.0) * pi / .48)) ** .7; ef = seg(t, 3.0, 3.1) * (1 - seg(t, 5.05, 5.2)); e2 = seg(t, 4.0, 4.25) * (1 - seg(t, 5.0, 5.2)); sh = sin(t * 52) * ef * (.35 + .65 * hv); tw = sin((t - 3.0) * pi / .48) * ef; gv = seg(t, 5.05, 5.3); bk = seg(t, 6.2, 6.55); wow = win(t, 5.88, 5.96, 6.3, 6.5);
    mp = (-.32, -.05, jump(t, 5.9, .04, .28)); sp = (.30, -.09, 0); sl = -.13 * win(t, 5.0, 5.25, 5.4, 5.65) - .09 * win(t, 6.15, 6.35, 6.5, 6.75); sq = .035 * ef + .055 * e2 * hv; mln = .05 * tw * (1 + .8 * e2)
    # 瓶子 (世界坐标 + 倾斜): 妈妈手里 -> 儿子胸前 -> 还给妈妈
    b0 = A(.0 + .010 * sh, -.43, lerp(.44, .36, e2) + .10 * gv); r0 = .22 * tw + .10 * sh; w0 = A(*mp) + b0 * MS; w1 = A(*sp) + A(-.05, -.36, .98); w2 = A(*mp) + A(0, -.43, .44) * MS; k1 = seg(t, 5.3, 5.68); wb = A(*mixp(mixp(w0, w1, k1), w2, bk)); wb = wb + A(0, -.05, 0) * sin(pi * k1); fl = win(t, 5.80, 5.88, 5.98, 6.15); rb = r0 * (1 - k1) + .16 * k1 * (1 - bk) - .10 * fl
    up = lambda h: wb + rot(0, 0, rb) @ A(0, 0, h)
    idle = [(-.25, -.16, .46), (.25, -.16, .46)]; hug = [locp(up(.085), mp, 0, mln), locp(up(.265), mp, 0, mln)]; hug = [tuple(A(*h) / MS) for h in hug]; hug[0] = (hug[0][0] - .075, hug[0][1] + .02, hug[0][2]); hug[1] = (hug[1][0] + .035 + .05 * tw, hug[1][1] - .015 * tw, hug[1][2] + .02)
    hb = [(hug[0][0] - .0, hug[0][1], hug[0][2]), (.085, hug[0][1], hug[0][2] + .02)]; rel = seg(t, 5.28, 5.42); ch = [(-.13, -.34, .66), (.13, -.34, .66)]; mh = [mixp(mixp(hug[i], ch[i], rel), hb[i], seg(t, 6.38, 6.55)) for i in (0, 1)]
    m = dict(t=t, pos=mp, lean=mln, squash=sq, twist=(0, -.05 * e2), feet=((0, 0, -.05 * e2), (0, 0, .05 * e2)), hoff=(.012 * sh, -.02 * e2, .010 * sh), hands=mh, ears=.75 * ef * (.4 + .6 * hv), smile=lerp(-1, 1, seg(t, 6.35, 6.6)), hp=.16 * ef + .06 * e2 - .10 * seg(t, 5.3, 5.5), hy=.05 * tw + .28 * seg(t, 5.25, 5.5), ht=.09 * tw, mouth=.30 * ef * hv * a + .62 * e2 * hv + .95 * wow, lid=mixp(mixp((.62, -.30), (.95, -.75), seg(t, 5.2, 5.4)), (1.15, -.9), wow), look=(.75 * seg(t, 5.2, 5.4), -.8 * ef + .35 * seg(t, 5.3, 5.5)), noblink=True)
    if 3.5 < t < 3.72 or 4.18 < t < 5.0: m['eyes'] = 'shut'
    if t > 6.72: m['eyes'] = 'happy'
    # 儿子
    gb = seg(t, 4.95, 5.22); L_, R_ = (-.31, -.08, RZ), (.31, -.08, RZ); hl = locp(up(.20) + A(.075, .02, .0), sp, 0, sl); hl2 = locp(up(.10) + A(-.075, .01, 0), sp, 0, sl); hr = locp(up(.29) + A(.055 - .10 * fl, -.01, .02 + .07 * fl), sp, 0, sl); off = seg(t, 5.98, 6.2)
    s = dict(t=t, pos=sp, lean=sl, squash=.05 * win(t, 5.0, 5.25, 5.4, 5.65), smile=-1, lid=(.40, -.5), look=(-.85 + .5 * win(t, 5.6, 5.75, 6.1, 6.25), -.6), hy=-.24 + .14 * win(t, 5.6, 5.75, 6.1, 6.25), hp=.07, hands=[mixp(mixp(L_, mixp(hl, hl2, seg(t, 5.45, 5.7)), gb), L_, seg(t, 6.55, 6.85)), mixp(mixp(R_, hr, seg(t, 5.5, 5.75)), R_, off)]); rollup(s, t, 6.6, 7.1, 9, 9.1, -1)
    return 'seadrink', s, m, dict(zoom=1.18 + .10 * seg(t, 3.1, 4.4) - .09 * seg(t, 4.7, 6.0), cx=-.022 + .012 * seg(t, 4.7, 6.0), cy=.012, pz=1.), dict(bottle=(wb, rb, seg(t, 5.86, 5.9), t))
def pastC(t):
    """7.2-11 回忆: 小小的儿子拧不开, 踮脚举给妈妈; 妈妈轻轻一拧就开了"""
    ef = 1 - seg(t, 8.35, 8.5); hv = abs(sin((t - 7.2) * pi / .42)) ** .7; tw = sin((t - 7.2) * pi / .42) * ef; sh = sin(t * 52) * ef * (.3 + .7 * hv); up_ = seg(t, 8.5, 8.85); tk = seg(t, 9.0, 9.25); k1 = seg(t, 9.25, 9.55); fl = win(t, 9.62, 9.70, 9.80, 9.95); bk = seg(t, 9.98, 10.3); got = seg(t, 10.2, 10.35); joy = t > 10.3
    kp = (.25, -.14, jump(t, 10.38, .05, .28) + jump(t, 10.70, .04, .26)); mp = (-.23, .03, 0); kl = .06 * tw; ml = .10 * win(t, 8.85, 9.15, 9.3, 9.5) + .09 * win(t, 9.95, 10.2, 10.4, 10.7)
    b0 = A(.012 * sh, -.46, .20); b1 = A(-.10, -.44, .52); w0 = A(*kp) + A(*mixp(b0, b1, up_)) * KS; w1 = A(*mp) + A(.03, -.39, .60); w2 = A(*kp) + A(0, -.46, .20) * KS; wb = A(*mixp(mixp(w0, w1, k1), w2, bk)); rb = (.24 * tw + .10 * sh) * (1 - k1) - .20 * up_ * (1 - k1) - .10 * fl
    up = lambda h: wb + rot(0, 0, rb) @ A(0, 0, h); kl_ = lambda w: tuple(A(*locp(w, kp, 0, kl)) / KS)
    lo_ = kl_(up(.08) + A(-.050, .02, 0)); hi_ = kl_(up(.255) + A(.02 + .035 * tw, -.01, .012)); lo2, hi2 = kl_(up(.07) + A(-.055, .02, 0)), kl_(up(.07) + A(.055, .02, 0)); ch = [(-.15, -.33, .44), (.15, -.33, .44)]; rel = seg(t, 9.22, 9.34)
    kh = [mixp(mixp(mixp((lo_, hi_)[i], (lo2, hi2)[i], up_), ch[i], rel), (lo2, hi2)[i], got) for i in (0, 1)]
    s = dict(t=t, pos=kp, lean=kl, squash=.05 * ef * hv - .02 * up_, tip=.8 * win(t, 8.55, 8.8, 9.15, 9.4), hands=kh, ears=.7 * ef * (.4 + .6 * hv), smile=lerp(-1, 1, seg(t, 9.62, 9.75)), hoff=(.012 * sh, 0, .01 * sh), hp=.14 * ef - .20 * up_ * (1 - got), hy=-.34 * up_ * (1 - got), ht=.10 * tw, look=(-.7 * up_ * (1 - got), -.8 * ef + .65 * up_ * (1 - got)), lid=(.95, -.72), mouth=.55 * ef * hv + .5 * win(t, 8.55, 8.7, 9.0, 9.2) + .9 * win(t, 9.66, 9.74, 10.2, 10.4) + .6 * seg(t, 10.3, 10.4), noblink=True)
    if 7.55 < t < 8.35: s['eyes'] = 'shut'
    if joy: s['eyes'] = 'happy'
    R0, L0 = (.27, -.14, .42), (-.27, -.14, .42); gr = locp(up(.13) + A(-.02, .0, .02), mp, 0, ml); sd = locp(up(.09) + A(-.075, .01, 0), mp, 0, ml); tp = locp(up(.27) + A(.05 - .09 * fl, -.01, .02 + .05 * fl), mp, 0, ml); lh = seg(t, 9.3, 9.5)
    gR = locp(up(.12) + A(.065, .01, 0), mp, 0, ml); rr = mixp(R0, gr, seg(t, 8.8, 9.05)); rr = mixp(rr, tp, seg(t, 9.42, 9.58)); rr = mixp(rr, (.30, -.20, .52), seg(t, 9.85, 10.05)); ll = mixp(L0, sd, lh); ll = mixp(ll, L0, seg(t, 10.32, 10.6))
    m = dict(t=t, pos=mp, lean=ml, hands=[ll, rr], smile=1, lid=(.80, -.66), hy=.30 - .26 * k1 * (1 - bk), hp=.16, ht=.05 + .02 * sin(t * 3), look=(.6 * (1 - k1 * (1 - bk)), -.75), mouth=.35 * win(t, 9.66, 9.8, 10.5, 10.7))
    if t > 10.35 or 7.9 < t < 8.35: m['eyes'] = 'happy'
    return 'seapast', s, m, dict(zoom=1.06 + .035 * (t - B2), cx=0, cy=-.004, pz=1.), dict(bottle=(wb, rb, seg(t, 9.66, 9.70), t))
def duskD(t):
    """11-15 夕阳: 妈妈把开好的饮料先举给儿子, 儿子推回去, 摸摸她的头"""
    of = seg(t, 11.15, 11.5) * (1 - seg(t, 12.0, 12.4)); pt = seg(t, 12.3, 12.7); pat = pt * max(0, sin((t - 12.6) * 6.6)); joy = t > 12.55; q = sin(t * 2.6); mp, sp = (-.30, -.04, 0), (.25, .0, 0); hug = seg(t, 13.1, 13.6); mln = .10 * hug + .012 * q; tkw = win(t, 11.3, 11.42, 11.9, 12.05)
    c = A(0, -.44, .46) + of * A(.16, -.02, .36); wb = A(*mp) + rot(0, 0, mln) @ (c * MS); rb = .10 * of; hd = [ml_(wb + A(x, .02, .085), mp, 0, mln) for x in (-.066, .066)]
    m = dict(t=t, pos=mp, lean=mln, hands=hd, squash=.03 * pat, smile=1, hy=.26 * (1 - .3 * pt), hp=-.16 * of + .06 * pat, ht=.12 * hug + .03 * q, hoff=(0, 0, -.012 * pat), look=(.75, .65 * of), lid=(.88, -.70), mouth=.6 * tkw * talk(t) + .45 * seg(t, 12.6, 12.8), ears=.35 * pt)
    if joy: m['eyes'] = 'happy'
    top = A(*mp) + A(.03 + .05 * hug, -.05, 1.205 - .03 * pat); push_ = win(t, 11.85, 12.05, 12.15, 12.4); lh = mixp(mixp((-.31, -.08, RZ), locp(wb + A(.085, .02, .12), sp), push_), locp(top, sp), pt)
    s = dict(t=t, pos=sp, lean=-.05 * pt + .008 * q, hands=[lh, (.31, -.08, RZ)], smile=lerp(-1, .6, seg(t, 12.7, 13.4)), lid=mixp((.40, -.5), (.46, -.42), pt), look=(-.85, -.55), hy=-.24, hp=.08, ht=-.05 * pt)
    return 'seadusk', s, m, dict(zoom=1.04 + .014 * (t - B3), cx=-.004, cy=.026, pz=1.), dict(bottle=(wb, rb, 1., t), nocap=1)
jump = security.jump
# ---------------------------------------------------------------- 道具
class Props(security.Props):
    def __init__(s, son, mom, n=1.):
        super().__init__(son, mom, n); mom.sc = MS
        # 橘子汁: 透明瓶 + 果汁 + 标签 + 白瓶盖
        cl = mat('bcl', (.97, .96, .92), rough=.05, spec=.7, alpha=.22); ju = mat('juice', (1., .46, .04), rough=.2, coat=.5); cp = mat('bcap', (.10, .62, .52), rough=.35, coat=.4); wl = Image.new('RGB', (1000, 260), (255, 250, 236)); d = ImageDraw.Draw(wl); d.rectangle([0, 0, 1000, 26], fill=(250, 130, 20)); d.rectangle([0, 234, 1000, 260], fill=(250, 130, 20)); [d.text((x, 130), '橘子汁', font=sets.F(120), fill=(236, 96, 16), anchor='mm') for x in (0, 500, 1000)]
        B_ = [obj(lathe([(0, .004), (.050, .004), (.057, .014), (.057, .150), (.050, .180), (.027, .215), (.025, .246)], cl, 36)), obj(lathe([(0, .009), (.047, .009), (.053, .018), (.053, .148), (.046, .176), (.030, .198), (0, .198)], ju, 36)), obj(lathe([(.0580, .045), (.0580, .125)], ju, 36, label=(tmat(wl, rough=.5), .045, .125)))]; s.hid['bottle'] = group(B_)
        a = np.linspace(0, 2 * pi, 41); s.hid['bcap'] = group([obj(lathe([(0, .034), (.027, .034), (.031, .030), (.032, .0), (.028, 0)], cp, 36))] + [obj(sets.boxd(cp), (.032 * np.cos(q), .032 * sin(q), .015), q, (.004, .003, .026)) for q in a[:-1:2]])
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
        s.kid = Cat('kid', n, dress='new'); s.kid.sc = KS; s.big = son
    def cast(s, st):
        """回忆里换成小时候的儿子, 妈妈那时候也高一些"""
        p = st == 'seapast'; s.mom.sc = 1. if p else MS; s.son = s.kid if p else s.big
        for c, on in ((s.kid, p), (s.big, not p)):
            for v in vars(c).values():
                for o in v if isinstance(v, list) else (v,):
                    if isinstance(o, (Mesh, Hair)): o.o.hide_render = not on
        for o in s.gm: o.o.hide_render = p
        return s.son, s.mom
    def place(s, st, S, M, P, t):
        super().place(st, S, M, P, t); Tr = lambda p, r=np.eye(3): np.block([[np.asarray(r), A(*p)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); mom, son = s.mom, s.son
        [m_.set(mom.head(v)) for m_, v in zip(s.hm, s.hv)]; [m_.set(son.head(v)) for m_, v in zip(s.gm, s.gv)]
        if 'bottle' in P:
            wb, rb, op, tt = P['bottle']; r = rot(0, 0, rb); s.show('bottle', Tr(wb, r)); cap = wb + r @ A(0, 0, .230); who = mom if st == 'seapast' else son; far = 'nocap' in P; s.show('bcap', None if far else Tr(cap, r) if op < .5 else Tr(who.hand[1] + A(-.035, -.05, .035), rot(.3, .5, .3)))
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
for n_ in ('seawalk', 'seadrink', 'seapast'): sets.SETS[n_] = shore
sets.SETS['seadusk'] = lambda: shore(True)
