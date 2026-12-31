"""07 跨年全家舞 (20 秒): 说好整整齐齐, 妈妈越跳越抢镜 -> 屁股把儿子爸爸顶开 -> 转圈踢腿 -> 冲到镜头前把俩人全挡住
-> 发现挡了别人, 退到最后面 -> 儿子和爸爸把她拉回最中间, 戴上小皇冠。  从左到右: 儿子(蓝兔子) 妈妈(粉色小鱼) 爸爸(小蜜蜂)
python dance.py frames <k> <n> <输出目录> | still <t,t,..> <输出目录> | set <宽> <高> <采样> <输出.png>"""
import sys, os, json
from furcat import *; import furcat
from sets import tmat, box, lathe, quad, obj, plant, tile, F, R, boxd, Image, ImageDraw, ImageFilter
from phone import rbox, solid
sin, cos, pi = np.sin, np.cos, np.pi; FPS, DUR, BT = 24, 20., .5
def seg(t, a, b): return float(smooth(a, b, t))
def win(t, a, b, c, d): return seg(t, a, b) * (1 - seg(t, c, d))
def lerp(a, b, k): return a + (b - a) * k
KIND['son'].update(leg=.42, hip=.45, neck=1.00, hs=.285, head=1.235, belly=.188, chest=.150, arm=.44, armr=.056, legr=.074, legx=.122, sh=.142, eye=.225, slant=.13)
KIND['dad'].update(leg=.37, hip=.40, neck=.94, hs=.285, head=1.175, belly=.228, chest=.175, arm=.43, armr=.058, legr=.078, legx=.128, sh=.165, eye=.225, slant=.02)
KIND['mama'].update(leg=.35, hip=.38, neck=.85, hs=.262, head=1.065, belly=.185, chest=.145, arm=.41, armr=.054, legr=.072, legx=.118, sh=.140, eye=.235, slant=-.02)
# ================================================================ 连体睡衣
CREAM = A(.96, .90, .80)
def fishes(U, V):
    """小鱼花纹: 返回 (是鱼, 是眼睛, 第几条)"""
    gx, gy = .158, .124; j = np.floor(V / gy); i = np.floor(U / gx + .5 * (j % 2)); x = (U / gx + .5 * (j % 2) - i - .5) * gx; y = (V / gy - j - .5) * gy; d = np.where((i + j) % 2 > .5, 1, -1); x = x * d
    body = ((x + .008) / .047) ** 2 + (y / .028) ** 2 < 1; tail = (x > .028) & (x < .066) & (np.abs(y) < (x - .022) * .72); eye = (x + .034) ** 2 + (y - .006) ** 2 < .0062 ** 2; return body | tail, eye, (i * 2 + j).astype(int)
def sew(s, n):
    k = s.k; hz, nz, b, c, lx, lr, al, ar = [k[q] for q in ('hip', 'neck', 'belly', 'chest', 'legx', 'legr', 'arm', 'armr')]; th = nz - hz; zl, sl = .098, .80; kind = s.kind
    def cf(p):
        z = p[..., 2]; d = smin(ell(p, (0, 0, hz + th * .28), (b + .034, b * .92 + .034, th * .52 + .02)), ell(p, (0, .01, hz + th * .72), (c + .034, c * .88 + .034, th * .40)), .12); L = 9.
        for q in (-1, 1): g = cap(p, (q * lx, 0, hz + .03), (q * lx, 0, .15), lr * 1.12 + .026, lr * .8 + .030); g = np.minimum(g, np.hypot(np.hypot(p[..., 0] - q * lx, p[..., 1]) - lr * .74, (z - .125) * .9) - .034); L = np.minimum(L, g)
        d = smin(d, L, .06); d = smin(d, np.hypot(np.hypot(p[..., 0] / 1.08, p[..., 1] - .01) - .118, (z - nz + .035 - .03 * smooth(-.15, .12, p[..., 1])) * .75) - .036, .02); return np.maximum(d, zl - z)
    def sf(p): d = cap(p, (0, 0, .01), (0, 0, -al * sl), ar * 1.12 + .028, ar + .024); d = np.minimum(d, np.hypot(np.hypot(p[..., 0], p[..., 1]) - ar * .85, p[..., 2] + al * sl - .024) - .027); return np.maximum(d, -al * sl - p[..., 2])
    def col(p, arm=False):
        x, y, z = p.T; a = np.arctan2(x, -y)
        if arm: U, V = a * .085 + .4, z + 2.; rib = z < -al * sl + .050
        else: leg = z < hz - .02; q = np.sign(x); U = np.where(leg, np.arctan2(x - q * lx, -y) * .11 + q * lx, a * (b + .03)); V = z + .03; rib = (z < .150) | (z > nz - .070 + .03 * smooth(-.15, .12, y))
        if kind == 'mama':
            q = np.repeat(A(1., .50, .60)[None], len(p), 0); f, e, i = fishes(U, V); q[f] = np.array([(1., .97, .92), (1., .97, .92), (.98, .24, .16)])[i[f] % 3]; q[e] = A(.10, .05, .12); r = A(1., .93, .90)
        elif kind == 'son':
            q = np.repeat(A(.30, .58, .93)[None], len(p), 0)
            if not arm: be = smooth(1.06, .96, np.sqrt((x / (b * .66)) ** 2 + ((z - hz - th * .30) / (th * .50)) ** 2)) * (y < 0); q = q + (CREAM - q) * be[:, None]
            r = CREAM
        else: st = smooth(-.12, .12, np.sin((z + .02) * 2 * pi / .150)); q = A(1., .68, .05) + (A(.10, .055, .03) - A(1., .68, .05)) * st[:, None]; r = A(.12, .065, .035)
        return np.where(rib[:, None], r, q)
    cv, ct = grid(cf, (-.42, -.40, .06), (.42, .40, nz + .10), .0085); sv, st_ = grid(sf, (-.13, -.13, -al), (.13, .13, .13), .0095); km = mat('fleece_' + kind, rough=.95, attr=True, spec=.08, sheen=.4); s.clv, s.slv = cv, sv; s.cl = Mesh('onesie', cv, ct, km, col(cv) * .9); s.sl = [Mesh('sleeve', sv, st_, km, col(sv, True) * .9) for _ in (0, 1)]
    p = scatter(cv, ct, int(62000 * n)); q = scatter(sv, st_, int(15000 * n)); s.Cs = strands(p, grad(cf, p), np.tile(A(0, 0, -1.), (len(p), 1)), np.full(len(p), .0125), lay=.5, mess=.30, clump=34); s.Ss = strands(q, grad(sf, q, .002), np.tile(A(0, 0, -1.), (len(q), 1)), np.full(len(q), .0115), lay=.5, mess=.30, clump=34)
    j = lambda m: rng.uniform(.88, 1.10, (m, 1)); cq = col(q, True); kn = np.r_[col(p) * j(len(p)), cq * j(len(q)), cq * j(len(q))]
    hide = cf(s.Bs[:, 0]) < .004; s.Bs = s.Bs[~hide]; s.Bc = s.Bc[~hide]; ks = [a[:, 0, 2] < -al * sl + .004 for a in s.As]; s.As = [a[k_] for a, k_ in zip(s.As, ks)]; s.Ac = s.Ac[ks[0]]
    def surf(x, z):
        p = np.array([x, -.6, z], 'f8')
        for _ in range(70): p[1] += .8 * cf(p[None])[0]
        return p
    # 拉链 + 拉头; 肚兜上的小口袋扣
    zz = np.linspace(nz - .06, hz + .02, 24); C = np.array([surf(0, z) + A(0, -.010, 0) for z in zz]); s.btv = tube(C, .0065, 8, (1, 0, 0)); s.bt = Mesh('zip', s.btv, tubef(24, 8), mat('zip', (.95, .80, .42), rough=.25, coat=.6)); bs, bf = sph(16, 12); s.prv = bs * A(.013, .008, .024) + surf(0, nz - .085) + A(0, -.022, 0); s.pr = Mesh('pull', s.prv, bf, mat('pull', (.98, .74, .22), rough=.2, coat=.8)); return kn
class Hood:
    """连着帽子: 跟着头走; 兔耳朵 / 蜜蜂触角会晃"""
    def __init__(h, s, n):
        h.s = s; son = s.kind == 'son'; main = A(.30, .58, .93) if son else A(1., .68, .05); dark = A(.10, .055, .03); open_ = lambda x, z: np.sqrt((x / .84) ** 2 + ((z + .13) / .80) ** 2)
        def f(p):
            d = smin(s.hf(p) - .085, ell(p, (0, .15, -.55), (.76, .70, .53)), .25); x, y, z = p[..., 0], p[..., 1], p[..., 2]; q = open_(x, z); d = np.maximum(d, -np.maximum((q - 1) * .8, y + .12)); return d
        v, t = grid(f, (-1.5, -1.5, -1.25), (1.5, 1.4, 1.3), .034)
        def col(p):
            q = open_(p[:, 0], p[:, 2]); rim = smooth(1.17, 1.13, q) * (p[:, 1] < -.05)
            if son: c = np.repeat(main[None], len(p), 0); r = CREAM
            else: st = smooth(-.12, .12, np.sin((p[:, 1] * .9 + p[:, 2] * .25 - .32) * 2 * pi / .62)); c = main + (dark - main) * st[:, None]; r = dark
            return c + (r - c) * rim[:, None]
        m = mat('hood_' + s.kind, rough=.95, attr=True, spec=.08, sheen=.4); h.v = v; h.mesh = Mesh('hood', v, t, m, col(v) * .9); p = scatter(v, t, int(46000 * n)); nn = grad(f, p); keep = nn[:, 1] > -.995; p, nn = p[keep], nn[keep]; H = [strands(p, nn, np.stack([p[:, 0] * .4, np.full(len(p), .8), -.4 + 0 * p[:, 0]], -1), np.full(len(p), .046), lay=.5, mess=.30, clump=9)]; Cc = [col(p) * rng.uniform(.88, 1.1, (len(p), 1))]
        # 把帽子盖住的头毛和猫耳朵拿掉
        cover = f(s.Hs[:, 0]) < .03; s.Hs[cover] = A(0, .3, 0); s.earv = s.earv * 0; s.Es = s.Es * 0
        # 耳朵 / 触角 (局部坐标, z 向上)
        h.L = 1.12 if son else .62
        if son: g = lambda p: np.maximum(ell(p, (0, 0, .55), (.200, .075, .62)), -p[..., 2] - .02); gc = lambda p: np.where(((p[:, 1] < -.02) & ((p[:, 0] / .115) ** 2 + ((p[:, 2] - .58) / .44) ** 2 < 1))[:, None], A(1., .62, .68), main)
        else: g = lambda p: np.minimum(cap(p, (0, 0, -.05), (0, 0, .50), .030, .026), np.linalg.norm(p - A(0, 0, .58), axis=-1) - .105); gc = lambda p: np.where((p[:, 2] > .47)[:, None], A(1., .62, .05), dark)
        ev, et = grid(g, (-.26, -.16, -.10), (.26, .16, 1.25), .021); h.ev = ev; h.ear = [Mesh('hear', ev, et, m, gc(ev) * .9) for _ in (0, 1)]; p = scatter(ev, et, int((9000 if son else 3000) * n)); h.es = strands(p, grad(g, p), np.tile(A(0, 0, 1.), (len(p), 1)), np.full(len(p), .040), lay=.5, mess=.3, clump=9); Cc += [gc(p) * rng.uniform(.88, 1.1, (len(p), 1))] * 2
        h.H = H[0]; cols = np.concatenate(Cc); N = len(cols); h.hair = Hair('hoodfur_' + s.kind, N, K, np.tile(.00105 * (1 - .75 * ST ** 1.5), (N, 1)) * rng.uniform(.8, 1.2, (N, 1)), cols, s.hair.o.data.materials[0]); h.son = son
    def set(h, flop, fwd):
        s = h.s; P = [s.head(h.H)]; h.mesh.set(s.head(h.v))
        for i in (0, 1):
            q = -1 if i == 0 else 1; base = A(q * .40, .08, .92) if h.son else A(q * .30, -.12, .99); k0 = q * (.16 if h.son else .30); kk = (q * (.45 if h.son else .35) + flop) / h.L
            def bend(p):
                z = np.maximum(p[..., 2], 0); a = kk * z; x0 = np.where(np.abs(kk) < 1e-3, 0, (1 - cos(a)) / (kk if abs(kk) > 1e-3 else 1)); z0 = np.where(np.abs(kk) < 1e-3, z, sin(a) / (kk if abs(kk) > 1e-3 else 1)) + np.minimum(p[..., 2], 0); o = np.stack([x0 + p[..., 0] * cos(a), p[..., 1] + (fwd + (.30 if h.son else 0)) * z ** 2 * .5, z0 - p[..., 0] * sin(a)], -1); return o @ rot(q * .15, 0, k0).T + base
            P.append(s.head(bend(h.es))); h.ear[i].set(s.head(bend(h.ev)))
        h.hair.set(np.concatenate(P))
# ================================================================ 舞步: 每拍一个造型, 造型之间快速到位再停住
# 手 (外, 前, 上) 按胳膊长度, 相对肩膀; 脚 (外, 前, 上, 脚尖) 按腿长; 都写成 "左手 右手 / 左脚 右脚", 左右以画面为准
UP, OUT, DN, HIP, PAW, CH, FW, HI = (.38, .22, .86), (.93, .15, .12), (.42, .12, -.84), (.55, .08, -.42), (.30, .56, .34), (-.12, .62, -.18), (.25, .90, .05), (.70, .15, .66)
def P_(L=DN, R_=DN, fl=(0, 0, 0), fr=(0, 0, 0), x=0., z=0., yaw=0., lean=0., hy=0., hp=0., ht=0., tw=0.): return A(*L, *R_, *(tuple(fl) + (0,) * (4 - len(fl))), *(tuple(fr) + (0,) * (4 - len(fr))), x, z, yaw, lean, hy, hp, ht, tw)
def mir(p): q = p.copy(); q[0:3], q[3:6], q[6:10], q[10:14] = p[3:6], p[0:3], p[10:14], p[6:10]; q[[14, 16, 17, 18, 20, 21]] *= -1; return q
def ease(u): return smooth(0, .62, u) + .10 * sin(pi * np.clip(u / .62 - .75, 0, 1)) * (u < .62 * 1.75)
def play(b, keys):
    """keys: [(拍, 造型)]"""
    i = max(0, max((j for j, (q, _) in enumerate(keys) if q <= b), default=0)); 
    if i >= len(keys) - 1: return keys[-1][1].copy()
    (b0, p), (b1, q) = keys[i], keys[i + 1]; u = np.clip((b - b0) / (b1 - b0), 0, 1); e = ease(u); o = p + (q - p) * e; es = smooth(0, .6, u)
    for j in (6, 10):   # 换脚: 抬起来再落下, 不蹭地
        d = np.linalg.norm(q[j:j + 2] - p[j:j + 2]); o[j:j + 4] = p[j:j + 4] + (q[j:j + 4] - p[j:j + 4]) * es; o[j + 2] += min(.24, .5 * d) * sin(pi * np.clip(u / .6, 0, 1))
    return o
def apply(cat, o, t, b, pos, yaw=0., amp=1., bounce=.045, **kw):
    """造型 -> Cat.pose 的参数; pos = 站的位置, 脚钉在地上, 胯自己动"""
    k = KIND[cat]; L, G, q = k['arm'], k['hip'] - .05, k['sh']; H = []; bo = -bounce * abs(cos(pi * b)) * amp; hipz = min(0., bo + o[15] * G); air = max(0., o[15] * G)
    for i in (0, 1): v = o[3 * i:3 * i + 3]; e = -1 if i == 0 else 1; v = lerp(A(*DN), v, amp); H.append((e * (q + v[0] * L), -v[1] * L, k['neck'] - .07 + v[2] * L))
    px = o[14] * G * amp; Lg = []; lean, yw = o[17] * amp, yaw + o[16] * amp; Pp = A(pos[0] + px, pos[1], pos[2] + hipz + air)
    for i in (0, 1):
        f = o[6 + 4 * i:10 + 4 * i]; e = -1 if i == 0 else 1; st = A(e * (k['legx'] + f[0] * G * amp), -f[1] * G * amp, .07 + f[2] * G * amp); w = st @ rot(yaw).T + A(*pos) + A(0, 0, air); l = A(*locp_(w, Pp, yw, lean)); Lg.append((*(l - A(e * k['legx'], 0, .07)), f[3]))
    d = dict(t=t, pos=tuple(Pp), yaw=yw, lean=lean, hands=H, legs=Lg, hy=o[18] * amp, hp=o[19] * amp + .05 * abs(cos(pi * b)) * amp, ht=o[20] * amp, twist=(o[21] * amp, 0)); 
    for a, v in kw.items(): d[a] = d[a] + v if a in ('hy', 'hp', 'ht') else v
    return d
locp_ = locp
# ---- 造型
A1 = P_(HI, HIP, x=.16, fl=(.42, 0, 0), fr=(.10, 0, 0), lean=.07, hy=-.16, ht=.14, tw=.02); A2 = mir(A1)                    # 点步 + 单手指天
B1 = P_(PAW, (.34, .50, -.10), x=-.20, fl=(.15, 0, 0), fr=(.15, 0, 0), lean=-.07, ht=-.16, hp=.05); B2 = mir(B1)               # 招财爪左右扭
C1_ = P_(UP, UP, z=.0, fl=(.12, 0, 0), fr=(.12, 0, 0), hp=-.12); D0 = P_(CH, CH, z=-.13, fl=(.16, 0, 0), fr=(.16, 0, 0), hp=.12)  # 蹲下 / 双手举高
IDLE = P_(DN, DN, fl=(.05, 0, 0), fr=(.05, 0, 0))
BL = P_(UP, OUT, x=-.62, fl=(.35, 0, 0), fr=(.20, 0, 0), lean=.17, yaw=.12, hy=-.25, ht=.14); BR = mir(BL)                      # 用屁股往旁边一顶
SPIN = P_(UP, UP, fl=(0, 0, 0), fr=(-.10, .10, .55, .5), hp=-.10); ARA = P_(OUT, HI, x=-.06, fl=(-.05, 0, 0), fr=(.85, -.15, .52, .5), lean=-.20, hp=-.16, hy=.18, ht=-.10)
K1 = P_(OUT, UP, fl=(-.05, 0, 0), fr=(.35, .75, .62, -.55), lean=-.05, hp=-.08); K2 = mir(K1); STAR = P_(HI, HI, x=0, fl=(.62, 0, 0), fr=(.62, 0, 0), z=-.07, hp=-.16)
W1 = P_(HI, PAW, x=.12, fl=(.05, .12, .10), fr=(.05, 0, 0), lean=.08, ht=.16, hy=-.08); W2 = mir(W1); CUTE = P_(PAW, PAW, fl=(.1, 0, 0), fr=(.1, 0, 0), ht=.14); CUT2 = mir(CUTE)
SHY = P_((-.10, .62, -.32), (-.10, .62, -.32), fl=(-.05, 0, 0), fr=(-.05, 0, 0), z=-.05, hp=.20, tw=0)
STAG = P_((.80, .2, .45), (.75, .3, .30), fl=(.55, 0, 0), fr=(.02, 0, .28), x=-.14, lean=-.20, hy=.35, ht=.14); STAGR = mir(STAG)  # 被顶得踉跄
CROSS = P_((-.30, .50, -.28), (-.34, .46, -.40), fl=(.08, 0, 0), fr=(.08, 0, 0))
UNI = [(i, (A1, A2)[i % 2]) for i in range(4)] + [(4, B1), (5, B2), (6, B1), (7, B2)]
T_BL, T_BR, T_GO, T_STOP = 5.0, 6.0, 10.5, 13.0
def dance(t):
    if t >= 100: return cover()
    b = t / BT; pd = lambda keys: play(b - .36, keys); wob_ = sin(t * 3)
    # ================ 妈妈
    M = UNI + [(8, A1), (9, C1_), (9.6, BR * 1.), (10, BL), (11, D0), (11.6, BL * .8), (12, BR), (13, D0), (14, SPIN), (16, SPIN), (16.5, STAR), (17, ARA), (18.4, ARA), (19, K1), (20, K2), (21, STAR), (22, W1), (23, W2), (24, W1), (25, CUTE), (25.6, CUT2), (26.2, CUTE), (27, IDLE), (28.2, SHY), (31.2, SHY), (32.2, IDLE), (33, CUTE), (34.5, CUTE), (35, C1_), (36, A1), (37, A2), (38, A1), (39, STAR), (40.5, STAR)]
    go = seg(t, T_GO, 12.35); bk = seg(t, 14.0, 15.1); fw = seg(t, 15.95, 16.75); y = -3.92 * go; y = lerp(y, .52, bk); y = lerp(y, -.42, fw); rush = win(t, T_GO - .1, T_GO + .1, 12.2, 12.4) + win(t, 14.0, 14.1, 15.0, 15.15) + win(t, 15.95, 16.05, 16.65, 16.8); o = pd(M)
    if rush > 0:   # 走路时脚一步步倒
        ph = (y / .27) * pi
        for i, j in ((0, 6), (1, 10)): o[j + 1] = lerp(o[j + 1], .34 * sin(ph + i * pi), rush); o[j + 2] = lerp(o[j + 2], .24 * max(0, cos(ph + i * pi)), rush)
    sp = 2 * pi * (seg(t, 6.85, 7.35) * .5 + seg(t, 7.35, 7.85) * .5) * 1. ; sp = 2 * pi * float(np.clip((t - 6.85) / 1.05, 0, 1)) ** 1.0 if t < 7.9 else 0.
    if 6.85 < t < 7.9: u = (t - 6.85) / 1.05; sp = 2 * pi * (u - sin(2 * pi * u) / (2 * pi) * .6)
    shy = seg(t, 13.35, 13.9) * (1 - seg(t, 15.7, 16.1)); m = apply('mama', o, t, b, (0, y, 0), yaw=sp, amp=1.0, bounce=.026 * (1 - .9 * win(t, 13.0, 13.1, 17.1, 17.4)))
    m.update(lid=(.98, -.68), smile=1, mouth=.55 + .25 * sin(t * 9) if (t < 13.0 or t > 17.3) else 0., look=(.25 * sin(pi * b * .5), .15), tail=.35 * sin(pi * b))
    if (3.0 < t < 4.0) or (8.55 < t < 9.2) or t > 18.4: m['eyes'] = 'happy'
    if 4.0 < t < 5.05: m['look'] = (-.9, 0); m['lid'] = (.60, -.55)          # 坏笑, 先瞄准儿子
    if 5.35 < t < 6.05: m['look'] = (.9, 0); m['lid'] = (.60, -.55)
    if 12.3 < t < 13.0: m['lid'] = (1.05, -.80); m['look'] = (0, .1); m['mouth'] = .95
    if 13.0 <= t < 17.2:
        see = win(t, 13.05, 13.25, 13.85, 14.05); gl = win(t, 15.35, 15.6, 16.2, 16.5); m['hy'] += .62 * see; m['look'] = (.9 * see + .0 * gl, -.65 * shy * (1 - see) + .3 * gl); m['smile'] = lerp(lerp(1, -.6, seg(t, 13.1, 13.4)), 1, seg(t, 16.3, 16.8)); m['mouth'] = .45 * win(t, 13.1, 13.2, 13.6, 13.8) + .6 * win(t, 16.75, 16.85, 17.3, 17.4); m['ears'] = .75 * shy; m['slant'] = -.02 - .34 * shy; m['lid'] = (lerp(1.0, .74, shy), -.62); m['hp'] += .10 * shy * (1 - gl); m['tail'] = 0
        if t > 16.6: m['lid'] = (1.02, -.80); m['look'] = (0, .75 * win(t, 16.6, 16.7, 17.0, 17.2))
    # ================ 儿子 / 爸爸
    side = {}
    for who, q in (('son', -1), ('dad', 1)):
        tb = T_BL if q < 0 else T_BR; sg, sgr = (STAG, STAGR) if q < 0 else (STAGR, STAG); lead = (lambda z: z) if q < 0 else mir; b_hit = tb / BT
        Ks = [(i, p) for i, p in UNI] + [(8, A1), (9, A2)] + ([(10, A1), (10.55, sg), (11.5, sg), (12.5, IDLE)] if q < 0 else [(10, A1), (11, A2), (12, A1), (12.55, sg), (13.5, sg), (14, IDLE)]) + [(15, A2 * .6), (16, A1 * .6), (17, A2 * .6), (18, A1 * .6), (19, IDLE), (22, IDLE), (23, CROSS), (27, CROSS), (30, IDLE)]
        rch = P_((.25, -.45, -.10), (.55, -.45, -.10)) if 0 else None; inn = P_(DN, (.72, -.20, -.30), fl=(.15, 0, 0), fr=(.05, 0, 0), yaw=.0, hy=.30, lean=-.02); inn = inn if q < 0 else mir(inn); up_ = P_(DN, (.70, .35, .62), fl=(.10, 0, 0), fr=(.1, 0, 0), hy=.22, ht=.05); up_ = up_ if q < 0 else mir(up_)
        Ks += [(31, inn), (33, inn), (33.6, up_ if q < 0 else P_(PAW, PAW, hy=-.2)), (34.6, up_ if q < 0 else P_(PAW, PAW, hy=-.2)), (35, D0), (36, A1), (37, A2), (38, A1), (39, STAR), (40.5, STAR)]
        x0 = .67 if q < 0 else .64; out = .035 * seg(t, tb + .04, tb + .30) * (1 - seg(t, 13.9, 14.8)); peek = win(t, 11.6, 12.1, 13.6, 14.2); near = win(t, 14.3, 15.0, 15.45, 15.95); fin = seg(t, 17.2, 17.6)
        px = q * (x0 + out - .02 * peek - .14 * near + .04 * fin); py = .12 + .05 * peek - .02 * fin + .17 * win(t, 7.0, 7.5, 13.9, 14.6); kn_ = o * 0
        op = pd(Ks); am = (.80 if q < 0 else .95) if t < 14 else 1.; d = apply(who, op, t, b, (px, py, 0), amp=am, bounce=.024 * (1 - .8 * win(t, 9.3, 9.8, 17.1, 17.4)))
        d['lean'] += q * .13 * peek; d['ht'] += q * .10 * peek; d['smile'] = -1 if q < 0 else .4; d['mouth'] = 0.; d['look'] = (0, 0)
        if q < 0: d['lid'] = (.42, -.50)
        else: d['lid'] = (.80, -.62)
        hit = win(t, tb + .02, tb + .10, tb + .75, tb + 1.0); d['mouth'] = .9 * hit; d['ears'] = .5 * hit
        if hit > .2: d['lid'] = (1.08, -.88)
        st = win(t, 7.0 if q < 0 else 7.2, 7.4, 10.4, 10.7); d['look'] = (-q * .85 * st - q * .8 * hit, .02); d['hy'] += -q * .22 * st * (1 - .5 * abs(sin(pi * b / 2)))
        if t > 9.4 and t < 11.5 and q > 0: d['mouth'] = .45 * win(t, 9.4, 9.6, 10.6, 10.9)
        if peek > .3: d['look'] = (-q * .15, .1) if t < 13.0 else (-q * .7, .0)
        if q < 0:                    # 儿子翻白眼
            r = win(t, 8.3, 8.7, 9.6, 9.8) + win(t, 12.45, 12.75, 13.15, 13.3); lk = d['look']; d['look'] = (lerp(lk[0], .25, r), lerp(lk[1], 1.25, r)); d['lid'] = (d['lid'][0] + .20 * r, -.45); d['noblink'] = r > .02; d['hp'] -= .07 * r
        else: d['noblink'] = 12.0 < t < 13.0
        if 13.3 < t < 17.2: k = seg(t, 14.7, 15.1); d['look'] = (-q * .8 * k, .1 - .1 * k); d['lid'] = (lerp(d['lid'][0], .66, k), -.55); d['smile'] = lerp(d['smile'], -.25 if q < 0 else .9, seg(t, 15.3, 15.7)); d['mouth'] = .5 * win(t, 15.3, 15.4, 15.8, 16.0) * (q < 0) * abs(sin(t * 10))
        if t > 17.2: d['smile'] = .55 if q < 0 else 1.; d['mouth'] = (.0 if q < 0 else .6); d['look'] = (-q * .6 * win(t, 17.2, 17.3, 17.8, 18.), 0); d['lid'] = (.60 if q < 0 else .85, -.55)
        if q > 0 and t > 18.4: d['eyes'] = 'happy'
        d['tail'] = -.1 * q + .2 * sin(pi * b); side[who] = d
    # ================ 皇冠: 从儿子手里到妈妈头上
    crown = None
    if t > 16.35: crown = float(np.clip((t - 16.72) / .30, 0, 1)) + seg(t, 16.35, 16.4) * 1e-6
    # ================ 镜头
    z = .985 + .006 * t; cx, cz = .015, 1.04
    if t > 4: k = win(t, 4.0, 4.7, 6.6, 7.2); z = lerp(z, 1.05, k)
    k = win(t, 7.0, 8.2, 10.3, 11.2); z += .05 * k; k = seg(t, 10.9, 12.3); z = lerp(z, 1.04, k); cz = lerp(cz, 1.10, k); k = seg(t, 14.0, 15.2); z = lerp(z, 1.14, k); cz = lerp(cz, 1.0, k); z += .012 * max(0, t - 15.2) + .06 * seg(t, 15.9, 17.0) - .20 * seg(t, 17.1, 18.6)
    shk = .004 * (win(t, tb_(T_BL), T_BL + .05, T_BL + .1, T_BL + .35) + win(t, tb_(T_BR), T_BR + .05, T_BR + .1, T_BR + .35)) * sin(t * 60)
    fl = {w: (-.55 * sin(pi * (b - .35)) * (1 if w == 'son' else .8), .35 * sin(2 * pi * (b - .2)) * .5) for w in ('son', 'dad')}
    return side['son'], m, side['dad'], dict(zoom=z, cx=cx / 3.785 + shk + .003 * sin(t * 1.9), cy=(cz - 1.12) / 3.785 + shk * .6 + .002 * sin(t * 2.3)), dict(crown=crown, flop=fl)
def tb_(a): return a - .02
def cover():
    s, m, d, c, P = dance(19.7); m['pos'] = (m['pos'][0], -.75, m['pos'][2]); d.update(eyes=None, look=(-.8, .05)); m.update(mouth=.8, eyes=None, lid=(1.02, -.78), look=(0, .05)); s.update(look=(.85, -.05), lid=(.40, -.45), smile=-1, hy=.06); return s, m, d, dict(c, zoom=.99, cy=(1.10 - 1.12) / 3.785, cx=0), P
# ================================================================ 场景: 跨年夜的客厅
WIN = (-1.72, .52, .34, 2.62); NM = 3
def city():
    W_, H_ = 1800, 1800; im = Image.new('RGB', (W_, H_)); d = ImageDraw.Draw(im)
    for y in range(H_): k = y / H_; d.line([(0, y), (W_, y)], fill=tuple(int(a + (b - a) * k ** 1.4) for a, b in zip((34, 30, 92), (196, 104, 150))))
    [d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 246, 214)) for x, y, r in zip(R.uniform(0, W_, 90), R.uniform(0, 900, 90), R.uniform(1, 3.4, 90))]
    for lay, (c, h0, h1) in enumerate((((92, 70, 142), 520, 900), ((62, 48, 116), 380, 720), ((40, 32, 86), 220, 480))):
        x = -20
        while x < W_:
            w = int(R.uniform(110, 210)); h = int(R.uniform(h0, h1)); d.rectangle([x, H_ - h, x + w, H_], fill=c)
            if R.random() < .35: d.polygon([(x, H_ - h), (x + w / 2, H_ - h - w * .5), (x + w, H_ - h)], fill=c)
            for yy in range(H_ - h + 26, H_, 44):
                for xx in range(x + 16, x + w - 24, 36):
                    if R.random() < .5: d.rectangle([xx, yy, xx + 17, yy + 23], fill=[(255, 214, 122), (255, 178, 104), (255, 238, 186), (164, 214, 255)][int(R.integers(4))])
            x += w + int(R.uniform(-10, 18))
    return im.filter(ImageFilter.GaussianBlur(2.2))
def party():
    world((.80, .72, .90), .35); Y, H, X0, X1 = 2.6, 3.15, -2.7, 2.7; wl = mat('wall', (.70, .52, .80), rough=.9); cream = mat('cr', (.96, .91, .84), rough=.45); wd = mat('wd', (.52, .29, .13), rough=.4, coat=.2); gold = mat('gold', (1., .50, .04), rough=.25, coat=.6, spec=.6, emit=.22); a, b, z0, z1 = WIN
    for v in (((X0, 0), (a, 0), (a, H), (X0, H)), ((b, 0), (X1, 0), (X1, H), (b, H)), ((a, 0), (b, 0), (b, z0), (a, z0)), ((a, z1), (b, z1), (b, H), (a, H))): quad([(x, Y, z) for x, z in v], wl)
    for q in (X0, X1): quad([(q, -9, 0), (q, Y, 0), (q, Y, H), (q, -9, H)], wl)
    im = Image.new('RGB', (1024, 1024)); d = ImageDraw.Draw(im)   # 焦糖木地板
    for i in range(8):
        off = int(R.integers(0, 500))
        for j in range(-1, 3): v = R.normal() * 9; d.rectangle([i * 128 + 1, off + j * 512, i * 128 + 126, off + j * 512 + 509], fill=tuple(int(c + v) for c in (236, 182, 118)))
    d.line([(0, 0), (0, 1023)], fill=(150, 94, 50)); g = np.asarray(im).astype('f4'); no = np.asarray(Image.fromarray((R.random((40, 512)) * 255).astype('u1')).resize((1024, 1024), Image.BICUBIC)).astype('f4') / 255 - .5; im = Image.fromarray(np.clip(np.where(g < 12, 120, g) + no[..., None] * 26, 0, 255).astype('u1'))
    quad([(X0, -9, 0), (X1, -9, 0), (X1, Y, 0), (X0, Y, 0)], tmat(im, rough=.28, coat=.15, rep=(3.2, 7))); quad([(X0, Y, H), (X1, Y, H), (X1, -1.5, H), (X0, -1.5, H)], cream); box(cream, (0, Y - .02, .08), (5.4, .05, .16), .01); box(cream, (0, Y - .04, H - .07), (5.4, .08, .14), .02)
    quad([(a - .5, Y + .5, z0 - .3), (b + .5, Y + .5, z0 - .3), (b + .5, Y + .5, z1 + .3), (a - .5, Y + .5, z1 + .3)], tmat(city(), rough=1, emit=1.0, spec=0))
    for i in range(NM + 1): box(cream, (lerp(a, b, i / NM), Y - .01, (z0 + z1) / 2), (.055, .11, z1 - z0 + .06), .008)
    for z in (z0, z1): box(cream, ((a + b) / 2, Y - .01, z), (b - a + .06, .12, .06), .008)
    box(cream, ((a + b) / 2, Y - .12, z0 - .04), (b - a + .26, .30, .05), .012)
    cu = mat('curt', (1., .80, .50), rough=.9, sheen=.4); nn = 80; box(gold, ((a + b) / 2, Y - .16, 2.80), (b - a + 1.0, .03, .03), .012)
    for x0 in (a - .40, b - .06): u = np.linspace(0, 1, nn); V = [(x0 + .44 * w, Y - .16 + .040 * sin(w * 46), z) for z in (2.80, .05) for w in u]; Mesh('cu', V, [(i, i + 1, nn + i + 1, nn + i) for i in range(nn - 1)], cu)
    # 金色数字气球 2027, 贴在墙上方
    fnt = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'Heavy.otf'))
    # 右边: 沙发 + 抱枕 + 挂画
    so = mat('sofa', (.30, .56, .58), rough=.95, sheen=.4); f = lambda p: smin(np.minimum(rbox(p, (1.72, 2.05, .36), (.86, .42, .16), .07), rbox(p, (1.72, 2.38, .62), (.86, .14, .36), .10)), np.minimum(rbox(p, (.90, 2.05, .45), (.12, .44, .24), .09), rbox(p, (2.54, 2.05, .45), (.12, .44, .24), .09)), .04); solid(f, (.70, 1.5, .10), (2.75, 2.62, 1.08), .025, so); [box(wd, (x, 1.75, .11), (.06, .06, .22), .01) for x in (.92, 2.52)]
    for x, c, r in ((1.22, (.98, .78, .30), .15), (1.95, (.96, .46, .50), -.12)): o = solid(lambda p: ell(p, (0, 0, 0), (.24, .11, .22)) * .6 + .4 * rbox(p, (0, 0, 0), (.21, .07, .19), .06), (-.27, -.16, -.26), (.27, .16, .26), .02, mat('pil', c, rough=.95, sheen=.4)).o; o.location = (x, 2.10, .74); o.rotation_euler = (-.25, r, 0)
    from security import emo
    def pic(x, z, w, h, e, c): im = Image.new('RGB', (600, int(600 * h / w)), c); q = emo(e, 380); im.paste(q, (110, im.size[1] // 2 - 190), q); box(wd, (x, Y - .03, z), (w + .06, .04, h + .06), .008); box(cream, (x, Y - .055, z), (w, .01, h), 0, tmat(im, rough=.5))
    pic(1.28, 1.72, .34, .42, '🐱', (250, 214, 150)); pic(1.72, 1.80, .30, .30, '🐟', (176, 214, 226)); pic(1.72, 1.42, .30, .24, '🐾', (246, 190, 180))
    # 数字气球 (靠右上墙) + 一串小彩灯 + 圆气球
    for i, ch in enumerate('2027'):
        cv = bpy.data.curves.new('n', 'FONT'); cv.body = ch; cv.font = fnt; cv.size = .66; cv.extrude = .030; cv.bevel_depth = .032; cv.bevel_resolution = 5; cv.align_x = 'CENTER'; cv.materials.append(gold); o = bpy.data.objects.new('n', cv); o.location = (-1.28 + .44 * i, 2.2, 2.20 + .03 * (-1) ** i); o.rotation_euler = (pi / 2, .05 * (-1) ** i, 0); bpy.context.scene.collection.objects.link(o); s_ = mat('str', (.95, .9, .85)); box(s_, (-1.28 + .44 * i, 2.23, 2.90), (.005, .005, .50))
    bulb = [mat('bl%d' % i, c, emit=5) for i, c in enumerate(((1, .72, .30), (1, .42, .40), (.45, .85, 1), (1, .90, .55)))]; u = np.linspace(0, 1, 90); xs = lerp(-2.6, 2.6, u); zs = 2.96 - .16 * np.abs(sin(u * pi * 4)); Mesh('wire', tube(np.stack([xs, 0 * xs + Y - .24, zs], -1), .006, 6), tubef(90, 6), mat('wr', (.12, .20, .12))); bs, bf = sph(14, 10)
    for i in range(1, 44): x = np.interp(i / 44, u, xs); z = np.interp(i / 44, u, zs); o = Mesh('b', bs * .024 + A(x, Y - .25, z - .03), bf, bulb[i % 4])
    bal = lathe([(0, -.17)] + [(.145 * sin(a_) ** .85 * (1 + .10 * -cos(a_) * -1), -.17 * cos(a_)) for a_ in np.linspace(.12, pi - .02, 20)], mat('b0', (.95, .30, .36), rough=.18, coat=.7), 36)
    for x, y, z, c, s_ in ((-2.10, 1.5, 1.95, (.98, .42, .48), 1.1), (-1.86, 1.7, 1.60, (1., .74, .22), 1.), (-2.22, 1.75, 1.36, (.45, .72, .96), .95), (2.16, 1.6, 2.32, (1., .74, .22), 1.05), (2.38, 1.7, 1.98, (.70, .50, .92), 1.), (2.02, 1.8, 2.00, (.98, .42, .48), .9)):
        o = obj(bal.copy(), (x, y, z), 0, s_); o.data.materials[0] = mat('b', c, rough=.18, coat=.7); box(mat('st', (.95, .9, .85)), (x, y, z - .16 - .5), (.005, .005, 1.0))
    # 茶几上的年货 (左后), 绿植, 地毯
    plant(-2.12, 2.05, 1.15); box(wd, (-1.05, 2.02, .42), (.95, .42, .05), .02); [box(wd, (-1.05 + p * .40, 2.02 + q * .15, .20), (.05, .05, .40), .01) for p in (-1, 1) for q in (-1, 1)]; obj(lathe([(0, 0), (.09, 0), (.17, .06), (.18, .07), (.10, .015), (0, .015)], mat('bowl', (.95, .95, .92), rough=.2, coat=.6), 36), (-1.22, 2.0, .445)); og = mat('or', (1., .42, .03), rough=.45)
    for x, y, z in ((-.07, 0, .07), (.07, .02, .07), (0, -.07, .07), (0, .08, .07), (0, 0, .17)): Mesh('or', sph(20, 14)[0] * .062 + A(-1.22 + x, 2.0 + y, .455 + z), sph(20, 14)[1], og)
    from sets import snack; [obj(snack(i), (-.98 + .17 * j, 2.02, .445), .1 * (j - 1), .95) for j, i in enumerate((0, 3, 2))]
    rg = Image.new('RGB', (1200, 800), (250, 226, 196)); d = ImageDraw.Draw(rg); [d.rounded_rectangle([18 + i * 30, 18 + i * 30, 1182 - i * 30, 782 - i * 30], 90 - i * 10, fill=c) for i, c in enumerate(((236, 120, 110), (252, 238, 214), (246, 190, 96), (252, 238, 214)))]; e = emo('🐾', 150); [rg.paste(e, (x, y), e) for x, y in ((200, 180), (520, 330), (850, 180), (200, 480), (850, 480))]; quad([(-1.55, -.70, .006), (1.55, -.70, .006), (1.55, 1.15, .006), (-1.55, 1.15, .006)], tmat(rg, rough=.95, spec=.05))
    area((0, -2.8, 3.0), (0, 1.6, 1.0), 2.4, 95, (1, .91, .80)); area((1.7, .9, 2.9), (1.7, 2.4, .9), .9, 16, (1, .82, .60)); area((-.6, 1.4, 2.9), (-.6, 2.4, .8), .8, 10, (1, .70, .62))
CAMP = ((0, -6.6, 1.15), (0, 0, 1.12), 32.0)
# ================================================================ 渲染
def build(hn):
    son, mom, dad = Cat('son', hn, dress=sew), Cat('mama', hn, dress=sew, full=True), Cat('dad', hn, dress=sew); H = dict(son=Hood(son, hn), dad=Hood(dad, hn))
    g = mat('crown', (1., .66, .12), rough=.14, coat=.8, spec=.8); a = np.linspace(0, 2 * pi, 121); r0, h0 = .100, .088; top = h0 * (.48 + .52 * np.abs(cos(a * 2.5)) ** .8); V = np.concatenate([np.stack([r * sin(a), -r * cos(a), z], -1) for r, z in ((r0, 0 * a), (r0 * 1.13, top), (r0 * 1.07, top), (r0 * .94, 0 * a))]); n = 121; Fs = [(j * n + i, j * n + i + 1, ((j + 1) % 4) * n + i + 1, ((j + 1) % 4) * n + i) for j in range(4) for i in range(n - 1)]; c = Mesh('crown', V, Fs, g).o; bs, bf = sph(14, 10); jw = [mat('jw', x, rough=.1, coat=1) for x in ((.95, .08, .16), (.10, .45, .95))]
    for i in range(5): an = i * 2 * pi / 5; q = Mesh('ball', bs * .013 + A(r0 * 1.10 * sin(an), -r0 * 1.10 * cos(an), h0 + .008), bf, g).o; q.parent = c; q = Mesh('jew', bs * .012 + A(r0 * 1.05 * sin(an), -r0 * 1.05 * cos(an), .030), bf, jw[i % 2]).o; q.parent = c
    return son, mom, dad, H, c
def main():
    mode, out = sys.argv[1], sys.argv[-1]; E = os.environ.get
    if mode == 'set':
        W, H, spp = map(int, sys.argv[2:5]); s = setup(W, H, spp, 5); s.cycles.adaptive_threshold = .02; party(); l, a, f = CAMP; camera(l, a, 2 * np.degrees(np.arctan(np.tan(np.radians(f / 2)) * 1.06))); return render(out)
    os.makedirs(out, exist_ok=True); W, H, hn = int(E('RW', 720)), int(E('RH', 1280)), float(E('HN', 1))
    if mode == 'frames': k, n, st = int(sys.argv[2]), int(sys.argv[3]), int(E('STEP', 1)); ts = [(i, i / FPS) for i in range(k * st, round(DUR * FPS), n * st)]
    else: ts = [(x, float(x)) for x in sys.argv[2].split(',')]
    sc = setup(W, H, int(E('SPP', 10)), int(E('BN', 2))); sc.cycles.adaptive_threshold = float(E('AT', .06)); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.compression = 30
    if E('TH'): sc.render.threads_mode = 'FIXED'; sc.render.threads = int(E('TH'))
    son, mom, dad, HD, crown = build(hn); fl = Mesh('floor', [(-4, -6, 0), (4, -6, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], mat('fl', (.75, .55, .38), rough=.6)); fl.o.is_shadow_catcher = True; world((1, .93, .90), .74); area((-1.8, -5.6, 3.6), (0, -.6, .8), 2.2, 330, (1, .93, .85)); area((.8, -7.4, 1.5), (0, 0, 1.0), 1.6, 110, (1, .95, .90)); area((2.3, 2.2, 2.7), (0, 0, 1.1), 1.3, 150, (1, .70, .62)); area((-2.3, 2.2, 2.7), (0, 0, 1.1), 1.2, 130, (.78, .72, 1))
    for i, t in ts:
        f = f'{out}/c_{i:05d}.png' if mode == 'frames' else f'{out}/c_{i}.png'
        if os.path.exists(f) and os.path.exists(f[:-3] + 'json'): continue
        S, M, D, C, P = dance(t); son.pose(**S); mom.pose(**M); dad.pose(**D); keep = ('eye', 'gl', 'nos', 'mo', 'tg')
        if M['pos'][1] > -1.2: fm = mom.sdf; son.push(fm, .5, keep=keep); dad.push(fm, .5, keep=keep); mom.push(son.sdf, .3, keep=keep); mom.push(dad.sdf, .3, keep=keep)
        for c in (son, mom, dad): c.commit()
        for w in HD: HD[w].set(*P['flop'][w])
        k = P['crown']
        if k is None: crown.location = (0, 0, -50)
        else: h1 = mom.head([[0, .02, .86]])[0]; u = mom.head([[0, .02, 1.86]])[0] - h1; h0 = son.hand[1] + A(.02, -.03, .045); p = lerp(h0, h1, smooth(0, 1, k)) + A(0, 0, .16 * sin(pi * k)); u = norm(lerp(A(0, 0, 1.), norm(u), k)); crown.location = p; crown.rotation_euler = (-np.arcsin(np.clip(u[1], -1, 1)), np.arctan2(u[0], u[2]), 0)
        z, cx, cy = C['zoom'], C['cx'], C['cy']; loc, at, fov = CAMP; camera(loc, at, fov); cd = sc.camera.data; T = np.tan(np.radians(fov / 2)); cd.angle = 2 * np.arctan(T / z); cd.shift_x = cx * z; cd.shift_y = cy * z; bpy.context.view_layer.update(); mi = np.array(sc.camera.matrix_world.inverted())
        def pr(p): q = mi @ np.r_[p, 1]; return [float(.5 + (q[0] / -q[2] / (2 * T) - cx) * z * H / W), float(.5 - (q[1] / -q[2] / (2 * T) - cy) * z)]
        a, b, z0, z1 = WIN; info = dict(t=t if t < 100 else 18.6, set='party', zoom=z, cx=cx, cy=cy, pz=1., foot=pr((0, 0, 0)), panes=[[pr((lerp(a, b, j / NM) + .035, 2.55, z0 + .04)), pr((lerp(a, b, (j + 1) / NM) - .035, 2.55, z1 - .04))] for j in range(NM)], sonTop=pr(son.head([[0, 0, 1.05]])[0]), momTop=pr(mom.head([[0, 0, 1.05]])[0]), sonB=pr(son.world(np.array([[0, -.2, .60]]))[0]), momB=pr(mom.world(np.array([[0, -.2, .52]]))[0]), dadB=pr(dad.world(np.array([[0, -.25, .56]]))[0]), dadTop=pr(dad.head([[0, 0, 1.05]])[0]))
        render(f); json.dump(info, open(f[:-3] + 'json', 'w'))
if __name__ == '__main__': main()
