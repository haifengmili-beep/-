"""写实家猫 (Blender Cycles): 真实解剖比例 + 约百万根毛。单位: 1 = 10 厘米; 猫脸朝 -y。
用法: python cat.py 输出.png [face|full] [宽] [采样] [毛量倍数]"""
import bpy, numpy as np, sys, os
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
OUT, VIEW, W, SPP, DN = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])
TEX = os.environ.get('TEX', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex'))
rng = np.random.default_rng(5); A = lambda *v: np.array(v, 'f8')
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def ell(p, c, r):
    q = p - A(*c); r = A(*r); k0 = np.linalg.norm(q / r, axis=-1); return k0 * (k0 - 1) / np.maximum(np.linalg.norm(q / r ** 2, axis=-1), 1e-9)
def cap(p, a, b, ra, rb):
    a, b = A(*a), A(*b); ab = b - a; h = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
def wob(p, f, seed):
    r = np.random.default_rng(seed); return sum(np.sin(p @ (r.normal(size=3) * f * (1 + .6 * i)) + r.uniform(0, 6.3)) for i in range(5)) / 3
def grid(f, lo, hi, h):
    ax = [np.arange(l, u + h, h) for l, u in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    v, t, _, _ = marching_cubes(np.stack([f(s) for s in g]), 0, spacing=(h,) * 3); return v + A(*lo), t[:, ::-1]
def grad(f, p, e=.006): return norm(np.stack([f(p + d) - f(p - d) for d in np.eye(3) * e], -1))
def scatter(v, t, n):
    a = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1); i = rng.choice(len(t), int(n), p=a / a.sum())
    r = np.sqrt(rng.random(len(i)))[:, None]; s = rng.random(len(i))[:, None]; return v[t[i, 0]] * (1 - r) + v[t[i, 1]] * r * (1 - s) + v[t[i, 2]] * r * s
def M3(*r): return np.array(r, "f8")
def rotm(yaw, pitch, roll):
    c, s = np.cos(yaw), np.sin(yaw); Z = A([c, -s, 0], [s, c, 0], [0, 0, 1]); c, s = np.cos(pitch), np.sin(pitch); X = A([1, 0, 0], [0, c, -s], [0, s, c]); c, s = np.cos(roll), np.sin(roll); return Z @ X @ A([c, 0, s], [0, 1, 0], [-s, 0, c])
# ---------- 毛
K = 6; ST = np.linspace(0, 1, K)
def strands(p, n, flow, L, lift=.5, mess=.16, cl=.45, per=28):
    flow = norm(flow - (flow * n).sum(-1, keepdims=True) * n + 1e-6); L = L * np.clip(rng.normal(1, .17, len(p)), .45, 1.5)
    flow = flow + mess * (rng.normal(size=p.shape) * .8 + np.stack([wob(p, 7, i) for i in (1, 2, 3)], -1)); lift = (np.broadcast_to(lift, len(p)) * rng.uniform(.6, 1.4, len(p)))[:, None]
    q = [p]
    for i in range(1, K): s = (i - .5) / (K - 1); q.append(q[-1] + norm(n * (lift * (1.25 - .8 * s) + .06) + flow) * (L / (K - 1))[:, None])
    q = np.stack(q, 1); g = rng.choice(len(p), max(8, len(p) // per), replace=False); d, j = cKDTree(p[g]).query(p); j = g[j]   # 毛尖成簇
    tip = q[j] - p[j][:, None] + p[:, None] * .25 + p[j][:, None] * .75; w = cl * ST[None, :, None] ** 1.6 * np.minimum(1, L / np.maximum(L[j], 1e-3))[:, None, None]; r = L[:, None, None] / L[j][:, None, None]
    tip = (q[j] - p[j][:, None]) * np.minimum(r, 1.2) + p[j][:, None]; return q * (1 - w) + tip * w
def node(m, t, **k):
    n = m.node_tree.nodes.new(t); [setattr(n, a, b) for a, b in k.items()]; return n
def mat(name, rough=.5, spec=.5, coat=0, sss=0, col=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs
    if col is None: a = node(m, 'ShaderNodeAttribute', attribute_name='col'); m.node_tree.links.new(a.outputs['Color'], I['Base Color'])
    else: I['Base Color'].default_value = (*col, 1)
    I['Roughness'].default_value = rough; I['Specular IOR Level'].default_value = spec; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .015
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Scale'].default_value = .05; I['Subsurface Radius'].default_value = (1, .35, .2)
    return m
def hairmat():
    m = bpy.data.materials.new('fur'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a = node(m, 'ShaderNodeAttribute', attribute_name='col'); h = node(m, 'ShaderNodeBsdfHairPrincipled'); h.model = 'CHIANG'; h.parametrization = 'COLOR'
    o = node(m, 'ShaderNodeOutputMaterial'); t.links.new(a.outputs['Color'], h.inputs['Color']); t.links.new(h.outputs[0], o.inputs[0])
    for k, v in (('Roughness', .38), ('Radial Roughness', .45), ('Random Roughness', .2)): h.inputs[k].default_value = v
    return m
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mesh(name, v, f, m, col=None):
    d = bpy.data.meshes.new(name); d.from_pydata(v.tolist(), [], f.tolist()); d.shade_smooth(); d.materials.append(m); link(bpy.data.objects.new(name, d))
    if col is not None: d.attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[np.clip(col, 0, 1), np.ones(len(v))].astype('f').ravel())
def hair(name, P, C, m, r=.0026):
    n, k = P.shape[:2]; c = bpy.data.hair_curves.new(name); c.add_curves([k] * n); link(bpy.data.objects.new(name, c)); c.materials.append(m)
    c.points.foreach_set('position', P.astype('f').ravel()); c.points.foreach_set('radius', np.tile(r * (1 - np.linspace(0, 1, k) ** 2 * .88), n).astype('f'))
    c.attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([np.clip(C, .004, .96), np.ones((n, k, 1))], -1).astype('f').ravel())
bpy.ops.wm.read_factory_settings(use_empty=True); FUR = hairmat(); SKIN = mat('skin', .6, .3, sss=.3)
WHITE, BASE, DARK, WARM = A(.74, .69, .62), A(.175, .118, .072), A(.010, .007, .005), A(.25, .145, .070)
def furcol(p, dark, white, warm=0.):
    """每根毛: 根部灰, 中段浅色带, 毛尖深 (真实虎斑猫的 agouti)"""
    n = len(p); dark = np.broadcast_to(dark, n); white = np.broadcast_to(white, n); warm = np.broadcast_to(warm, n); d = np.clip(dark + rng.normal(0, .10, n), 0, 1)[:, None, None]; s = ST[None, :, None]
    b = (BASE + (WARM - BASE) * warm[:, None])[:, None] * rng.uniform(.75, 1.25, (n, 1, 1)); tick = (rng.random(n) < .30)[:, None, None]
    ag = b * (.55 + .6 * sm(.0, .45, s)); ag = ag + (DARK * 1.8 - ag) * sm(.68, .95, s) * tick; c = ag + (DARK * rng.uniform(.7, 1.6, (n, 1, 1)) - ag) * d * (.55 + .45 * sm(0, .5, s))
    w = np.clip(white + rng.normal(0, .06, n), 0, 1)[:, None, None]; return c + (WHITE * rng.uniform(.9, 1.06, (n, 1, 1)) - c) * w
# ---------- 头
ER = .118; EC = [A(-.178, -.262, .035), A(.178, -.262, .035)]; EF = []
for s, c in zip((-1, 1), EC):
    f = norm(A(s * .24, -1, .05)); u = norm(np.cross(A(0, 0, 1), f)) ; u = u * np.sign(u[0]) * s; w = norm(np.cross(f, u)); w = w * np.sign(w[2]); t = .26; EF.append((f, u * np.cos(t) + w * np.sin(t), w * np.cos(t) - u * np.sin(t)))
def eyeg(p, i, hw=.113, hu=.066, hd=.055):
    q = p - EC[i]; f, u, w = EF[i]; a, b, c = q @ f, q @ u, q @ w; k = 1 - (b / hw) ** 2; k = np.where(k > 0, np.maximum(k, 1e-6) ** .75, k); return np.maximum(np.where(c > 0, c - hu * k, -c - hd * k), -a)
def hf0(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    d = ell(q, (0, .08, .06), (.385, .43, .300)); d = smin(d, ell(q, (.19, -.06, -.11), (.215, .27, .20)), .16); d = smin(d, cap(q, (0, -.20, .15), (0, -.435, -.045), .125, .064), .13)
    d = smin(d, ell(q, (.078, -.405, -.140), (.108, .115, .080)), .06); d = smin(d, ell(q, (0, -.375, -.236), (.115, .120, .056)), .05); d = smin(d, ell(q, (.15, -.20, .15), (.13, .12, .07)), .10)
    d = smin(d, ell(q, (0, -.480, -.066), (.046, .040, .032)), .035); return d
def hf(p):
    d = hf0(p); q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    for i in (0, 1):
        r = np.linalg.norm(p - EC[i], axis=-1); d = smin(d, r - ER - .010, .07)
    for i in (0, 1): d = np.maximum(d, -np.maximum(eyeg(p, i) * .8, np.linalg.norm(p - EC[i], axis=-1) - ER - .12)); d = np.maximum(d, -(np.linalg.norm(p - EC[i], axis=-1) - ER - .002))
    d = np.maximum(d, -cap(q, (.027, -.535, -.070), (.031, -.48, -.062), .0095, .005)); d = np.maximum(d, -cap(q, (.030, -.535, -.066), (.052, -.50, -.078), .007, .003))
    return d
def nosed(p): x, z = np.abs(p[..., 0]), p[..., 2]; return np.maximum(np.maximum(x - (.056 - .95 * np.maximum(-.066 - z, 0)) , np.abs(z + .076) - .034 + .10 * x), p[..., 1] + .455)
def onface(x, z):
    p = np.stack([x, np.full(len(x), -.75), z], -1)
    for _ in range(90): p[:, 1] += .6 * hf0(p)
    return p
_u = np.linspace(0, 1, 40); _c = lambda s: onface(s * .135 * _u, -.170 - .030 * np.sin(_u * np.pi * .80) + .012 * _u ** 3)   # 嘴线: 嘴角微微上扬
MOUTH = [onface(np.zeros(20), np.linspace(-.108, -.170, 20)), _c(-1), _c(1)]; MK = cKDTree(np.concatenate(MOUTH))
hv, ht = grid(hf, (-.62, -.62, -.48), (.62, .66, .56), .0085)
def eyed(p): return np.minimum(eyeg(p, 0), eyeg(p, 1))
def skinc(p):
    c = np.tile(A(.34, .22, .17), (len(p), 1)); c = c + (A(.60, .47, .41) - c) * sm(-.28, -.38, p[:, 1])[:, None] * sm(-.07, -.12, p[:, 2])[:, None]; k = sm(.030, .012, eyed(p))[:, None]; c = c * (1 - k) + A(.018, .012, .010) * k; n = nosed(p); k = sm(.006, -.004, n)[:, None]; c = c * (1 - k) + A(.33, .115, .095) * k
    k = (sm(.010, .0, np.abs(n)) * .75)[:, None]; c = c * (1 - k) + A(.05, .025, .02) * k; x = np.abs(p[:, 0]); q = np.c_[x, p[:, 1:]]
    k = np.maximum.reduce([sm(.017, .008, cap(q, (.024, -.535, -.066), (.030, -.48, -.060), 0, 0)), sm(.016, .004, MK.query(p)[0])])[:, None]; return c * (1 - k) + A(.09, .035, .03) * k
def headpat(p):
    x, y, z = p.T; ax = np.abs(x); wv = .018 * wob(p, 9, 21); fr = sm(.1, -.1, y)
    m = np.zeros(len(p))   # 额头 M 纹
    for x0, sl, wd in ((.030, .10, .017), (.095, .18, .019), (.165, .26, .019), (.245, .36, .020)): m = np.maximum(m, sm(wd, wd * .35, np.abs(ax - x0 - sl * (z - .20) + wv)) * sm(.13, .19, z))
    m = np.maximum(m, sm(.022, .007, np.abs(z - .165 - .25 * np.abs(ax - .12) + wv)) * sm(.21, .17, ax) * sm(.03, .06, ax) * .8)
    q = np.c_[ax, p[:, 1:]]; l1 = cap(q, (.29, -.25, .05), (.42, .10, -.03), 0, 0); l2 = cap(q, (.235, -.30, -.075), (.40, -.03, -.19), 0, 0); m = np.maximum(m, sm(.040, .018, np.minimum(l1, l2) + wv)); m = np.maximum(m, .8 * sm(.2, .5, np.sin(ax * 34 + wv * 30)) * sm(.05, .2, y) * sm(.0, .2, z))
    mz = sm(.05, -.04, np.sqrt((x / .185) ** 2 + ((z + .20) / .125) ** 2) * .17 - .17 + wv * .6) * sm(-.15, -.25, y); ch = sm(-.20, -.27, z + wv); bl = sm(.03, .005, ax - .020 + .10 * (z - .02) + wv) * sm(.16, .06, z) * sm(-.25, -.34, y) * .0
    ring = sm(.050, .025, eyed(p)) * .55 * sm(.30, .2, ax); w = np.maximum.reduce([mz, ch, bl, ring]); return m * (1 - np.maximum(mz, ch)), np.clip(w, 0, 1), sm(-.25, -.42, y) * sm(-.15, 0, z)
HY = float(os.environ.get('HY', .10)); HR = rotm(HY, .06, .05); HP = A(.02, -.52, 3.24); HS = 1.28; toW = lambda p: p @ HR.T * HS + HP
def headfur():
    p = scatter(hv, ht, 520000 * DN); e = eyed(p); inner = np.minimum(*[np.linalg.norm(p - c, axis=1) for c in EC]) < ER + .008; q = np.c_[np.abs(p[:, 0]), p[:, 1:]]
    mouth = MK.query(p)[0]; k = (e > .013) & ~inner & (nosed(p) > .004) & (mouth > .003); p = p[k]; e = e[k]; mouth = mouth[k]; n = grad(hf0, p)
    x, y, z = p.T; fl = norm(p - A(0, -.56, -.05)) + A(0, .45, 0); fl[:, 2] -= .9 * sm(-.05, -.25, z) * sm(-.45, -.1, y); fl[:, 2] += .5 * sm(.02, .12, z) * sm(.2, .0, np.abs(x)) * sm(-.1, -.3, y); fl[:, 0] += np.sign(x) * .5 * sm(.1, .3, np.abs(x)) * sm(.1, -.1, z)
    i = np.argmin([eyeg(p, 0), eyeg(p, 1)], 0); out = norm(p - np.array(EC)[i]); ne = sm(.06, .0, e)[:, None]; fl = norm(fl) * (1 - .6 * ne) + out * .6 * ne
    L = .026 + .075 * sm(-.42, -.05, y) + .10 * sm(.20, .36, np.abs(x)) * sm(.12, -.1, z) + .07 * sm(-.22, -.30, z) * sm(-.35, -.2, y); L = L * (.30 + .70 * sm(.0, .07, e)) * (.30 + .70 * sm(.005, .08, mouth)); P = strands(p, n, fl, L, .32, .13, .4, 24); return toW(P), furcol(p, *headpat(p))
# ---------- 耳朵
def ears():
    S, C, M = [], [], []
    for s in (-1, 1):
        nu, nv = 41, 41; U, V = [a.ravel() for a in np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv))]
        R = rotm(s * .42, -.10, s * .34); O = A(s * .232, .035, .222)
        def ear(u, v, off=0.):
            v = np.clip(v, 0, 1); hw = .205 * (1 - v ** 1.55) ** .72 * (1 - .10 * v) + .006; y = .15 * (1 - u ** 2) * (1 - v) ** .8 - .035 * v ** 2 + off; x = u * hw + s * .03 * v; return np.stack([x, y, v * .385 - .03 * (1 - u * u) * 0 - .05 * u * u * (1 - v)], -1) @ R.T + O
        i = np.arange((nv - 1) * (nu - 1)); q = (i // (nu - 1)) * nu + i % (nu - 1); F = np.stack([q, q + 1, q + nu + 1, q + nu], -1); edge = sm(.6, 1, np.abs(U))[:, None]; pk = A(.72, .36, .29) * (1 - .25 * (1 - V[:, None])) ; pk = pk * (1 - .5 * edge)
        mesh('earin', toW(ear(U, V)), F, EARM, pk); mesh('earout', toW(ear(U, V, .012)), F[:, ::-1], EARM, pk * .6)
        def nrm(u, v): e = .01; return norm(np.cross(ear(u + e, v) - ear(u - e, v), ear(u, v + e) - ear(u, v - e)))
        up = R @ A(0, 0, 1.); m = int(60000 * DN); u, v = rng.uniform(-1, 1, m), rng.random(m) ** 1.1; n = nrm(u, v); n = n * np.sign((n @ (R @ A(0, 1., 0))))[:, None]; p = ear(u, v, .012)
        S.append(strands(p, n, np.tile(up, (m, 1)) + np.outer(u * .5, R[:, 0]), .055 * np.ones(m), .25, .1)); C.append(furcol(p, .25 + .65 * sm(.72, .98, v), 0, .5))
        m = int(15000 * DN); u = rng.choice([-1, 1], m) * rng.uniform(.90, 1, m); v = rng.random(m); p = ear(u, v, .004); S.append(strands(p, norm(np.outer(u, R[:, 0]) - .5 * R[:, 1]), np.tile(up, (m, 1)), .050 * np.ones(m), .5, .15)); C.append(furcol(p, .1 + .6 * sm(.8, 1, v), .25 * sm(.9, .3, v)))
        m = int(2600 * DN ** .5); inn = rng.random(m) < .72; u = np.where(inn, -s * rng.uniform(.62, .98, m), s * rng.uniform(.8, 1, m)); v = rng.random(m) ** 1.3 * .62; p = ear(u, v); S.append(strands(p, np.tile(-R[:, 1], (m, 1)), np.outer(-np.sign(u) * .75, R[:, 0]) + up * .85, .22 * (1 - .6 * v) * np.where(inn, 1, .55), .55, .2, .5, 12)); C.append(furcol(p, 0, .88))
        m = int(9000 * DN); u, v = rng.uniform(-1, 1, m), rng.random(m) * .9; p = ear(u, v); S.append(strands(p, np.tile(-R[:, 1], (m, 1)), np.tile(up, (m, 1)), .03 * np.ones(m), .3, .2)); C.append(furcol(p, 0, .7))
    return toW(np.concatenate(S)), np.concatenate(C)
EARM = mat('ear', .55, .3, sss=.5)
# ---------- 眼睛: 里面是虹膜, 外面一层透明角膜
def eyes():
    im = bpy.data.materials.new('iris'); im = mat('iris', .35, .2, coat=.38); nr, na = 90, 180; th = np.linspace(0, 1.62, nr); ph = np.arange(na) / na * 2 * np.pi; T, PH = [a.ravel() for a in np.meshgrid(th, ph, indexing='ij')]
    i = np.arange((nr - 1) * na).reshape(nr - 1, na); F = np.stack([i, np.roll(i, -1, 1), np.roll(i, -1, 1) + na, i + na], -1).reshape(-1, 4)
    look = HR.T @ norm(CAMP - HP)
    for k in (0, 1):
        g = norm(look * .45 + EF[k][0] * .55); u = norm(np.cross(A(0, 0, 1), g)); w = np.cross(g, u); w = w * np.sign(w[2]); a, b = np.sin(T) * np.cos(PH), np.sin(T) * np.sin(PH); v = EC[k] + ER * (np.cos(T)[:, None] * g + a[:, None] * u + b[:, None] * w)
        r = T / 1.02; fib = .5 * np.sin(PH * 47 + 3 * np.sin(PH * 5) + r * 5) + .5 * np.sin(PH * 83 + r * 9 + 2 * np.sin(PH * 7)); pu = np.sqrt((a / .46) ** 2 + (b / .60) ** 2)
        c = A(.36, .27, .045) + (A(.15, .22, .065) - A(.36, .27, .045)) * sm(.45, .85, r)[:, None]; c = c * (1 + .28 * fib * sm(.35, .6, r))[:, None]; c = c * (1 - .85 * sm(.74, .98, r))[:, None]; c = c * (1 - .35 * sm(1.25, 1.0, pu))[:, None]; c = np.where(r[:, None] > 1, A(.05, .035, .03), c); c = c * (1 - sm(1.05, .97, pu))[:, None] + .0015
        mesh('eye', toW(v), F, im, c)
# ---------- 身体 (坐姿)
def bf(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    d = ell(q, (0, .02, 2.0), (.54, .60, .78)); d = smin(d, ell(q, (0, .62, 1.30), (.72, .85, 1.08)), .5); d = smin(d, ell(q, (0, 1.0, .72), (.82, .80, .72)), .4); d = smin(d, cap(q, (0, .05, 2.45), (0, -.30, 3.15), .42, .33), .3)
    d = smin(d, ell(q, (.66, .42, .66), (.32, .72, .64)), .18); d = smin(d, cap(q, (.30, -.20, 2.0), (.255, -.44, 1.1), .25, .165), .2); d = smin(d, cap(q, (.255, -.44, 1.1), (.235, -.50, .22), .165, .135), .06)
    def paw(x, y, r):
        e = ell(q, (x, y, .10), (r, r * 1.25, .125))
        for j in (-1.5, -.5, .5, 1.5): e = smin(e, ell(q, (x + j * r * .48, y - r * (1.12 - .10 * j * j), .075), (r * .29, r * .46, .085)), .022)
        return e
    d = smin(d, paw(.235, -.58, .165), .07); d = smin(d, smin(cap(q, (.70, .35, .12), (.66, -.25, .11), .15, .13), paw(.66, -.28, .165), .06), .08); return np.maximum(d, -p[..., 2] + .004)
TC = np.array([(.55, 1.75, .28), (1.15, 1.45, .17), (1.32, .7, .15), (1.22, 0, .145), (.92, -.62, .14), (.50, -1.08, .125), (.10, -1.22, .11)]); from scipy.interpolate import CubicSpline
TS = CubicSpline(np.linspace(0, 1, 7), TC); TT = np.linspace(0, 1, 260); TP = TS(TT); TN = norm(TS(TT, 1)); TK = cKDTree(TP)
def body():
    v, t = grid(bf, (-1.15, -1.05, -.02), (1.15, 1.95, 3.7), .024); mesh('body', v, t, SKIN, np.tile(A(.16, .11, .085), (len(v), 1)))
    p = scatter(v, t, 1000000 * DN); p = p[(p[:, 2] > .015) & (bf(p) < .02)]; hl = (p - HP) @ HR / HS; p = p[hf0(hl) > -.01]; n = grad(bf, p, .012); x, y, z = p.T; ax = np.abs(x)
    fl = np.stack([x * .25, .55 * sm(-.5, .5, y), -np.ones(len(p))], -1); foot = sm(.34, .14, z); ff = (foot * sm(.0, .3, n[:, 2]))[:, None]; fl = fl * (1 - ff) + A(0, -1, -.1) * ff; leg = sm(1.5, 1.0, z) * sm(-.05, -.25, y); chest = sm(1.5, 2.2, z) * sm(.1, -.3, y)
    L = .20 + .14 * chest; L = L * (1 - .58 * leg); L = L * (1 - .55 * foot); wv = .10 * wob(p, 2.6, 31)
    st = sm(-.1, .4, np.sin((y * 1.0 + z * .25 + wv) * 13.5 + 1.5 * np.sin(z * 2.2))) * sm(-.15, .25, y + .25 * (ax - .4)); lg = sm(.1, .6, np.sin(z * 11.5 + wv * 5)) * leg * sm(.5, .7, z) * .8; ne = sm(.0, .5, np.sin(z * 11 - ax * 5 + wv * 6)) * sm(.24, .36, ax) * sm(1.9, 2.3, z) * sm(.25, .0, y) * .85
    dk = np.maximum.reduce([st * sm(.34, .6, z), lg, ne]); bib = sm(.06, -.06, ax - .25 - .05 * np.sin(z * 3) + wv * .5 + .2 * sm(2.0, 1.5, z)) * sm(-.02, -.22, y) * sm(1.35, 1.7, z); wh = np.maximum(bib, sm(.60, .50, z + wv * .5) * sm(.1, -.1, y)); inner = .5 * sm(.25, .1, ax) * sm(.1, -.1, y); wh = np.maximum(wh, inner)
    P = [strands(p, n, fl, L, .30 + .12 * chest, .16, .45, 20)]; C = [furcol(p, dk * (1 - wh), wh, .25)]
    a = np.linspace(0, 2 * np.pi, 20, endpoint=False); up = A(0, 0, 1); sd = norm(np.cross(TN, up)); ub = np.cross(sd, TN); R = .105 * (1 - .45 * TT); V = (TP[:, None] + R[:, None, None] * (sd[:, None] * np.cos(a)[:, None] + ub[:, None] * np.sin(a)[:, None])).reshape(-1, 3); i = np.arange(259 * 20).reshape(259, 20); F = np.stack([i, np.roll(i, -1, 1), np.roll(i, -1, 1) + 20, i + 20], -1).reshape(-1, 4); mesh('tail', V, F, SKIN, np.tile(A(.1, .07, .06), (len(V), 1)))
    m = int(190000 * DN); k = rng.integers(0, 260, m); b = rng.uniform(0, 6.283, m); n = sd[k] * np.cos(b)[:, None] + ub[k] * np.sin(b)[:, None]; p = TP[k] + n * R[k][:, None] + TN[k] * rng.uniform(-.015, .015, m)[:, None]; u = TT[k]
    P.append(strands(p, n, TN[k], np.full(m, .17) * (1 - .25 * u), .38, .16, .5, 30)); C.append(furcol(p, np.maximum(sm(.0, .5, np.sin(u * 62)), sm(.86, .92, u)), 0, .1))
    b2 = rng.normal(size=(int(900 * DN) + 200, 3)); n = norm(b2); n = n[(n @ TN[-1]) > 0]; p = TP[-1] + n * .055; P.append(strands(p, n, np.tile(TN[-1], (len(p), 1)), np.full(len(p), .2), .5)); C.append(furcol(p, 1., 0)); P = np.concatenate(P); C = np.concatenate(C); P[..., 2] = np.maximum(P[..., 2], .006); return P, C
def mouthline():
    for q in MOUTH:
        n = len(q); q = q + A(0, -.004, 0); hair('mouth', toW(q)[None], np.full((1, n, 3), .02), mat('lip', .45, .4, col=(.035, .014, .012)), .0055)
def whiskers():
    W_, n = [], 24; s_ = np.linspace(0, 1, n)[:, None]
    for s in (-1, 1):
        for r in range(4):
            for c in range(4):
                o = A(s * (.085 + .026 * c), -.478 + .020 * c + .008 * r, -.105 - .022 * r); d = norm(A(s * 1., -.28 + .22 * c + rng.normal(0, .07), .20 - .16 * r + rng.normal(0, .05))); L = (.42 + .11 * c) * rng.uniform(.8, 1.15); W_.append(o + d * s_ * L + A(s * .02, .12, -.26) * s_ ** 2 * L * rng.uniform(.5, 1.3))
        for c in range(3): o = A(s * (.13 + .018 * c), -.335 + .012 * c, .165 + .008 * c); W_.append(o + norm(A(s * (.25 + .16 * c), -.35, 1.)) * s_ * rng.uniform(.2, .32) + A(s * .06, .12, -.05) * s_ ** 2)
    W_ = toW(np.array(W_)); hair('whisk', W_, np.full((*W_.shape[:2], 3), .93), FUR, .0025)
# ---------- 镜头 / 光 / 场景
S = bpy.context.scene; cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); S.camera = cam; from mathutils import Vector
CAMP, AIM, LENS = (A(.95, -6.6, 3.45), A(.03, -.5, 3.02), 86) if VIEW == 'face' else (A(2.6, -9.8, 3.1), A(.06, .0, 2.05), 62)
cam.location = CAMP; cam.rotation_euler = Vector(AIM - CAMP).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = LENS; eye = toW(np.array(EC)).mean(0); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = float((eye - CAMP) @ norm(AIM - CAMP)) - .06; cam.data.dof.aperture_fstop = .42 if VIEW == 'face' else .2
def area(loc, at, size, e, col):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = e; l.color = col; o = link(bpy.data.objects.new('a', l)); o.location = loc; o.rotation_euler = Vector(A(*at) - A(*loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
area((-7, -5, 7), (0, 0, 2.6), 3.5, 1500, (1, .95, .88)); area((5, 6, 7), (0, 0, 2.6), 3, 1300, (1, .86, .68))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; N, L_ = w.node_tree.nodes, w.node_tree.links; bg = next(n for n in N if n.type == 'BACKGROUND'); e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(TEX + '/royal_esplanade_1k.hdr'); mp = N.new('ShaderNodeMapping'); tc = N.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = float(os.environ.get('ENV', 3.0)); L_.new(tc.outputs['Generated'], mp.inputs[0]); L_.new(mp.outputs[0], e.inputs[0]); L_.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(os.environ.get('EV', .9))
fm = mat('floor', .4, .4, col=(.5, .3, .2)); b = next(n for n in fm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); im = node(fm, 'ShaderNodeTexImage'); im.image = bpy.data.images.load(TEX + '/hardwood2_diffuse.jpg'); g = node(fm, 'ShaderNodeGamma'); g.inputs[1].default_value = 1.7; hs = node(fm, 'ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = .62; fm.node_tree.links.new(im.outputs[0], g.inputs[0]); fm.node_tree.links.new(g.outputs[0], hs.inputs['Color']); fm.node_tree.links.new(hs.outputs[0], b.inputs['Base Color'])
d = bpy.data.meshes.new('f'); d.from_pydata([(-30, -12, 0), (30, -12, 0), (30, 22, 0), (-30, 22, 0)], [], [(0, 1, 2, 3)]); uv = d.uv_layers.new(); [setattr(uv.data[i], 'uv', c) for i, c in enumerate([(0, 0), (0, 6), (3.4, 6), (3.4, 0)])]; d.materials.append(fm); link(bpy.data.objects.new('floor', d))
# 身后的家: 奶白墙 + 窗户 + 沙发 + 绿植 (都在景深之外)
def box(c, h, col, emit=0, rough=.8):
    m = mat('box', rough, .2, col=col)
    if emit: I = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs; I['Emission Color'].default_value = (*col, 1); I['Emission Strength'].default_value = emit
    v = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * A(*h) + A(*c); mesh('box', v, np.array([(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]), m)
box((0, 20.3, 9), (30, .2, 12), (.70, .60, .48)); box((0, 20, .5), (30, .15, .5), (.8, .76, .7))
for x in (-9.2, -5.6): box((x, 19.9, 9.6), (1.6, .1, 4.6), (.80, .92, 1.), 3.2)
for x in (-11.1, -7.4, -3.7): box((x, 19.7, 9.6), (.2, .2, 4.9), (.85, .82, .78))
box((3.5, 17, 1.6), (4.6, 2, 1.5), (.20, .30, .33)); box((3.5, 18.6, 3.2), (4.8, .7, 2.7), (.20, .30, .33)); box((1.2, 16.5, 3.9), (1.1, .5, 1.1), (.75, .38, .20))
box((-2.2, 17, 1.0), (.7, .7, 1.0), (.62, .30, .18)); r_ = np.random.default_rng(2)
for _ in range(60): q = norm(r_.normal(size=3)) * A(1.3, 1, 1.9) * r_.uniform(.4, 1); box((-2.2 + q[0], 17 + q[1], 4.1 + q[2]), (.10 + .35 * r_.random(), .05, .12 + .4 * r_.random()), (.06, .20 + .12 * r_.random(), .06))
mesh('head', toW(hv), ht, SKIN, skinc(hv)); hair('hfur', *headfur(), FUR, .0022); hair('efur', *ears(), FUR, .0020); eyes(); mouthline(); hair('bfur', *body(), FUR, .0034); whiskers()
S.render.engine = 'CYCLES'; c = S.cycles; c.samples = SPP; c.use_denoising = True; c.max_bounces = 12; c.transmission_bounces = 12; c.glossy_bounces = 6; c.diffuse_bounces = 4; c.sample_clamp_indirect = 8; S.render.resolution_x = W; S.render.resolution_y = W * 16 // 9; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = float(os.environ.get('EXP', .1)); S.render.filepath = os.path.abspath(OUT); S.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True); print('ok')
