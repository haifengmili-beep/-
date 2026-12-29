"""真 3D 眼泪: 眼眶里的泪光 (贴着下眼皮的一汪水 + 晃动的高光) + 顺着脸颊滑下来的泪珠和泪痕; 还有三花猫妈妈 (捧着粉色咖啡杯)。"""
from furcat import *
from singer import gridf
class Tears:
    def __init__(s, cat, n=2):
        s.c = c = cat; k = c.k; E = k['eye']; s.n = n; s.E = E; s.path = []
        wet = mat('wet', (.42, .71, .99), rough=.04, spec=.6, coat=.6, alpha=.44); s.trm = mat('trail', (.55, .78, 1.), rough=.08, spec=.6, coat=.5, alpha=.22); gl = mat('wglint', (1, 1, 1), emit=2.6); s.sv, s.sf = sph(20, 14)
        for e in (0, 1):   # 泪珠走的路: 从下眼皮中间偏外, 沿脸颊往下
            q = -1 if e == 0 else 1; u = np.linspace(0, 1, 70); x = c.ec[e][0] + q * (.03 + .10 * np.sin(u * 1.9)); z = c.ec[e][2] - E * .86 - .62 * u; y = np.full(70, -1.5)
            for _ in range(60): y = y + .75 * c.hf(np.stack([x, y, z], -1))
            P = np.stack([x, y, z], -1); nn = grad(c.hf, P); s.path.append((P + nn * (.030 + .035 * smooth(0, .15, u))[:, None], nn))
        s.men = [Mesh('men', np.zeros((25 * 8, 3)), tubef(25, 8), wet) for _ in (0, 1)]; s.dr = [[Mesh('drop', s.sv, s.sf, wet) for _ in range(n)] for _ in (0, 1)]; s.tr = [Mesh('trail', np.zeros((40 * 8, 3)), tubef(40, 8), s.trm) for _ in (0, 1)]; s.gl = [Mesh('wgl', s.sv, s.sf, gl) for _ in range(4)]; s.dg = [[Mesh('dgl', s.sv, s.sf, gl) for _ in range(n)] for _ in (0, 1)]; s.objs = [m.o for m in s.men + s.tr + s.gl + sum(s.dr, []) + sum(s.dg, [])]
    def at(s, e, u):
        P, N = s.path[e]; i = np.clip(np.asarray(u, 'f8'), 0, 1) * 69; g = lambda M: np.stack([np.interp(i, np.arange(70), M[:, j]) for j in range(3)], -1); return g(P), norm(g(N))
    def set(s, t, well=0, drops=(), lo=-.6, up=.8, trail=(0, 0)):
        """well 0..1 眼眶里的泪; drops=[(哪只眼, 走到哪 0..1, 大小)]; trail=每只眼的泪痕走到哪"""
        c, E = s.c, s.E; H = c.head; nul = s.sv * 1e-5 + A(0, -.3, -.3); op = smooth(.15, .6, up - lo)
        for e in (0, 1):
            q = -1 if e == 0 else 1; Q = rot(0, 0, -q * c.k['slant']) @ rot(q * .30, 0, 0); pt = lambda b, a, r: (np.stack([np.sin(b), -np.cos(b) * np.cos(a), np.cos(b) * np.sin(a)], -1) * r) @ Q.T + c.ec[e]
            b = np.linspace(-1.12, 1.12, 25); r = E * (.012 + .075 * well * (np.cos(b) ** 1.2) * (1 + .10 * np.sin(b * 5 + t * 5))); s.men[e].set(H(tube(pt(b, np.full(25, lo + .05), E * 1.045), r if well > .02 else r * 1e-3, 8)))
            for j, (gb, ga, gr) in enumerate(((.30 * q + .10, .27, .080), (-.38, .20, .050))): w_ = .03 * np.sin(t * 7 + j * 2 + e); s.gl[e * 2 + j].set(H(s.sv * E * gr * A(1.35, .3, .8) + pt(gb + w_, lo + ga + .02 * np.sin(t * 9 + e), E * 1.02)) if well * op > .15 else H(nul))
            my = [d for d in drops if d[0] == e][:s.n]
            for j in range(s.n):
                if j >= len(my) or not 0 <= my[j][1] <= 1 or my[j][2] <= .01: s.dr[e][j].set(H(nul)); s.dg[e][j].set(H(nul)); continue
                _, u, z = my[j]; (p,), (n,) = s.at(e, [u]); T = norm(s.at(e, [min(1, u + .03)])[0][0] - s.at(e, [max(0, u - .03)])[0][0]); B = norm(np.cross(T, n)); v = s.sv.copy(); k = np.where(v[:, 1] < 0, 1 + .9 * v[:, 1] ** 2, 1.); r = .062 * z; w = np.where(v[:, 1] < 0, 1 + .55 * v[:, 1], 1.); sp = np.outer(v[:, 0] * w, B) + np.outer(v[:, 1] * k * 1.05, T) + np.outer(v[:, 2] * w * .75, n); s.dr[e][j].set(H(p + n * .012 + sp * r)); s.dg[e][j].set(H(p + n * r * .70 - B * r * .32 + T * r * .12 + s.sv * r * A(.17, .17, .22)))
            L = trail[e]
            if L > .02: P, N = s.at(e, np.linspace(0, L, 40)); s.tr[e].set(H(tube(P - N * .006, .017 * (.35 + .65 * np.linspace(0, 1, 40)), 8)))
            else: s.tr[e].set(H(np.zeros((320, 3)) + A(0, -.3, -.3)))
class Mom(Cat):
    def __init__(s, n=1.):
        a0 = set(bpy.data.objects); super().__init__('cali', n); s.x = {}; pk = mat('cup', (.95, .56, .62), rough=.45, spec=.4, coat=.2); lid_ = mat('cuplid', (.97, .72, .75), rough=.35, coat=.4); wh = mat('straw_', (1., .80, .82), rough=.4)
        def lt(prof, n=48): th = np.arange(n) / n * 2 * np.pi; return np.concatenate([np.stack([r * np.cos(th), r * np.sin(th), 0 * th + z], -1) for r, z in prof]), gridf(len(prof), n)[:, ::-1]
        s.add('cup', *lt([(0, 0), (.046, 0), (.050, .004), (.064, .148), (.0, .149)]), pk); s.add('sleeve_', *lt([(.0545, .045), (.0560, .046), (.0625, .110), (.0610, .111)]), mat('cupsl', (.99, .90, .86), rough=.8)); s.add('lid_', *lt([(.066, .146), (.069, .150), (.069, .160), (.062, .166), (.058, .176), (0, .178)]), lid_); u = np.linspace(0, 1, 16)[:, None]; s.add('straw_', tube(A(.012, 0, .15) + u * A(.012, .012, .10) + u ** 6 * A(.012, .02, 0), .0062, 10), tubef(16, 10), wh)
        hv, hf_ = sph(18, 12); h = lambda q: q; th = np.linspace(0, 2 * np.pi, 40); hx, hz = 16 * np.sin(th) ** 3, 13 * np.cos(th) - 5 * np.cos(2 * th) - 2 * np.cos(3 * th) - np.cos(4 * th); hp = np.stack([hx * .00125, 0 * hx, hz * .00125 + .080], -1); hp[:, 1] = -np.sqrt((.0578 + (hp[:, 2] - .046) * .1016) ** 2 - hp[:, 0] ** 2); c0 = A(0, -.0608, .080); s.add('heart', np.r_[hp, c0[None]], np.array([[i, i + 1, 40] for i in range(39)]), mat('heart', (.93, .28, .40), rough=.5))
        s.objs = [o for o in bpy.data.objects if o not in a0]
    def add(s, name, v, f, m): s.x[name] = (Mesh(name, v, f, m), np.asarray(v, 'f8'))
    def pose(s, cup=((0, -.345, .335), 0, 0), **k):
        super().pose(**k); p, tilt, pit = cup; R = rot(0, pit, tilt)
        for n, (m, v) in s.x.items(): s.V['x_' + n] = s.world(v @ R.T + A(*p))
        return s
    def commit(s):
        super().commit()
        for n, (m, v) in s.x.items(): m.set(s.V['x_' + n])
