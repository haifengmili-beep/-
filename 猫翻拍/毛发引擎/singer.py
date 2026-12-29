"""粉猫歌手: 粉色虎斑女儿 + 草帽 + 奶白亮片纱裙 + 珍珠项链 + 玫瑰金话筒, 会张嘴唱歌 (下巴真的往下开, 口腔有深度)。"""
from furcat import *
M0 = -.350
def attrmat(name, **k): return mat(name, attr=True, **k)
def gridf(n, m, wrap=True):
    i = np.arange((n - 1) * m).reshape(n - 1, m) if wrap else (np.arange(n - 1)[:, None] * m + np.arange(m - 1)); j = np.roll(i, -1, 1) if wrap else i + 1; return np.stack([i, i + m, j + m, j], -1).reshape(-1, 4)
class Girl(Cat):
    def __init__(s, n=1., deco='hat'):
        super().__init__('girl', n); s.x = {}; s.deco = deco; s.furm = s.hair.c.materials[0]; k = s.k; hz, nz = k['hip'], k['neck']; th = nz - hz; b, c = k['belly'], k['chest']
        s.torso = lambda p: smin(ell(p, (0, 0, hz + th * .30), (b, b * .92, th * .50)), ell(p, (0, .01, hz + th * .74), (c, c * .88, th * .42)), .12)
        # ---- 嘴: 碗状口腔 + 一圈贴在脸上的边
        na = 56; s.ma = np.arange(na) / na * 2 * np.pi; s.mr = [(2.088, .000), (2.035, -.008), (1.0, -.014), (.93, .004), (.80, .07), (.55, .15), (.25, .19), (.02, .20)]; cr = [(.95, .84, .70), (.90, .66, .56), (.50, .11, .13), (.42, .06, .08), (.30, .028, .042), (.12, .010, .016), (.05, .004, .007), (.04, .003, .005)]
        s.bowl = Mesh('bowl', np.zeros((na * 8, 3)), gridf(8, na)[:, ::-1], attrmat('bowl', rough=.45, spec=.3), np.repeat(np.array(cr), na, 0))
        # ---- 帽子盖住的头毛不要
        R0 = s.Hs[:, 0]; hid = (R0[:, 2] > .60) & (np.hypot(R0[:, 0], R0[:, 1] - .10) < .88) & (R0[:, 1] > -.62); s.hidH = np.zeros(0, bool)
        if deco != 'hat': s.k['earp'] = (.56, .0, .60); hid = hid & False
        # ---- 裙子盖住的身体毛不要
        zt = 1.105; s.zt = zt; r0 = s.Bs[:, 0]; hb = (r0[:, 2] > .50) & (r0[:, 2] < zt - .012 + .02 * np.cos(np.arctan2(r0[:, 0], -r0[:, 1]) * 2) * (r0[:, 1] < 0)); s.trim(~hid, ~hb)
        getattr(s, deco)(); s.dress(); s.mic()
    def trim(s, kh, kb):
        '''看不见的毛 (帽子里, 裙子里) 直接删掉, 渲得快一些'''
        s.Hs, s.Hc, s.mreg = s.Hs[kh], s.Hc[kh], s.mreg[kh]; s.Bs, s.Bc = s.Bs[kb], s.Bc[kb]; s.hidH = np.zeros(len(s.Hs), bool); bpy.data.objects.remove(s.hair.o); cols = np.concatenate([s.Hc, s.Ec, s.Ec, s.Bc, s.Ac, s.Ac, s.Tc, s.Lc]); N = len(cols); s.N = N; s.hair = Hair('hair_g', N, K, np.tile(.00112 * (1 - .75 * ST ** 1.5), (N, 1)) * rng.uniform(.8, 1.2, (N, 1)), cols, s.furm)
    def add(s, name, sp, v, f, m, col=None): s.x[name] = (Mesh(name, v, f, m, col), np.asarray(v, 'f8'), sp); return s.x[name]
    # ------------------------------------------------------------ 唱歌的嘴
    def kx(s, x): return smooth(.46, .15, np.abs(x))
    def jaw(s, p, h):
        k = s.kx(p[..., 0]) * smooth(-.35, -.70, p[..., 1]) * smooth(M0 + .005, M0 - .035, p[..., 2]); return np.stack([0 * k, .30 * h * k, -h * k], -1)
    def lip(s, w, r):
        hw = (.050 + .105 * w) * (1 - .30 * r); return hw, lambda x: M0 - (1 - r) * .026 * np.sin(np.pi * np.minimum(np.abs(x) / hw * 1.3, 1)) + .020 * r * (1 - np.minimum(np.abs(x) / hw, 1) ** 2)
    def surf(s, x, z, h):
        k = s.kx(x); a = np.clip((M0 - z) / np.maximum(h * k, 1e-4), 0, 1); return s.front(x, np.where(z > M0, z, np.minimum(M0, z + h * k))) + .30 * h * k * a
    def inside(s, x, z, h, w, r, f, up, dn=.004):
        hw, top = s.lip(w, r); ze = float(top(np.array([hw]))[0]); T = top(np.clip(x, -hw, hw)); q = np.clip(np.abs(x) / (hw * f), 0, 1); return (np.abs(x) < hw * f) & (z < T + up) & (z > ze - (h + .004) * f * (1 - q ** (2.2 - .2 * r)) ** .5 - dn)
    def jaw_hair(s, h, w, r):
        R0 = s.Hs[:, :1]; H = s.Hs + s.jaw(R0, h); q = H[:, 0]; hw, top = s.lip(w, r); bad = s.hidH.copy()
        if h > .012: x, z = q[:, 0], q[:, 2]; bad |= (q[:, 1] < -.6) & s.inside(x, z, h, w, r, 1.10, .010)
        H[bad] = H[bad][:, :1]; return H
    def sing_mesh(s, head, h, w, r):
        hv = s.hv + s.jaw(s.hv, h); hw, top = s.lip(w, r); V = s.V
        if h > .012: x, y, z = hv.T; m = (y < -.6) & s.inside(x, z, h, w, r, 1 + .032 / hw, .036, .028); hv = hv.copy(); hv[m, 1] += .9
        V['head'] = head(hv); on = h > .012; c, q = np.cos(s.ma), np.sin(s.ma); O = []
        X = hw * np.sign(c) * np.abs(c) ** (.9 + .1 * r); ze = float(top(np.array([hw]))[0]); Z = np.where(q > 0, ze + (top(X) - ze) * np.minimum(1, q * 2.2), ze - (h + .004) * np.abs(q) ** (.85 + .15 * r)); cz = ze - h * .42
        for f, d in s.mr: g = f - 2 if f > 2 else 0; f = 1 if g else f; x = X * f + g * c; z = cz + (Z - cz) * f + g * q; y = s.surf(x, z, h) if f > .9 else s.surf(X * .93, cz + (Z - cz) * .93, h); O.append(np.stack([x, y + d * (1 if f > .9 or g else min(1, .35 + h * 5)), z], -1))
        V['_bowl'] = head(np.concatenate(O) if on else np.concatenate(O) * 0 + A(0, -.4, -.3)); e = min(1, h / .12)
        V['mo'] = head(s.sp * 1e-4 + A(0, -.4, -.3)); yb = float(s.surf(np.zeros(1), np.array([ze - h * .8]), h)[0]); lift = .35 * (1 - r) * (h < .1)
        tg = s.sp * A(hw * .72, .10, h * (.30 + lift)); tg[:, 2] -= .25 * h * (tg[:, 0] / (hw * .72)) ** 2 * 0; V['tg'] = head(tg + A(0, yb + .085, ze - h * (.80 - lift * .4)) if on else s.sp * 1e-4 + A(0, -.4, -.3))
        u = np.linspace(-1, 1, 31); xx = u * hw * 1.10; zz = top(np.clip(xx, -hw, hw)) + .012 * smooth(.8, 1, np.abs(u)) * (1 - r); V['mline'] = head(tube(np.stack([xx, s.front(xx, zz) - .024, zz], -1), .0115, 6))
        z = np.linspace(-.215, float(top(np.zeros(1))[0]), 5); V['mstem'] = head(tube(np.stack([z * 0, s.front(z * 0, z) - .026, z], -1), .0095, 6, (1, 0, 0)))
    # ------------------------------------------------------------ 草帽 (头的坐标)
    def hat(s):
        na, C = 180, A(0, .12, .60); th = np.arange(na) / na * 2 * np.pi; prof = [(1.78 - u * 1.0, 0, 1) for u in np.linspace(0, 1, 130)] + [(.78 - .05 * u, .50 * u, 0) for u in np.linspace(0, 1, 60)] + [(.73 * np.cos(a) ** .7, .50 + .20 * np.sin(a), 0) for a in np.linspace(0, 1.55, 50)]; V, C_ = [], []
        for i, (r, z, br) in enumerate(prof):
            e = max(0, r - .78) if br else 0; ring = np.sin((r if br else z + (0 if z < .5 else r)) * 2 * np.pi / .052); rr = r + .0 * th; zz = z + .16 * e * np.cos(2 * th + .5) - .10 * e ** 1.5 + .05 * e * np.sin(3 * th + 1) - .10 * e * np.sin(th) * 0 + .006 * ring
            V.append(np.stack([rr * np.cos(th), rr * np.sin(th), zz], -1)); w = .5 + .5 * ring; C_.append(np.outer((.80 + .20 * w) * (1 + .05 * np.sin(th * 90 + i)), A(.86, .67, .42)))
        q = np.array([.0, -.17, 0]); Rt = rot(0, -.13, -.05); s.hatT = lambda p: (p @ Rt.T) + C; V = np.concatenate(V); v = s.hatT(V); s.add('hat', 'head', np.r_[v, v + A(0, 0, -.016)], np.r_[gridf(len(prof), na), gridf(len(prof), na)[:, ::-1] + len(v), np.stack([np.arange(na), np.roll(np.arange(na), -1), np.roll(np.arange(na), -1) + len(v), np.arange(na) + len(v)], -1)], attrmat('straw', rough=.72, spec=.25), np.concatenate(C_ * 2))
        z = np.linspace(.015, .24, 10); rb = np.concatenate([np.stack([(.800 - .10 * a) * np.cos(th), (.800 - .10 * a) * np.sin(th), a + .008 * np.sin(th * 7) * 0 + 0 * th], -1) for a in z]); s.add('band', 'head', s.hatT(rb), gridf(10, na), s.satin('band', (.90, .30, .52)))
        # 小花: 五瓣 + 黄芯
        P, F_, o = [], [], 0; sv, sf = sph(16, 10); c = A(.50, -.63, .17); N = norm(A(.55, -.80, .15)); a = norm(np.cross(N, A(0, 0, 1.))); b_ = np.cross(a, N)
        for i in range(5): t = i / 5 * 2 * np.pi + .3; d = a * np.cos(t) + b_ * np.sin(t); e = np.cross(N, d); P.append(c + d * .115 + (sv[:, :1] * .095) * d + (sv[:, 2:] * .082) * e + sv[:, 1:2] * -.032 * N + N * .06); F_.append(sf + o); o += len(sv)
        s.add('flower', 'head', s.hatT(np.concatenate(P)), np.concatenate(F_), mat('petal', (.93, .33, .58), rough=.55, sss=.15, sheen=.3)); s.add('core', 'head', s.hatT(c + N * .09 + sv * .055), sf, mat('core', (.98, .72, .12), rough=.6))
    # ------------------------------------------------------------ 不戴帽子的几种头饰 (头的坐标)
    def on(s, x, y, z, off=0.):
        """从头心往 (x,y,z) 方向走到头皮上, 再抬高 off; 返回 (点, 法线)"""
        d = norm(A(x, y, z - .02)); r = 1.6
        for _ in range(60): r -= .7 * s.hf((A(0, 0, .02) + d * r)[None])[0]
        p = A(0, 0, .02) + d * r; n = grad(s.hf, p[None])[0]; return p + n * off, n
    def frame_(s, n, roll=0.):
        a = norm(np.cross(A(0, 1., 0), n)); b = np.cross(n, a); c, q = np.cos(roll), np.sin(roll); return np.stack([a * c + b * q, b * c - a * q, n], -1)   # 列: 右, 上, 外
    def rose(s, r, seed):
        """一朵层层包起来的小玫瑰 (外 = z), 返回 v, f"""
        P, F_, o = [], [], 0; g = np.random.default_rng(seed); nu, nv = 11, 8
        for ring, (n, rad, op, h) in enumerate(((6, 1.0, 1.15, .30), (5, .80, .80, .55), (4, .56, .45, .74), (3, .32, .18, .84))):
            for i in range(n):
                t = (i + .5 * ring) / n * 2 * np.pi + g.uniform(-.12, .12); u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv), indexing='ij'); wa = (1.25 * 2 * np.pi / n) * .5 * (1 - .10 * v); th = t + u * wa; edge = 1 - .22 * np.abs(u) ** 3; R_ = rad * (.35 + .65 * v ** .6) * (1 + op * .22 * v ** 4) * (.94 + .06 * edge); Z = h * v ** .85 * edge * (1 - .34 * op * v ** 5) + .03 * g.uniform(-1, 1); P.append(np.stack([R_ * np.cos(th), R_ * np.sin(th), Z], -1).reshape(-1, 3) * r); F_.append(gridf(nu, nv, False) + o); o += nu * nv
        return np.concatenate(P), np.concatenate(F_)
    def merge(s, L):
        o = 0; V, F_ = [], []
        for v, f in L: V.append(v); F_.append(f + o); o += len(v)
        return np.concatenate(V), np.concatenate(F_)
    def flowers(s):
        """花环: 粉 / 奶白 / 蜜桃玫瑰 + 叶子 + 珍珠"""
        cols = [mat('ro%d' % i, c, rough=.55, sss=.15, sheen=.35, spec=.25) for i, c in enumerate(((.98, .66, .54), (.99, .91, .80), (.93, .30, .44)))]; G = [[], [], []]; leaf, pearl = [], []; sv, sf = sph(16, 10); U = np.linspace(-1, 1, 9); path = lambda a: (.86 * np.sin(a * 1.02), -.70 * np.cos(a * .9) + .02, .70 + .06 * np.cos(a))
        for i, u in enumerate(U):
            r = .225 - .070 * abs(u) + (.02 if i % 2 == 0 else -.03); p, n = s.on(*path(u * .92), off=.085); M = s.frame_(norm(n + A(0, -.85, -.12)), i * 1.3); v, f = s.rose(r, 40 + i); G[(1, 0, 2, 0, 1, 2, 0, 2, 1)[i]].append((v @ M.T + p, f))
        for i, u in enumerate(np.linspace(-1.08, 1.08, 20)):
            sd = 1 if i % 2 else -1; q = A(*path(u * .92)) + A(0, 0, .15 * sd); p, n = s.on(*q, off=.085); M = s.frame_(norm(n + A(0, -.7, 0)), -.9 * u + (0 if sd > 0 else np.pi)); a, b = np.meshgrid(np.linspace(-1, 1, 7), np.linspace(0, 1, 9), indexing='ij'); w = .065 * np.sin(np.pi * b ** .8); v = np.stack([a * w,   .26 * b - .03, .05 * b - .05 * b ** 2 + .22 * np.abs(a) * w], -1).reshape(-1, 3); leaf.append((v @ M.T + p, gridf(7, 9, False)))
        for i, u in enumerate(np.linspace(-1.02, 1.02, 16)): sd = 1 if i % 2 else -1; p, n = s.on(*(A(*path(u * .92)) + A(0, 0, .10 * sd)), off=.15); pearl.append((p + sv * .026, sf))
        for i in range(3): s.add('rose%d' % i, 'head', *s.merge(G[i]), cols[i])
        s.add('leaf', 'head', *s.merge(leaf), mat('leafm', (.24, .46, .20), rough=.5, sss=.1)); s.add('hpearl', 'head', *s.merge(pearl), mat('pearlh', (.97, .93, .88), rough=.16, coat=.9, spec=.7))
    def bow(s):
        """耳朵边的奶白缎面大蝴蝶结, 中间一颗大珍珠, 两根飘带"""
        p, n = s.on(.40, -.42, .80, off=.10); M = s.frame_(norm(n + A(.05, -.75, -.1)), -.30); L = []; nu, nv = 40, 13
        for q in (-1, 1):
            u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); an = u * 2 * np.pi; sp_ = np.sin(u * np.pi) ** .75; L.append((np.stack([q * .27 * (1 - np.cos(an)), v * (.06 + .20 * sp_) + .03 * sp_, .085 * np.sin(an) + .05 + .016 * np.sin(v * 8 + 1) * (1 - sp_ * .6)], -1).reshape(-1, 3), gridf(nu, nv, False)))
            u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); L.append((np.stack([q * (.03 + .20 * u + .02 * np.sin(u * 6)) + v * (.04 + .06 * u), -.42 * u + .05 * np.abs(v) * u, .02 + .035 * np.sin(u * 8 + v) - .02 * u], -1).reshape(-1, 3), gridf(nu, nv, False)))
        v, f = s.merge(L); s.add('hbow', 'head', v @ M.T + p, f, mat('ivory', (.97, .92, .85), rough=.30, spec=.5, sheen=.35, coat=.2)); sv, sf = sph(24, 16); s.add('knot', 'head', (sv * A(.075, .085, .075) + A(0, 0, .07)) @ M.T + p, sf, mat('pearlk', (.98, .94, .90), rough=.12, coat=1, spec=.8))
    def tiara(s):
        """玫瑰金小皇冠: 细箍 + 七个尖 + 珍珠和粉宝石"""
        a = np.linspace(-1, 1, 61); base = np.array([s.on(.60 * np.sin(q * 1.15), -.46 * np.cos(q * .8), .80, off=.115)[0] for q in a]); up = norm(A(0, -.22, 1.)); T = []; pr, gm = [], []; sv, sf = sph(16, 10); hh = lambda q: .10 + .30 * np.exp(-(q / .55) ** 2)
        T.append((tube(base, .021, 8, up), tubef(61, 8))); T.append((tube(base + up * .055, .013, 8, up), tubef(61, 8))); K_ = np.linspace(-.9, .9, 7)
        at = lambda q: np.array([np.interp(q, a, base[:, j]) for j in range(3)])
        for i, q in enumerate(K_):
            h = hh(q); t = at(q) + up * (h + .05)
            for sd in (-1, 1): u = np.linspace(0, 1, 18); c = at(q + sd * .15)[None] * (1 - u)[:, None] + t[None] * u[:, None] + up * (.055 * (1 - u) + .06 * np.sin(np.pi * u) * -1)[:, None]; T.append((tube(c, .0135, 8, (0, 1, 0)), tubef(18, 8)))
            pr.append((t + up * .025 + sv * (.030 + .012 * (i == 3)), sf)); gm.append((at(q) + up * (.055 + h * .36) + A(0, -.012, 0) + sv * A(.034, .022, .046) * (1.35 if i == 3 else 1), sf))
        for q in np.linspace(-.97, .97, 25): pr.append((at(q) + up * .028 + A(0, -.018, 0) + sv * .0155, sf))
        s.add('tia', 'head', *s.merge(T), mat('tgold', (.96, .66, .46), rough=.18, spec=.9, coat=.8)); s.add('tpearl', 'head', *s.merge(pr), mat('pearlt', (.98, .94, .90), rough=.12, coat=1, spec=.8)); s.add('tgem', 'head', *s.merge(gm), mat('tgemm', (.98, .36, .56), rough=.06, spec=1, coat=1, emit=.25))
    def satin(s, n, c): return mat(n, c, rough=.32, spec=.5, sheen=.3, coat=.15)
    # ------------------------------------------------------------ 纱裙 (身体坐标, 静止姿势)
    def ray(s, th, z, off):
        d = np.stack([np.sin(th), -np.cos(th), 0 * th], -1); r = np.full(th.shape, .5)
        for _ in range(50): r = r - .85 * (s.torso(d * r[..., None] + np.stack([0 * z, 0 * z, z], -1)) - off)
        return d * r[..., None] + np.stack([0 * z, 0 * z, z], -1), r
    def dress(s):
        na = 240; th = np.arange(na) / na * 2 * np.pi; cl = mat('tulle', (.96, .92, .87), rough=.75, spec=.2, sheen=.6); N, L = cl.node_tree.nodes, cl.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); o = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); t = N.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (1, .88, .86, 1); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = .35; L.new(b.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); s.tul = cl
        front = np.cos(th); Z0 = .835; zt = s.zt + .016 * np.abs(np.sin(2 * th)) * (front > 0) - .022 * np.exp(-(np.sin(th) / .22) ** 2) * (front > 0) - .02 * (front < 0)   # 心形领口
        rows = []; nz_ = 40
        for u in np.linspace(0, 1, nz_): z = Z0 - .02 + (zt - Z0 + .02) * u; p, _ = s.ray(th, z, .026 + .0035 * np.sin(th * 60) * (1 - u) + .006 * smooth(.93, 1, u)); rows.append(p)
        inner, _ = s.ray(th, zt - .01, .004); rows.append(inner); s.add('bodice', 'body', np.concatenate(rows), gridf(nz_ + 1, na), cl)
        bd = [s.ray(th, np.full(na, Z0 - .034 + .062 * u), .032 + .012 * np.sin(np.pi * u))[0] for u in np.linspace(0, 1, 12)]; pk = s.satin('sash', (.92, .32, .52)); s.add('sash', 'body', np.concatenate(bd), gridf(12, na), pk)
        # 三层裙摆 + 一层衬裙
        s.sk = []; wr = s.ray(th, np.full(na, Z0), .02)[1]; self_tiers = [(.80, .30, .300, 17, .2), (.82, .425, .262, 15, 1.1), (.83, .575, .205, 13, 2.3), (.84, .70, .120, 12, .7)]; gl = []
        for i, (z0, z1, fl, nf, ph) in enumerate(self_tiers):
            rs = []
            for u in np.linspace(0, 1, 34):
                full = u ** .72; fold = (.036 * np.sin(nf * th + ph + .8 * np.sin(3 * th)) + .016 * np.sin(2.3 * nf // 1 * th + ph * 2)) * u ** .9 * (1.1 if i < 3 else .7); r = wr * (1 - .05 * i * 0) + fl * full + fold + .006 * (i + 1) * (1 - u) ; z = z0 + (z1 - z0) * u + .012 * np.sin(nf * th + ph + .8 * np.sin(3 * th) + 1.3) * u; rs.append(np.stack([r * np.sin(th), -r * np.cos(th) * .94, z], -1))
            v = np.concatenate(rs); s.add('tier%d' % i, 'skirt', v, gridf(34, na), cl); e = v.reshape(34, na, 3)[-1]; c = np.r_[e, e[:1]]; t_ = tube(c, .0055, 6, (0, 0, 1)); s.add('hem%d' % i, 'skirt', t_, tubef(na + 1, 6), pk); g = v.reshape(34, na, 3)[4:32]; gl.append(g.reshape(-1, 3)[rng.choice(28 * na, 190, replace=False)] * A(1.018, 1.018, 1))
        # 亮片
        oc = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]); of = np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]); G = np.concatenate(gl); r_ = rng.uniform(.0028, .0056, len(G)); gm = mat('gem', (1., .86, .62), rough=.12, spec=1, coat=1, emit=.55); mk = lambda P, r: ((P[:, None] + oc * r[:, None, None]).reshape(-1, 3), (of + np.arange(len(P))[:, None, None] * 6).reshape(-1, 3)); s.add('gems', 'skirt', *mk(G, r_), gm)
        bo = np.concatenate(rows[2:-2])[rng.choice((nz_ - 3) * na, 260, replace=False)]; bo = bo[bo[:, 1] < .08]; bo = bo + norm(bo * A(1, 1, 0)) * .003; s.add('gems2', 'body', *mk(bo, rng.uniform(.0025, .005, len(bo))), gm)
        # 腰上的大蝴蝶结
        w0 = s.ray(np.array([.42]), np.array([Z0]), .05)[0][0]; W = []; Fq = []; o = 0; nu, nv = 26, 9
        for q in (-1, 1):
            u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); an = u * 2 * np.pi; rx = .060 * (1 - np.cos(an)); wd = .016 + .040 * np.sin(u * np.pi) ** .8; W.append(np.stack([q * rx, -.026 * np.sin(an) - .012, v * wd + .018 * np.sin(u * np.pi) + .004 * np.sin(v * 7 + u * 5)], -1).reshape(-1, 3)); Fq.append(gridf(nu, nv, False) + o); o += nu * nv
            u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); W.append(np.stack([q * (.012 + .055 * u + .010 * np.sin(u * 6)) + v * (.010 + .018 * u), -.012 - .085 * u - .008 * np.sin(u * 9 + v), -.20 * u ** 1.05 + .010 * np.abs(v) * u], -1).reshape(-1, 3)); Fq.append(gridf(nu, nv, False) + o); o += nu * nv
        sv, sf = sph(18, 12); W.append(sv * A(.021, .017, .024) + A(0, -.018, 0)); Fq.append(sf + o); Ry = rot(.42, 0, 0); s.add('bow', 'body', np.concatenate(W) @ Ry.T + w0, np.concatenate(Fq), pk)
        # 泡泡袖 (露肩, 跟着胳膊走)
        n1, n2 = 26, 90; t2 = np.arange(n2) / n2 * 2 * np.pi; pf = []
        for u in np.linspace(0, 1, n1): r = .064 + .046 * np.sin(np.pi * u) ** .6 + .007 * np.sin(t2 * 13 + 1) * np.sin(np.pi * u) ** .5; pf.append(np.stack([r * np.cos(t2), r * np.sin(t2), 0 * t2 - .045 - .125 * u], -1))
        s.pf = np.concatenate(pf); [s.add('puff%d' % i, 'arm%d' % i, s.pf, gridf(n1, n2), cl) for i in (0, 1)]; cu = np.concatenate([np.stack([(.066 + .010 * np.sin(np.pi * u)) * np.cos(t2), (.066 + .010 * np.sin(np.pi * u)) * np.sin(t2), 0 * t2 - .163 - .018 * u], -1) for u in np.linspace(0, 1, 6)]); [s.add('cuff%d' % i, 'arm%d' % i, cu, gridf(6, n2), pk) for i in (0, 1)]
        # 珍珠项链两圈
        pv, pf_, o = [], [], 0; sv, sf = sph(14, 10)
        for R_, n_, sz in ((.052, 21, .0115), (.098, 25, .0125)):
            for a in np.linspace(-1.45, 1.45, n_):
                z = s.k['neck'] - .035 - R_ * np.cos(a); y = -.5
                for _ in range(50): y += .8 * (s.torso(np.array([[.120 * np.sin(a), y, z]]))[0] - .022)
                pv.append(A(.120 * np.sin(a), y - .008, z) + sv * sz); pf_.append(sf + o); o += len(sv)
        s.add('pearl', 'body', np.concatenate(pv), np.concatenate(pf_), mat('pearl', (.97, .93, .88), rough=.16, coat=.9, spec=.7))
    def mic(s):
        def lt(prof, n=28): t = np.arange(n) / n * 2 * np.pi; p = np.array(prof); return np.concatenate([np.stack([r * np.cos(t), r * np.sin(t), 0 * t + z], -1) for r, z in p]), gridf(len(p), n)
        g = s.x; a = np.linspace(.05, np.pi - .5, 20); v, f = lt([(.036 * np.sin(q), .036 * np.cos(q)) for q in a]); s.add('mball', 'mic', v, f[:, ::-1], mat('mesh', (.80, .62, .60), rough=.35, spec=.8, coat=.4)); v, f = lt([(.026, -.026), (.030, -.030), (.030, -.040), (.022, -.044), (.018, -.12), (.0145, -.205), (.010, -.212), (.0, -.213)]); m = mat('rose', (.93, .55, .52), rough=.22, spec=.8, coat=.8); s.add('mbody', 'mic', v, f[:, ::-1], m); v, f = lt([(.0372, .004), (.0388, 0), (.0372, -.004)]); s.add('mring', 'mic', v, f[:, ::-1], mat('gold', (.95, .70, .32), rough=.2, spec=.9, coat=.6)); t = rng.uniform(0, 6.28, 70); z = rng.uniform(-.11, -.05, 70); r = .0205; c = np.stack([r * np.cos(t), r * np.sin(t), z], -1); sv, sf = sph(8, 6); s.add('mgem', 'mic', (c[:, None] + sv * .0021).reshape(-1, 3), (sf + np.arange(70)[:, None, None] * len(sv)).reshape(-1, 4), mat('mg', (1, .95, .92), rough=.1, spec=1, coat=1, emit=.5))
    # ------------------------------------------------------------ 每帧
    def pose(s, sway=(0, 0), swirl=0, mic=None, **k):
        """sway: 裙摆甩动 (x, y); swirl: 裙摆转的角度; mic=(球心, 柄的方向) 身体坐标"""
        s.armx = {i: [('x_' + n, v) for n, (m, v, sp) in s.x.items() if sp == 'arm%d' % i] for i in (0, 1)}; super().pose(**k); V = s.V; w = lambda p: s.world(p); t = k.get('t', 0)
        for n, (m, v, sp) in s.x.items():
            if sp == 'head': V['x_' + n] = s.head(v)
            elif sp == 'body': V['x_' + n] = w(s.body(v))
            elif sp == 'skirt':
                u = np.clip((.84 - v[:, 2]) / .54, 0, 1) ** 1.4; a = np.arctan2(v[:, 0], -v[:, 1]); g = swirl * u; c, q = np.cos(g), np.sin(g); p = np.stack([v[:, 0] * c - v[:, 1] * q, v[:, 0] * q + v[:, 1] * c, v[:, 2]], -1); p[:, 0] += u * sway[0]; p[:, 1] += u * sway[1]; rip = .011 * np.sin(a * 5 - t * 2.6) * u; p[:, :2] *= (1 + rip / .3 + abs(swirl) * .35 * u)[:, None]; p[:, 2] += .018 * np.sin(a - t * 1.7) * u + .10 * abs(swirl) * u; V['x_' + n] = w(s.body(p))
            elif sp[:3] == 'arm': pass
            elif sp == 'mic' and mic is not None: c, d = A(*mic[0]), norm(A(*mic[1])); a = norm(np.cross(d, A(0, 1., .2))); b = np.cross(d, a); V['x_' + n] = w(c - v[:, 2:] * d + v[:, :1] * a + v[:, 1:2] * b)
        return s
    def commit(s):
        super().commit(); s.bowl.set(s.V['_bowl'])
        for n, (m, v, sp) in s.x.items(): m.set(s.V['x_' + n])
