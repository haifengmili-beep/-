"""两只写实猫 (儿子: 虎斑; 妈妈: 白色渐层), 坐姿 + 表情 + 抬爪。由 cat.py 的毛发/头/身体改来。1 单位 = 10 厘米, 脸朝 -y。"""
import os, numpy as np, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(HERE + '/cat.py').read()
a = SRC.index('# ---------- 镜头 / 光 / 场景'); SRC = SRC[:a]
SRC = SRC.replace('OUT, VIEW, W, SPP, DN = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])', '').replace('bpy.ops.wm.read_factory_settings(use_empty=True); ', '')
i = SRC.index('HY = float('); j = SRC.index('def headfur'); SRC = SRC[:i] + 'HR = np.eye(3); HP = np.zeros(3); HS = 1.; toW = lambda p: p; CAMP = A(0, -40, 0)\n' + SRC[j:]
SRC = SRC.replace("link(bpy.data.objects.new(name, d))\n", "OBJ.append(['m', link(bpy.data.objects.new(name, d)), v, name])\n").replace("link(bpy.data.objects.new(name, c)); c.materials", "OBJ.append(['h', link(bpy.data.objects.new(name, c)), P, name]); c.materials")
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
A = lambda *v: np.array(v, 'f8')
def R_(ax, a):
    ax = norm(A(*ax)); K = A([0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def between(u, v):
    u, v = norm(u), norm(v); c = np.cross(u, v); s = np.linalg.norm(c); return np.eye(3) if s < 1e-6 else R_(c, np.arctan2(s, u @ v))
HPOS, HSC = A(.02, -.52, 3.24), 1.28
SH, EL, WR = A(.30, -.20, 2.0), A(.255, -.44, 1.1), A(.235, -.50, .22)
NEUT = dict(yaw=0., pitch=0., roll=0., blink=(0., 0.), squint=0., smile=0., smirk=0., open=0., tongue=0., tside=0., gaze=((0., 0.), (0., 0.)), pull=0., sad=0., ear=(0., 0.), brow=0., lean=0., fwd=0., pos=(0., 0.), hop=0., squash=0., breath=0., paw=(None, None), pawroll=(0., 0.), pole=((-.6, .5, -.6), (.6, .5, -.6)), t=0.)
class Cat:
    def __init__(s, kind, DN, sc=None, hs=1.):
        s.kind = kind; s.sc = sc or (.84 if kind == 'mom' else 1.); s.hs = hs; mom = kind == 'mom'; OBJ = []; src = SRC
        if mom:
            src = src.replace('A(.34, .22, .17), (len(p), 1)', 'A(.66, .53, .47), (len(p), 1)').replace('np.tile(A(.16, .11, .085)', 'np.tile(A(.62, .54, .50)').replace('np.tile(A(.1, .07, .06)', 'np.tile(A(.5, .44, .41)')
            src = src.replace('A(.36, .27, .045) + (A(.15, .22, .065) - A(.36, .27, .045))', 'A(.16, .34, .13) + (A(.04, .20, .12) - A(.16, .34, .13))').replace("rng = np.random.default_rng(5)", "rng = np.random.default_rng(11)")
        else: src = src.replace('(.55, 1.75, .28), (1.15, 1.45, .17), (1.32, .7, .15), (1.22, 0, .145), (.92, -.62, .14), (.50, -1.08, .125), (.10, -1.22, .11)', '(-.55, 1.75, .28), (-1.15, 1.45, .17), (-1.32, .7, .15), (-1.22, 0, .145), (-.92, -.62, .14), (-.50, -1.08, .125), (-.10, -1.22, .11)')
        g = dict(OBJ=OBJ, DN=DN, __file__=HERE + '/cat.py'); exec(compile(src, 'cat.py', 'exec'), g); s.g = g
        if mom:   # 白色渐层: 毛根雪白, 只有毛尖带银灰; 头顶、后背、尾巴深一点
            ST, rng = g['ST'], g['rng']; mode = ['head']
            def furcol(p, dark, white, warm=0.):
                n = len(p); x, y, z = p.T
                if mode[0] == 'head': tip = .10 + .55 * sm(.02, .30, z) * sm(.30, .05, np.abs(np.abs(x) - .0)) + .45 * sm(-.15, .25, y)
                elif mode[0] == 'ear': tip = np.full(n, .22)
                else: tip = .10 + .62 * sm(-.25, .55, y) * sm(.5, 1.2, z) + .35 * sm(.35, .6, np.abs(x)) * sm(1.0, 1.6, z); tip = np.where((z < .5) & (y < -.1), .03, tip)
                tip = np.clip(tip * rng.uniform(.3, 1.5, n), 0, 1)[:, None, None]; st = ST[None, :, None]; w = A(.90, .885, .865) * rng.uniform(.93, 1.04, (n, 1, 1)); return w + (A(.20, .20, .215) - w) * tip * sm(.50, .92, st) * .85
            g['furcol'] = furcol
        hv, ht = g['hv'], g['ht']; g['mesh']('head', hv, ht, g['SKIN'], g['skinc'](hv)); g['hair']('hfur', *g['headfur'](), g['FUR'], .0037 if DN < .6 else .0025)
        if mom: mode[0] = 'ear'
        eh = g['ears'](); g['hair']('efur', *eh, g['FUR'], .0027); g['eyes'](); g['mouthline'](); g['whiskers']()
        # 舌头 + 口腔
        u, v = [q.ravel() for q in np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 26))]; i = np.arange(25 * 14); q = (i // 14) * 15 + i % 14; g['mesh']('tongue', np.zeros((len(u), 3)), np.stack([q, q + 1, q + 16, q + 15], -1), g['mat']('tongue', .28, .5, coat=.5, sss=.25, col=(.66, .17, .18))); s.tu, s.tv = u, v
        s.head = list(OBJ); nb = len(OBJ); g.update(HP=HPOS, HS=HSC)
        if mom: mode[0] = 'body'
        P, C = g['body']()
        k = ~((P[:, 0, 1] > 1.25) & (np.abs(P[:, 0, 0]) < .75)); P, C = P[k], C[k]   # 背后看不见的毛不要
        g['hair']('bfur', P, C, g['FUR'], .0054 if DN < .6 else .0036); s.body = OBJ[nb:]
        for o in s.body:
            if o[3] == 'body': v = o[2]; k = (sm(.66, .5, v[:, 2]) * sm(.1, -.1, v[:, 1]))[:, None]; c0 = np.tile(A(.62, .54, .50) if mom else A(.16, .11, .085), (len(v), 1)); o[1].data.attributes['col'].data.foreach_set('color', np.c_[c0 + (A(.66, .58, .53) - c0) * k, np.ones(len(v))].astype('f').ravel())
        s._prep()
    # ---------- 预计算
    def _prep(s):
        g = s.g; EC = np.array(g['EC']); EF = g['EF']; EO = A([-.232, .035, .222], [.232, .035, .222]); s.EO = EO; z0 = g['_c'](1); s.corner = z0[-1].copy()
        for o in s.head:
            kd, ob, v, nm = o; v = v.astype('f8'); root = (v if kd == 'm' else v[:, 0]) if v.ndim == 3 or kd == 'm' else v; d = dict(v=v, root=root, nm=nm)
            if nm in ('head', 'hfur', 'mouth', 'whisk'):
                r = v.reshape(-1, 3) if nm == 'mouth' else root; d['root'] = r
                near = (r[:, 1] < .15); d['near'] = near
                E = []
                for i in (0, 1):
                    f, u, w = EF[i]; q = r - EC[i]; aa, b, c = q @ f, q @ u, q @ w; e = g['eyeg'](r, i); k = np.maximum(1 - (b / .113) ** 2, 0) ** .75
                    E.append((aa, b, c, sm(.17, .0, e) * (np.linalg.norm(q, axis=1) < .33), k, np.linalg.norm(q, axis=1)))
                d['E'] = E
            if nm in ('earin', 'earout', 'efur'):
                d['side'] = (root[:, 0] > 0).astype(int)
            o.append(d)
        k = 0
        for o in s.head:
            if o[3] == 'eye': o[4]['i'] = k; k += 1
        # 身体: 两条前腿的蒙皮权重
        cap, ell, smin = g['cap'], g['ell'], g['smin']
        def W(p):
            q = np.c_[np.abs(p[:, 0]), p[:, 1:]]; up = cap(q, SH, EL, .25, .165); lo = cap(q, EL, WR, .165, .135); pw = ell(q, (.235, -.58, .10), (.17, .27, .14)); leg = np.minimum(np.minimum(up, lo), pw)
            ot = np.minimum.reduce([ell(q, (0, .02, 2.0), (.50, .56, .78)), ell(q, (0, .62, 1.30), (.72, .85, 1.08)), ell(q, (0, 1.0, .72), (.82, .80, .72)), ell(q, (.66, .42, .66), (.32, .72, .64)), cap(q, (.66, -.25, .11), (.70, .35, .12), .2, .2)])
            w = sm(-.03, .11, ot - leg) * sm(2.12, 1.55, p[:, 2] + .9 * np.maximum(0, .18 - q[:, 0])); tail = (np.abs(p[:, 0]) > .42) & (p[:, 1] < -.1) & (p[:, 2] < .42) | (p[:, 1] < -.90); w = np.where(tail, 0, w)
            l = sm(1.28, .92, p[:, 2]); pa = sm(.36, .14, p[:, 2]); return (p[:, 0] > 0).astype(int), np.stack([1 - w, w * (1 - l), w * l * (1 - pa), w * l * pa], 1).astype('f4')
        for o in s.body: kd, ob, v, nm = o; root = v if kd == 'm' else v[:, 0]; L, w = W(root); o.append(dict(v=v.astype('f4'), L=L, W=w, tail=nm == 'tail'))
    # ---------- 脸
    def face(s, p, d, P):
        """p: 毛根/顶点, 返回位移"""
        g = s.g; EC = g['EC']; EF = g['EF']; out = np.zeros_like(p); D = np.zeros_like(p)
        sg = np.sign(p[:, 0]); ax = np.abs(p[:, 0]); q = np.c_[ax, p[:, 1:]]
        cn = s.corner; ga = lambda c, r: np.exp(-((q - A(*c)) ** 2).sum(1) / r ** 2)
        sl = P['smile'] + P['smirk'] * (sg > 0) * sm(0, .08, ax); w = ga(cn, .115) * sl; D += np.c_[sg * .040 * w, .030 * w, .062 * w]
        w = ga((.20, -.34, -.09), .13) * np.maximum(sl, 0); D += np.c_[sg * .012 * w, -.014 * w, .030 * w]
        # 张嘴: 嘴线以下整体往下
        if P['open']:
            um = np.clip(ax / .135, 0, 1); zm = -.170 - .030 * np.sin(um * np.pi * .8) + .012 * um ** 3; bl = sm(.003, -.003, p[:, 2] - zm) * sm(-.02, -.20, p[:, 1]) * sm(-.55, -.25, p[:, 2]) ; sh = np.clip(1 - (ax / .15) ** 2, 0, 1) ** .6; far = sm(.0, .10, zm - p[:, 2]); sh = sh + (sm(.26, .1, ax) - sh) * far
            D += np.c_[0 * ax, .035 * bl * sh, -.105 * bl * sh] * P['open']
        if P['brow']: w = ga((.16, -.30, .17), .12) * P['brow']; D += np.c_[0 * w, 0 * w, .04 * w]
        o = p + D
        for i in (0, 1):
            f, u, wv = EF[i]; a, b, c, fl, k, r0 = d['E'][i]; B = P['blink'][i]; sq = P['squint'] + .25 * B; pl = P['pull'] * (i == 1); H, L = .066 * k, .055 * k; cu = np.where(c >= 0, -(H + L * .72) * B + .020 * P['brow'] * (1 - B), (L + .0) * .9 * np.minimum(sq, 1) * (1 if B < .5 else .28 / .9) - .05 * pl)
            th = .42 * P['sad']; cu = cu - np.where(c >= 0, 1, .55) * th * b * 1.15 + (.012 * P['sad'] * (1 - B)) * (c >= 0) * k; m = fl > 0; e = D[m] * 0; c2 = c[m] + cu[m] * fl[m]; oo = o[m]; v = oo - EC[i] + wv * (c2 - c[m])[:, None]; r = np.linalg.norm(v, axis=1); rr = r + (np.maximum(r, r0[m] + .004 * (B > .05)) - r) * np.minimum(1, 1.6 * fl[m]); o[m] = EC[i] + v / r[:, None] * rr[:, None]
        return o - p
    def warp(s, p):
        if s.kind != 'mom': return p
        q = p.copy(); y = p[..., 1]; q[..., 0] = p[..., 0] * (1.07 + .05 * np.exp(-((p[..., 2] + .10) / .16) ** 2)); q[..., 1] = np.where(y < -.2, -.2 + (y + .2) * .90, y); return q
    def pose(s, **kw):
        P = {**NEUT, **kw}; g = s.g; mom = s.kind == 'mom'; EC = g['EC']; EF = g['EF']; br = P['breath']
        SC = s.sc; px, py = P['pos']; sq = P['squash']; lean, fwd = P['lean'], P['fwd']
        def bend(p):
            k = np.clip(p[..., 2], 0, 3.6) / 3.24; k = k ** 1.5; o = np.array(p, 'f4'); o[..., 0] += lean * k; o[..., 1] -= fwd * k; o[..., 2] = o[..., 2] * (1 - sq) - .10 * (lean ** 2 + fwd ** 2) * k; o[..., :2] *= 1 + sq * .5; return o
        root = lambda p: p * SC + A(px, py, P['hop']).astype('f4')
        # 头
        Rh = R_((0, 1, 0), P['roll'] + lean * .30) @ R_((0, 0, 1), P['yaw']) @ R_((1, 0, 0), P['pitch']); hp = bend(HPOS[None])[0].astype('f8')
        piv = A(0, .10, -.12)
        def head(p): return root(((s.warp(p) - piv) @ Rh.T + piv) * HSC * (1.04 if mom else 1.) * s.hs + hp)
        for kd, ob, v0, nm, d in s.head:
            v = d['v']
            if nm in ('head', 'hfur', 'mouth', 'whisk'):
                D = s.face(d['root'], d, P); o = v + (D if kd == 'm' else D.reshape(v.shape) if nm == 'mouth' else D[:, None])
            elif nm in ('earin', 'earout', 'efur'):
                o = v.copy(); es = .84 if mom else 1.
                for i in (0, 1):
                    m = d['side'] == i; f = P['ear'][i]; sgn = (-1, 1)[i]; R = R_((0, 1, 0), sgn * (.75 * max(f, 0) + (.10 if mom else 0))) @ R_((1, 0, 0), -.55 * max(f, 0) + .35 * max(-f, 0)) @ R_((0, 0, 1), sgn * .9 * max(f, 0)); o[m] = ((v[m] - s.EO[i]) @ R.T) * es + s.EO[i] + A(sgn * (.03 if mom else 0), 0, -.05 * max(f, 0))
            elif nm == 'eye':
                i = d['i']; gy, gp = P['gaze'][i]; o = (v - EC[i]) @ (R_((0, 0, 1), gy) @ R_((1, 0, 0), gp)).T + EC[i]
            elif nm == 'tongue':
                T = P['tongue']; u, w = s.tu, s.tv; L = .02 + .245 * T; x = L * w; wd = .060 * (1 - np.clip((w - .55) / .45, 0, 1) ** 2.6 * .985) ** .5 * 1.05 * (.6 + .4 * min(1, T * 2)); op = P['open']
                y = -.33 - np.minimum(x, .175) * 1.0 + .10 * np.maximum(x - .14, 0); z = -.196 - .035 * op - .9 * np.maximum(x - .135, 0) * sm(.13, .19, x) - .10 * x; y = y - .012 * (1 - u ** 2) + .008 * np.exp(-(u / .18) ** 2) * (w < .93) + .006 * 0; z = z + .014 * (1 - u ** 2) * (w < .55)
                o = np.stack([u * wd + P['tside'] * .07 * np.maximum(w - .3, 0), y, z], -1)
                if T <= .01: o[:, 1] += .25
            put(ob, kd, head(o))
        s.Rh = Rh; s.head_at = head
        # 前腿
        M = np.zeros((2, 4, 3, 4)); M[:, 0, :3, :3] = np.eye(3); s.paws = []
        for i in (0, 1):
            f = A((-1, 1)[i], 1, 1); S0, E0, W0 = SH * f, EL * f, WR * f; T = P['paw'][i]
            if T is None: S1, E1, W1 = S0, E0, W0
            else:
                w_ = T[1] if isinstance(T[0], (tuple, list, np.ndarray)) else 1.; T = A(*(T[0] if isinstance(T[0], (tuple, list, np.ndarray)) else T)); l1, l2 = np.linalg.norm(E0 - S0), np.linalg.norm(W0 - E0); S1 = S0 + A(0, -.05, .10) * w_
                T0 = W0; mid = (T0 + T) / 2 + A((-1, 1)[i] * .25, -.55, 0); T = (1 - w_) ** 2 * T0 + 2 * w_ * (1 - w_) * mid + w_ ** 2 * T; dv = T - S1; D = min(np.linalg.norm(dv), (l1 + l2) * .995); e = norm(dv); pol = A(*P['pole'][i]); pol = norm(pol - (pol @ e) * e); x = (l1 ** 2 - l2 ** 2 + D * D) / (2 * D); h = np.sqrt(max(l1 ** 2 - x * x, 0)); E1 = S1 + e * x + pol * h; W1 = S1 + e * D
            Ru = between(E0 - S0, E1 - S1); Rl = between(Ru @ (W0 - E0), W1 - E1) @ Ru; Rp = R_(norm(W1 - E1), P['pawroll'][i]) @ Rl
            if T is not None: Rl = R_(norm(W1 - E1), P['pawroll'][i] * .5) @ Rl
            for b, (R, a0, a1) in enumerate(((Ru, S0, S1), (Rl, E0, E1), (Rp, W0, W1))): M[i, b + 1] = np.c_[R, a1 - R @ a0]
            s.paws.append((root(bend((W1 + Rp @ A(0, -.05, -.14))[None]))[0], Rp, root(bend(W1[None]))[0]))
        for kd, ob, v0, nm, d in s.body:
            p = d['v']; q = p if p.ndim == 3 else p[:, None]; o = q * d['W'][:, 0][:, None, None]
            m = np.flatnonzero(d['W'][:, 0] < .999); qq = q[m]; oo = o[m]
            for b in (1, 2, 3): B = M[d['L'][m], b].astype('f4'); oo += d['W'][m, b][:, None, None] * (np.einsum('nij,nkj->nki', B[:, :, :3], qq) + B[:, None, :, 3])
            o[m] = oo; ch = np.exp(-((q[:, 0] - A(0, -.1, 1.9)) ** 2).sum(1) / .9)[:, None]; o[..., 1] -= .035 * br * ch * np.where(q[:, 0, 1] < 0, 1, -1)[:, None]; o[..., 0] *= 1 + .012 * br * ch
            if d['tail'] or nm == 'bfur':   # 尾巴尖轻轻拍
                tm = (q[:, 0, 1] < -.55) & (q[:, 0, 2] < .45) & (d['W'][:, 0] > .99) & (np.abs(q[:, 0, 0]) < 1.2) & ((q[:, 0, 1] < -.88) | (np.abs(q[:, 0, 0]) > .95)); o[tm, :, 2] += (.10 * np.maximum(0, np.sin(P['t'] * 3.1 + (0 if mom else 1.5))) ** 2 * sm(-.8, -1.2, q[tm, 0, 1]))[:, None]
            put(ob, kd, root(bend(o)).reshape(p.shape))
        s.bend_root = lambda p: root(bend(p))
def put(o, kind, v):
    if kind == 'm': o.data.vertices.foreach_set('co', v.astype('f').ravel()); o.data.update()
    else: o.data.points.foreach_set('position', v.astype('f').ravel()); o.data.update_tag()
