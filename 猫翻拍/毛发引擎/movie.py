"""python movie.py <片名> frames <k> <n> <输出目录> | still <t,t,..> <输出目录>    24 帧/秒, 透明底只渲两只猫和道具, 背景另渲一张
镜头推拉摇全部用"变焦 + 移轴"做, 这样背景大图按同样的窗口裁切就能严丝合缝。"""
import sys, json, os
from furcat import *; from sets import tmat, bagmesh, label, SN, obj, F, mat
from cams import CAM; from PIL import Image, ImageDraw
from mathutils import Matrix
FPS = 24; sin, pi = np.sin, np.pi
def seg(t, a, b): return float(smooth(a, b, t))
def win(t, a, b, c, d): return seg(t, a, b) * (1 - seg(t, c, d))
def lerp(a, b, k): return a + (b - a) * k
def mixp(a, b, k): return tuple(lerp(np.array(a), np.array(b), k))
talk = lambda t: .25 + .75 * abs(sin(t * 9.5) * np.cos(t * 3.7 + .6))
def walk(st, L, up): return tuple((-L * sin((st + i) * pi), up * max(0, np.cos((st + i) * pi)) ** .8) for i in (0, 1))
def rollup(o, t, a, b, c, d, side=-1):
    """翻白眼: 眼珠从妈妈那边往上翻一圈, 停在上面, 露出下面的眼白"""
    k = win(t, a, a + .3, c, d); an = pi * lerp(.10, .62, seg(t, a, b)); lk = o.get('look', (0, 0)); o['look'] = (lk[0] * (1 - k) + side * k * np.cos(an) * .9, lk[1] * (1 - k) + k * (1.25 * sin(an) + .05 * sin(t * 6))); up, lo = o.get('lid', (.40, -.5)); o['lid'] = (up + .24 * k, lo + .06 * k); o['hp'] = o.get('hp', 0) - .07 * k; o['noblink'] = o.get('noblink', False) or k > .02
# ================================================================ 高傲的儿子 掉价的妈 (14 秒, 儿子左 妈妈右, 一路迎着镜头往前走)
def proud(t):
    V = .48; d = V * t; bs, ss = bobs(d, .32, .012); bm, sm = bobs(d + .08, .225, .013); hug = seg(t, 8.95, 9.5); q = sin((t - 9) * 7.5) if t > 8 else sin(t * 5); up = win(t, 4.2, 4.7, 8.8, 9.15); nz = win(t, -1, .4, 3.9, 4.4); gl = win(t, 12.0, 12.25, 13., 13.3); aw = seg(t, 13.25, 13.65)
    s = dict(t=t, pos=(-.27, 0, bs), lean=.012 * ss, feet=gait(d, .32, .07), smile=-1, lid=(.38, -.5), hands=[(-.31, -.08 + .09 * ss, .76), (.30, -.10 - .06 * ss * (1 - max(hug, .6 * nz)), .77)], hp=0., hy=0., ht=0.)
    sw = .05 * sm; k = max(nz, hug); m = dict(t=t, pos=(.27 + .05 * up * (1 - hug), .0, bm), lean=.016 * sm - .05 * k, feet=gait(d + .08, .225, .05), smile=1, yaw=-.10 - .16 * k, hy=-.26 * k - .30 * up, hp=-.24 * up, ht=-(.20 + .03 * q) * k + .05 * up * sin(t * 6), hoff=(-(.03 + .010 * q) * k, 0, .008 * q * k), look=(-.45 * up, .65 * up), mouth=0)
    # 妈妈的手: 走路摆手 / 扒着儿子袖子晃 / 抱住胳膊
    paw = win(t, 5., 5.35, 8.5, 8.8); tug = sin(t * 13) * seg(t, 5.3, 5.5) * (1 - seg(t, 6.8, 7.1)); run_ = [(-.27, -.12 - sw, .46), (.27, -.12 + sw, .46)]; pl = [(-.36, -.22, .80 + .03 * tug), (.17, -.34, .74 + .05 * sin(t * 8))]; hh = [(-.40, -.20, .86 + .01 * q), (-.27, -.36, .73 + .01 * q)]
    m['hands'] = [mixp(mixp(run_[i], pl[i], paw), hh[i], hug) for i in (0, 1)]
    # 0-4 蹭儿子, 儿子翻白眼再斜她一眼
    if t < 4.1: m['eyes'] = 'happy'; m['mouth'] = .6 + .3 * sin(t * 9) if t < 1.3 else 0
    sd = win(t, 3.05, 3.25, 5., 5.3); s['look'] = (.75 * sd, -.55 * sd); s['hy'] = .10 * sd; s['ht'] = .03 * nz; rollup(s, t, .15, 1.5, 2.7, 3.0, 1)
    # 5-8.7 "看看妈妈嘛", 儿子闭眼叹气
    if 4.9 < t < 8.7: m['mouth'] = .9 * talk(t) * (.3 if 6.9 < t < 7.2 else 1)
    s['lean'] += .012 * tug * paw; sg = win(t, 7.05, 7.4, 8.3, 8.6); s['mouth'] = .8 * sg; s['smile'] = -1 + .6 * sg; s['hp'] -= .13 * sg; s['hoff'] = (0, 0, .02 * sg - .02 * win(t, 8.4, 8.7, 9, 9.3))
    if 5.6 < t < 6.05 or 7.55 < t < 8.2: s['eyes'] = 'shut'
    if t > 6.05: s['lid'] = (.30, -.5)
    # 9 秒起一把抱住胳膊贴上来, 儿子翻白眼; 结尾再白她一眼
    if t > 8.95:
        s['ht'] = -(.04 + .012 * q) * hug; s['lean'] -= .015 * hug; s['ears'] = .5 * hug; s['lid'] = (.42 - .04 * gl, -.5); s['look'] = (.5 * hug * (1 - seg(t, 11.2, 11.5)) + .85 * gl, -.3 * hug * (1 - seg(t, 11.2, 11.5)) - .5 * gl); s['hy'] = .05 * gl - .28 * aw; s['noblink'] = t > 12.; rollup(s, t, 9.4, 10.6, 11.2, 11.5, 1); rollup(s, t, 12.95, 13.5, 20, 21, 1)
        if t > 9.4: m['eyes'] = 'happy'
        if t > 11: m['mouth'] = (.55 + .3 * sin(t * 9)) * seg(t, 11, 11.2)
    c = seg(t, 8.5, 9.6); z = lerp(1.0 + .008 * t, 1.34 + .012 * (t - 9.6), c) + .07 * seg(t, 11.6, 13.)
    return 'airport', s, m, dict(zoom=z, cx=-.030 * c, cy=.100 * c, pz=1., off=START['airport'] - d), {}
# ---------------------------------------------------------------- 走路: 脚踩在地上不滑, 背景按走过的距离往后退
def run(t, v, t0, D):
    """匀速 v 走到 t0, 再用 D 秒慢慢停下; 返回 (走过的距离, 步幅大小 0..1)"""
    x = np.clip((t - t0) / D, 0, 1); return v * (min(t, t0) + D * (x - x * x / 2)), 1 - seg(t, t0 + D * .35, t0 + D * 1.05)
def gait(d, L, up, amp=1.):
    o = []; a = .55 * L
    for i in (0, 1):
        u = (d / (2 * L) + i / 2 + .1) % 1; y, z = (-a + 2 * a * u / .55, 0) if u < .55 else (a - 2 * a * smooth(0, 1, (u - .55) / .45), up * sin(pi * (u - .55) / .45)); o.append((float(y) * amp, float(z) * amp))
    return tuple(o)
def bobs(d, L, h): return h * abs(np.cos(pi * d / L)), sin(pi * d / L)
def steps(root, t, t0, t1, n, first=0, up=.05, yaw=0.):
    """从 root(t0) 走到 root(t1), 一共 n 步, 两脚轮流, 落地的脚钉在原地"""
    dt = (t1 - t0) / n; P0, P1 = A(*root(t0))[:2], A(*root(t1))[:2]; now = A(*root(t))[:2]; at = lambda k: A(*root(min(t1, t0 + k * dt)))[:2]; o = []
    for i in (0, 1):
        p, z = P0, 0.
        for k in range(n):
            if (first + k) % 2 != i: continue
            u = (t - t0 - k * dt) / dt; tgt = P1 if k >= n - 2 else at(k + 1.5)
            if u >= 1: p = tgt
            elif u > 0: w = smooth(0, 1, u); p = p + (tgt - p) * w; z = up * sin(pi * u); break
        e = p - now; c, s = np.cos(yaw), np.sin(yaw); o.append((float(-s * e[0] + c * e[1]), float(z), float(c * e[0] + s * e[1])))
    return tuple(o)
# ================================================================ 带儿子逛超市 (18 秒)
C1, C2, C3 = 6.5, 8.7, 13.; START = dict(aisle=.55, entrance=1.35, airport=5.2)
REST = [(-.30, -.09, .41), (.30, -.09, .41)]; POCK = ((-.075, -.160, .765), (.075, -.160, .765)); HANG = [(-.30, -.08, .76), (.30, -.08, .76)]
ARM = lambda q: [(-.31, -.08 + .09 * q, .76), (.31, -.08 - .09 * q, .76)]   # 儿子的胳膊垂在身边自然摆 (揣兜会看不见胳膊)
def market(t):
    s = dict(t=t, smile=-1, lid=(.38, -.5), hp=0., hy=0., ht=0., pos=(0, 0, 0), hands=ARM(0)); m = dict(t=t, smile=1); P = {}; z, cx, cy = 1., 0., 0.; off = None
    if t < C1:
        # 0-1.1 迎着镜头走来 -> 妈妈扒货架 -> 踮脚够两次 -> 儿子从身后伸手越过头顶拿下来
        d, am = run(t, .55, .7, .6); off = START['aisle'] - d; bs, ss = bobs(d, .30, .012 * am); bm, sm = bobs(d, .21, .012 * am)
        turn = seg(t, .95, 1.4); t1 = win(t, 1.45, 1.75, 2.15, 2.4); t2 = win(t, 2.45, 2.85, 3.75, 4.05); tip = .75 * t1 + 1.0 * t2; rc = max(t1, t2); back = seg(t, 4.45, 5.0); sh = sin(t * 34) * .5 + sin(t * 21) * .5
        root = lambda q: (lerp(.33, .30, seg(q, .95, 1.4)) + .03 * seg(q, 4.45, 5.), -.06 - .14 * seg(q, 3.45, 3.95)); mx, my = root(t); yaw = .74 * turn - .44 * back; ln = .05 * rc + .012 * sh * rc; pos = (mx + .05 * rc, my, bm)
        ft = gait(d, .21, .05, am) if t < .95 else steps(root, t, .95, 1.4, 2, 0, .04, yaw) if t < 1.4 else steps(root, t, 3.45, 3.95, 2, 0, .035, yaw) if t < 4.2 else steps(root, t, 4.45, 5., 2, 0, .035, yaw)
        if .95 < t < 4.2: ft = tuple((a_[0], a_[1], a_[2]) for a_ in ft)
        m.update(pos=pos, yaw=yaw, lean=ln + .012 * sm * am, feet=ft, tip=tip + .035 * sh * rc, squash=-.05 * rc + .03 * win(t, 2.2, 2.35, 2.42, 2.55), hp=-.42 * turn * (1 - .75 * back) - .10 * rc, hy=-.05 * turn * (1 - back), ht=-.20 * rc, hoff=(-.055 * rc, 0, 0), look=(.35 * turn * (1 - back), .65 * turn * (1 - .6 * back)), noblink=t < .8 or 1.4 < t < 4)
        reach = mixp((.66, -.02, 1.02), (.735 + .012 * sin(t * 15), .08, 1.29 + .09 * rc + .022 * sin(t * 24)), rc); near = (.68, -.26, .90 + .06 * rc); lf = [locp(near, pos, yaw, ln), locp(reach, pos, yaw, ln)]; hg = [(-.13, -.34, .60), (.13, -.34, .58)]; hk = seg(t, 1.05, 1.4)
        m['hands'] = [mixp(mixp(REST[i], lf[i], hk), hg[i], back) for i in (0, 1)]; m['mouth'] = (.25 + .3 * abs(sin(t * 11))) * rc if t < 4.2 else .75 * seg(t, 4.75, 5.); m['smile'] = lerp(lerp(1, -.5, rc), 1, seg(t, 4.2, 4.7))
        if t > 5.25: m['eyes'] = 'happy'
        go = lambda q: (lerp(-.32, .08, seg(q, 3.2, 3.95)), lerp(.03, .29, seg(q, 3.2, 3.95))); up = win(t, 3.65, 4.15, 4.4, 5.05); bk = seg(t, 5.05, 5.5); sd = win(t, 1.9, 2.1, 3.3, 3.6); gx, gy = go(t); sl = .13 * up; sy = .30 * up; sp = (gx, gy, bs)
        s.update(pos=sp, lean=sl + .010 * ss * am, yaw=sy, feet=gait(d, .30, .07, am) if t < 1.4 else steps(go, t, 3.2, 3.95, 4, 1, .06, sy), look=(.80 * sd + .55 * up - .1 * bk, -.45 * sd + .60 * up - .35 * win(t, 4.6, 4.9, 5.3, 5.5)), hy=.18 * sd + .12 * up, hp=-.14 * up + .04 * sd); s['mouth'] = .75 * win(t, 2.75, 2.9, 3.15, 3.3); s['smile'] = -1 + .5 * (s['mouth'] > 0)
        if 2.8 < t < 3.2: s['eyes'] = 'shut'
        p1 = seg(t, 4.35, 4.95); top = (.79, .33, 1.66); low = (.74, -.20, 1.08); w = A(*mixp(top, low, p1)) + A(.03, -.08, .0) * sin(pi * p1); arm = ARM(ss * am); pk = arm[1]; hw = locp(w, sp, sy, sl); out = locp((.50, -.05, 1.30), sp, sy, sl); k1 = seg(t, 3.6, 3.85); k2 = seg(t, 3.8, 4.15); h = mixp(mixp(pk, out, k1), hw, k2); s['hands'] = (arm[0], mixp(h, pk, bk)); rollup(s, t, 5.45, 6.0, 7, 7.2, 1)
        P['hero'] = (seg(t, 4.17, 4.32), p1, seg(t, 4.85, 5.05)); z = 1.03 + .09 * seg(t, .9, 2.4); cy = .016 * seg(t, .9, 2.4); cx = .038 * seg(t, .9, 2.4)
    elif t < C2:
        k = t - C1; q = sin(t * 6); m.update(pos=(-.25, -.06, .006 * abs(q)), yaw=.12, hy=.24, hp=-.22 + .22 * seg(t, 7.6, 7.8), ht=.08 + .15 * seg(t, 7.5, 7.8) + .025 * q, look=(.40, .60), mouth=.30 + .25 * sin(t * 8), hands=((-.19, -.445, .56), (.19, -.445, .55)), hoff=(.035 * seg(t, 7.5, 7.8), 0, 0))
        if t > 7.7: m['eyes'] = 'happy'; m['mouth'] = 0
        g = win(t, 6.7, 6.95, 7.4, 7.6); s.update(pos=(.22, .04, 0), hands=ARM(.12 * sin(t * 2.2)), look=(-.8 * g, -.5 * g), hy=-.10 * g); rollup(s, t, 7.5, 8.2, 8.9, 9, -1); P['hug'] = 1; z = 1.36 + .02 * k; cy = .065; cx = -.01
    elif t < C3:
        # 妈妈弯着腰, 一步一挪拎四大袋 -> 撑不住放地上喘 -> 儿子俯身一把全提走
        gr = seg(t, 10.85, 11.1); hv = seg(t, 11.12, 11.38); sp_ = seg(t, 11.5, 12.0); got = t > 11.15; dn = win(t, 10.35, 10.5, 11.1, 11.2); T0, T1, N = 8.5, 10.4, 6; heave = abs(sin(pi * (t - T0) / ((T1 - T0) / N))) if t < T1 else 0
        root = lambda q: (lerp(-.36, -.27, np.clip((q - T0) / (T1 - T0), 0, 1)), lerp(.62, -.04, np.clip((q - T0) / (T1 - T0), 0, 1))); mx, my = root(t); wob_ = sin(pi * (t - T0) / ((T1 - T0) / N) ) if t < T1 else 0; free = seg(t, 11.15, 11.5)
        bz = (.075 + .05 * heave) * (1 - dn) * (1 - free); hh = .505 + bz; ln = .085 * wob_ * (1 - dn); m.update(pos=(mx - .03 * hv * (1 - sp_) - .07 * sp_, my, 0), lean=ln, squash=.075 * (1 - free) + .02 * dn + .012 * sin(t * 16) * dn, feet=steps(root, t, T0, T1, N, 0, .05), yaw=.03 + .22 * free, hoff=(0, -.05 * (1 - free), -.035 * (1 - free)), hp=(.13 + .05 * dn) * (1 - free) - .22 * free, ht=.07 * wob_ * (1 - dn), hy=.28 * free, look=(.45 * free, .6 * free), smile=lerp(-.9, 1, seg(t, 11.7, 12)), noblink=got)
        m['mouth'] = (.5 if t < 11.75 else .7) * seg(t, 11.15, 11.3) if got else .35 + .3 * abs(sin(t * 8)); hold = [(-.30, -.20, hh), (.30, -.20, hh)]; loose = [(-.33, -.24, .70), (.33, -.24, .70)]; ch = [(-.12, -.30, .70 + .02 * sin(t * 10)), (.12, -.30, .70 + .02 * sin(t * 10))]; m['hands'] = [mixp(mixp(hold[i], loose[i], free), ch[i], seg(t, 11.8, 12.1)) for i in (0, 1)]
        if t < 10.95 and (t < 10.4 or sin(t * 5) > -2): m['lid'] = (.42 + .2 * abs(sin(t * 4)), -.35)
        if got and t < 11.8: m['lid'] = (1.05, -.85)
        if t > 12.05: m['eyes'] = 'happy'
        go = lambda q: (lerp(.47, .40, seg(q, 8.5, 10.1)) - .13 * seg(q, 10.6, 10.95) + .03 * seg(q, 11.5, 12.1), lerp(.62, .06, np.clip((q - 8.5) / 1.6, 0, 1))); sx, sy = go(t); lk = win(t, 9.0, 9.3, 11.0, 11.3); bend = seg(t, 10.7, 10.95) * (1 - hv); ov = win(t, 11.12, 11.38, 11.5, 12.0); st = go; ft = steps(go, t, 8.5, 10.1, 4, 0, .06) if t < 10.3 else steps(go, t, 10.6, 10.95, 2, 0, .05) if t < 11.3 else steps(go, t, 11.5, 12.1, 2, 1, .05)
        sl = -.20 * bend; yw = -.30 * bend - .05 * ov; spos = (sx, sy, .02 * ov); s.update(pos=spos, lean=sl, yaw=yw, feet=ft, squash=.06 * bend - .03 * ov, look=(-.85 * lk, -.55 * lk), hy=-.20 * lk, hp=.10 * bend); mp = A(*m['pos'])
        gp = [mp + A(q * .30, -.20, .515) for q in (-1, 1)]; hi = [(-.315, -.30, .98), (.315, -.30, .98)]; H = []
        for i in (0, 1): a_ = mixp(ARM(.7 * sin(pi * (t - 8.5) / .4) * (1 - seg(t, 9.7, 10.1)))[i], locp(gp[i], spos, yw, sl), gr); b_ = mixp(hi[i], HANG[i], sp_); b_ = mixp(b_, (HANG[i][0] * 1.02, -.16, .77), sp_); H.append(mixp(a_, b_, hv))
        s['hands'] = H; rollup(s, t, 11.9, 12.5, 13.2, 13.4, -1); P['bags'] = (1. if t > 11.1 else 0.,); z = 1.0 + .035 * seg(t, 8.7, 10.4) + .010 * (t - C2); P['press'] = .5; cy = -.004
    else:
        # 真的往外走: 儿子提着四大袋走在前面, 妈妈小跑追上来抱胳膊
        k = t - C3; d, am = run(k, .48, 6., .7); off = START['entrance'] - d; bs, ss = bobs(d, .29, .012 * am); lag = .55 * (1 - seg(t, 13.9, 15.1)); dm = d + .55 - lag; bm, sm = bobs(dm, .20, .014 * am); h = seg(t, 15.0, 15.45); g = win(t, 13.35, 13.55, 14.75, 14.95); q = sin(t * 6.5)
        s.update(pos=(.25, 0, bs), lean=.012 * ss * am - .012 * h * q, feet=gait(d, .29, .07, am), hands=[(-.31, -.17, .77), (.31, -.10, .77)], mouth=.8 * g * talk(t), look=(-.7 * g, -.35 * g), hy=-.16 * g, ears=.5 * h, smile=-1 + .5 * g); rollup(s, t, 15.4, 16.2, 19, 20, -1)
        m.update(pos=(lerp(-.44, -.29, seg(t, 13.9, 15.2)), .0 + lag, bm), lean=-.016 * sm * am + .05 * h, feet=gait(dm, .20, .05, am), yaw=.10 + .16 * h, hy=.26, hp=-.20 * (1 - h), look=(.4, .6), ht=(.20 + .03 * q) * h, hoff=((.03 + .010 * q) * h, 0, .008 * q * h), mouth=.45 * win(t, 13.3, 13.5, 14.7, 14.9) if t < 15 else (.55 if t < 16 else 0)); sw = .05 * sm * am; run_ = [(-.27, -.12 - sw, .46), (.27, -.12 + sw, .46)]; hh = [(.10, -.36, .77 + .01 * q), (.42, -.22, .85 + .01 * q)]; m['hands'] = [mixp(run_[i], hh[i], h) for i in (0, 1)]
        if h > .5: m['eyes'] = 'happy'
        P['bags'] = (1.,); P['walk'] = ss * am; z = 1 + .05 * seg(t, 13.2, 15) + .13 * seg(t, 15.0, 16.0) + .006 * k; cy = .008 * seg(t, 15, 16)
    st = 'aisle' if t < C2 else 'checkout' if t < C3 else 'entrance'
    return st, s, m, dict(zoom=z, cx=cx, cy=cy, pz=1., off=off if off is not None else 0. if st == 'aisle' else None), P
def lazy(t):
    import phone; return phone.phone(t)
def lazy2(t):
    import rain; return rain.rain(t)
def lazy3(t):
    import security; return security.security(t)
def lazy4(t):
    import seaside; return seaside.sea(t)
MOV = dict(sea=(lazy4, __import__('sea_time').DUR, 'l'), security=(lazy3, 20.5, 'l'), rain=(lazy2, 15., 'l'), phone=(lazy, 15., 'l'), proud=(proud, 14., 'l'), market=(market, 18., 'r'))
# ---------------------------------------------------------------- 道具
def group(ds):
    e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e)
    for o in ds: o.parent = e
    return e
def props():
    G = {}; mk = lambda i, sc=1.: obj(bagmesh(tmat(label(*SN[i], 600, 800), rough=.28, spec=.6, coat=.35)), (0, 0, 0), 0, sc)
    G['hero'] = group([mk(1, 1.0)]); G['h0'], G['h1'], G['h2'] = group([mk(2, .95)]), group([mk(1, .95)]), group([mk(0, 1.05)])
    m = G['hero'].children[0].data.materials[0]; hb = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); dim = m.node_tree.nodes.new('ShaderNodeHueSaturation'); lk = hb.inputs['Base Color'].links[0]
    m.node_tree.links.new(lk.from_socket, dim.inputs['Color']); m.node_tree.links.new(dim.outputs[0], hb.inputs['Base Color'])
    def shade(k): dim.inputs['Value'].default_value = k; hb.inputs['Coat Weight'].default_value = .35 * k ** 3; hb.inputs['Specular IOR Level'].default_value = .6 * k ** 3   # 还在货架里时压暗, 跟背景里的一样
    G['_shade'] = shade
    # 四个大购物袋: 0/1 手提白袋 (前), 2/3 红袋和牛皮纸色袋 (后), 提手高 .50
    def cov(bg, fg): im = Image.new('RGB', (700, 760), bg); d = ImageDraw.Draw(im); d.text((350, 330), '喵喵', font=F(200), fill=fg, anchor='mm'); d.text((350, 530), '超市', font=F(160), fill=fg, anchor='mm'); return im
    for b, (bg, fg, w, h) in enumerate((((250, 248, 242), (206, 34, 44), .37, .37), ((250, 248, 242), (206, 34, 44), .37, .37), ((214, 44, 50), (255, 250, 240), .33, .39), ((226, 178, 116), (120, 50, 30), .33, .39))):
        o = [obj(bagmesh(tmat(cov(bg, fg), rough=.35, spec=.5), w, h, .125))]; hm = mat('hd', tuple((A(*bg) / 255 * .9)), rough=.4)
        for q in (-1, 1): u = np.linspace(0, pi, 17); c = np.stack([.085 * np.cos(u) * (.35 + .65 * (1 - sin(u))), 0 * u + q * .016, h - .02 + (.515 - h) * sin(u) ** .8], -1); o.append(Mesh('h', tube(c, .0075, 6), tubef(17, 6), hm).o)
        for j, (x, a) in enumerate(((-.10, .20), (.09, -.18), (0, .03))): p = mk((b * 3 + j + 3) % 8, .82); p.location = (x, .03 - j * .025, h - .135 + .03 * (j == 2)); p.rotation_euler = (0, a, 0); o.append(p)
        if b == 1:
            wt, gr_ = mat('leekw', (.93, .95, .84), rough=.4), mat('leekg', (.13, .42, .10), rough=.45)
            for j in range(3): x = .085 + j * .022; u = np.linspace(0, 1, 9)[:, None]; c = A(x, .05, h - .2) + u * A(.05 + .03 * j, .01, .30); o.append(Mesh('l', tube(c, .012, 8, (1, 0, 0)), tubef(9, 8), wt).o); c2 = c[-1] + u * A(.05 + .05 * j, -.02, .17) - u ** 2 * A(-.05, 0, .05 * j); o.append(Mesh('l', tube(c2, .012 * (1 - .8 * u[:, 0]), 8, (1, 0, 0)), tubef(9, 8), gr_).o)
        G['b%d' % b] = group(o)
    return G
def put(o, p, r=(0, 0, 0), s=1.): o.location = p; o.rotation_euler = r; o.scale = (s,) * 3
_AP = ((1, .97, .95), .85, (1, .95, .88), 210, (1, .86, .70), 190)
_SEA = ((.90, .96, 1), .86, (1, .95, .86), 225, (1, .92, .76), 210)
LIGHT = dict(seawalk=_SEA, seafan=_SEA, seaphoto=_SEA, seadrink=_SEA, seacrowd=_SEA, seadusk=((1, .84, .78), .74, (1, .86, .72), 190, (1, .62, .32), 330), security=_AP, belt=_AP, xray=_AP, street=((.86, .87, 1), .72, (1, .94, .88), 205, (1, .74, .46), 190), school=((1, .93, .84), .78, (1, .92, .80), 205, (1, .80, .54), 170), living=((1, .95, .88), .72, (1, .93, .82), 215, (1, .90, .74), 150), airport=((1, .97, .95), .85, (1, .95, .88), 210, (.80, .90, 1), 170), walk=((1, .97, .95), .85, (1, .95, .88), 210, (.80, .90, 1), 170), aisle=((1, .97, .93), .95, (1, .96, .90), 190, (1, .93, .84), 120), checkout=((1, .97, .93), .95, (1, .96, .90), 190, (1, .93, .84), 120), entrance=((.98, .97, 1), .95, (1, .95, .88), 210, (1, .92, .82), 130))
def main():
    name, mode = sys.argv[1:3]; fn, dur, side = MOV[name]; out = sys.argv[-1]; os.makedirs(out, exist_ok=True); W, H, spp = int(os.environ.get('RW', 720)), int(os.environ.get('RH', 1280)), int(os.environ.get('SPP', 14))
    if mode == 'frames': k, n = int(sys.argv[3]), int(sys.argv[4]); ts = [(i, i / FPS) for i in range(k, round(dur * FPS), n)]
    else: ts = [(t, float(t)) for t in sys.argv[3].split(',')]
    sc = setup(W, H, spp, int(os.environ.get('BN', 3))); sc.cycles.adaptive_threshold = float(os.environ.get('AT', .03)); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.compression = 30
    if os.environ.get('TH'): sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ['TH'])
    if name == 'sea': import seaside; seaside.restyle()
    mk = 'new' if name in ('phone', 'rain', 'security', 'sea') else True; hn = float(os.environ.get('HN', 1)); son, mom = Cat('son', hn, dress=mk), Cat('mama' if mk else 'mom', hn, dress=mk); G = props() if name == 'market' else {}
    if name == 'phone': import phone; Q = phone.Props(hn)
    if name == 'rain': import rain; cur = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVES')]; Q = rain.Props(son, mom, hn); both = son, mom
    if name == 'security': import security; cur = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVES')]; Q = security.Props(son, mom, hn)
    if name == 'sea': Q = seaside.Props(son, mom, hn)
    fl = Mesh('floor', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], mat('fl', (.7, .66, .60), rough=.6)); fl.o.is_shadow_catcher = True; fl.o.hide_render = name == 'phone'; world((1, 1, 1), 1); key = area((-2.0, -3.4, 3.4), (0, 0, .9), 1.7, 200); rim = area((2.3, 2.2, 2.7), (0, 0, 1.2), 1.3, 120); rim2 = area((-2.3, 2.2, 2.7), (0, 0, 1.2), 1.0, 90)
    shade = G.pop('_shade', None); LY = [(o, o.location.y) for o in (key, rim, rim2)]
    for i, t in ts:
        f = f'{out}/c_{i:05d}.png' if mode == 'frames' else f'{out}/c_{i}.png'
        if os.path.exists(f) and os.path.exists(f[:-3] + 'json'): continue
        st, S, M, C, P = fn(t); T0, sh = t, 0
        if name == 'sea': sh, t = seaside.clock(t)
        wc, we, kc, ke, rc, re = LIGHT[st]; b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (*wc, 1); b.inputs[1].default_value = we; key.data.color = kc; key.data.energy = ke * 1.18; rim.data.color = rim2.data.color = rc; rim.data.energy = re; rim2.data.energy = re * .7
        yo = S['pos'][1] if st in ('walk', 'seawalk') or name == 'sea' and st == 'seadusk' else 0
        for o, y0 in LY: o.location.y = y0 + yo   # 灯跟着走
        if name == 'phone': Q.place(son, S, P); Q.blanket(S, M)
        if name == 'rain': son, mom = Q.cats(st, cur)
        son.pose(**S); mom.pose(**M); fs, fm = son.sdf, mom.sdf; keep = ('eye', 'gl', 'nos', 'mo', 'tg'); mom.push(fs, .74, keep=keep); son.push(fm, .30, keep=keep); son.commit(); mom.commit()
        for g in G.values(): put(g, (0, 0, -50))
        w3 = lambda c, p: c.world(np.array([p], 'f8'))[0]
        if 'umb' in P: Q.place(st, S, M, P)
        if name == 'security':
            Q.place(st, S, M, P, t)
            for o in cur: o.hide_render = st == 'xray'
        if name == 'sea': Q.place(st, S, M, P, t)
        if 'hero' in P and t >= 4.17:
            g1, p1, g2 = P['hero']; a = A(.865, .3975, 1.587); h = son.hand[1] + A(.02, lerp(.0, -.05, p1), lerp(-.08, -.20, p1)); q = w3(mom, (0, -.385, .46)); p = lerp(lerp(a, h, g1), q, g2) + A(.02, -.08, 0) * win(t, 4.5, 4.75, 4.9, 5.1); ry = lerp(lerp(-1.5708, -.15, seg(p1, .1, .7)), M['yaw'], g2)
            shade(lerp(.42, 1, seg(t, 4.35, 4.85))); put(G['hero'], p, (-.08 * g1, .06 * sin(t * 9) * g1 * (1 - g2), ry), .96)
        if 'hug' in P:
            for n, x, y, zz, r in (('h0', -.150, -.330, .47, -.22), ('h1', .150, -.330, .47, .22), ('h2', 0, -.395, .44, .03)): put(G[n], w3(mom, (x, y, zz)), (-.10, r + .03 * sin(t * 6), M['yaw']))
        if 'bags' in P:
            w_ = P.get('walk', 0); sg = win(t, 11.12, 11.4, 11.5, 12.4) if t < C3 else 0
            for j in range(4):
                i = j % 2; q = 1 if i else -1; p = lerp(mom.hand[i], son.hand[i], P['bags'][0]) + (A(q * (.02 + .03 * P['bags'][0]), -.055, -.505) if j < 2 else mixp((-q * .15, -.17, -.50), (-q * .10, -.16, -.505), seg(t, 11.45, 11.9))); p[2] = max(p[2], .004); air = min(1, p[2] / .04); put(G['b%d' % j], p, (air * (.05 * sin(t * 5 + j) + .10 * w_ * q), air * (.05 * sin(t * 5.5 + j) + .10 * sin(t * 13 + j) * sg), .10 * sin(j * 2.3) + (.12 * q if j > 1 else -.06 * q)))
        hx = .004 * sin(t * 1.9) + .0016 * sin(t * 4.3); hy = .003 * sin(t * 2.3 + 1); z, cx, cy = C['zoom'], C['cx'] + hx, C['cy'] + hy; loc, at, fov = CAM[st]; camera(loc, at, fov); cd = sc.camera.data; T = np.tan(np.radians(fov / 2)); cd.angle = 2 * np.arctan(T / z); cd.shift_x = cx * z; cd.shift_y = cy * z
        bpy.context.view_layer.update(); mi = np.array(sc.camera.matrix_world.inverted())
        def pr(p): q = mi @ np.r_[p, 1]; return [float(.5 + (q[0] / -q[2] / (2 * T) - cx) * z * H / W), float(.5 - (q[1] / -q[2] / (2 * T) - cy) * z)]
        of = C.get('off'); info = dict(t=T0, ot=t, sh=sh, set=st, crowd=P.get('crowd', 0), off=of, plate=st if of is None else 'aisle_gap' if st == 'aisle' and t >= 4.17 else f'{st}_{round(of * 1000):04d}', zoom=z, cx=cx, cy=cy, pz=C['pz'], sonTop=pr(son.head([[0, 0, 1.05]])[0]), momTop=pr(mom.head([[0, 0, 1.05]])[0]), sonB=pr(w3(son, (0, -.2, 1.0))), momB=pr(w3(mom, (0, -.26, .50))), foot=pr((0, min(S['pos'][1], M['pos'][1]) if name == 'market' or st == 'walk' else 0, 0)))
        if 'umb' in P:
            def prv(a): q = np.c_[a, np.ones(len(a))] @ mi.T; return np.stack([.5 + (q[:, 0] / -q[:, 2] / (2 * T) - cx) * z * H / W, .5 - (q[:, 1] / -q[:, 2] / (2 * T) - cy) * z], -1)
            info['rain'] = Q.drops(t, prv, (son, 1) if P['side'] == 'son' else (mom, -1))
        render(f); json.dump(info, open(f[:-3] + 'json', 'w'))
if __name__ == '__main__': main()
