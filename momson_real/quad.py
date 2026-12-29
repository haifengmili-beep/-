"""四脚走路的真毛发三花猫: 头沿用 furcat.Cat (眼皮/眼珠/嘴/胡须), 身体 = 自己的 SDF + 骨骼 + 约 17 万根毛。
身体在“猫坐标”里算 (x 右, y 上, z 朝镜头, 1 单位 = .5 米), 最后换到 Blender 坐标 (x, -z, y)*.5。"""
from furcat import *
SC = .5; NT = 8
def toB(p): return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) * SC
def fromB(p): p = np.asarray(p, 'f8') / SC; return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
HIPS, CHEST, NECK, TAIL = 0, 1, 2, 15; LEG = dict(FR=3, FL=6, BR=9, BL=12)
_J = dict(F=((.29, 1.30, .22), (.29, .72, .13), (.29, .20, .22)), B=((.40, 1.12, -1.2), (.40, .62, -1.42), (.40, .20, -1.28)))
def joints(k): s = 1 if k[1] == 'R' else -1; return [A(s * x, y, z) for x, y, z in _J[k[0]]]
tailp = lambda i: A(0, 1.72, -1.78 - i * .27)
def prims():
    P = [(HIPS, .28, lambda p: ell(p, (0, 1.48, -1.05), (.62, .64, .85))), (HIPS, .28, lambda p: ell(p, (0, 1.36, -.45), (.62, .62, .7))), (CHEST, .28, lambda p: ell(p, (0, 1.62, -.08), (.55, .76, .54))), (CHEST, .28, lambda p: ell(p, (0, 1.95, .02), (.44, .58, .45))), (NECK, .28, lambda p: cap(p, (0, 2.12, .02), (0, 2.62, .12), .38, .35))]
    for k, b in LEG.items():
        a, q, r = joints(k); f = k[0] == 'F'
        P += [(b, .2, lambda p, a=a, q=q, f=f: cap(p, a, q, .25 if f else .34, .185 if f else .20)), (b + 1, .12, lambda p, q=q, r=r: cap(p, q, r, .18, .14)), (b + 2, .1, lambda p, r=r: ell(p, (r[0], .13, r[2] + .12), (.18, .135, .24)))]
        P += [(b + 2, .035, lambda p, r=r, t=t: ell(p, (r[0] + t * .098, .10, r[2] + .30 - abs(t) * .035), (.064, .095, .10))) for t in (-1, 0, 1)]
    P += [(TAIL + i, .1, lambda p, i=i: cap(p, tailp(i), tailp(i + 1), .115, .112)) for i in range(NT)]; return P
_B = None
def body():
    global _B
    if _B: return _B
    P = prims()
    def f(p):
        d = np.full(p.shape[:-1], 9.)
        for _, k, q in P: d = smin(d, q(p), k)
        return d
    v, t = grid(f, (-1, -.06, -4.1), (1, 3.05, .85), .042); t = t[:, ::-1] if ((np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]) * grad(f, v[t[:, 0]])).sum(-1).mean() < 0) else t
    def weights(p):
        D = np.full((len(p), TAIL + NT), 9.)
        for b, _, q in P: D[:, b] = np.minimum(D[:, b], q(p))
        i = np.argsort(D, 1)[:, :4]; d = np.take_along_axis(D, i, 1); w = np.exp(-(d - d[:, :1]) / .055); return i, w / w.sum(1, keepdims=True)
    _B = f, v, t, weights; return _B
def coat(p, flip, seed):
    """三花身: 白底, 大块橘 / 黑斑, 胸口和爪子白"""
    x, y, z = p.T; W_, O, OD, Kb = A(.95, .92, .87), A(.84, .34, .08), A(.60, .19, .035), A(.040, .030, .027); w = .10 * wob(p, 6, 41) + .04 * wob(p, 19, 42); q = p * A(flip, 1, 1); ax = np.abs(x)
    o1 = wob(q, 1.9, seed) + .35 * smooth(0, .5, -q[:, 0]) + w; k1 = wob(q, 1.8, seed + 50) + .35 * smooth(0, .5, q[:, 0]) + w
    bib = smooth(.05, -.06, ax - .25 + .5 * w) * smooth(-.05, .2, z) * smooth(.8, 1.1, y); keep = (1 - bib) * smooth(.62, .74, y + 1.2 * w); og, kk = smooth(.02, .06, o1), smooth(.16, .20, k1); tl = z < -1.85; s = np.sin(z * 5.2 + seed + w * 4)
    og = np.where(tl, smooth(-.3, -.2, s), og); kk = np.where(tl, np.maximum(smooth(.35, .45, s), smooth(-3.4, -3.5, z)), kk); keep = np.where(tl, 1, keep); st = smooth(.2, .7, np.sin((z * .9 + y - ax) * 15 + 3 * wob(p, 3, 44)))
    c = W_ + (O + (OD - O) * .6 * st[:, None] - W_) * og[:, None]; c = c + (Kb - c) * kk[:, None]; return W_ + (c - W_) * keep[:, None]
def Rx(a): c, s = np.cos(a), np.sin(a); return A([1, 0, 0], [0, c, -s], [0, s, c])
def Ry(a): c, s = np.cos(a), np.sin(a); return A([c, 0, s], [0, 1, 0], [-s, 0, c])
def Rz(a): c, s = np.cos(a), np.sin(a); return A([c, -s, 0], [s, c, 0], [0, 0, 1])
def about(p, R, d=(0, 0, 0)): p = A(*p); return R, p + A(*d) - R @ p
def mul(a, b): return a[0] @ b[0], a[0] @ b[1] + a[1]
def ap(m, p): return np.asarray(p) @ m[0].T + m[1]
def align(a, b):
    v = np.cross(a, b); c = a @ b; X = A([0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]); return np.eye(3) + X + X @ X / max(1 + c, 1e-4)
def seg_(p0, q0, p, q): a = q0 - p0; b = q - p; L = np.linalg.norm(a); s = np.linalg.norm(b) / L; a = a / L; b = norm(b); R = align(a, b) @ (np.eye(3) + (s - 1) * np.outer(a, a)); return R, p - R @ p0
# 步态: 一圈 CYC 秒, 着地占 ST_, 着地脚相对身体匀速后退 = 真的踩在地上; V 是真实前进速度 (猫坐标)
CYC, ST_, AMP = 1.25, .64, .42; V = 2 * AMP / (ST_ * CYC); OFF = dict(FR=0, BL=.27, FL=.5, BR=.77)
class Quad:
    def __init__(s, kind, n=1., scale=1., seed=1, flip=1, ph=0.):
        s.h = Cat(kind, n); s.son = s.h.son; s.sc = scale; s.ph = ph; h = s.h
        for o in (h.skinB, h.skinT, *h.skinA): o.o.hide_render = True
        f, v, t, wf = body(); s.v = v; s.vw = wf(v); s.skin = Mesh('qbody_' + kind, v, t, mat('qskin_' + kind, rough=.9, attr=True, spec=.1), coat(v, flip, seed) * .7)
        p = scatter(v, t, int(190000 * n)); p = p[p[:, 1] > .015]; p = p[~((p[:, 1] > 2.55) & (np.abs(p[:, 0]) < .3) & (np.abs(p[:, 2] - .1) < .3))]; nn = grad(f, p, .008); x, y, z = p.T
        flow = np.stack([.35 * np.sign(x) * smooth(.05, .5, np.abs(x)), np.full(len(p), -1.), np.where(z < -.2, -1.2, 0)], -1); tl = z < -1.85; flow[tl] = A(0, 0, -1.); L = .115 + .05 * smooth(0, .35, z) * smooth(1.2, 1.9, y); L = L * (.36 + .64 * smooth(.35, 1.0, y)); L = np.where(tl, .15, L)
        s.S = strands(p, nn, flow, L, lay=.66, clump=7, seed=60 + seed); s.w = wf(p); col = coat(p, flip, seed) * rng.uniform(.82, 1.12, (len(p), 1)); rad = np.tile(.00125 * (1 - .75 * ST ** 1.5), (len(p), 1)) * rng.uniform(.8, 1.2, (len(p), 1)); s.hair = Hair('qhair_' + kind, len(p), K, rad, col, furmat('qfur_' + kind))
    def world(s, p): return toB(p) * s.sc + s.pos       # 猫坐标 -> 世界
    def local(s, w): return fromB((np.asarray(w, 'f8') - s.pos) / s.sc)
    def pose(s, t, pos=(0, 0, 0), arm=0., armT=None, pawr=0., lean=0., rise=0., neck=0., yaw=0., hoff=(0, 0, 0), tail=0., **head):
        """pos: 世界里的位置; arm/armT: 右前爪抬到世界坐标 armT; head: 传给 furcat 的 hy/hp/ht/look/lid/eyes/mouth/smile/ears"""
        s.pos = A(*pos); T = 2 * np.pi; ph = t / CYC + s.ph; br = np.sin(t * 2.4 + s.ph * 5); bob = .030 * np.cos(ph * 2 * T); sway = .045 * np.sin(ph * T); M = [None] * (TAIL + NT); I3 = np.eye(3)
        M[HIPS] = about((0, 1.4, -1), Ry(.06 * np.sin(ph * T)) @ Rz(-.05 * np.sin(ph * T)) * (1 + .006 * br), (-sway, bob * .6, 0)); M[CHEST] = about((0, 1.1, -.3), Rz(.035 * np.sin(ph * T) + lean) * (1 + .009 * br), (sway, bob + rise, 0)); M[NECK] = mul(M[CHEST], about((0, 2.1, .02), Ry(yaw * .3) @ Rz(neck - .02 * np.sin(ph * T))))
        s.paw = {}
        for k, b in LEG.items():
            a0, b0, c0 = joints(k); a = ap(M[CHEST if k[0] == 'F' else HIPS], a0); f = (ph + OFF[k]) % 1
            if f < ST_: u = f / ST_; z = AMP * (1 - 2 * u); lift = smooth(.82, 1, u); rx = .45 * lift; y = .07 * lift
            else: g = (f - ST_) / (1 - ST_); e = smooth(0, 1, g); z = AMP * (2 * e - 1) ; y = .07 * (1 - g) + .25 * np.sin(np.pi * g); rx = .45 * (1 - g) + .45 * np.sin(np.pi * g) - .10 * np.sin(np.pi * g) * g
            c = A(c0[0] * .82, c0[1] + y, c0[2] + z); pw = arm if k == 'FR' else 0.
            if pw > 0: a = a + A(.10, .36, .14) * pw; c = c + (s.local(armT) - c) * pw + A(.05, 0, .45) * np.sin(np.pi * pw); rx *= 1 - pw
            l1, l2 = np.linalg.norm(b0 - a0), np.linalg.norm(c0 - b0); D = c - a; d = np.linalg.norm(D); r = max(1, d / ((l1 + l2) * .985)); l1 *= r; l2 *= r; u = D / d; ca = np.clip((l1 ** 2 + d ** 2 - l2 ** 2) / (2 * l1 * d), -1, 1); pole = A(0, 0, -1.) * (1 - pw) + A(.3, -1, .35) * pw; pole = norm(pole - (pole @ u) * u); q = a + u * l1 * ca + pole * l1 * np.sqrt(1 - ca * ca)
            M[b] = seg_(a0, b0, a, q); M[b + 1] = seg_(b0, c0, q, c); R = Rx(rx + .9 * pw)
            if pw: dr = norm(c - q); R = Rz((np.arctan2(dr[0], -dr[1]) + pawr) * pw) @ R
            M[b + 2] = (R, c - R @ c0); s.paw[k] = s.world(c)
        P = ap(M[HIPS], tailp(0)); rx = ry = 0.
        for i in range(NT): rx += .27 if i < 5 else -.16; ry += .13 * np.sin(t * 2.6 - i * .55 + s.ph * 5) + tail; R = Ry(ry) @ Rx(rx); M[TAIL + i] = (R, P - R @ tailp(i)); P = ap(M[TAIL + i], tailp(i + 1))
        Rm = np.stack([m[0] for m in M]); tm = np.stack([m[1] for m in M])
        def skin(p, w): i, q = w; R = np.einsum('nk,nkab->nab', q, Rm[i]); o = np.einsum('nk,nka->na', q, tm[i]); return np.einsum('nab,n...b->n...a', R, p) + (o[:, None] if p.ndim == 3 else o)
        s.H = s.world(skin(s.S, s.w)); s.V = s.world(skin(s.v, s.vw)); hc = s.world(ap(M[NECK], (0, 2.86, .22))) + A(*hoff); h = s.h; k = h.k; h.k['hs'] = KIND[h.kind]['hs'] * s.sc
        h.pose(t=t, pos=tuple(hc - A(0, -.02, k['head'])), hy=yaw + .012 * np.sin(ph * T), ht=head.pop('ht', 0) + .015 * np.sin(ph * T), hp=head.pop('hp', 0) + .015 * np.cos(ph * 2 * T - 1), **head)
        n = np.cumsum([0] + h.nn); h.H[n[3]:n[7]] = hc; hs = h.k['hs']; hc2, Rh = h.hc2, rot(yaw, 0, 0); ch = s.world(ap(M[CHEST], (0, 1.62, -.1)))
        s.sdf = lambda p: np.minimum(ell((p - hc2) @ Rh, (0, -.05 * hs, -.05 * hs), A(1.10, .95, .88) * hs), ell(p - ch, (0, .1, 0), A(.29, .40, .42) * s.sc)); return s
    def push(s, f, share):
        s.h.push(f, share, keep=('eye', 'gl', 'nos', 'mo', 'tg')); q = s.H.reshape(-1, 3); d = f(q); m = d < 0
        if m.any(): q = q.copy(); q[m] -= grad(f, q[m], .003) * (d[m] * share)[:, None]; s.H = q.reshape(s.H.shape)
        d = f(s.V); m = d < .02
        if m.any(): s.V[m] -= grad(f, s.V[m], .003) * ((d[m] - .02) * share)[:, None]
    def commit(s): s.h.commit(); s.hair.set(s.H); s.skin.set(s.V)
