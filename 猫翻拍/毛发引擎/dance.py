"""07 跨年全家舞 (20.8 秒): 动作和节拍照原片走 —— 快步踢腿定格两遍, 双爪举脸边踢腿, 展翅仰头, 叉腰猫步走到镜头前;
妈妈在中间越跳越抢镜, 儿子翻白眼, 最后皇冠落到妈妈头上。  从左到右: 儿子(蓝兔子) 妈妈(粉色小鱼) 爸爸(小蜜蜂)
python dance.py frames <k> <n> <输出目录> | still <t,t,..> <输出目录> | set <宽> <高> <采样> <输出.png>"""
import sys, os, json
from furcat import *; import furcat
from sets import tmat, box, lathe, quad, obj, plant, tile, F, R, boxd, Image, ImageDraw, ImageFilter
from phone import rbox, solid
sin, cos, pi = np.sin, np.cos, np.pi; FPS, DUR, BT = 24, 20.8, .5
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
# ---- 原片的整套动作 (秒 = 原片时间, 0 秒是原片第一帧; 原曲 95.4 拍/分)
V_ = (.40, .40, .44); LO = (.80, .12, -.42)
STAND = P_(DN, DN, fl=(.06, 0, 0), fr=(.06, 0, 0))
KR = P_((-.16, .62, -.02), (.12, .66, .04), fl=(-.05, 0, 0), fr=(.82, .25, .20, -.5), x=-.14, lean=-.13, yaw=.26, hp=.10, hy=.12)          # 右脚往旁边踢, 两手甩到右边
KB = P_((.10, .60, -.22), (-.05, .62, -.30), fl=(-.02, -.45, .42, .7), fr=(0, 0, 0), x=.05, lean=.04, yaw=.36, hp=.26, hy=.10)               # 低头, 左脚往后勾
KF = P_((.02, .72, .06), (.30, .40, -.45), fl=(0, 0, 0), fr=(-.05, .35, .34, .1), x=-.04, yaw=-.12, hp=.28)                                 # 低头, 右膝抬起
KT = P_((.55, .35, -.20), (.10, .55, -.25), fl=(.10, -.10, .30, .5), fr=(0, 0, 0), x=.03, yaw=.42, hp=.08, hy=.22)
FRZ = P_((.88, .12, -.36), (.02, .55, -.42), fl=(.66, .16, .0, -.42), fr=(.10, 0, 0), x=.08, z=-.03, lean=.05, ht=-.03)                       # 定格: 左脚跟点地, 左手摊开
VV = P_(V_, V_, fl=(.14, 0, 0), fr=(.14, 0, 0)); VBR = P_(V_, V_, fl=(0, 0, 0), fr=(.55, -.55, .22, .8), x=-.18, lean=-.12, yaw=-.16, ht=.12, hp=-.04)   # 双爪举脸边 + 右脚后踢
VKL = P_(V_, V_, fl=(.02, -.30, .50, .7), fr=(0, 0, 0), x=.08, lean=.05, ht=-.10); VW = P_(V_, V_, fl=(.40, 0, 0), fr=(.34, 0, 0), z=-.10, ht=.06)
VTL = P_(V_, V_, fl=(.80, .10, .02, -.35), fr=(-.02, 0, 0), x=.12, lean=.12, ht=-.08, hp=-.08, hy=.10); VUL = P_(V_, V_, fl=(.30, -.35, .52, .7), fr=(0, 0, 0), x=.04, lean=.08, ht=.04, hp=-.08, hy=.10)
VTR = mir(VTL); VTR[18] = .22; VUR = P_(V_, V_, fl=(0, 0, 0), fr=(.06, -.30, .50, .7), x=-.05, lean=-.05, hp=-.16, hy=.26)
SHD = P_((.20, .40, -.05), (.12, .56, .66), fl=(0, 0, 0), fr=(.10, -.35, .42, .7), x=-.05, yaw=-.30, hy=-.12, hp=-.02); SHB = P_((.18, .46, .12), (.12, .56, .62), fl=(.02, 0, 0), fr=(.52, -.70, .20, .9), x=-.20, lean=-.14, yaw=-.34, hy=.02)   # 一手搭额头, 弓步后踢
RUP = P_((.42, .12, -.66), (.42, .25, .80), fl=(.62, .05, 0, -.2), fr=(0, 0, 0), x=.10, lean=.06, ht=.10, hp=-.06); RUK = P_((.35, .20, -.55), (.12, .50, .78), fl=(0, -.10, .45, .6), fr=(0, 0, 0), ht=.06, hp=-.04)
PTR = P_((.10, .55, .16), (.98, .18, .10), fl=(0, 0, 0), fr=(.08, .30, .36, .1), x=-.08, hy=.26, hp=.04, yaw=.10); PTL = P_((.66, .30, .22), (.70, .15, -.45), fl=(.10, 0, .16, .4), fr=(.12, 0, 0), x=-.06, lean=.05, ht=-.10)
AIR0 = P_(LO, (.84, .20, -.05), fl=(.06, 0, 0), fr=(-.02, .12, .10), x=-.02, hp=-.24, hy=.22); AIR = P_(LO, LO, fl=(0, 0, 0), fr=(.05, -.25, .46, .7), x=-.05, hp=-.34, hy=.20, ht=.05)   # 双臂摊开, 仰头
WU = P_((.92, .10, .20), (.86, .10, .52), fl=(0, 0, 0), fr=(.12, -.28, .50, .7), x=-.08, lean=-.08, hp=-.24, hy=.36, ht=-.06); WT = P_((.80, .12, .46), (.62, .16, .80), fl=(-.02, 0, 0), fr=(.76, .10, .02, -.30), x=-.12, lean=-.12, hp=-.26, hy=.40, ht=-.10)   # 展翅
DOWN = P_((.92, .12, -.10), (.90, .12, .12), fl=(0, 0, 0), fr=(.12, -.35, .40, .7), x=-.05)
HP = (.10, .14, -.60); CW = P_((.66, .30, -.52), HP, fl=(-.02, .10, 0), fr=(.04, 0, 0), x=.07, lean=.04, ht=-.04); CW2 = P_((.52, .42, -.50), HP, fl=(.04, 0, 0), fr=(-.04, .12, 0), x=-.09, lean=-.05, ht=.05)   # 叉腰走猫步
CHP = P_((.06, .80, .22), HP, fl=(0, 0, 0), fr=(0, .12, .10), hp=.02, ht=-.05); FLK = P_((.46, .62, .58), HP, fl=(0, 0, 0), fr=(0, .20, .22, .1), hp=-.12, ht=-.08, yaw=.10)
def bowed(p, k): return np.r_[p, k]
BOWP = P_((.30, .40, -.74), HP, fl=(0, .18, .20, .1), fr=(.05, 0, 0), z=-.06, hp=.62)
SWA = P_((.42, .30, .68), (-.05, .55, -.35), fl=(.05, 0, 0), fr=(.10, .25, .26, .1), x=.10, lean=.06, ht=-.10, hp=.05); SWB = P_((.05, .55, -.30), (.55, .30, .20), fl=(.45, .15, .22, -.2), fr=(0, 0, 0), x=-.10, lean=-.10, ht=.12, yaw=.18, hp=.06); SWC = P_((.30, .50, -.20), (.45, .25, -.35), fl=(.06, 0, 0), fr=(.55, -.10, .16, .4), x=-.05, lean=.06, yaw=-.22)
HOA = P_((.78, .25, .30), (.62, .18, -.22), fl=(.06, 0, 0), fr=(.12, 0, .12, .4), x=.13, lean=.08, ht=-.12); HOB = mir(HOA); HOC = P_((.86, .2, .12), (.86, .2, .12), fl=(.12, 0, 0), fr=(.12, 0, 0), z=.10, hp=-.10)
WAV = P_((.25, .35, .82), (.20, .50, -.10), fl=(.05, 0, 0), fr=(.10, .32, .34, .1), x=.10, lean=.07, hp=.34); BOX1 = P_((.30, .60, .25), (.20, .45, -.15), fl=(.10, .12, .14, .1), fr=(.06, 0, 0), x=-.06, ht=.06); BOX2 = mir(BOX1); PNT = P_((1.0, .15, .02), (.30, .30, -.45), fl=(.10, 0, 0), fr=(.10, 0, 0), x=-.04, ht=-.05)
def feet(p, fl, fr): q = p.copy(); q[6:14] = [*fl, *(0,) * (4 - len(fl)), *fr, *(0,) * (4 - len(fr))]; return q
class Steps:
    """一步一步的舞谱. keys: (落脚时刻, 用时, 造型, 身体左右 X, 前后 Y, 跳多高). 脚按世界坐标落在地板上, 不动的脚钉住, 要挪的脚抬起来再落"""
    def __init__(s, cat, keys, amp=1.):
        k = KIND[cat]; s.a = amp; s.G = (k['hip'] - .05) * amp; s.lx = k['legx']; s.K = keys; s.T = np.array([q[0] for q in keys]); s.X = np.array([q[3] for q in keys]); s.Y = np.array([q[4] for q in keys])
        s.F = [[(X + e * (s.lx + p[j] * s.G), Y - p[j + 1] * s.G, p[j + 2] * s.G) for e, j in ((-1, 6), (1, 10))] for _, _, p, X, Y, _ in keys]
    def at(s, t):
        i = max(0, int(np.searchsorted(s.T, t, 'right')) - 1); x, y = (np.mean([np.interp(t + d, s.T, V) for d in (-.07, -.035, 0, .035, .07)]) for V in (s.X, s.Y))
        if i >= len(s.K) - 1: o = s.K[-1][2].copy(); F = [A(*f) for f in s.F[-1]]
        else:
            ta, d, q, _, _, hop = s.K[i + 1]; d = min(d, ta - s.T[i]); u = float(np.clip((t - ta + d) / d, 0, 1)); e = smooth(0, 1, u); o = lerp(s.K[i][2], q, e); F = []; o[15] += hop * sin(pi * u)
            for a, b in zip(s.F[i], s.F[i + 1]): a, b = A(*a), A(*b); m = np.hypot(*(b - a)[:2]); F.append(lerp(a, b, e) + A(0, 0, min(.075, .55 * m) * sin(pi * u) * (max(a[2], b[2]) < .05)))
        for (e, j), f in zip(((-1, 6), (1, 10)), F): o[j] = (e * (f[0] - x) - s.lx) / s.G; o[j + 1] = (y - f[1]) / s.G; o[j + 2] = f[2] / s.G
        return o, x, y
LB = (.04, -.30, .56, .75); RB = (.06, -.32, .56, .75); O0 = (0, 0, 0)
KTL = feet(KT, LB, O0); KRB = feet(KF, O0, (.10, -.35, .42, .7)); FRV = feet(VV, (.66, .16, 0, -.42), (.10, 0, 0)); TW = feet(KR, (.02, .10, 0), (.12, 0, 0)); KRS = feet(KR, O0, (.50, .25, .04, -.3)); VRK = feet(VV, O0, (.06, .34, .36, .1)); SHU = feet(SHD, O0, RB); RUPW = feet(RUP, (.42, 0, 0), (.34, 0, 0)); RUL = feet(RUK, LB, O0); PTLL = feet(PTL, LB, O0)
FR_ = ((-.03, -.42, .02, .25), (-.03, .38, 0)); FL_ = ((-.03, .38, 0), (-.03, -.42, .02, .25)); PL = ((0, .05, .34, .2), O0); PR = (O0, (0, .05, .34, .2)); KN = (O0, (0, .32, .42, .1))
J = .07
MK = [(0, .1, STAND, 0, 0, 0), (.50, .20, feet(KR * .5 + STAND * .5, O0, (-.10, .10, .12)), 0, 0, 0), (.80, .28, KR, -.03, 0, 0), (1.00, .1, KR, -.03, 0, 0), (1.16, .15, KTL, .02, 0, 0), (1.33, .12, KB, .03, 0, 0), (1.50, .16, KRB, .02, 0, J), (1.66, .14, feet(KB, LB, O0), 0, 0, 0), (1.83, .16, FRZ, -.05, 0, 0),
      (3.50, .1, FRZ, -.05, 0, 0), (3.66, .15, TW, .08, 0, 0), (3.77, .11, KRS, .12, 0, 0), (3.95, .17, KB, .10, 0, 0), (4.20, .20, KTL, .05, 0, 0), (4.42, .20, FRZ, -.05, 0, 0), (5.42, .1, FRZ, -.05, 0, 0), (5.60, .17, FRV, -.03, 0, 0),
      (5.76, .15, VKL, .05, 0, 0), (5.92, .15, VBR, .13, 0, 0), (6.21, .1, VBR, .13, 0, 0), (6.36, .14, VKL, .04, 0, J), (6.50, .13, VW, -.05, 0, 0), (6.75, .1, VW, -.05, 0, 0), (6.92, .16, VKL, .0, 0, 0), (7.10, .14, VRK, .05, 0, J), (7.28, .1, VRK, .05, 0, 0), (7.43, .14, VKL, .08, 0, J), (7.62, .15, SHU, .11, 0, 0),
      (7.83, .18, SHB, .15, 0, 0), (8.00, .1, SHB, .15, 0, 0), (8.13, .12, VUR, .11, 0, 0), (8.28, .14, VKL, .06, 0, J), (8.45, .15, VW, 0, 0, 0), (8.64, .16, RUPW, -.02, 0, 0), (8.83, .15, RUL, .04, 0, 0), (8.96, .12, SHU, .10, 0, J), (9.08, .11, SHB, .15, 0, 0), (9.25, .1, SHB, .15, 0, 0), (9.38, .12, SHU, .11, 0, 0), (9.52, .13, PTLL, .06, 0, J),
      (9.68, .15, PTR, .01, 0, J), (9.83, .1, PTR, .01, 0, 0), (9.96, .13, RUPW, -.01, 0, 0), (10.10, .13, RUL, .02, 0, 0), (10.21, .11, SHU, .06, 0, J), (10.32, .10, SHB, .10, 0, 0), (10.50, .1, SHB, .10, 0, 0), (10.62, .12, VUR, .06, 0, 0), (10.76, .13, VUL, .0, 0, J),
      (10.93, .15, VTL, -.10, 0, 0), (11.07, .1, VTL, -.10, 0, 0), (11.27, .19, VUL, -.22, 0, J), (11.42, .1, VUL, -.24, 0, 0), (11.56, .13, VTL, -.34, 0, 0), (11.68, .1, VTL, -.34, 0, 0), (11.88, .19, VUL, -.46, 0, J), (12.02, .1, VUL, -.48, 0, 0), (12.17, .14, VTL, -.58, 0, 0), (12.34, .1, VTL, -.58, 0, 0), (12.54, .19, VUL, -.70, 0, J), (12.67, .1, VUL, -.71, 0, 0),
      (12.80, .12, feet(AIR0, (.02, .12, 0), (.04, 0, 0)), -.76, 0, 0), (12.96, .13, feet(AIR0, (0, -.25, .30, .6), O0), -.78, 0, 0), (13.12, .15, AIR, -.80, 0, J), (13.27, .1, AIR, -.80, 0, 0), (13.42, .14, VTR, -.72, 0, 0), (13.56, .1, VTR, -.72, 0, 0), (13.77, .19, VUR, -.60, 0, J), (13.91, .1, VUR, -.58, 0, 0), (14.06, .14, VTR, -.48, 0, 0), (14.23, .1, VTR, -.48, 0, 0),
      (14.43, .19, WU, -.36, 0, J), (14.54, .1, WU, -.34, 0, 0), (14.68, .13, WT, -.24, 0, 0), (14.84, .1, WT, -.24, 0, 0), (15.05, .19, WU, -.12, 0, J), (15.17, .1, WU, -.10, 0, 0), (15.31, .13, WT, 0, 0, 0), (15.50, .1, WT, 0, 0, 0), (15.68, .17, DOWN, .06, 0, 0), (15.80, .1, DOWN, .06, 0, 0),
      (15.94, .13, feet(CHP, *FR_), .06, -.12, 0), (16.10, .14, feet(FLK, *FR_), .06, -.14, 0), (16.32, .20, feet(FLK, *PL), .06, -.28, 0), (16.54, .20, feet(CW, *FL_), .06, -.46, 0), (16.76, .1, feet(CW, *FL_), .05, -.48, 0), (17.00, .22, feet(BOWP, *KN), .05, -.60, 0), (17.20, .17, feet(CHP, *FR_), .04, -.82, 0), (17.36, .14, feet(FLK, *PL), .04, -.88, 0), (17.58, .1, feet(FLK, *PL), .03, -.96, 0),
      (17.79, .20, feet(CW, *FL_), .03, -1.14, 0), (18.15, .28, feet(CW2, *FL_), .02, -1.18, 0), (18.42, .22, feet(CHP, *FR_), .02, -1.42, 0), (18.60, .16, feet(FLK, *PL), .01, -1.50, 0), (18.80, .18, feet(CW, *FL_), .01, -1.68, 0), (19.05, .20, feet(CW2, *FL_), 0, -1.72, 0), (19.22, .1, feet(CW2, *FL_), 0, -1.72, 0), (19.44, .20, feet(BOWP, *KN), 0, -1.92, 0), (19.56, .1, feet(BOWP, *KN), 0, -2.05, 0),
      (19.72, .15, feet(FLK, *FR_), 0, -2.62, 0), (19.90, .16, feet(CW, *PL), 0, -2.86, 0), (20.12, .20, feet(CW, *FL_), 0, -3.10, 0), (20.55, .32, feet(CW2, *FL_), 0, -3.14, 0), (21, .3, feet(CW, *FL_), 0, -3.14, 0)]
MK = [(a, d, p, X * (1.55 if 5.5 < a < 10.8 else 1.), Y, h) for a, d, p, X, Y, h in MK]                 # 左右换重心再大一点
LAND = [0, .80, 1.16, 1.50, 1.83, 3.66, 3.95, 4.42, 5.92, 6.50, 7.10, 7.43, 7.83, 8.45, 9.08, 9.68, 9.96, 10.32, 10.93, 11.56, 12.17, 12.80, 13.42, 14.06, 14.68, 15.31, 15.94, 16.54, 17.20, 17.79, 18.42, 18.80, 19.22, 19.72, 20.12, 20.75]   # 原片每一步踩实的时刻
def beat(t): return float(np.interp(t, LAND, range(len(LAND))))
def bow(t): return .15 * (win(t, 16.76, 17.0, 17.04, 17.20) + 1.15 * win(t, 19.22, 19.44, 19.54, 19.72)) + .05 * (win(t, .75, .95, 1.36, 1.6) + win(t, 3.55, 3.75, 3.9, 4.15))
GX = lambda t: float(np.interp(t, (10.7, 10.93, 11.56, 12.17, 12.80, 13.25, 13.42, 14.06, 14.68, 15.31, 15.94), (0, -.06, -.26, -.46, -.64, -.68, -.62, -.42, -.22, -.04, 0)))
def side_keys(q):
    """两边的跟着中间的一起踢、一起来回跳, 慢半口气"""
    dl = .02 if q < 0 else .05; w = lambda t: q * ((.68 if q < 0 else .65) + .06 * smooth(5.3, 6.2, t)) + GX(t); K_ = [(0, .1, STAND, w(0), 0, 0)]; add = lambda t, d, p, x=0., h=0.: K_.append((t + dl, d, p, w(t) + x, 0, h))
    kick = feet(SWC, O0, (.50, .22, .16, -.4)); back = feet(SWB, (.40, -.25, .06, .5), O0); knee = feet(SWA, O0, (.10, .30, .30, .1))
    add(.55, .1, STAND); add(.80, .26, kick, -.04, .03); add(1.0, .1, kick, -.04); add(1.20, .18, back, .05, .04); add(1.33, .1, back, .05); add(1.50, .16, knee, .0, J); add(1.68, .16, STAND); add(3.45, .1, STAND)
    add(3.68, .20, SWC, .05, J); add(3.95, .22, back, -.07, .03); add(4.20, .22, knee, .04, J); add(4.42, .2, STAND); add(5.62, .1, STAND)
    D = 1
    for a, b in zip(LAND[8:26], LAND[9:27]):                          # 每次落脚都踩实一下, 中间小跳
        h = (HOA, HOB)[D % 2]; g = .5 if a > 10.8 else .8; p = h * g + STAND * (1 - g); add(a, .20, p, .06 * (1 if D % 2 else -1), .05)
        if b - a > .5: add(a + .16, .1, p, .06 * (1 if D % 2 else -1)); add(a + .36, .18, HOC * g + STAND * (1 - g), 0, .06)
        D += 1
    add(15.96, .2, STAND); add(16.55, .1, STAND); add(16.78, .20, WAV, 0); add(17.02, .22, mir(WAV), 0, .06); add(17.24, .2, STAND); add(18.20, .1, STAND); add(18.42, .20, BOX1, .03); add(18.62, .18, BOX2, -.03); add(18.82, .18, BOX1, .03); add(19.04, .2, STAND); add(19.22, .1, STAND)
    add(19.44, .2, WAV, 0); add(19.68, .22, mir(WAV), 0, J); add(19.92, .2, PNT); add(20.30, .28, STAND); add(21, .1, STAND); return K_
SM, SK = Steps('mama', MK), dict(son=Steps('son', side_keys(-1), .85), dad=Steps('dad', side_keys(1)))
def pan(t): return .55 * float(np.mean([GX(t + d) for d in np.linspace(-.45, .45, 19)]))      # 镜头跟着妈妈左右走
def dance(t):
    if t >= 100: return cover()
    b = beat(t); hold = win(t, 1.80, 1.92, 3.40, 3.52) + win(t, 4.40, 4.52, 5.35, 5.48); mv = 1 - hold
    # ================ 妈妈: 15.7 秒起一步步走到镜头前
    o, x, y = SM.at(t); o[20] += .03 * sin(2 * pi * t) * hold
    m = apply('mama', o, t, b, (x, y, 0), bounce=.040 * mv); m['twist'] = (0, -bow(t)); m['hoff'] = (0, -.10 * bow(t), -.35 * bow(t))
    m.update(lid=(.98, -.68), smile=1, look=(.0, .05), tail=.35 * sin(pi * b * mv + 4 * t * hold), mouth=.55 * hold + mv * (.45 + .25 * sin(t * 9)))
    if 7.5 < t < 8.2 or 11.0 < t < 11.9 or 13.05 < t < 13.6 or 14.4 < t < 15.0: m['eyes'] = 'happy'
    if 15.6 < t < 18.9: m['lid'] = (.66, -.55)                          # 走猫步的小得意
    if t > 19.75: m['mouth'] = .65; m['lid'] = (1.0, -.72)
    if 16.82 < t < 17.14 or 19.28 < t < 19.64: m["eyes"] = "happy"
    if t > 20.3: m['eyes'] = 'happy'
    m['noblink'] = hold > .5 or t > 19.3
    # ================ 儿子 / 爸爸
    side = {}
    for who, q in (('son', -1), ('dad', 1)):
        op, px, py = SK[who].at(t); py += .10 + .10 * seg(t, 5.3, 6.2); d = apply(who, op, t, beat(t - (.02 if q < 0 else .05)), (px, py, 0), amp=.85 if q < 0 else 1., bounce=.040 * mv); d['hp'] += .0
        d.update(smile=-1 if q < 0 else .5, mouth=.35 * hold if q > 0 else .22 * hold, lid=(.42, -.50) if q < 0 else (.82, -.62), look=(0, 0), tail=-.1 * q + .2 * sin(pi * b))
        st = win(t, 5.9, 6.3, 7.4, 7.7) + win(t, 9.6, 10.2, 16.1, 16.4) + win(t, 17.1, 17.3, 18.0, 18.2) + win(t, 19.9, 20.1, 30, 31); d['look'] = (-q * .85 * st, .10 * st); d['hy'] += -q * .20 * st
        if q < 0: r = win(t, 11.0, 11.35, 12.4, 12.6) + win(t, 17.3, 17.55, 18.0, 18.15); d['look'] = (lerp(d['look'][0], .25, r), lerp(d['look'][1], 1.25, r)); d['lid'] = (.42 + .20 * r, -.47); d['hp'] -= .07 * r; d['noblink'] = r > .02
        elif 7.0 < t < 8.0 or 14.0 < t < 14.9: d['eyes'] = 'happy'
        if t > 19.9: k = seg(t, 20.0, 20.3); d['smile'] = lerp(d['smile'], .5 if q < 0 else 1., k); d['mouth'] = .5 * k * (q > 0)
        side[who] = d
    crown = float(np.clip((t - 19.92) / .26, 0, 1)) if t > 19.90 else None      # 皇冠从天上落到妈妈头上
    # ================ 镜头: 慢慢推近, 妈妈往前走时跟着她
    z = .985 + .006 * t + .04 * seg(t, 5.3, 7.0) - .06 * seg(t, 18.8, 20.); cz = 1.04 - .04 * seg(t, 16, 20)
    fl = {w: (-.55 * sin(pi * (b - .35)) * (1 if w == 'son' else .8) * (mv * .85 + .15), .18 * sin(2 * pi * (b - .2)) * mv) for w in ('son', 'dad')}
    return side['son'], m, side['dad'], dict(zoom=z, cx=(.012 + pan(t)) / 3.785 + .003 * sin(t * 1.9), cy=(cz - 1.12) / 3.785 + .002 * sin(t * 2.3)), dict(crown=crown, flop=fl)
def posed():
    """封面: 三只一起张开手, 妈妈戴皇冠站中间"""
    s, m, d, c, P = dance(20.7); k = [apply(w, STAR, 19.7, 0., p) for w, p in (('son', (-.68, .12, 0)), ('mama', (0, -.72, 0)), ('dad', (.66, .12, 0)))]; m = dict(k[1], smile=1, noblink=True); d = dict(k[2], smile=1, mouth=.6, lid=(.85, -.55), noblink=True); s = dict(k[0], noblink=True); return s, m, d, c, dict(P, crown=1.)
def cover():
    s, m, d, c, P = posed(); m.update(mouth=.8, lid=(1.02, -.78), look=(0, .05)); d['look'] = (-.8, .05); s.update(look=(.85, -.05), lid=(.40, -.45), smile=-1, hy=.06); return s, m, d, dict(c, zoom=.99, cy=(1.10 - 1.12) / 3.785, cx=0), P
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
        else: h1 = mom.head([[0, .02, .86]])[0]; u = mom.head([[0, .02, 1.86]])[0] - h1; h0 = h1 + A(.03, 0, .75); p = lerp(h0, h1, k * k); u = norm(lerp(A(0, 0, 1.), norm(u), k)); crown.location = p; crown.rotation_euler = (-np.arcsin(np.clip(u[1], -1, 1)), np.arctan2(u[0], u[2]), 0)
        z, cx, cy = C['zoom'], C['cx'], C['cy']; loc, at, fov = CAMP; camera(loc, at, fov); cd = sc.camera.data; T = np.tan(np.radians(fov / 2)); cd.angle = 2 * np.arctan(T / z); cd.shift_x = cx * z; cd.shift_y = cy * z; bpy.context.view_layer.update(); mi = np.array(sc.camera.matrix_world.inverted())
        def pr(p): q = mi @ np.r_[p, 1]; return [float(.5 + (q[0] / -q[2] / (2 * T) - cx) * z * H / W), float(.5 - (q[1] / -q[2] / (2 * T) - cy) * z)]
        a, b, z0, z1 = WIN; info = dict(t=t if t < 100 else 18.62, set='party', zoom=z, cx=cx, cy=cy, pz=1., foot=pr((0, 0, 0)), panes=[[pr((lerp(a, b, j / NM) + .035, 2.55, z0 + .04)), pr((lerp(a, b, (j + 1) / NM) - .035, 2.55, z1 - .04))] for j in range(NM)], sonTop=pr(son.head([[0, 0, 1.05]])[0]), momTop=pr(mom.head([[0, 0, 1.05]])[0]), sonB=pr(son.world(np.array([[0, -.2, .60]]))[0]), momB=pr(mom.world(np.array([[0, -.2, .52]]))[0]), dadB=pr(dad.world(np.array([[0, -.25, .56]]))[0]), dadTop=pr(dad.head([[0, 0, 1.05]])[0]))
        render(f); json.dump(info, open(f[:-3] + 'json', 'w'))
if __name__ == '__main__': main()
