"""真毛发猫 (Blender/Cycles)。每只猫 = 皮肤网格 + 十几万根真毛, 全部用 numpy 摆姿势, 每帧写回 Blender。
坐标: x 右, y 往画面里, z 上; 猫脸朝 -y。单位约等于米。"""
import bpy, numpy as np
from skimage.measure import marching_cubes
rng = np.random.default_rng(7)
A = lambda *v: np.array(v, 'f8')
BACK = .55  # 后脑勺不长毛 (主角不背对镜头, 省时间); 路人猫会背对, crowd.py 里放开
def smooth(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def ell(p, c, r): q = p - A(*c); r = A(*r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / r ** 2, axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def cap(p, a, b, ra, rb):
    a, b = A(*a), A(*b); ab = b - a; h = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
def rot(yaw=0, pitch=0, tilt=0):
    """yaw>0 转向画面右, pitch>0 低头, tilt>0 头顶往画面右歪"""
    c, s = np.cos(yaw), np.sin(yaw); Z = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); c, s = np.cos(pitch), np.sin(pitch); X = np.array([[1, 0, 0], [0, c, -s], [0, s, c]]); c, s = np.cos(tilt), np.sin(tilt); Y = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); return Y @ Z @ X
def wob(p, f, seed=0):
    r = np.random.default_rng(seed); o = 0
    for i in range(4): o = o + np.sin(p @ (r.normal(size=3) * f * (1 + .5 * i)) + r.uniform(0, 6.3)) / 4
    return o
def grid(f, lo, hi, h):
    ax = [np.arange(l, u + h, h) for l, u in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); v, t, _, _ = marching_cubes(f(g), 0, spacing=(h,) * 3); return v + A(*lo), t[:, ::-1]
def grad(f, p, e=.004): return norm(np.stack([f(p + d) - f(p - d) for d in np.eye(3) * e], -1))
def scatter(v, t, n):
    a = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1); i = rng.choice(len(t), n, p=a / a.sum()); r = np.sqrt(rng.random(n)); s = rng.random(n); return v[t[i, 0]] * (1 - r)[:, None] + v[t[i, 1]] * (r * (1 - s))[:, None] + v[t[i, 2]] * (r * s)[:, None]
K = 5; ST = np.linspace(0, 1, K)
def strands(p, n, flow, L, lay=.62, mess=.11, clump=14, seed=3):
    """毛根 -> 毛尖: 先立起来再顺着毛流倒下去"""
    flow = flow - (flow * n).sum(-1, keepdims=True) * n; flow = norm(flow); jit = rng.normal(size=p.shape) * mess + np.stack([wob(p, clump, seed + i) for i in range(3)], -1) * .3
    L = L * rng.uniform(.65, 1.15, len(p)) * (1 + .22 * wob(p, clump * 1.5, seed + 9)); d = ST[None, :, None]; u = n[:, None] * (1 - lay * .55 * d) * (1 - lay * .35); w = (flow * lay * 1.25 + jit)[:, None] * d ** .8
    return p[:, None] + (u + w) * d * L[:, None, None]

# ---------------------------------------------------------------- 材质
def mat(name, col=None, rough=.6, attr=False, sheen=0, spec=.4, coat=0, emit=0, trans=0, sss=0, alpha=1):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs
    if attr: a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'col'; m.node_tree.links.new(a.outputs['Color'], I['Base Color'])
    else: I['Base Color'].default_value = (*col, 1)
    I['Roughness'].default_value = rough; I['Specular IOR Level'].default_value = spec; I['Coat Weight'].default_value = coat; I['Sheen Weight'].default_value = sheen; I['Transmission Weight'].default_value = trans; I['Alpha'].default_value = alpha
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Scale'].default_value = .02
    if emit: I['Emission Color'].default_value = (*col, 1); I['Emission Strength'].default_value = emit
    return m
def furmat(name):
    m = mat(name, rough=.5, attr=True, spec=.3); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); a = next(n for n in N if n.type == 'ATTRIBUTE'); o = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); t = N.new('ShaderNodeBsdfTranslucent'); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = .42
    L.new(a.outputs['Color'], t.inputs[0]); L.new(b.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); return m
class Mesh:
    def __init__(s, name, v, f, m, col=None):
        d = bpy.data.meshes.new(name); d.from_pydata(np.asarray(v).tolist(), [], np.asarray(f).tolist()); d.shade_smooth(); s.d = d; s.o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(s.o); d.materials.append(m)
        if col is not None: a = d.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype('f').ravel())
    def set(s, v): s.d.vertices.foreach_set('co', np.asarray(v, 'f').ravel()); s.d.update()
class Hair:
    def __init__(s, name, n, k, rad, col, m):
        c = bpy.data.hair_curves.new(name); c.add_curves([k] * n); s.c = c; s.o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(s.o); c.materials.append(m); c.points.foreach_set('radius', np.asarray(rad, 'f').ravel()); a = c.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype('f').ravel())
    def set(s, p): s.c.points.foreach_set('position', np.asarray(p, 'f').ravel()); s.c.update_tag()
def sph(nu=40, nv=24):
    u, v = np.meshgrid(np.arange(nu) / nu * 2 * np.pi, np.linspace(0, np.pi, nv)); p = np.stack([np.sin(v) * np.cos(u), -np.cos(v), np.sin(v) * np.sin(u)], -1).reshape(-1, 3); i = np.arange(nu * (nv - 1)).reshape(nv - 1, nu); j = np.roll(i, -1, 1); return p, np.stack([i, i + nu, j + nu, j], -1).reshape(-1, 4)
def tubef(n, m): i = np.arange((n - 1) * m).reshape(n - 1, m); j = np.roll(i, -1, 1); return np.stack([i, j, j + m, i + m], -1).reshape(-1, 4)
def tube(c, r, m=8, up=(0, -1, 0)):
    c = np.asarray(c); t = norm(np.gradient(c, axis=0)); a = norm(np.cross(t, A(*up))); b = np.cross(t, a); th = np.arange(m) / m * 2 * np.pi; r = np.broadcast_to(r, len(c))[:, None, None]; return (c[:, None] + r * (a[:, None] * np.cos(th)[:, None] + b[:, None] * np.sin(th)[:, None])).reshape(-1, 3)
def bez(a, b, c, u): u = np.asarray(u)[..., None]; return (1 - u) ** 2 * a + 2 * u * (1 - u) * b + u * u * c, 2 * (1 - u) * (b - a) + 2 * u * (c - b)

# ---------------------------------------------------------------- 猫
KIND = {
 'son': dict(leg=.60, hip=.60, neck=1.27, hs=.345, head=1.56, belly=.215, chest=.165, arm=.50, armr=.060, legr=.088, legx=.105, sh=.150, eye=.20, ex=.40, ez=.02, slant=.17, iris=((.62, .34, .05), (.28, .11, .01)), base=(.150, .098, .072), dark=(.030, .019, .015), white=(.97, .94, .89), n=(100000, 100000, 20000, 12000), fl=1.),
 'mom': dict(leg=.17, hip=.20, neck=.62, hs=.330, head=.885, belly=.262, chest=.205, arm=.30, armr=.062, legr=.092, legx=.125, sh=.185, eye=.25, ex=.42, ez=-.02, slant=-.02, iris=((.36, .17, .04), (.09, .035, .01)), base=(.97, .67, .37), dark=(.86, .40, .12), white=(.99, .95, .88), n=(95000, 80000, 17000, 12000), fl=1.2),
 'mama': dict(leg=.30, hip=.33, neck=.845, hs=.283, head=1.085, belly=.222, chest=.178, arm=.49, armr=.056, legr=.088, legx=.112, sh=.165, eye=.205, ex=.40, ez=.0, slant=.0, iris=((.36, .17, .04), (.09, .035, .01)), base=(.97, .67, .37), dark=(.86, .40, .12), white=(.99, .95, .88), n=(95000, 80000, 17000, 12000), fl=1.15)}
KNIT = dict(mama=(.045, .20, .17), son=(.30, .32, .36)); PINK = (1.0, .56, .64); JK = dict(body=(.035, .16, .52), arm=(.92, .86, .74), rib=(.035, .16, .52), line=(.92, .86, .74), casual=False, hood=False)   # casual=True: 儿子敞开的短袖花衬衫 + 白 T, 妈妈条纹 T 恤
HOOD = dict(son=(.045, .24, .60), mama=(1.0, .40, .40))   # hood=True: 母子帽衫 (帽子 + 抽绳 + 口袋 + 胸口小鱼)
STRIPE = ((.96, .95, .90), (.22, .62, .54))   # dress='new': 妈妈粉开衫, 儿子蓝白棒球外套
def locp(w, pos, yaw=0, lean=0):
    """世界坐标里的点 -> hands 用的身体坐标"""
    return tuple(((A(*w) - A(*pos)) @ rot(yaw)) @ rot(0, 0, lean))
class Cat:
    def __init__(s, kind, n=1., dress=False):
        s.tee = None; s.sc = 1.
        s.kind = kind; s.k = k = dict(KIND[kind]); s.son = kind == 'son'; furm = furmat('fur_' + kind); skin = mat('skin_' + kind, rough=.9, attr=True, spec=.1)
        w, bs, dk = [A(*k[i]) for i in ('white', 'base', 'dark')]; E, R = k['eye'], k['ex']; s.ec = [A(-R, -.745, k['ez']), A(R, -.745, k['ez'])]
        # ---- 头
        def hf(p):
            d = ell(p, (0, 0, .02), (1.00, .93, .90)); d = smin(d, ell(p, (.46, -.24, -.28), (.54, .60, .49)), .3); d = smin(d, ell(p, (-.46, -.24, -.28), (.54, .60, .49)), .3)
            d = smin(d, ell(p, (.125, -.93, -.32), (.185, .17, .145)), .13); d = smin(d, ell(p, (-.125, -.93, -.32), (.185, .17, .145)), .13); d = smin(d, ell(p, (0, -.84, -.46), (.18, .15, .11)), .1); d = smin(d, ell(p, (0, -.88, -.10), (.15, .15, .22)), .2)
            for c in s.ec: d = np.maximum(d, -(np.linalg.norm(p - c, axis=-1) - E * 1.03))
            return d
        s.hf = hf; hv, ht = grid(hf, (-1.4, -1.35, -1.1), (1.4, 1.15, 1.1), .045); hv0 = hv
        def face(p):
            x, y, z = p.T; f = smooth(.25, -.3, y); wv = .08 * wob(p, 5, 1)
            st = np.where(z > .25, np.abs(np.sin(x * 8.5 + wv * 5)) - .55 - .2 * smooth(.9, .3, z), np.sin(z * 15 - np.abs(x) * 5 + wv * 18) * smooth(.45, .75, np.abs(x)) - .15); c = bs + (dk - bs) * smooth(0, .3, st)[:, None]
            bl = smooth(.055, .0, np.abs(x) - .05 - .10 * smooth(.35, -.2, z)) * f * smooth(.95, .75, z); mz = smooth(.08, -.05, np.sqrt((x / .43) ** 2 + ((z + .42) / .34) ** 2) - 1) * f; ch = smooth(-.50, -.64, z + .10 * np.abs(x)) * smooth(.6, .1, y)
            c = c + (w - c) * np.clip(np.maximum.reduce([bl, mz, ch]), 0, 1)[:, None]
            b = np.exp(-(((np.abs(x) - .66) / .17) ** 2 + ((z + .27) / .13) ** 2)) * f * (.38 if s.son else .48 if kind == 'mama' else .75); return c * (1 - b[:, None]) + b[:, None] * (A(.55, .16, .13) if s.son else A(1., .30, .25))
        s.face = face; p = scatter(hv, ht, int(k['n'][0] * n)); p = p[p[:, 1] < k.get('back', BACK)]; de = [np.linalg.norm(p - c, axis=1) / E for c in s.ec]; ok = np.minimum(*de) > 1.09; p = p[ok]; de = np.minimum(de[0][ok], de[1][ok]); nn = grad(hf, p); nose = A(0, -1.05, -.16); fl = norm(p - nose) + A(0, .25, -.25)
        x, y, z = p.T; near = smooth(1.75, 1.08, de)[:, None]; out = np.where(x[:, None] < 0, p - s.ec[0], p - s.ec[1]); fl = norm(fl) * (1 - near) + norm(out) * near * 1.3; mu = smooth(.42, .2, np.sqrt(x ** 2 + (z + .27) ** 2)) * (y < -.6); L = (.075 + .06 * smooth(.35, .85, np.abs(x)) * smooth(.35, -.2, z)) * k['fl'] * (1 - .55 * near[:, 0]) * (1 - .55 * mu); keep = ((x / .095) ** 2 + ((z + .175) / .06) ** 2 > 1) | (y > -.7); p, nn, fl, L = p[keep], nn[keep], fl[keep], L[keep]
        s.Hs = strands(p, nn, fl, L, clump=9); s.Hc = face(p) * rng.uniform(.82, 1.12, (len(p), 1)); s.mreg = p; s.skinH = Mesh('head', hv, ht, skin, face(hv) * .7); s.hv = hv
        # ---- 耳朵: 弯弯的三角片 (外面长毛, 里面粉色)
        nu, nvv = 17, 13; U, V = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nvv)); s.earN = (nu, nvv)
        def ear(u, v, off=0.): hw = .335 * (1 - v) ** .72 * (1 - .12 * v) + .012; return np.stack([u * hw, -.13 * (1 - u ** 2) * -1 * (1 - v * .6) + off - .05 * v, v * .60 - .05 * u ** 2 * (1 - v)], -1)
        i = np.arange((nvv - 1) * (nu - 1)); q = (i // (nu - 1)) * nu + i % (nu - 1); f1 = np.stack([q, q + 1, q + nu + 1, q + nu], -1); fr = ear(U.ravel(), V.ravel()); bk = ear(U.ravel(), V.ravel(), .05); s.earv = np.r_[fr, bk]; pk = A(.95, .42, .36); ec = np.r_[np.repeat(pk[None], len(fr), 0), np.repeat((bs * .6)[None], len(bk), 0)]; s.ears = [Mesh('ear', s.earv, np.r_[f1, f1[:, ::-1] + len(fr)], skin, ec) for _ in (0, 1)]
        m2 = int(7500 * n); u, v = rng.uniform(-1, 1, m2), rng.random(m2) ** 1.25; p = ear(u, v, .05); nn = norm(np.stack([u * .7, np.ones(m2) * .9, np.zeros(m2)], -1)); edge = np.abs(u) > .8; nn[edge] = norm(np.stack([np.sign(u[edge]), np.full(edge.sum(), -.1), np.zeros(edge.sum())], -1)); a1 = strands(p, nn, np.tile(A(0, 0, 1.), (m2, 1)), np.full(m2, .085), clump=9)
        m3 = int(2600 * n); sd = rng.choice([-1, 1], m3); u = sd * rng.uniform(.55, 1, m3); v = rng.random(m3) * .7; p = ear(u, v); a2 = strands(p, np.tile(A(0, -1., 0), (m3, 1)), np.stack([-sd * 1., np.zeros(m3), np.full(m3, .8)], -1), np.full(m3, .20 * (1 - .4 * v)), mess=.2, clump=7)
        c1 = (dk * .5 + bs * .5) * rng.uniform(.8, 1.15, (m2, 1)); c1 = np.where(v[:0].size or True, c1, c1); c2 = (w * .92 + bs * .08) * rng.uniform(.85, 1.05, (m3, 1)); s.Es = np.r_[a1, a2]; s.Ec = np.r_[c1, c2]
        # ---- 身体 + 腿
        hz, nz, b, c, lx, lr, lg = k['hip'], k['neck'], k['belly'], k['chest'], k['legx'], k['legr'], k['leg']; th = nz - hz
        def bf(p):
            d = ell(p, (0, 0, hz + th * .30), (b, b * .92, th * .50)); d = smin(d, ell(p, (0, .01, hz + th * .74), (c, c * .88, th * .42)), .12)
            for q in (-1, 1):
                d = smin(d, cap(p, (q * lx, 0, hz + .06), (q * lx, 0, .065), lr * 1.12, lr * .74), .07)
                f = ell(p, (q * lx, -.045, .055), (lr * .86, lr * 1.25, .060))
                for j in (-1, 0, 1): f = smin(f, ell(p, (q * lx + j * lr * .48, -.045 - lr * 1.02, .042), (lr * .33, lr * .40, .040)), .012)
                d = smin(d, f, .035)
            return np.maximum(d, -(p[..., 2] - .002))
        s.bf = bf; bv, bt = grid(bf, (-.42, -.36, -.03), (.42, .34, nz + .16), .016)
        def bcol(p):
            x, y, z = p.T; wv = wob(p, 11, 5); st = np.sin(z * (44 if s.son else 40) + wv * 1.6 + np.abs(x) * 9) - .25; cc = bs + (dk - bs) * smooth(0, .45, st)[:, None]; be = smooth(.0, -.05, np.sqrt((x / (b * .66)) ** 2 + ((z - hz - th * .5) / (th * .66)) ** 2) * .3 - .3 + .02 * wv) * smooth(.02, -.05, y); ft = smooth(.135, .10, z + .015 * wv) if s.son else smooth(.12, .07, z + .015 * wv); return cc + (w - cc) * np.clip(np.maximum(be, ft), 0, 1)[:, None]
        p = scatter(bv, bt, int(k['n'][1] * n)); p = p[(p[:, 1] < .16) & (p[:, 2] > .012) & (p[:, 2] < nz + .08)]; nn = grad(bf, p); foot = smooth(.13, .07, p[:, 2]); L = .030 * k['fl'] * (1 - .68 * foot) * (1 + .5 * smooth(nz - .2, nz, p[:, 2]) * (p[:, 1] < 0)); s.Bs = strands(p, nn, np.stack([p[:, 0] * .8, p[:, 1] * 0 - .1, np.full(len(p), -1.)], -1), L, clump=24, seed=20); s.Bc = bcol(p) * rng.uniform(.82, 1.12, (len(p), 1)); s.bv = bv; s.skinB = Mesh('body', bv, bt, skin, bcol(bv) * .7)
        # ---- 手臂 (静止时沿 -z 伸直, 摆姿势时沿曲线弯)
        al, ar = k['arm'], k['armr']
        def af(p):
            d = cap(p, (0, 0, 0), (0, 0, -al + .05), ar * 1.12, ar * .86); d = smin(d, ell(p, (0, 0, -al + .02), (ar * 1.05, ar * .95, ar * 1.05)), .03)
            for j in (-1, 0, 1): d = smin(d, ell(p, (j * ar * .56, -ar * .12, -al - ar * .72), (ar * .40, ar * .50, ar * .48)), .014)
            return d
        av, at = grid(af, (-.12, -.12, -al - .14), (.12, .12, .12), .0095)
        def acol(p): z = p[:, 2]; wv = wob(p, 14, 8); st = np.sin(z * 62 + wv * 1.5) - .2; cc = bs + (dk - bs) * smooth(0, .4, st)[:, None]; return cc + (w - cc) * smooth(-al + .10, -al + .055, z + .02 * wv)[:, None]
        p = scatter(av, at, int(k['n'][2] * n)); nn = grad(af, p, .002); L = .023 * k['fl'] * (1 - .55 * smooth(-al + .07, -al, p[:, 2])); s.As = [strands(p, nn, np.tile(A(0, 0, -1.), (len(p), 1)), L, clump=26, seed=30 + i) for i in (0, 1)]; s.Ac = acol(p) * rng.uniform(.82, 1.12, (len(p), 1)); s.av = av; s.skinA = [Mesh('arm', av, at, skin, acol(av) * .7) for _ in (0, 1)]
        # ---- 尾巴
        s.tl = tl = .62 if s.son else .42; tr = .045 if s.son else .052
        tf = lambda p: cap(p, (0, 0, 0), (0, 0, -tl), tr * .9, tr); tv, tt = grid(tf, (-.1, -.1, -tl - .1), (.1, .1, .1), .013); p = scatter(tv, tt, int(k['n'][3] * n)); tc = lambda p: bs + (dk - bs) * np.maximum(smooth(0, .4, np.sin(p[:, 2] * 58) - .1), smooth(-tl + .06, -tl, p[:, 2]))[:, None]
        s.Ts = strands(p, grad(tf, p), np.tile(A(0, 0, -1.), (len(p), 1)), np.full(len(p), .038), clump=22); s.Tc = tc(p) * rng.uniform(.82, 1.12, (len(p), 1)); s.tv = tv; s.skinT = Mesh('tail', tv, tt, skin, tc(tv) * .7)
        # ---- 衣服: 妈妈 = 针织开衫 + 珍珠项链, 儿子 = 灰卫衣 (口袋 + 帽子 + 抽绳)
        s.Cs = None; kn = np.zeros((0, 3))
        if dress:
            zl, zt = (hz - .02, nz + .01) if s.son else (hz - .045, nz - .035); so = .050 if s.son else .036; sl = .84 if s.son else .74; hood = JK['hood']; cas = JK['casual'] and not hood; zl, zt = (zl, nz + .01) if hood else (zl, zt); so = .046 if hood else so; sl = .82 if hood else sl; sl = (.50 if s.son else .52) if cas else sl
            def torso(p): return smin(ell(p, (0, 0, hz + th * .30), (b, b * .92, th * .50)), ell(p, (0, .01, hz + th * .74), (c, c * .88, th * .42)), .12)
            jk = s.son and dress == 'new' and not hood; so = .044 if jk else so
            def cf(p):
                if jk: return jacket(p)
                z = p[..., 2]; w = .020 + .095 * smooth(hz + th * .45, zt, z) + .03 * smooth(hz + .06, zl, z); d = torso(p) - so
                if s.son or hood:
                    x, y = p[..., 0], p[..., 1]; pk = np.maximum(np.maximum(np.abs(x) - (.135 - .05 * smooth(zl + .10, zl + .24, z)), np.abs(z - zl - .15) - .085), y + .05); d = d - .024 * smooth(.010, -.004, pk)
                    d = np.maximum(d, np.maximum(zl - z, z - zt)); u = np.stack([x / 1.12, y - .01, z], -1); rr = np.hypot(u[..., 0], u[..., 1]); hz_ = nz - .045 + .05 * smooth(-.15, .12, y); return smin(d, np.hypot(rr - (.168 if hood else .150), (z - hz_ + (.022 if hood else 0)) * .8) - (.054 if hood else .043) - .022 * smooth(0, .14, y), .02)
                d = np.maximum(d, np.maximum(zl - z, z - zt))
                if cas: return d
                return np.maximum(d, -np.maximum(np.abs(p[..., 0]) - w, p[..., 1] + .04))
            gap = lambda z: .030 + .030 * smooth(zl + .10, zt - .10, z) + .055 * smooth(zt - .22, zt, z)
            def teef(p): z = p[..., 2]; return np.maximum(torso(p) - .024, np.maximum(zl + .02 - z, z - zt + .012))
            def jacket(p):
                x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = np.maximum(torso(p) - so + (0 if cas else .010) * smooth(zl + .065, zl + .045, z), np.maximum(zl - z, z - zt)); rr = np.hypot(x / 1.10, y - .01); d = smin(d, np.hypot(rr - .150, (z - nz + .030 - .03 * smooth(-.15, .12, y)) * .62) - .026, .015); return np.maximum(d, -np.maximum(np.abs(x) - gap(z), y + .04))
            def leafy(u, v):
                """花衬衫: 错落的棕榈叶和小鱼"""
                o = np.zeros((len(u), 3)) + A(*JK['body']); g = .115; best = np.zeros(len(u))
                for row in (0, 1):
                    a, b = u / g + row * .5, v / g + row * .5; i, j = np.round(a), np.round(b); x, y = (a - i), (b - j); h = np.sin(i * 12.9 + j * 78.2 + row * 37.) * 43758.5; h = h - np.floor(h); th = h * 6.283; X, Y = x * np.cos(th) + y * np.sin(th), -x * np.sin(th) + y * np.cos(th)
                    lf = (np.abs(X) < .44) & (np.abs(Y) < .20 * np.sqrt(np.clip(1 - (X / .44) ** 2, 0, 1))) & (np.abs(Y) > .018) & (np.sin((np.abs(Y) * 1.2 - X) * 48) > -.55); fs = ((X / .24) ** 2 + (Y / .12) ** 2 < 1) | ((X > .20) & (X < .38) & (np.abs(Y) < (X - .16) * .75)); c1, c2 = A(*JK['rib']), A(*JK['line'])
                    m1 = lf & (h < .72); m2 = fs & (h >= .72); o[m1] = c1 * (.8 + .9 * (h[m1, None] % .3)); o[m2] = c2
                return o
            def jcol(p, arm_=False):
                if cas: a = np.arctan2(p[:, 0], -p[:, 1]); return leafy(a * (.075 if arm_ else .22), p[:, 2]) * (.97 + .03 * wob(p, 30, 4))[:, None]
                z = p[:, 2]; blue, cream = A(*JK['rib']), A(*JK['line']); a = np.arctan2(p[:, 0], -p[:, 1])
                if arm_: lo = -al * sl; rib = z < lo + .062; u = (z - lo) / .062; base = A(*JK['arm'])
                else: hem = z < zl + .058; col_ = z > nz - .068 + .03 * smooth(-.15, .12, p[:, 1]); rib = hem | (col_ & (np.hypot(p[:, 0] / 1.10, p[:, 1] - .01) < .195)); u = np.where(hem, (z - zl) / .058, (z - nz + .068) / .075); base = A(*JK['body'])
                st = ((u > .24) & (u < .42)) | ((u > .60) & (u < .78)); q = np.where(st[:, None], cream, blue) * (.90 + .10 * np.sin(a * (16 if arm_ else 60)))[:, None]; return np.where(rib[:, None], q, base * (.97 + .03 * wob(p, 30, 4))[:, None])
            def sf(p): return np.maximum(cap(p, (0, 0, .015), (0, 0, -al * sl), ar * 1.12 + (.030 if s.son or hood else .020), ar + (.026 if s.son or hood else .017)), -al * sl - p[..., 2])
            kc = A(*(PINK if dress == 'new' and not s.son else KNIT[kind])); tone = lambda a, z, lo, n: kc * (.78 + .22 * np.sin(a * n) * np.where(z < lo, 1, .55) + .12 * np.sin(z * 170) * (z > lo))[:, None] * np.where(z < lo, .82, 1)[:, None]
            if cas and not s.son: tone = lambda a, z, lo, n: np.where((np.sin(z * 2 * np.pi / .072) > .15)[:, None], A(*STRIPE[1]), A(*STRIPE[0])) * (.95 + .05 * np.sin(z * 900))[:, None]
            if hood: hc_ = A(*HOOD[kind]); tone = lambda a, z, lo, n: hc_ * np.where(z < lo, .80 + .14 * np.sin(a * n * 1.6), 1.)[:, None]   # 光面卫衣布, 只有下摆和袖口是罗纹
            cv, ct = grid(cf, (-.36, -.36, zl - .04), (.36, .36, nz + .10), .0075 if jk else .009 if hood else .011); sv, stt = grid(sf, (-.12, -.12, -al), (.12, .12, .12), .0095); knm = mat('knit', rough=.95, attr=True, spec=.08, sheen=.4)
            def cc_(p):
                if jk: return jcol(p)
                q = tone(np.arctan2(p[:, 0], -p[:, 1]), p[:, 2], zl + .05, 44)
                if s.son or hood: x, z = np.abs(p[:, 0]), p[:, 2]; e = np.maximum(x - (.135 - .05 * smooth(zl + .10, zl + .24, z)), np.abs(z - zl - .15) - .085); q = q * (1 - .55 * (np.abs(e) < .007) * (p[:, 1] < -.05))[:, None]
                return q
            sc_ = lambda p: jcol(p, True) if jk else tone(np.arctan2(p[:, 0], -p[:, 1]), p[:, 2], -al * sl + .045, 14); s.clv, s.slv = cv, sv; s.cl = Mesh('cardi', cv, ct, knm, cc_(cv)); s.sl = [Mesh('sleeve', sv, stt, knm, sc_(sv)) for _ in (0, 1)]
            p = scatter(cv, ct, int(26000 * n)); q = scatter(sv, stt, int(8000 * n)); s.Cs = strands(p, grad(cf, p), np.tile(A(0, 0, -1.), (len(p), 1)), np.full(len(p), .006 if jk or cas or hood else .012), mess=.35, clump=40); s.Ss = strands(q, grad(sf, q, .002), np.tile(A(0, 0, -1.), (len(q), 1)), np.full(len(q), .006 if jk or cas or hood else .011), mess=.35, clump=40); kn = np.r_[cc_(p), sc_(q), sc_(q)] * (1.05 if jk or cas or hood else 1.25)
            hide = (np.minimum(cf(s.Bs[:, 0]), teef(s.Bs[:, 0])) if jk else cf(s.Bs[:, 0])) < .004; s.Bs = s.Bs[~hide]; s.Bc = s.Bc[~hide]; ks = [a[:, 0, 2] < -al * sl + .004 for a in s.As]; s.As = [a[k_] for a, k_ in zip(s.As, ks)]; s.Ac = s.Ac[ks[0]]
            def surf(x, z, f):
                p = np.array([x, -.5, z], 'f8')
                for _ in range(60): p[1] += .8 * f(p[None])[0]
                return p
            bs_, bf_ = sph(14, 10)
            if jk:
                tv_, tt_ = grid(teef, (-.36, -.36, zl - .02), (.36, .36, nz + .06), .012); s.teev = tv_; s.tee = Mesh('tee', tv_, tt_, mat('tee', (.80, .80, .79), rough=.9, spec=.08, sheen=.1))
                bz_ = np.linspace(zl + .09, zt - .20, 4); s.btv = np.concatenate([surf(-gap(z) - .020, z, cf) + bs_ * A(.0125, .006, .0125) for z in bz_]); s.bt = Mesh('btn', s.btv, np.concatenate([bf_ + i * len(bs_) for i in range(4)]), mat('snap', (.95, .93, .88), rough=.2, coat=.8))
                # 胸口的圆徽章: 奶白底, 红色字母 M
                from sets import tmat; from PIL import Image, ImageDraw, ImageFont; import os; im = Image.new('RGB', (400, 400), (250, 242, 220)); d_ = ImageDraw.Draw(im); d_.ellipse([22, 22, 378, 378], outline=(214, 52, 52), width=20); d_.text((200, 196), 'M', font=ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'Heavy.otf'), 260), fill=(214, 52, 52), anchor='mm')
                th_, rr_ = np.meshgrid(np.arange(32) / 32 * 2 * np.pi, np.linspace(0, 1, 7)); ux, uz = (rr_ * np.cos(th_)).ravel(), (rr_ * np.sin(th_)).ravel(); s.prv = np.array([surf(.152 + .048 * a_, zt - .185 + .048 * b_, cf) + A(0, -.0085, 0) for a_, b_ in zip(ux, uz)]); i_ = np.arange(32 * 6).reshape(6, 32); j_ = np.roll(i_, -1, 1); F_ = np.stack([i_, j_, j_ + 32, i_ + 32], -1).reshape(-1, 4); s.pr = Mesh('patch', s.prv, F_, tmat(im, rough=.8, spec=.1)); uv_ = s.pr.d.uv_layers.new(); ix_ = np.zeros(len(s.pr.d.loops), 'i'); s.pr.d.loops.foreach_get('vertex_index', ix_); uv_.data.foreach_set('uv', np.c_[(ux + 1) / 2, (uz + 1) / 2][ix_].ravel())
            elif hood:
                s.btv = np.concatenate([tube(np.array([surf(q * (.050 + .010 * np.sin(u * 3)), nz - .10 - (.12 if s.son else .085) * u, cf) + A(0, -.006, 0) for u in np.linspace(0, 1, 12)]), .0068, 6, (1, 0, 0)) for q in (-1, 1)]); tf_ = tubef(12, 6); s.bt = Mesh('cord', s.btv, np.r_[tf_, tf_ + 72], mat('cord', (.97, .95, .90), rough=.7))
                # 胸口印花: 直接印在布上的奶白小鱼 (透明底)
                from sets import tmat; from PIL import Image, ImageDraw; im = Image.new('RGBA', (600, 600), (255, 250, 238, 0)); d_ = ImageDraw.Draw(im); c_ = (255, 250, 238, 255); no_ = (255, 250, 238, 0); d_.ellipse([60, 170, 440, 430], fill=c_); d_.polygon([(400, 300), (560, 180), (525, 300), (560, 420)], fill=c_); d_.polygon([(210, 190), (330, 90), (340, 200)], fill=c_); d_.ellipse([128, 255, 168, 295], fill=no_); d_.arc([110, 180, 260, 420], -65, 65, fill=no_, width=13); [d_.arc([250 + 62 * k, 250, 310 + 62 * k, 350], -80, 80, fill=no_, width=11) for k in range(2)]
                R_ = .105 if s.son else .092; zc_ = zl + (.375 if s.son else .315); th_, rr_ = np.meshgrid(np.arange(32) / 32 * 2 * np.pi, np.linspace(0, 1, 9)); ux, uz = (rr_ * np.cos(th_)).ravel(), (rr_ * np.sin(th_)).ravel(); s.prv = np.array([surf(R_ * a_, zc_ + R_ * b_, cf) + A(0, -.0085, 0) for a_, b_ in zip(ux, uz)]); i_ = np.arange(32 * 8).reshape(8, 32); j_ = np.roll(i_, -1, 1); F_ = np.stack([i_, j_, j_ + 32, i_ + 32], -1).reshape(-1, 4); s.pr = Mesh('patch', s.prv, F_, tmat(im, rough=.85, spec=.1)); nt_ = s.pr.d.materials[0].node_tree; nt_.links.new(next(n for n in nt_.nodes if n.type == 'TEX_IMAGE').outputs['Alpha'], next(n for n in nt_.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Alpha']); uv_ = s.pr.d.uv_layers.new(); ix_ = np.zeros(len(s.pr.d.loops), 'i'); s.pr.d.loops.foreach_get('vertex_index', ix_); uv_.data.foreach_set('uv', np.c_[(ux + 1) / 2, (uz + 1) / 2][ix_].ravel())
            elif s.son:
                s.btv = np.concatenate([tube(np.array([surf(q * (.045 + .012 * np.sin(u * 3)), nz - .06 - .17 * u, cf) + A(0, -.006, 0) for u in np.linspace(0, 1, 12)]), .0062, 6, (1, 0, 0)) for q in (-1, 1)]); tf_ = tubef(12, 6); s.bt = Mesh('cord', s.btv, np.r_[tf_, tf_ + 72], mat('cord', (.86, .87, .88), rough=.7)); s.prv = bs_ * 0 + A(0, 0, hz); s.pr = Mesh('pearl', s.prv, bf_, knm)
            else: bt_ = []; [bt_.append(surf(.034, z, lambda p: torso(p) - so) + bs_ * A(.013, .007, .013)) for z in np.linspace(zl + .05, hz + th * .52, 4)]; s.btv = np.concatenate(bt_); s.bt = Mesh('btn', s.btv, np.concatenate([bf_ + i * len(bs_) for i in range(4)]), mat('btn', (.93, .86, .70), rough=.25, coat=.6))
            pv = []
            for a_ in () if s.son or hood else np.linspace(-1.35, 1.35, 19): pv.append(surf(.118 * np.sin(a_), nz - .035 - .072 * np.cos(a_), lambda p: torso(p) - .020) + A(0, -.006, 0) + bs_ * .0122)
            if not s.son and not hood: s.prv = np.concatenate(pv); s.pr = Mesh('pearl', s.prv, np.concatenate([bf_ + i * len(bs_) for i in range(19)]), mat('pearl', (.96, .92, .86), rough=.18, coat=.8, spec=.7))
            if cas:   # 徽章 / 扣子 / 项链藏进身体里
                s.prv = s.prv * 0 + A(0, 0, hz + th * .4)
                if not s.son: s.btv = s.btv * 0 + A(0, 0, hz + th * .4)
        # ---- 眼皮上的短毛
        m4 = int(3600 * n); s.lb = np.arcsin(rng.uniform(-.99, .99, (2, 2, m4))); s.ls = rng.random((2, 2, m4)); s.lj = rng.normal(size=(2, 2, m4, 3)) * .012; lc = []
        for e in (0, 1):
            for l in (0, 1): c0 = s.ec[e] + A(0, -E, E * (.6 if l == 0 else -.6)); lc.append(np.repeat(face((s.ec[e] + E * 1.35 * np.stack([np.sin(s.lb[e, l]), -.55 * np.cos(s.lb[e, l]), (1 if l == 0 else -1) * (.35 + .6 * s.ls[e, l]) * np.cos(s.lb[e, l])], -1))), 1, 0) * rng.uniform(.85, 1.1, (m4, 1)))
        s.Lc = np.concatenate(lc); s.m4 = m4
        s.nn = [len(s.Hs), len(s.Es), len(s.Es), len(s.Bs), len(s.As[0]), len(s.As[1]), len(s.Ts), 4 * m4]; cols = np.concatenate([s.Hc, s.Ec, s.Ec, s.Bc, s.Ac, s.Ac if s.son else s.Ac, s.Tc, s.Lc, kn]); N = len(cols); rad = np.tile(.00105 * (1 - .75 * ST ** 1.5), (N, 1)) * rng.uniform(.8, 1.2, (N, 1)); s.hair = Hair('hair_' + kind, N, K, rad, cols, furm); s.N = N
        # ---- 五官
        sp, sf = sph(64, 48); a = np.arccos(np.clip(-sp[:, 1], -1, 1)); i1, i2 = [A(*c) for c in k['iris']]; pr, ir = (.34, .80) if s.son else (.50, .92); g = smooth(pr, ir, a)[:, None]; ic = i2 + (i1 - i2) * g; ic = ic * (.8 + .3 * np.sin(np.arctan2(sp[:, 2], sp[:, 0]) * 23)[:, None] ** 2); ic = ic * (1 - .85 * smooth(ir - .12, ir, a)[:, None]); col = np.where(a[:, None] < pr, A(.004, .003, .003), np.where(a[:, None] < ir, ic, A(.90, .87, .83))); s.eyem = mat('eye_' + kind, rough=.12, attr=True, spec=.25, coat=.25); s.sp = sp; s.eyeb = [Mesh('eye', sp, sf, s.eyem, col) for _ in (0, 1)]
        glint = mat('glint', (1, 1, 1), emit=2.2); g2, gf = sph(12, 8); s.g2 = g2; s.gl = [Mesh('gl', g2, gf, glint) for _ in range(4)]
        nl, na = 25, 10; s.nl, s.na = nl, na; i = np.arange((na - 1) * (nl - 1)); q = (i // (nl - 1)) * nl + i % (nl - 1); lf = np.stack([q, q + 1, q + nl + 1, q + nl], -1); B0 = np.linspace(-1, 1, nl) * np.pi / 2; s.lids = []; s.liner = []; dkm = mat('liner', (.012, .007, .006), rough=.4)
        for e in (0, 1):
            for l in (0, 1):
                g = np.stack([np.tile(np.sin(B0), na), -.5 * np.tile(np.cos(B0), na), (1 if l == 0 else -1) * np.repeat(np.linspace(.35, .9, na), nl) * np.tile(np.cos(B0), na)], -1); s.lids.append(Mesh('lid', np.zeros((na * nl, 3)), lf, skin, face(s.ec[e] + E * 1.35 * g) * .8)); s.liner.append(Mesh('liner', np.zeros((nl * 6, 3)), tubef(nl, 6), dkm))
        s.B0 = B0; pinkn = mat('nose', (.85, .30, .28) if s.son else (.93, .38, .36), rough=.35, sss=.3); q = sp * A(.105, .075, .062); q[:, 0] *= 1 + 5.5 * q[:, 2]; s.nosev = q + A(0, -1.09, -.165); s.nose = Mesh('nose', s.nosev, sf, pinkn)
        s.mline = Mesh('mouth', np.zeros((31 * 6, 3)), tubef(31, 6), dkm); s.mstem = Mesh('stem', np.zeros((5 * 6, 3)), tubef(5, 6), dkm); s.mo = Mesh('mo', sp, sf, mat('mo', (.16, .012, .015), rough=.35)); s.tg = Mesh('tg', sp, sf, mat('tongue', (.92, .27, .28), rough=.35, sss=.2))
        ws = []; 
        for q in (-1, 1):
            for i in range(5): a0 = A(q * (.21 + .03 * (i % 2)), -1.02, -.26 - .045 * i); d = norm(A(q * 1., -.10 + .12 * rng.random(), .28 - .15 * i)); ln = rng.uniform(.75, 1.05); u = np.linspace(0, 1, 8)[:, None]; ws.append(a0 + d * ln * u + A(0, .22, -.16) * u ** 2)
            for i in range(2): a0 = s.ec[(q + 1) // 2] + A(q * .02 * i, -E * .55, E * 1.35); u = np.linspace(0, 1, 8)[:, None]; ws.append(a0 + norm(A(q * (.25 + .3 * i), -.45, 1.)) * .33 * u + A(q * .06, .10, -.02) * u ** 2)
        s.W = np.array(ws); s.wh = Hair('whisk_' + kind, len(ws), 8, np.tile(.0016 * (1 - .8 * np.linspace(0, 1, 8)), (len(ws), 1)), np.full((len(ws), 3), .95), mat('wh', (.95, .93, .9), rough=.3))
        xs, zs = np.meshgrid(np.linspace(-.3, .3, 31), np.linspace(-.62, -.15, 25)); s.fx, s.fz = xs[0], zs[:, 0]; y = np.full(xs.shape, -1.4)
        for _ in range(40): y = y + .8 * hf(np.stack([xs, y, zs], -1))
        s.fy = y
    def front(s, x, z):
        i = np.clip((x + .3) / .6 * 30, 0, 29.999); j = np.clip((z + .62) / .47 * 24, 0, 23.999); a, b = i.astype(int), j.astype(int); u, v = i - a, j - b; f = s.fy; return (f[b, a] * (1 - u) + f[b, a + 1] * u) * (1 - v) + (f[b + 1, a] * (1 - u) + f[b + 1, a + 1] * u) * v
    # ------------------------------------------------------------ 摆姿势
    def pose(s, t=0, pos=(0, 0, 0), yaw=0, lean=0, squash=0, hy=0, hp=0, ht=0, hoff=(0, 0, 0), hands=(None, None), feet=((0, 0), (0, 0)), lid=None, eyes=None, look=(0, 0), mouth=0, smile=0, ears=0, tail=0, noblink=False, twist=(0, 0), tip=0, suck=False, knee=(0, 0), elb=None):
        """hands: 每只手的目标点 (身体坐标系, x 右 y 前(-) z 上) 或 None=自然下垂; lid=(上眼皮角, 下眼皮角); eyes: 'happy'|'shut'; look: 眼珠 (右, 上)"""
        k = s.k; rz = .115 * tip; pos = A(*pos) + A(0, 0, rz); s.P = dict(pos=pos, yaw=yaw, lean=lean, squash=squash); hz, nz = k['hip'], k['neck']; br = .006 * np.sin(t * 2.4 + (0 if s.son else 1.3)); ph = 0 if s.son else 1.7
        Rb = rot(yaw, 0, 0); Rl = rot(0, 0, lean); sq = squash
        def body(p):
            q = p.copy(); z = p[..., 2]; w = smooth(hz + .04, max(hz * .25, .02), z); r = p[..., 0] > 0
            if len(feet[0]) > 2 and hz: x0 = p[:, :1, 0] if p.ndim == 3 else p[..., 0]; r = .5 + .5 * np.tanh(x0 / .03)   # 两脚分开时按毛根算左右, 免得跨过中线的毛被拉成长丝
            for i, m in ((0, 1. - r), (1, 1. * r)): q[..., 1] += w * m * feet[i][0]; q[..., 2] += w * m * feet[i][1]; q[..., 0] += w * m * (feet[i][2] if len(feet[i]) > 2 else 0)
            if knee[0] or knee[1]: kb = np.sin(np.pi * np.clip(z / (hz * .88), 0, 1)) ** 1.6; q[..., 0] += kb * knee[0] * np.tanh((p[:, :1, 0] if p.ndim == 3 else p[..., 0]) / .06); q[..., 1] -= kb * knee[1]   # 弯膝盖
            if rz: q[..., 2] -= rz * smooth(hz * .55, .05, z) * smooth(.045, -.10, p[..., 1])
            up = smooth(hz, nz, z); q[..., 0] = q[..., 0] * (1 + br * up + sq * .5) + twist[0] * up ** 2; q[..., 1] = q[..., 1] * (1 + br * 2 * up + sq * .5) + twist[1] * up ** 2; q[..., 2] = q[..., 2] * (1 - sq); return q
        def world(p): return (p @ Rl.T) @ Rb.T + A(*pos)
        s.world, s.body = world, body; Rh = rot(hy, hp, ht); hc = A(twist[0], twist[1] - .02, k['head'] * (1 - sq) + br) + A(*hoff); hs = k['hs']
        head = lambda p: (((p * A(k.get('hx', 1), 1, 1)) @ Rh.T) * hs * A(1 + sq * .3, 1, 1 - sq * .3) + hc); s.head = lambda p: world(head(np.asarray(p, 'f8')))
        P = [head(s.Hs)]; s.V = {}; op = np.clip(mouth, 0, 1.3)
        if suck: bad = (s.mreg[:, 0] / .075) ** 2 + ((s.mreg[:, 2] + .385) / .075) ** 2 < 1; bad &= s.mreg[:, 1] < -.6; h = s.Hs.copy(); h[bad] = h[bad][:, :1]; P[0] = head(h)
        if op > .03: bad = (s.mreg[:, 0] / (.145)) ** 2 + ((s.mreg[:, 2] + .37 + .09 * op) / (.03 + .115 * op)) ** 2 < 1; bad &= s.mreg[:, 1] < -.6; h = s.Hs.copy(); h[bad] = h[bad][:, :1]; P[0] = head(h)
        for e in (0, 1):
            q = -1 if e == 0 else 1; tw = .10 * max(0, np.sin(t * 1.3 + e * 2 + ph)) ** 12 * np.sin(t * 40); R = rot(q * (.28 + .5 * ears), .04 - .45 * ears * .4, q * (.34 + .035 * np.sin(t * 2.1 + e + ph) + .55 * ears + tw)); f = lambda p: p @ R.T * 1.02 + A(q * .55, .02, .62 - .06 * ears); P.append(head(f(s.Es))); s.V['ear%d' % e] = head(f(s.earv))
        P.append(body(s.Bs)); s.hand = []
        for i in (0, 1):
            q = -1 if i == 0 else 1; S = body(A([q * k['sh'], -.01, nz - (.075 if s.son else .06)]))[0]; H = hands[i]; L = k['arm']
            H = S + A(q * .055, -.03, -L * .96) if H is None else A(*H); D = H - S; dl = np.linalg.norm(D); bend = np.sqrt(max(L * L - dl * dl, 0)) * .55; hint = A(q * .75, .25, -.75); hint = norm(hint - (hint @ D) / max(dl * dl, 1e-6) * D); C = (S + H) / 2 + (hint * bend * 1.25 if elb is None else A(q * elb[0], elb[1], elb[2]))
            def arm(p):
                u = np.clip(-p[..., 2] / L, -.12, 1.0); c, d = bez(S, C, H, u); T = norm(d); a = norm(np.cross(T, A(0, 1., .15))); b = np.cross(T, a); ex = (-p[..., 2] - u * L); return c - a * p[..., 0:1] * 1 + b * -p[..., 1:2] + T * ex[..., None]
            P.append(arm(s.As[i])); s.V['arm%d' % i] = arm(s.av)
            if s.Cs is not None: s.V['sl%d' % i] = arm(s.slv); s.V['_s%d' % i] = arm(s.Ss)
            s.hand.append(world(H))
        tb = A(.02, k['belly'] * .72, hz + .07); sw = .16 * np.sin(t * 1.9 + ph) + tail; side = 1 if s.son else -1; tl = s.tl; C = tb + A(side * .30 * tl / .5, .22, -.05); H = tb + A(side * (.36 + sw) * tl / .5 * .95, .16, tl * .62 + .08 * np.sin(t * 2.6 + ph))
        def tailf(p): u = np.clip(-p[..., 2] / tl, 0, 1); c, d = bez(tb, C, H, u); T = norm(d); a = norm(np.cross(T, A(0, 1., 0))); b = np.cross(T, a); return c + a * p[..., 0:1] + b * p[..., 1:2] + T * (-p[..., 2] - u * tl)[..., None]
        P.append(tailf(s.Ts)); s.V['tail'] = tailf(s.tv); s.V['head'] = head(s.hv); s.V['body'] = body(s.bv)
        # ---- 眼睛
        up, lo = lid or ((.40, -.5) if s.son else (.74, -.62) if s.kind == 'mama' else (1.0, -.72)); per = 3.1 if s.son else 2.6; tt = (t + ph) % per; bk = 0 if (noblink or eyes) else max(0, 1 - abs(tt - .09) / .09)
        if eyes == 'happy': up = lo = .62; 
        if eyes == 'shut': up = lo = -.42
        up = up + (-.40 - up) * bk; lo = lo + (-.40 - lo) * bk; E = k['eye']; LS = []; s.eyeV = []
        for e in (0, 1):
            q = -1 if e == 0 else 1; Q = rot(0, 0, 0) @ rot(0, 0, -q * k['slant']) @ rot(q * .30, 0, 0); c = s.ec[e]; pt = lambda b, a, r: (np.stack([np.sin(b), -np.cos(b) * np.cos(a), np.cos(b) * np.sin(a)], -1) * r) @ Q.T + c
            Rk = rot(look[0] * .55, -look[1] * .55, 0) ; s.eyeV.append(head((s.sp * E) @ Rk.T + c)); s.V['eye%d' % e] = s.eyeV[-1]
            for g, (gx, gz, gr) in enumerate(((-.34, .36, .115), (.26, -.22, .05))): hid = 0 if (up - lo) > .35 else 1; s.V['gl%d' % (e * 2 + g)] = head(s.g2 * E * gr * (1 - hid) + c + norm(A(gx + look[0] * .25, -1, gz + look[1] * .2)) * E * (1.0 - .25 * hid))
            for l in (0, 1):
                ed = up if l == 0 else lo; far = 1.75 if l == 0 else -1.75; aa = ed + (far - ed) * np.linspace(0, 1, s.na); s.V['lid%d' % (e * 2 + l)] = head(pt(np.tile(s.B0, s.na), np.repeat(aa, s.nl), E * 1.055)); s.V['lin%d' % (e * 2 + l)] = head(tube(pt(s.B0 * .97, np.full(s.nl, ed), E * 1.075), E * ((.085 if eyes else .055) if l == 0 else .03) * (np.cos(s.B0) ** .5 * .8 + .2), 6))
                b = s.lb[e, l]; a = ed + (far - ed) * (.045 + .955 * s.ls[e, l]); r0 = pt(b, a, E * 1.05); r1 = pt(b * 1.04, a + (.42 if l == 0 else -.42), E * 1.05 + .062); d = ST[None, :, None]; LS.append(r0[:, None] + (r1 - r0 + s.lj[e, l])[:, None] * d * np.minimum(1, .35 + 3 * s.ls[e, l])[:, None, None])
        P.append(head(np.concatenate(LS)))
        if s.Cs is not None: P += [body(s.Cs), s.V.pop('_s0'), s.V.pop('_s1')]; s.V['cl'] = body(s.clv); s.V['btn'] = body(s.btv); s.V['prl'] = body(s.prv)
        if s.tee is not None: s.V['tee'] = body(s.teev)
        # ---- 鼻子嘴巴
        x = np.linspace(-1, 1, 31); ax = np.abs(x); m0 = -.345
        if smile >= 0: X = x * (.15 + .07 * smile); Z = m0 - .035 * np.sin(np.pi * np.minimum(ax * 1.35, 1)) + smile * .06 * smooth(.45, 1, ax)
        else: X = x * .135; Z = m0 - .015 + smile * .075 * ax ** 1.8
        s.V['mline'] = head(tube(np.stack([X, s.front(X, Z) - .030, Z], -1), .0125, 6)); z = np.linspace(-.215, m0, 5); s.V['mstem'] = head(tube(np.stack([z * 0, s.front(z * 0, z) - .028, z], -1), .010, 6, (1, 0, 0)))
        zc = -.36 - .085 * op; yc = s.front(np.zeros(1), np.array([zc]))[0]; s.V['mo'] = head(s.sp * A(.125, .05, .012 + .10 * op) * (1 if op > .03 else 0) + A(0, yc + (.0 if op > .03 else .15), zc)); s.V['tg'] = head(s.sp * A(.082, .04, .05 * op) * (1 if op > .03 else 0) + A(0, yc - (.028 if op > .03 else -.15), zc - .055 * op)); s.V['nose'] = head(s.nosev)
        yk = s.front(np.zeros(1), np.array([-.385]))[0]; s.suckp = world(head(A([0, yk, -.385])))[0]   # 含吸管的小圆嘴: 一圈嘴唇 (下面留口给吸管) + 黑洞
        if suck: w_ = np.linspace(-2.72, 2.72, 31); X = .058 * np.sin(w_); Z = -.385 + .054 * np.cos(w_); s.V['mline'] = head(tube(np.stack([X, s.front(X, Z) - .030, Z], -1), .0135, 6)); s.V['mo'] = head(s.sp * A(.054, .028, .050) + A(0, yk + .008, -.385))
        s.H = np.concatenate(P); s.W2 = head(s.W); s.wP = None
        s.H = world(s.H); s.W2 = world(s.W2)
        for q in s.V: s.V[q] = world(s.V[q])
        Rw = Rb @ Rl; hc2 = world(hc[None])[0]; Rh2 = Rw @ Rh; bc = world(body(A([0, 0, hz + (nz - hz) * .3], [0, .01, hz + (nz - hz) * .74]) if False else body(np.array([[0, 0, hz + (nz - hz) * .3], [0, .01, hz + (nz - hz) * .74]]))))
        def sdf(p): return smin(ell((p - hc2) @ Rh2, (0, -.05 * hs, -.05 * hs), A(1.12, .95, .86) * hs), smin(ell((p - bc[0]) @ Rw, (0, 0, 0), A(k['belly'], k['belly'] * .92, (nz - hz) * .5) + (0 if s.Cs is None else .05 if s.son else .03)), ell((p - bc[1]) @ Rw, (0, 0, 0), A(k['chest'], k['chest'] * .88, (nz - hz) * .42)), .1), .05)
        s.sdf = sdf; s.hc2 = hc2
        if s.sc != 1:   # 整只等比缩小 (小时候的儿子)
            k_ = s.sc; o = pos.copy(); f_ = lambda p: o + (np.asarray(p) - o) * k_; s.H, s.W2 = f_(s.H), f_(s.W2); s.V = {q: f_(v) for q, v in s.V.items()}; s.hand = [f_(h) for h in s.hand]; s.suckp = f_(s.suckp); w0, h0 = s.world, s.head; s.world = lambda p: f_(w0(p)); s.head = lambda p: f_(h0(p)); s.sdf = lambda p: sdf(o + (p - o) / k_) * k_
        return s
    def push(s, f, share, soft=.05, fur=.022, keep=()):
        """被另一只猫 (距离场 f) 顶住: 陷进去的部分推出来, 边上的肉鼓起来 -> 脸挤扁, 不穿插"""
        def go(p):
            sh = p.shape; q = p.reshape(-1, 3); d = f(q); m = d < soft
            if not m.any(): return p
            z = q[m]; dd = d[m]; g = grad(f, z, .003); amt = np.where(dd < 0, -dd * share, 0) + share * .5 * np.maximum(soft - np.abs(dd), 0) ** 2 / soft; q = q.copy(); q[m] = z + g * amt[:, None]; return q.reshape(sh)
        s.H = go(s.H); s.W2 = go(s.W2)
        for q in s.V:
            if q[:3] not in keep: s.V[q] = go(s.V[q])
    def commit(s):
        s.hair.set(s.H); s.wh.set(s.W2); V = s.V; s.skinH.set(V['head']); s.skinB.set(V['body']); s.skinT.set(V['tail']); s.nose.set(V['nose']); s.mline.set(V['mline']); s.mstem.set(V['mstem']); s.mo.set(V['mo']); s.tg.set(V['tg'])
        if s.Cs is not None: s.cl.set(V['cl']); s.bt.set(V['btn']); s.pr.set(V['prl']); s.tee is not None and s.tee.set(V['tee']); [s.sl[i].set(V['sl%d' % i]) for i in (0, 1)]
        for i in (0, 1): s.ears[i].set(V['ear%d' % i]); s.skinA[i].set(V['arm%d' % i]); s.eyeb[i].set(V['eye%d' % i])
        for i in range(4): s.lids[i].set(V['lid%d' % i]); s.liner[i].set(V['lin%d' % i]); s.gl[i].set(V['gl%d' % i])
# ---------------------------------------------------------------- 舞台
def setup(w=720, h=1280, spp=16, bounces=4):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = bounces; c.diffuse_bounces = min(bounces, 3); c.glossy_bounces = 2; c.transparent_max_bounces = 8; c.sample_clamp_indirect = 4; s.cycles_curves.shape = 'RIBBONS'; s.render.resolution_x = w; s.render.resolution_y = h; s.render.use_persistent_data = False; s.view_settings.view_transform = 'Khronos PBR Neutral'; return s
def area(loc, at, size, e, col=(1, 1, 1)):
    from mathutils import Vector; d = bpy.data.lights.new('a', 'AREA'); d.energy = e; d.size = size; d.color = col; o = bpy.data.objects.new('a', d); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def world(col, e): w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = e
def camera(loc, at, fov=30, fstop=None, focus=None):
    from mathutils import Vector; s = bpy.context.scene
    if not s.camera: d = bpy.data.cameras.new('c'); s.camera = bpy.data.objects.new('c', d); s.collection.objects.link(s.camera)
    o = s.camera; o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.data.sensor_fit = 'VERTICAL'; o.data.angle = np.radians(fov)
    if fstop: o.data.dof.use_dof = True; o.data.dof.aperture_fstop = fstop; o.data.dof.focus_distance = focus
def render(path):
    s = bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True)
