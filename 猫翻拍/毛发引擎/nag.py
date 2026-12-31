"""06 我妈真的太唠叨了 (21.5 秒): 出门前妈妈往儿子包里一样样塞东西 -> 儿子气成河豚 -> 爸爸嫌妈妈啰嗦 -> 妈妈默默把白菜抱回来
-> 儿子挡到妈妈身前 "我能嫌她烦, 你不行" -> 妈妈感动一秒, 又掏出秋裤。  从左到右: 妈妈 儿子 爸爸。凳子、包和吃的跟猫一起渲。"""
from movie import *
import sets
from sets import box, lathe, quad, plant, tree, sky, tile, F, R
from phone import rbox, solid
from security import spline, emo, jump
DUR = 21.5
T_FULL, T_POP, T_DAD, T_SAD, T_GLARE, T_UP, T_SORRY, T_HUG, T_PANTS = 4.9, 5.75, 7.7, 11.3, 12.35, 13.7, 16.9, 17.35, 19.4
BX, BY, BZ = -.34, -.52, .26                                  # 包底中心 (在换鞋凳上)
SLOT = dict(thermos=((-.53, -.50, .47), (0, -.16, .3)), eggs=((-.30, -.55, .60), (.55, .06, .05)), sausage=((-.13, -.60, .69), (.05, .1, -.1)), jar=((-.10, -.47, .55), (0, .16, .2)), pants=((-.36, -.700, .625), (.03, .05, 0)), cabbage=((-.20, -.47, .775), (.12, 1.32, .05)))
ORDER = [('thermos', 0.), ('eggs', .85), ('sausage', 1.65), ('jar', 2.4), ('pants', 3.1), ('cabbage', 3.85)]; FLY = .66
def q2(a, b, c, u): return tuple((1 - u) ** 2 * A(*a) + 2 * u * (1 - u) * A(*b) + u * u * A(*c))
def reach(h, S, L=.50):
    d = A(*h) - A(*S); n = np.linalg.norm(d); return tuple(A(*S) + d * min(1, L / n))
def momx(t): return -.66 + .10 * seg(t, T_UP + .1, T_UP + .7) + .06 * seg(t, T_HUG - .1, T_HUG + .35)
# ---------------------------------------------------------------- 动作
def nag(t):
    if t >= 100:   # 封面: 专门摆的
        st, s, m, c, P = nag(14.62); m.update(lid=(1.15, -.92), smile=-.5, look=(.6, .55), slant=-.25, hp=-.10); s.update(mouth=1.1, hy=.06, look=(.75, .02), lid=(.24, -.40)); P['items']['cabbage'] = ((m['pos'][0] + .02, -.34, .56), (.05, .5, .1), 1.); return st, s, m, dict(c, zoom=1.17, cx=.05 / 3.785, cy=(1.40 - 1.12) / 3.785), P
    P = dict(items={}); q = sin(t * 5); mx = momx(t)
    # ======== 东西: 从妈妈背后掏出来, 抡一圈扔进包里
    toss = 0.; hl = None; lean = 0.
    for i, (n, a) in enumerate(ORDER):
        a -= .25; u = float(np.clip((t - a) / FLY, 0, 1)); sp, sr = SLOT[n]
        if t < a: continue
        if u < 1:
            w = u ** 1.15; p = q2((mx - .12, .30, .55), (mx - .34, -.34, 1.50 if n == 'cabbage' else 1.32), sp, w); k = seg(u, .0, .35); P['items'][n] = (p, tuple(A(*sr) + A(.9, -1.2, .6) * (1 - w) * (1 if i % 2 else -1)), .35 + .65 * k); hl = (p, u); toss = sin(pi * u); lean += .05 * sin(pi * u)
        else: b = t - a - FLY; P['items'][n] = (tuple(A(*sp) + A(0, 0, .035 * np.exp(-b * 7) * abs(sin(b * 16)))), sr, 1.)
    settle = sum(np.exp(-max(0, t - a - FLY + .25) * 7) * sin(max(0, t - a - FLY + .25) * 22) * (t > a + FLY - .25) for _, a in ORDER)
    P['bag'] = .06 * settle; heap = sum(t > a + FLY - .25 for _, a in ORDER)
    # ======== 妈妈
    talkT = t < T_FULL - .2; sho = seg(t, T_POP - .05, T_POP + .1) * (1 - seg(t, 7.0, 7.4)); hurt = seg(t, 9.2, 9.8) * (1 - seg(t, T_UP + .15, T_UP + .5)); deep = seg(t, 10.4, 11.0) * (1 - seg(t, T_UP + .15, T_UP + .5)); wow = win(t, T_UP + .15, T_UP + .45, T_HUG - .1, T_HUG + .2); hug = seg(t, T_HUG - .1, T_HUG + .35) * (1 - .55 * seg(t, T_PANTS, T_PANTS + .3)); pt = seg(t, T_PANTS + .05, T_PANTS + .65); q6 = sin(t * 6.5)
    mp = (mx, -.02 + .05 * wow, .012 * abs(sin(t * 7.4)) * talkT + jump(t, T_POP, .05, .28)); yaw = .24 * (1 - .4 * deep) - .06 * hug; ln = lean - .05 * sho + .05 * hug
    m = dict(t=t, pos=mp, yaw=yaw, lean=ln, squash=.05 * hurt + .05 * deep, smile=lerp(1, -1, max(hurt, sho * .6)), hy=.26 * (1 - .75 * deep) + .10 * wow * 0, hp=-.16 + .06 * sho + .20 * hurt + .16 * deep - .04 * wow, ht=.05 * q * talkT + .06 * deep + (.17 + .025 * q6) * hug, look=(lerp(.55, -.1, deep), .45 * (1 - hurt) - .75 * deep + .25 * wow), ears=.95 * sho + .75 * hurt + .35 * deep, mouth=.8 * talk(t) if talkT else 0, lid=(.80, -.62), noblink=False)
    if t < T_FULL and t > T_FULL - .25: m['mouth'] = .3
    m['lid'] = mixp(m['lid'], (1.12, -.90), max(sho, wow)); m['lid'] = mixp(m['lid'], (.42, -.60), .75 * hurt + .25 * deep); m['smile'] = lerp(m['smile'], .4, wow); m['hoff'] = (.02 * q6 * hug * 0 + .03 * hug, 0, .007 * q6 * hug)
    if 7.3 < t < 8.6: m['mouth'] = .45 * talk(t) * win(t, 7.3, 7.4, 8.4, 8.55); m['smile'] = .5; 
    if 11.45 < t < 12.1: m['mouth'] = .22 * win(t, 11.45, 11.55, 11.85, 12.05)
    if t > 9.0 and t < T_HUG: m['noblink'] = sho > 0 or wow > .1
    if T_HUG + .1 < t < T_PANTS - .1: m['eyes'] = 'happy'; m['mouth'] = .45 + .2 * sin(t * 8)
    if t > T_PANTS - .1: m['mouth'] = .75 * talk(t) * win(t, T_PANTS, T_PANTS + .15, 20.9, 21.0); m['lid'] = mixp((1.05, -.8), (.82, -.62), seg(t, 19.8, 20.2)); m['smile'] = 1; m['look'] = (.6, .55)
    if t > 20.95: m['eyes'] = 'happy'
    m['slant'] = -.30 * max(hurt, deep) - .12 * wow
    # 白菜: 默默抱回怀里, 儿子护住她以后再放回包里
    S0 = (-.165, -.01, .785); S1 = (.165, -.01, .785); rest = [(-.25, -.14, .46), (.24, -.20, .50)]; hd = list(rest); w2 = lambda p: locp(p, mp, yaw, ln)
    if hl: k = 1 - seg(hl[1], .62, .95); hd[0] = mixp(rest[0], reach(w2(A(*hl[0]) + A(.02, .0, -.05)), S0), seg(hl[1], 0, .12) * k); hd[1] = mixp(rest[1], (.22, -.36, .74), .5 + .5 * sin(t * 7))
    elif t < T_FULL: hd = [(-.18, -.32, .66 + .03 * sin(t * 9)), (.20, -.36, .72 + .03 * sin(t * 9 + 1))]
    wr = seg(t, T_FULL, T_FULL + .3) * (1 - seg(t, T_SAD - .2, T_SAD + .2)); cl = [(-.07, -.285, .665), (.07, -.285, .665)]
    if T_FULL <= t: hd = [mixp(rest[i], cl[i], wr) for i in (0, 1)]
    tk = seg(t, T_SAD + .05, T_SAD + .85); bk = seg(t, T_HUG - .75, T_HUG - .25)
    if t > T_SAD - .2:
        sp, sr = SLOT['cabbage']; ch = mp[0] + .05, mp[1] - .33, .555 - .03 * deep; p = A(*mixp(sp, ch, tk)) + A(0, 0, .10 * sin(pi * tk)); p = A(*mixp(p, sp, bk)) + A(0, 0, .16 * sin(pi * bk)); r = mixp(mixp(sr, (.05, .62, .1), tk), sr, bk); P['items']['cabbage'] = (tuple(p), r, 1.)
        g = seg(t, T_SAD - .2, T_SAD + .12) * (1 - seg(t, T_HUG - .35, T_HUG - .1)); hd = [mixp(hd[0], reach(w2(p + A(-.10, -.075, -.03)), S0, .56), g), mixp(hd[1], reach(w2(p + A(.10, -.075, .0)), S1, .56), g)]
    hh = [(.27, -.36, .73 + .01 * q6), (.40, -.20, .86 + .01 * q6)]; hd = [mixp(hd[i], hh[i], hug / max(hug, 1e-6) * seg(t, T_HUG - .1, T_HUG + .3)) for i in (0, 1)]
    if t > T_PANTS:
        sp, sr = SLOT['pants']; hold = A(.0, -.42, 1.02 + .012 * sin(t * 9)); mid = A(-.30, -.62, .98); p = A(*q2(sp, tuple(mid), tuple(hold), pt)); P['items']['pants'] = (tuple(p), mixp(sr, (.0, .05 * sin(t * 8), .06), pt), 1.); g = seg(t, T_PANTS - .12, T_PANTS + .12); hd = [mixp(hd[i], reach(w2(p + A((-.17, .13)[i], -.03, .0)), (S0, S1)[i], .66), g) for i in (0, 1)]
    m['hands'] = hd
    # ======== 儿子
    f = min(heap / 6, 1) * (1 - seg(t, 7., 7.6)); tn = seg(t, T_UP, T_UP + .38) * (1 - seg(t, T_HUG - .25, T_HUG + .15)); puff = seg(t, T_FULL - .1, T_POP - .12) * (1 - seg(t, T_POP - .06, T_POP + .06)) + .35 * win(t, 7.1, 7.4, 8.2, 8.8); yell = win(t, T_POP - .04, T_POP + .06, 6.85, 7.0); gl = seg(t, T_GLARE + .55, T_GLARE + 1.0); hr = win(t, 11.35, 11.65, T_GLARE + .55, T_GLARE + .85); shout = win(t, T_UP + .28, T_UP + .38, T_UP + 1.55, T_UP + 1.7); say2 = win(t, 15.45, 15.55, 16.75, 16.85)
    go = lambda z: (.0 + .02 * seg(z, T_UP, T_UP + .38) - .02 * seg(z, T_HUG - .25, T_HUG + .15), 0 - .14 * seg(z, T_UP, T_UP + .38) + .14 * seg(z, T_HUG - .25, T_HUG + .15)); sx, sy = go(t); syaw = .46 * tn; sl = .05 * shout - .012 * q6 * hug - .02 * sho * 0; sp_ = (sx, sy, jump(t, T_POP - .03, .06, .26) + jump(t, T_UP + .02, .05, .30))
    s = dict(t=t, pos=sp_, yaw=syaw, lean=sl, smile=-1, puff=max(0, puff), ears=.55 * f * (t < T_POP) + .8 * yell + .5 * shout + .35 * gl * (1 - seg(t, T_HUG, T_HUG + .4)) + .4 * hug, lid=mixp((.40, -.5), (.24, -.40), f), look=(0, 0), hy=0., hp=.02 + .05 * f, ht=0., mouth=0., feet=steps(go, t, T_UP, T_UP + .4, 2, 0, .06, syaw) if T_UP - .1 < t < T_HUG - .3 else steps(go, t, T_HUG - .25, T_HUG + .15, 2, 1, .04, syaw) if t > T_HUG - .3 else ((0, 0), (0, 0)))
    # 一开始还想插嘴, 每次都被打断
    for a in (.75, 1.55, 2.35, 3.05): k = win(t, a, a + .1, a + .22, a + .34); s['mouth'] = max(s['mouth'], .35 * k)
    ey = win(t, .1, .3, .6, .75) + win(t, 1.0, 1.2, 1.9, 2.1) + win(t, 3.0, 3.2, 3.9, 4.1); s['look'] = (-.75 * ey, -.45 * ey); s['hy'] = -.10 * ey; rollup(s, t, 2.15, 2.7, 2.85, 3.05, -1); s['ht'] = .02 * sin(t * 2)
    if T_FULL - .1 < t < T_POP: s['hp'] = .10; s['hoff'] = (.006 * sin(t * 60) * puff, 0, .01 * puff); s['lid'] = (.16, -.30)
    if yell > .3: s['eyes'] = 'shut'
    if T_POP - .1 < t < 7.1: s['mouth'] = 1.3 * yell * (.8 + .2 * sin(t * 22)); s['hp'] = .10 - .24 * yell; s['hoff'] = (.007 * sin(t * 55) * yell, -.02 * yell, 0)
    dl = win(t, 8.2, 8.5, 9.1, 9.4); s['look'] = tuple(A(*s['look']) + A(.7, .05) * dl + A(-.85, -.55) * hr + A(.95, .02) * gl * (1 - tn)); s['hy'] += .10 * dl - .16 * hr + .20 * gl * (1 - tn) + .16 * tn; s['noblink'] = t > 11.3 and t < 16
    if t > T_SAD: s['lid'] = mixp(mixp((.40, -.5), (.62, -.50), hr), (.17, -.36), gl * (1 - .35 * seg(t, T_HUG, T_HUG + .4)))
    if t > T_UP: s['look'] = mixp(s['look'], (.80, .05), tn); s['hp'] = .06 * (1 - shout) - .03 * shout; s['mouth'] = 1.05 * shout * (.72 + .28 * abs(sin(t * 10))) + .75 * say2 * talk(t)
    if t > T_HUG - .2: k = seg(t, T_HUG - .1, T_HUG + .3); s['lid'] = mixp(s['lid'], (.40, -.5), k); s['look'] = mixp(s['look'], (.25, .1), k); s['hy'] = lerp(s['hy'], .05, k); s['ht'] = .045 * hug; s['smile'] = lerp(-1, -.2, win(t, T_HUG + .5, T_HUG + .9, T_PANTS - .1, T_PANTS + .2))
    if t > T_PANTS: k = win(t, T_PANTS + .35, T_PANTS + .5, 20.1, 20.3); s['look'] = mixp(s['look'], (-.45, -.95), k); s['hp'] += .10 * k; s['lid'] = mixp(s['lid'], (.85, -.65), k); s['noblink'] = True; rollup(s, t, 20.35, 20.95, 30, 31, -1); s['mouth'] = .5 * win(t, 20.6, 20.75, 21.1, 21.25)
    s['slant'] = .17 + .20 * max(gl, min(1, puff), yell * .8) * (1 - seg(t, T_HUG, T_HUG + .4))
    fist = seg(t, T_FULL - .2, T_FULL + .2) * (1 - seg(t, 6.95, 7.4)); arm = [mixp(h, (h[0] * .93, -.20, .93 + .01 * sin(t * 50)), fist) for h in ARM(.10 * sin(t * 2.2))]
    if t > T_UP - .1: wl = lambda p: locp(p, sp_, syaw, sl); ST_ = [(-.15, -.01, 1.195), (.15, -.01, 1.195)]; up = seg(t, T_UP + .03, T_UP + .36) * (1 - seg(t, T_HUG - .35, T_HUG + .05)); wag = .02 * sin(t * 19) * (shout + say2); arm = [mixp(arm[0], reach(wl((-.36, -.40, .75)), ST_[0], .53), up), mixp(arm[1], reach(wl((.50, -.36, 1.10 + wag)), ST_[1], .53), up)]
    s['hands'] = arm
    # ======== 爸爸
    P['dad'] = None
    if t > T_DAD:
        t1 = T_DAD + 1.35; g = lambda z: (lerp(1.72, .67, seg(z, T_DAD - .3, t1)) + .17 * seg(z, T_UP + .25, T_UP + .65), lerp(1.35, .14, seg(z, T_DAD - .3, t1)) + .24 * seg(z, T_UP + .25, T_UP + .65)); dx, dy = g(t); wk = 1 - seg(t, t1 - .3, t1); sp1 = win(t, 9.05, 9.15, 10.15, 10.25); sp2 = win(t, 10.3, 10.4, 11.15, 11.25); jab = sp1 + sp2; sk = seg(t, T_UP + .22, T_UP + .40); sor = win(t, T_SORRY + .05, T_SORRY + .15, 17.75, 17.9); calm = seg(t, 17.9, 18.4); lol = win(t, 20.2, 20.4, 30, 31); dyaw = -.62 * wk - .30 * (1 - wk) - .10 * sk; dp = (dx, dy, .012 * abs(sin(t * 12)) * wk + jump(t, T_UP + .25, .07, .32))
        d = dict(t=t, pos=dp, yaw=dyaw, lean=.035 * jab * sin(t * 6) * .5 - .03 * jab + .075 * sk * (1 - .6 * calm), feet=steps(g, t, T_DAD - .3, t1, 7, 0, .06, dyaw) if t < t1 + .1 else steps(g, t, T_UP + .25, T_UP + .65, 2, 1, .06, dyaw) if t > T_UP else ((0, 0), (0, 0)), smile=lerp(-1, -.5, calm) + 1.2 * lol, hy=-.32 * (1 - .3 * sk), hp=.05 - .10 * sk + .14 * sor, look=(-.75, -.45 * (1 - sk) + .05), lid=mixp((.42, -.55), (1.10, -.90), sk * (1 - .75 * calm)), mouth=.75 * jab * talk(t) + .55 * sk * (1 - seg(t, T_UP + 1.6, T_UP + 2.0)) + .4 * sor * talk(t), ears=.2 + .75 * sk * (1 - .6 * calm), squash=.06 * sk * (1 - .6 * calm), noblink=T_UP < t < 17, slant=.14 * (1 - sk), tail=-.1)
        dw = lambda p: locp(p, dp, dyaw, d['lean']); ds = [(-.182, -.01, 1.03), (.182, -.01, 1.03)]; sw = .10 * sin(t * 12) * wk; hang_ = [(-.31, -.08 + sw, .56), (.31, -.08 - sw, .56)]; pnt = reach(dw((dx - .46, dy - .40, 1.04 + .05 * sin(t * 15))), ds[0], .56); hip = (.335, -.06, .68); a0 = mixp(hang_[0], pnt, seg(t, 8.9, 9.1) * (1 - sk)); a1 = mixp(hang_[1], hip, seg(t, 8.9, 9.2) * (1 - sk)); gd = [(-.13, -.36, .90 + .02 * sin(t * 30) * (1 - calm)), (.13, -.36, .90 + .02 * sin(t * 30 + 1) * (1 - calm))]; d['hands'] = [mixp(a0, gd[0], sk * (1 - calm)), mixp(a1, gd[1], sk * (1 - calm))]
        if lol > .5: d['eyes'] = 'happy'
        P['dad'] = d
    # ======== 镜头 (都是慢慢推拉, 不硬切)
    c1 = seg(t, T_FULL - .35, T_FULL + .25) * (1 - seg(t, 6.95, 7.75)); c2 = seg(t, T_SAD - .1, T_SAD + .6) * (1 - seg(t, T_GLARE + .15, T_GLARE + .7)); c3 = seg(t, T_GLARE + .15, T_GLARE + .7) * (1 - seg(t, T_UP - .12, T_UP + .38)); wide = seg(t, 6.95, 7.9); hg = seg(t, T_HUG, T_HUG + 1.0)
    K = lambda z, x, zc: A(z, x / 3.785, (zc - 1.12) / 3.785); a = K(1.34 + .012 * t, -.28, 1.25); b = K(1.05 + .006 * max(0, t - 8), .05, 1.24); b = lerp(b, K(1.42 + .02 * (t - 15.2), -.00, 1.36), seg(t, 15.1, 15.9) * (1 - seg(t, 16.75, 17.5))); b = lerp(b, K(1.14 + .014 * max(0, t - 18), -.03, 1.22), hg); c = lerp(a, b, wide); c = lerp(c, K(2.30 + .07 * (t - 5), 0, 1.60), c1); c = lerp(c, K(1.95, -.52, 1.02), c2); c = lerp(c, K(2.5 + .10 * (t - T_GLARE), .0, 1.60), c3); shk = (.0035 * (yell + shout)) * sin(t * 47)
    return 'home', s, m, dict(zoom=float(c[0]), cx=float(c[1]) + shk, cy=float(c[2]) + shk * .7, pz=1.), P
# ---------------------------------------------------------------- 道具
def cabbage():
    V, C, Fs = [], [], []; wh, ye, gr = A(.93, .95, .84), A(.80, .86, .42), A(.22, .50, .08); nu, nv = 25, 21
    for k in range(13):
        a0 = k * 2.4; rad = .040 + .0050 * k; top = .40 - .006 * k; U, Q = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); u, v = U.ravel(), Q.ravel(); wd = .55 + .75 * v ** 1.3; ang = a0 + u * wd * (1.15 - .02 * k); edge = np.maximum(smooth(.55, 1, abs(u)), smooth(.80, 1, v)) * smooth(.3, .7, v); rr = rad + .055 * sin(pi * np.clip(v * .86, 0, 1)) + .018 * edge * sin(u * 17 + k) + .012 * edge * sin(v * 31 + k * 2) + .030 * (k / 13) * smooth(.75, 1, v); z = -.19 + top * v * (1 - .10 * u ** 2) + .010 * edge * sin(u * 23 + k)
        i = np.arange((nv - 1) * (nu - 1)); q = (i // (nu - 1)) * nu + i % (nu - 1); Fs.append(np.stack([q, q + 1, q + nu + 1, q + nu], -1) + len(V) * nu * nv); V.append(np.stack([rr * np.cos(ang), rr * sin(ang), z], -1)); rib = smooth(.30 * (1.1 - v), .10 * (1.1 - v), abs(u)); g = np.clip(smooth(.28, .75, v) + .25 * edge, 0, 1) * (1 - .85 * rib); C.append(wh + (ye - wh) * np.minimum(1, g * 2)[:, None] + (gr - ye) * np.clip(g * 2 - 1, 0, 1)[:, None])
    return Mesh('cabbage', np.concatenate(V), np.concatenate(Fs), mat('cab', rough=.42, attr=True, spec=.4), np.concatenate(C)).o
def pants():
    def f(p):
        x, y, z = p[..., 0], p[..., 1] * 2.6, p[..., 2]; q = np.stack([x, y, z], -1); d = np.maximum(ell(q, (0, 0, -.05), (.165, .085, .16)), z)
        for e in (-1, 1): d = smin(d, np.maximum(cap(q, (e * .078, 0, -.10), (e * .105, 0, -.62), .080, .058), -.60 - z), .03)
        return np.maximum(d, z + .0) * .6
    v, t = grid(f, (-.22, -.07, -.66), (.22, .07, .03), .0085); red, dk = A(.86, .02, .04), A(.62, .01, .03); rb = (v[:, 2] > -.045) | (v[:, 2] < -.555); c = np.where(rb[:, None], dk, red) * (.90 + .10 * sin(v[:, 0] * 420))[:, None]; v = v + np.stack([0 * v[:, 0], .010 * sin(v[:, 2] * 18 + v[:, 0] * 9), 0 * v[:, 0]], -1)
    return Mesh('pants', v, t, mat('pants', rough=.95, attr=True, spec=.05, sheen=.5), c).o
class Props:
    def __init__(s):
        I = s.I = {}; wd = mat('bench', (.62, .38, .19), rough=.4, coat=.25); cu = mat('cush', (.96, .86, .66), rough=.95, sheen=.4)
        box(wd, (BX, BY, .19), (.92, .34, .035), .012); [box(wd, (BX + a * .40, BY + b * .12, .09), (.045, .045, .18), .008) for a in (-1, 1) for b in (-1, 1)]; solid(lambda p: rbox(p, (BX, BY, .232), (.455, .165, .028), .026), (BX - .5, BY - .2, .19), (BX + .5, BY + .2, .28), .010, cu)
        # 旅行包: 开着口, 前面有个小鱼布贴
        cv = mat('canvas', (.03, .33, .36), rough=.9, sheen=.3); st = mat('strap', (.94, .76, .42), rough=.7); f = lambda p: np.maximum(np.maximum(rbox(p, (0, 0, .16), (.315, .150, .17), .065) - .010 * sin(p[..., 0] * 21 + p[..., 2] * 9) * .5, p[..., 2] - .295 - .012 * sin(p[..., 0] * 13)), -rbox(p, (0, 0, .24), (.285, .120, .19), .05)); v, t = grid(f, (-.36, -.20, -.03), (.36, .20, .34), .010); b = Mesh('bag', v, t, cv).o; g = [b]
        for q in (-1, 1): c = spline([(-.14, q * .155, .03), (-.14, q * .160, .20), (-.10, q * .165, .33), (0, q * .172, .36), (.10, q * .165, .33), (.14, q * .160, .20), (.14, q * .155, .03)], 40); g.append(Mesh('str', tube(c, .013, 8), tubef(40, 8), st).o)
        im = Image.new('RGB', (500, 500), (250, 238, 210)); e = emo('🐟', 380); im.paste(e, (60, 60), e); d = ImageDraw.Draw(im); d.rectangle([14, 14, 486, 486], outline=(214, 90, 60), width=14); g.append(obj(sets.boxd(mat('pw', (.98, .93, .82), rough=.8), 0, sets.tmat(im, rough=.85, spec=.1)), (.235, -.158, .15), 0, (.10, .012, .10))); s.bag = group(g)
        # 保温杯
        rd = mat('thr', (.10, .44, .74), rough=.25, coat=.6); sv = mat('stl', (.75, .76, .78), rough=.18, coat=.5); I['thermos'] = group([obj(lathe([(0, 0), (.046, 0), (.050, .008), (.050, .235), (.044, .25)], rd, 40)), obj(lathe([(.044, .25), (.047, .252), (.047, .325), (.040, .336), (0, .336)], sv, 40)), obj(lathe([(.0506, .060), (.0508, .175)], mat('thb', (.98, .95, .88), rough=.4), 40))])
        # 一板鸡蛋
        ct = mat('cart', (.70, .60, .48), rough=.95); g = [solid(lambda p: np.maximum(rbox(p, (0, 0, .02), (.170, .095, .035), .02), -np.min([np.linalg.norm((p - A(x, y, .060)) / A(1, 1, 1.2), axis=-1) - .036 for x in (-.12, -.04, .04, .12) for y in (-.045, .045)], axis=0)), (-.2, -.12, -.03), (.2, .12, .08), .006, ct).o]; eg = lathe([(1e-4, -.046)] + [(.034 * sin(a) * (1 + .13 * np.cos(a)), -.046 * np.cos(a)) for a in np.linspace(.15, pi - .05, 18)], mat('egg', (.86, .56, .36), rough=.45, sss=.1), 28)
        g += [obj(eg, (x, y, .062)) for x in (-.12, -.04, .04, .12) for y in (-.045, .045)]; I['eggs'] = group(g)
        # 一串香肠
        sm = mat('saus', (.50, .055, .035), rough=.22, coat=.6, spec=.6); g = []
        for i, (x, a) in enumerate(((-.062, .10), (.0, -.05), (.060, -.16))): z = np.linspace(0, 1, 16); c = np.stack([x + a * z * .4 + .015 * sin(z * 3), -.012 * i - .055 * sin(z * pi * .6), .03 - .24 * z], -1); g.append(Mesh('sg', tube(c, .025 * np.clip(sin(np.clip(z, .015, .985) * pi) * 3.2, .1, 1) ** .6, 12, (1, 0, 0)), tubef(16, 12), sm).o)
        c = spline([(-.062, 0, .03), (-.03, 0, .085), (0, -.01, .03), (.03, 0, .08), (.060, -.02, .03)], 30); g.append(Mesh('rp', tube(c, .005, 6), tubef(30, 6), mat('rp', (.93, .86, .70), rough=.8)).o); I['sausage'] = group(g)
        # 妈妈牌辣酱
        lb = Image.new('RGB', (900, 330), (252, 236, 190)); d = ImageDraw.Draw(lb); d.rectangle([0, 0, 900, 46], fill=(200, 30, 34)); d.rectangle([0, 284, 900, 330], fill=(200, 30, 34))
        for x in (225, 675): d.text((x, 165), '妈妈辣酱', font=F(98), fill=(190, 24, 30), anchor='mm')
        I['jar'] = group([obj(lathe([(0, 0), (.052, 0), (.056, .010), (.056, .034), (.056, .125), (.056, .135), (.046, .152)], mat('jg', (.46, .05, .015), rough=.12, coat=.8), 48, (sets.tmat(lb, rough=.5), .034, .125))), obj(lathe([(.050, .150), (.054, .152), (.054, .182), (.050, .188), (0, .188)], mat('jl', (.95, .72, .16), rough=.3, coat=.5), 48))])
        I['cabbage'] = group([cabbage()]); I['pants'] = group([pants()])
    def place(s, P, t):
        put(s.bag, (BX, BY, BZ), (0, P['bag'] * .35, .03), 1.); s.bag.scale = (1 - P['bag'] * .25, 1 - P['bag'] * .25, 1 + P['bag'])
        for n, o in s.I.items(): put(o, *(P['items'].get(n) or ((0, 0, -50), (0, 0, 0), 1.)))
# ---------------------------------------------------------------- 背景: 玄关
def home():
    sky(-2.4, e=1.0); Y, H, X0, X1 = 2.7, 3.1, -2.7, 2.7; wl = mat('wall', (.62, .76, .66), rough=.9); cream = mat('cr', (.95, .92, .85), rough=.45); wd = mat('wd', (.52, .31, .16), rough=.4, coat=.2); gold = mat('gd', (.90, .64, .22), rough=.22, coat=.5)
    dx0, dx1, dz = -1.13, -.13, 2.36; wx0, wx1, wz0, wz1 = .98, 1.72, 1.25, 2.45   # 门洞 / 小窗
    for v in (((X0, 0), (dx0, 0), (dx0, H), (X0, H)), ((dx1, 0), (wx0, 0), (wx0, H), (dx1, H)), ((wx1, 0), (X1, 0), (X1, H), (wx1, H)), ((dx0, dz), (dx1, dz), (dx1, H), (dx0, H)), ((wx0, 0), (wx1, 0), (wx1, wz0), (wx0, wz0)), ((wx0, wz1), (wx1, wz1), (wx1, H), (wx0, H))): quad([(x, Y, z) for x, z in v], wl)
    for q in (X0, X1): quad([(q, -8, 0), (q, Y, 0), (q, Y, H), (q, -8, H)], wl)
    quad([(X0, -8, 0), (X1, -8, 0), (X1, Y, 0), (X0, Y, 0)], sets.tmat(tile((190, 132, 82), (150, 98, 58), 6, var=8), rough=.32, rep=(3, 6))); quad([(X0, Y, H), (X1, Y, H), (X1, -1, H), (X0, -1, H)], cream); box(cream, (0, Y - .03, H - .06), (5.4, .06, .12), .01)
    # 护墙板
    for a, b in ((X0, dx0 - .10), (dx1 + .10, X1)):
        box(cream, ((a + b) / 2, Y - .015, .50), (b - a, .03, 1.0)); box(cream, ((a + b) / 2, Y - .03, 1.02), (b - a, .06, .05), .01); box(cream, ((a + b) / 2, Y - .03, .08), (b - a, .05, .16), .01); n = max(1, round((b - a) / .55)); [box(cream, (a + (k + .5) * (b - a) / n, Y - .035, .55), ((b - a) / n - .12, .02, .66), .012) for k in range(n)]
    # 大门: 珊瑚红, 贴着倒福, 上面两盏小灯笼
    rd = mat('door', (.74, .13, .09), rough=.38, coat=.35); cx = (dx0 + dx1) / 2; box(rd, (cx, Y + .01, dz / 2), (dx1 - dx0, .06, dz)); [box(rd, (cx + a * .23, Y - .03, z), (.34, .03, h), .015) for a in (-1, 1) for z, h in ((.52, .72),)]; box(rd, (cx, Y - .03, 1.62), (.80, .03, 1.18), .015)
    for x in (dx0 - .05, dx1 + .05): box(cream, (x, Y - .03, dz / 2 + .03), (.11, .10, dz + .06), .012)
    box(cream, (cx, Y - .03, dz + .06), (dx1 - dx0 + .24, .12, .13), .015); obj(lathe([(0, 0), (.032, .004), (.036, .02), (.02, .035), (.014, .06), (0, .06)], gold, 24), (dx1 - .10, Y - .10, 1.06), 0, 1, pi / 2); box(gold, (dx1 - .17, Y - .13, 1.06), (.15, .022, .026), .008); box(gold, (dx1 - .10, Y - .055, 1.22), (.05, .02, .09), .008)
    im = Image.new('RGB', (600, 600), (206, 20, 28)); d = ImageDraw.Draw(im); d.rectangle([26, 26, 574, 574], outline=(250, 200, 90), width=12); q = Image.new('L', (600, 600), 0); ImageDraw.Draw(q).text((300, 296), '福', font=F(430), fill=255, anchor='mm'); im.paste((252, 206, 96), (0, 0), q.rotate(45, resample=Image.BICUBIC)); o = box(mat('fu', (.80, .08, .10)), (cx, Y - .055, 1.74), (.40, .008, .40), 0, sets.tmat(im, rough=.5)); o.rotation_euler = (0, pi / 4, 0)
    lr = mat('lan', (.95, .09, .05), rough=.6, emit=.55); prof = [(.05, -.115)] + [(.05 + .085 * sin(a) ** .8, -.115 * np.cos(a)) for a in np.linspace(.1, pi - .1, 14)] + [(.05, .115)]
    for x in (dx0 - .32, dx1 + .32): box(gold, (x, Y - .22, 2.52), (.008, .008, .30)); obj(lathe(prof, lr, 32), (x, Y - .22, 2.26)); [obj(lathe([(0, -.012), (.056, -.012), (.056, .012), (0, .012)], gold, 24), (x, Y - .22, 2.26 + a * .12)) for a in (-1, 1)]; box(mat('ts', (.95, .70, .16)), (x, Y - .22, 2.04), (.022, .022, .17), .008); box(wd, (x, Y - .12, 2.665), (.03, .24, .03), .006)
    # 右边小窗
    for x in (wx0, (wx0 + wx1) / 2, wx1): box(cream, (x, Y - .01, (wz0 + wz1) / 2), (.05, .10, wz1 - wz0 + .05))
    for z in (wz0, (wz0 + wz1) / 2 + .1, wz1): box(cream, ((wx0 + wx1) / 2, Y - .01, z), (wx1 - wx0 + .05, .09, .05))
    box(cream, ((wx0 + wx1) / 2, Y - .08, wz0 - .03), (wx1 - wx0 + .2, .20, .05), .01); [tree(x, 9 + i, 1.0) for i, x in enumerate((.6, 2.4, 4.2))]; quad([(-30, 3.4, -.8), (30, 3.4, -.8), (30, 60, -.8), (-30, 60, -.8)], mat('gr', (.25, .45, .14), rough=.9)); quad([(X0, Y + .3, 0), (dx1 + .2, Y + .3, 0), (dx1 + .2, Y + .3, H), (X0, Y + .3, H)], wl)
    # 门右边: 挂衣钩 + 大衣 + 围巾, 下面是鞋柜
    rx = .42; box(wd, (rx, Y - .05, 1.98), (.74, .04, .10), .012)
    for x in (-.27, 0, .27): obj(lathe([(.012, 0), (.012, .07), (.024, .08), (.020, .10), (0, .10)], gold, 16), (rx + x, Y - .06, 1.98), 0, 1, pi / 2)
    for x, c, L in ((-.25, (.93, .66, .22), .58), (.02, (.20, .30, .55), .66)):
        m = mat('coat', c, rough=.95, sheen=.4); solid(lambda p: smin(smin(ell(p, (0, 0, -.12), (.10, .055, .12)), rbox(p, (0, 0, -L / 2 - .06), (.115, .055, L / 2), .05) - .012 * sin(p[..., 0] * 60) * smooth(-.1, -L, p[..., 2]), .06), smin(cap(p, (-.09, 0, -.12), (-.16, 0, -L * .75), .045, .038), cap(p, (.09, 0, -.12), (.16, 0, -L * .75), .045, .038), .01), .02), (-.24, -.10, -L - .15), (.24, .10, .04), .012, m).o.location = (rx + x, Y - .14, 1.97)
    sc = mat('scf', (.88, .20, .24), rough=.95, sheen=.4); [box(sc, (rx + .27 + a * .035, Y - .13 - .02 * a, 1.70 - .05 * a), (.065, .025, .52), .012) for a in (-1, 1)]
    box(cream, (rx + .02, Y - .20, .43), (.86, .36, .80), .015); box(wd, (rx + .02, Y - .20, .85), (.92, .40, .045), .012)
    for a in (-1, 1): box(cream, (rx + .02 + a * .21, Y - .385, .44), (.39, .02, .70), .012); obj(lathe([(0, 0), (.018, .006), (.014, .02), (0, .024)], gold, 16), (rx + .02 + a * .045, Y - .395, .50), 0, 1, pi / 2)
    n0 = len(bpy.data.objects); old = set(bpy.data.objects); plant(rx + .30, Y - .20, .46); [setattr(o, 'location', (o.location.x, o.location.y, .87)) for o in set(bpy.data.objects) - old]
    obj(lathe([(0, 0), (.05, 0), (.10, .035), (.105, .04), (.04, .01), (0, .01)], mat('dish', (.30, .62, .72), rough=.2, coat=.6), 32), (rx - .22, Y - .25, .875)); [box(gold, (rx - .22 + .03 * a, Y - .25, .90), (.05, .015, .012), .003, None, a) for a in (-1, .4)]
    # 墙上: 全家福 + 小挂画; 左边大绿植, 伞桶, 地垫
    def pic(x, z, w, h, em, c): im = Image.new('RGB', (600, int(600 * h / w)), c); k = len(em); [(lambda E_: im.paste(E_, (int(300 + (i - (k - 1) / 2) * 170 - 110), im.size[1] // 2 - 110), E_))(emo(ch, 220)) for i, ch in enumerate(em)]; box(wd, (x, Y - .03, z), (w + .07, .04, h + .07), .008); box(cream, (x, Y - .055, z), (w, .01, h), 0, sets.tmat(im, rough=.5))
    pic(-1.78, 1.92, .46, .36, '😺😼😸', (250, 214, 150)); pic(-1.92, 1.40, .30, .30, '🐾', (250, 190, 176)); pic(2.10, 1.95, .34, .42, '🐟', (176, 214, 226)); plant(-1.62, 1.95, 1.35); plant(1.95, 2.1, 1.25)
    obj(lathe([(0, 0), (.10, 0), (.115, .02), (.115, .42), (.105, .42), (.105, .03), (0, .03)], mat('ub', (.95, .78, .30), rough=.4, coat=.3), 32), (-1.28, 2.42, 0)); [obj(lathe([(.004, .02), (.035, .20), (.030, .52), (.008, .60), (.008, .74)], mat('um', c, rough=.7), 16), (-1.28 + a * .035, 2.42, 0), 0, 1, 0, a * .09) for a, c in ((-1, (.20, .42, .70)), (1, (.85, .30, .40)))]
    rg = Image.new('RGB', (1200, 700), (238, 206, 150)); d = ImageDraw.Draw(rg); [d.rounded_rectangle([20 + i * 34, 20 + i * 34, 1180 - i * 34, 680 - i * 34], 60 - i * 8, fill=c) for i, c in enumerate(((206, 92, 70), (250, 236, 208), (70, 140, 140), (250, 236, 208)))]; [rg.paste(E_, (x, 260), E_) for x in (260, 510, 760) for E_ in (emo('🐾', 180),)]; quad([(-1.35, -.95, .006), (1.35, -.95, .006), (1.35, .95, .006), (-1.35, .95, .006)], sets.tmat(rg, rough=.95, spec=.05))
    area((0, -2.5, 2.95), (0, 1.5, 1.1), 2.4, 85, (1, .93, .84)); area((-.6, 1.5, 2.95), (-.6, 2.6, 1.2), .7, 12, (1, .82, .60)); area((2.3, .8, 2.3), (.6, 2.4, 1.0), .8, 14, (1, .80, .55))
sets.SETS['home'] = home
