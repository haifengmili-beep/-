"""04 伞往你那边斜 (15 秒): 雨天儿子接妈妈, 伞悄悄往妈妈那边斜 -> 那年放学, 妈妈也是这样给小时候的他打伞 -> 回到现在, 一人一半。
妈妈在左, 儿子在右。0-5.2 现在(走路), 5.2-9.2 那年(校门口), 9.2-15 现在(近景)。雨丝在这里算好位置 (伞底下没有雨), 由 overlay.js 画。"""
from movie import *
import sets, furcat
from sets import box, lathe, quad, plant, tree, tile, signimg, R, products
from mathutils import Matrix
K1, K2, END = 5.2, 9.2, 15.
furcat.KIND['kid'] = dict(furcat.KIND['mom'], base=furcat.KIND['son']['base'], dark=furcat.KIND['son']['dark'], white=furcat.KIND['son']['white'], iris=((.70, .40, .07), (.32, .13, .01)), eye=.27, fl=1.1); furcat.KNIT['kid'] = (.98, .66, .10)
KS = .70
# ---------------------------------------------------------------- 动作
def dist(t):
    d, a = run(t, .50, 2.1, .8)
    if t > 13.3: x = min(1, (t - 13.3) / .6); d += .46 * (.6 * x * x / 2 + max(0, t - 13.9)); a = seg(t, 13.3, 13.9)
    return d, a
def rain(t): return past(t) if K1 <= t < K2 else now(t)
def now(t):
    d, am = dist(t); bs, ss = bobs(d, .29, .012 * am); bm, sm = bobs(d + .06, .20, .012 * am); c = t >= K2; q = sin(t * 5.5); tl = seg(t, .95, 1.75) * (1 - seg(t, 12.95, 13.5)); half = seg(t, 12.95, 13.5)
    sp, mp = (.34, .02, bs), (-.29 + .020 * seg(t, 10.9, 11.4), -.05, bm); off = sets_start - d
    hug = seg(t, 10.9, 11.4); sip = 1 - seg(t, 1.35, 1.75); up = seg(t, 1.8, 2.15) if not c else 1 - .75 * hug
    # 儿子: 靠妈妈那只手撑伞, 另一只垂着; 被问就看向别处
    say = win(t, 3.65, 3.75, 4.2, 4.3) + win(t, 11.75, 11.85, 12.35, 12.45); away = win(t, 3.3, 3.6, 5.3, 5.4); pk = win(t, .55, .8, 1.5, 1.75)
    sl = .010 * ss * am - .015 * hug; hd = (.080 - .035 * tl, -.18, 1.035 + bs + .012 * q * hug)
    s = dict(t=t, pos=sp, lean=sl, feet=gait(d, .29, .07, am), smile=-1, lid=(.40, -.5), hands=[locp(hd, sp, 0, sl), (.31, -.08 - .08 * ss * am, .76)], look=(-.85 * pk + .95 * away, -.40 * pk + .25 * away), hy=-.10 * pk + .26 * away, hp=-.05 * away, mouth=.55 * say, ht=-.03 * hug)
    if say > .1: s['smile'] = -.5
    if c:
        g = win(t, 9.9, 10.2, 11.0, 11.3); s['look'] = (.55 * (1 - seg(t, 9.8, 10.1)) - .8 * g, .15 - .5 * g); s['hy'] = .12 * (1 - g) - .12 * g; rollup(s, t, 11.35, 12.15, 12.75, 13.0, 1); e = seg(t, 13.5, 13.9); s['look'] = (s['look'][0] - .85 * e, s['look'][1] - .5 * e); s['hy'] -= .20 * e; s['hp'] += .04 * e; s['smile'] = lerp(-1, -.25, e); s['lid'] = mixp(s['lid'], (.36, -.5), e)
    # 妈妈: 喝一口奶茶 -> 抬头看见他湿了 -> (回忆) -> 挽住胳膊 -> 把伞推正
    ml = .012 * sm * am + .012 * hug; cup = mixp((0, -.375, .50), (0, -.335, .705), sip); m = dict(t=t, pos=mp, lean=ml, yaw=.10 * hug, feet=gait(d + .06, .20, .05, am), smile=1 - .9 * up * (not c), hy=.34 * up + .10 * hug, hp=-.22 * up + .02 * sip, ht=-.06 * up + (.10 + .018 * q) * hug, hoff=((.0 + .004 * q) * hug, 0, 0), look=(.65 * up, .55 * up), noblink=c and t < 10.9)
    if t < 1.1: m['eyes'] = 'happy' if t > .35 else None
    ask = win(t, 2.15, 2.3, 3.2, 3.35); m['mouth'] = .8 * talk(t) * ask + .10 * win(t, 3.3, 3.4, 6, 6.1); m['lid'] = mixp((.74, -.62), (1.0, -.80), max(win(t, 1.8, 2., 6, 6.1), win(t, 9.1, 9.15, 10.8, 11.)))
    P = dict(cup=1.); h0, h1 = [(cup[0] + e_ * .075, cup[1] - .005, cup[2] + .045) for e_ in (-1, 1)]
    if c:
        m['smile'] = lerp(-.35, 1, seg(t, 10.6, 11.)); cup = (-.10, -.345, .53); h0 = (-.165, -.35, .575); hw = locp((.20, -.21, .86 + .008 * q), mp, m['yaw'], ml); ph = win(t, 12.7, 12.95, 13.75, 14.1); a = -.31 * tl; sh = locp((hd[0] + .13 * sin(a), hd[1] - .05, hd[2] - .13), mp, m['yaw'], ml); h1 = mixp(mixp((.10, -.33, .57), hw, hug), sh, ph); m['mouth'] = .7 * talk(t) * win(t, 12.95, 13.05, 13.8, 13.9) + .35 * seg(t, 14.0, 14.2)
        if 11.3 < t < 12.7 or t > 13.0: m['eyes'] = 'happy'; m['ht'] += 0
        P['tear'] = float(np.clip((t - 9.75) / 1.1, 0, 1)) if 9.75 < t < 10.95 else None
    m['hands'] = [h0, h1]; P['cupat'] = cup
    P.update(umb=(hd, -.015 - .305 * tl + .02 * sin(t * 1.7) * (1 - tl * .5), -.02, 1.30), wet=.15 + .85 * seg(t, 1.6, 4.2) if not c else 1., side='son')
    z = 1.0 + .012 * t + .10 * seg(t, 1.9, 4.6) if not c else lerp(1.42 + .035 * (t - K2), 1.36, seg(t, 12.6, 15.2)); k = seg(t, 1.9, 4.6) if not c else 1
    return 'street', s, m, dict(zoom=z, cx=0. if not c else -.005, cy=.012 * k if not c else .045, pz=1., off=off), P
sets_start = 2.6; START['street'] = sets_start
def past(t):
    u = t - K1; q = sin(t * 5); tl = seg(t, 5.45, 6.2); ask = win(t, 6.0, 6.15, 7.2, 7.35); an = win(t, 7.5, 7.65, 8.6, 8.75); hop = max(0, sin(pi * np.clip((t - 5.25) / .36, 0, 1))) * .10
    mp = (-.215, 0, 0); ml = .05 * tl; hd = (.055, -.20, .80); near = seg(t, 8.55, 8.95)
    m = dict(t=t, pos=mp, lean=ml, hy=.36, hp=.14 - .04 * near, ht=.05 + .05 * near + .012 * q, look=(.55, -.65), smile=1, mouth=.75 * talk(t) * an, hands=[(-.27, -.09, .40), locp(hd, mp, 0, ml)], lid=(.70, -.62))
    if t > 8.35 or 5.2 < t < 5.6: m['eyes'] = 'happy'
    kp = (.27 - .05 * near, -.10, hop); s = dict(t=t, pos=kp, lean=-.03 * near, hy=-.30, hp=-.30 + .06 * hop, ht=.05 * sin(t * 2.2) - .06 * near, look=(-.45, .75), lid=(1.0, -.75), smile=.9 - .9 * ask, mouth=.75 * talk(t + 1) * ask + .5 * win(t, 5.1, 5.15, 5.6, 5.8), feet=((0, 0), (0, 0)), squash=.10 * win(t, 5.58, 5.63, 5.66, 5.8), noblink=ask > .1)
    pt = seg(t, 5.95, 6.2) * (1 - seg(t, 7.5, 7.8)); rest = (-.25, -.10, .42); up_ = tuple(np.array(locp((-.02, -.30, .53), kp, 0, 0)) / KS); hold = tuple(np.array(locp((.0, -.22, .47), kp, 0, 0)) / KS); s['hands'] = [mixp(mixp(rest, up_, pt), hold, seg(t, 7.7, 8.1)), (.25, -.10, .42 + .10 * hop)]
    return 'school', s, m, dict(zoom=1.0 + .022 * u, cx=.0, cy=-.030 + .5 * (1 - 1 / (1.0 + .022 * u)), pz=1.), dict(umb=(hd, .05 + .24 * tl + .015 * sin(t * 1.7), -.02, 1.02), wet=.25 + .75 * seg(t, 5.5, 8.), side='mom')
# ---------------------------------------------------------------- 伞, 奶茶, 眼泪
UR, UH = .70, .27
def dome(r): return -UH * np.clip(r / UR, 0, None) ** 1.9
def mix_translucent(name, k):
    m = mat(name, rough=.42, attr=True, spec=.4, coat=.25); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); a = next(n for n in N if n.type == 'ATTRIBUTE'); o = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); t = N.new('ShaderNodeBsdfTranslucent'); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = k
    L.new(a.outputs['Color'], t.inputs[0]); L.new(b.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); return m
def umbrella():
    n, k = 96, 22; th = np.arange(n) / n * 2 * pi; u = np.linspace(0, 1, k); U, T = np.meshgrid(u, th, indexing='ij'); s2 = sin(4 * T) ** 2; r = UR * U * (1 - .055 * U ** 2 * s2); v = np.stack([r * np.cos(T), r * sin(T), dome(r) - .016 * U * s2], -1).reshape(-1, 3); i = np.arange((k - 1) * n).reshape(k - 1, n); j = np.roll(i, -1, 1); f = np.stack([i, i + n, j + n, j], -1).reshape(-1, 4)
    red, cream = A(.80, .045, .06), A(.96, .86, .70); band = ((U > .84) & (U < .92))[..., None]; col = np.where(band, cream, red * (.93 + .07 * np.cos(8 * T))[..., None]).reshape(-1, 3); O = [Mesh('canopy', v, f, mix_translucent('umb', .42), col).o]
    me = mat('steel', (.78, .79, .82), rough=.22); me.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .9; wd = mat('uw', (.45, .24, .11), rough=.35, coat=.6)
    for a in np.arange(8) * pi / 4:
        w = np.linspace(0, 1, 14); c = np.stack([UR * w * np.cos(a), UR * w * sin(a), dome(UR * w) - .008], -1); O.append(Mesh('rib', tube(c, .0032, 6, (0, 0, 1)), tubef(14, 6), me).o); c = np.stack([np.linspace(0, UR * .52, 6) * np.cos(a), np.linspace(0, UR * .52, 6) * sin(a), np.linspace(-.34, dome(UR * .52) - .01, 6)], -1); O.append(Mesh('st', tube(c, .0026, 6, (0, 0, 1)), tubef(6, 6), me).o); O.append(obj(lathe([(0, -.022), (.007, -.018), (.007, 0), (0, .004)], me, 10), (UR * np.cos(a), UR * sin(a), dome(UR) - .004)))
    O.append(obj(lathe([(.007, 0), (.010, .02), (.004, .065), (0, .068)], me, 14))); O.append(obj(lathe([(.017, -.36), (.017, -.31)], me, 16))); top = group(O); sh = obj(lathe([(.0085, 0), (.0085, 1)], me, 14)); w = np.linspace(0, 1, 22); c = np.where(w[:, None] < .5, np.stack([w * 0, w * 0, .10 - w * .36], -1), np.stack([.038 - .038 * np.cos((w - .5) * 2 * pi), w * 0, -.08 - .045 * sin((w - .5) * 2 * pi)], -1)); hn = Mesh('handle', tube(c, .0145, 10), tubef(22, 10), wd).o; return top, sh, hn
def cup():
    te = mat('tea', (.72, .43, .22), rough=.15, coat=1, spec=.6); wl = Image.new('RGB', (900, 300), (250, 236, 214)); d = ImageDraw.Draw(wl); [d.text((x, 150), '喵喵奶茶', font=F(108), fill=(196, 60, 54), anchor='mm') for x in (0, 450, 900)]; body = lathe([(0, 0), (.040, 0), (.043, .035), (.047, .092), (.052, .150)], te, 36, label=(tmat(wl, rough=.5), .034, .093)); mk_ = mat('milk', (.95, .84, .70), rough=.2, coat=1); ld = mat('lid', (.98, .97, .95), rough=.15, coat=.6)
    o = [obj(body), obj(lathe([(.0525, .128), (.0525, .150)], mk_, 36)), obj(lathe([(.055, .147), (.057, .156), (.050, .164), (.030, .170), (0, .170)], ld, 36))]; st = Mesh('straw', tube(np.array([[0, .004 - .02 * q, .16 + .13 * q] for q in np.linspace(0, 1, 6)]), .0065, 10, (1, 0, 0)), tubef(6, 10), mat('straw', (.92, .22, .30), rough=.3)).o; pr = mat('pearl', (.05, .02, .015), rough=.2, coat=1)
    for i in range(16): a = R.random() * 6.28; o.append(obj(lathe([(0, .0075), (.0065, .004), (.0075, 0), (.0065, -.004), (0, -.0075)], pr, 10), (.0425 * np.cos(a), .0425 * sin(a), .010 + .020 * R.random())))
    return group(o + [st])
class Props:
    def __init__(s, son, mom, n=1.):
        s.top, s.sh, s.hn = umbrella(); s.cup = cup(); b0 = set(bpy.data.objects); s.kid = Cat('kid', n, dress=True); s.kid.sc = KS; s.old = Cat('mama', n, dress=True); s.past = set(bpy.data.objects) - b0; s.kid.pr.o.location.z = -50; s.son, s.mom = son, mom; s.tear = obj(lathe([(0, .013), (.0035, .009), (.0085, 0), (.0075, -.006), (0, -.0095)], mat('tear', (.75, .90, 1), rough=.03, coat=1, spec=1, emit=.25), 16))
        for c in (son, s.old): c.wetc = np.zeros((c.N, 4), 'f'); c.hair.c.attributes['col'].data.foreach_get('color', c.wetc.ravel()); c.slc = [np.zeros((len(c.slv), 4), 'f') for _ in (0, 1)]; [c.sl[i].d.attributes['col'].data.foreach_get('color', c.slc[i].ravel()) for i in (0, 1)]; c.clc = np.zeros((len(c.clv), 4), 'f'); c.cl.d.attributes['col'].data.foreach_get('color', c.clc.ravel())
        s.live = None; s.hidecats = None
    def cats(s, name, cur):
        p = name == 'school'
        if s.live != p:
            s.live = p
            for o in cur: o.hide_render = p
            for o in s.past: o.hide_render = not p
        return (s.kid, s.old) if p else (s.son, s.mom)
    def wet(s, c, side, k):
        """外侧那只袖子和肩膀慢慢被雨打湿 (颜色变深)"""
        i = 1 if side > 0 else 0; al = c.k['arm']; nz = c.k['neck']; sp = lambda p, f: wob(p, f, 77) * .5 + .5
        def dk(x, z, p): return np.clip(k * 1.5 * smooth(.0, 1., .75 * (1 + z / al) + .55 * sp(p, 26)) - .15, 0, 1)
        def tor(p): return np.clip(k * 1.6 * smooth(.02, .13, side * p[:, 0]) * smooth(nz - .30, nz - .08, p[:, 2]) * (.55 + .6 * sp(p, 24)), 0, 1)
        q = c.slc[i].copy(); q[:, :3] *= (1 - .55 * dk(0, c.slv[:, 2], c.slv))[:, None] * A(.92, .98, 1.08); c.sl[i].d.attributes['col'].data.foreach_set('color', q.ravel().astype('f')); q = c.clc.copy(); q[:, :3] *= (1 - .55 * tor(c.clv))[:, None]; c.cl.d.attributes['col'].data.foreach_set('color', q.ravel().astype('f'))
        nc, ns = len(c.Cs), len(c.Ss); o = c.N - nc - 2 * ns; q = c.wetc.copy(); q[o:o + nc, :3] *= (1 - .55 * tor(c.Cs[:, 0]))[:, None]; a = o + nc + i * ns; q[a:a + ns, :3] *= (1 - .55 * dk(0, c.Ss[:, 0, 2], c.Ss[:, 0]))[:, None] * A(.92, .98, 1.08); c.hair.c.attributes['col'].data.foreach_set('color', q.ravel().astype('f')); c.hair.c.update_tag()
    def place(s, st, S, M, P):
        w3 = lambda c, p: c.world(np.array([p], 'f8'))[0]; h, a, b, g = P['umb']; Mx = Matrix.Translation(h) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(b, 4, 'X'); s.M = np.array(Mx); s.g = g; s.top.matrix_world = Mx @ Matrix.Translation((0, 0, g)); lo = -.16; s.sh.matrix_world = Mx @ Matrix.Translation((0, 0, lo)) @ Matrix.Diagonal((1, 1, g - lo - .002, 1)); s.hn.matrix_world = Mx @ Matrix.Translation((0, 0, lo)) @ Matrix.Rotation(.6, 4, 'Z'); s.cup.location = (0, 0, -50); s.tear.location = (0, 0, -50)
        if 'cup' in P: s.cup.location = w3(s.mom, P['cupat']); s.cup.rotation_euler = (.10, M.get('lean', 0), M.get('yaw', 0))
        if P.get('tear') is not None:
            q = P['tear']; x, z = .46 + .05 * q, -.23 - .36 * q ** 1.5; y = -1.2
            for _ in range(40): y += .7 * float(s.mom.hf(np.array([[x, y, z]]))[0])
            s.tear.location = s.mom.head([[x, y - .115, z]])[0]; k = 1.75 * min(1, q * 6) * min(1, (1 - q) * 8); s.tear.scale = (k,) * 3
        s.wet(s.son if P['side'] == 'son' else s.old, 1 if P['side'] == 'son' else -1, P['wet'])
    # ------------------------------------------------------------ 雨: 每滴的位置由时间决定; 伞挡住的去掉, 落在伞上的溅开
    def drops(s, t, pr, cats):
        r = np.random.default_rng(11); V = 6.2; H = 3.6; D = A(-.055, 0, -1.); D /= np.linalg.norm(D); ln = .20; n = 520; Mi = np.linalg.inv(s.M); ph = r.random(n) * H; cyc = np.floor((t * V + ph) / H); zz = H - ((t * V + ph) % H); h = lambda k: np.modf(np.abs(np.sin((np.arange(n) * 12.9898 + cyc * 78.233 + k * 37.7)) * 43758.5453))[0]; x = -1.5 + 3.0 * h(1); y = -.80 + 2.7 * h(2); far = np.arange(n) > 380; y = np.where(far, 1.5 + 5 * h(3), y); x = np.where(far, x * 2.2, x); p = np.stack([x + (zz - 1.2) * .055, y, zz], -1); tl = p - D * ln
        L = lambda q: q @ Mi[:3, :3].T + Mi[:3, 3]; a, u = L(p), -D @ Mi[:3, :3].T; lz = a[:, 2] - s.g; hit = np.zeros(n)
        k = (dome(np.hypot(a[:, 0], a[:, 1])) - lz) / u[2]
        for _ in range(4): e = a + u * k[:, None]; k = (dome(np.minimum(np.hypot(e[:, 0], e[:, 1]), UR * 1.3)) - lz) / u[2]
        e = a + u * k[:, None]; cov = (np.hypot(e[:, 0], e[:, 1]) < UR * .985) & (k > 0); fr = ~cov; seg_, spl, gr = [], [], []
        A2, B2 = pr(p), pr(tl)
        for i in np.where(fr)[0]: seg_.append([*A2[i], *B2[i], 0 if y[i] < -.30 else 1 if not far[i] else 2])
        # 伞面水花: 刚被挡住的雨滴
        w = e @ s.M[:3, :3].T * 1; e2 = e + A(0, 0, 0); ew = (e2 @ s.M[:3, :3].T) + s.M[:3, 3]; nw = np.where(cov & (k < .55) & (ew[:, 1] < .75))[0]; Q = pr(ew[nw]) if len(nw) else []
        for i, j in enumerate(nw): spl.append([*Q[i], float(k[j] / .55), int(j)])
        # 淋湿的肩膀也溅水花
        c, sd = cats; sh = c.world(c.body(A([sd * (c.k['sh'] + .035), -.03, c.k['neck'] - .05])))[0]
        for j in range(5): f = (t * 5.5 + j * .2) % 1; m_ = np.floor(t * 5.5 + j * .2); o = np.modf(abs(np.sin(m_ * 7.7 + j * 31.1) * 999.))[0]; q = pr((sh + A(sd * (.05 * o - .02), -.05 * o, .035 - .06 * abs(o - .4)))[None])[0]; spl.append([*q, float(f), int(m_ * 5 + j)])
        # 伞沿滴水
        for j in (0, 1, 3, 4, 5, 7):
            a_ = j * pi / 4; tip = s.M[:3, :3] @ A(UR * np.cos(a_), UR * sin(a_), s.g + dome(UR) - .02) + s.M[:3, 3]; f = (t * 1.15 + j * .377) % 1; zf = tip[2] - .5 * 9.8 * (f * .6) ** 2
            if zf > .02: q = pr(np.stack([A(tip[0], tip[1], zf), A(tip[0], tip[1], zf + .02 + .09 * f)])); seg_.append([*q[0], *q[1], 3 if tip[1] < 0 else 4])
        # 地上的涟漪
        for j in range(46):
            f = (t * 2.2 + r.random()) % 1; b = r.integers(1e6); m_ = np.floor(t * 2.2 + 0); rr = np.random.default_rng(int(b + m_)); gx, gy = rr.uniform(-1.6, 1.6), rr.uniform(-1.7, 3.5); g0 = A(gx, gy, .0); gl = L(g0[None])[0]; kk = (s.g - .1 - gl[2]) / u[2]; ee = gl + u * kk
            if np.hypot(ee[0], ee[1]) < UR: continue
            q = pr(np.stack([g0, g0 + A(.05 + .07 * f, 0, 0)])); gr.append([*q[0], float(abs(q[1][0] - q[0][0])), float(f), 0 if gy < -.3 else 1])
        rd = lambda L_: [[round(float(v), 4) for v in q] for q in L_]; return dict(seg=rd(seg_), spl=rd(spl), ring=rd(gr), umb=pr((s.M[:3, :3] @ A(0, 0, s.g) + s.M[:3, 3])[None])[0].tolist(), shd=pr(sh[None])[0].tolist())
# ---------------------------------------------------------------- 背景: 雨后老街 / 小学门口
def skyq(y, top, bot, e=1., w=60, z1=26):
    im = Image.new('RGB', (64, 512)); d = ImageDraw.Draw(im); [d.line([(0, i), (64, i)], fill=tuple(int(a + (b - a) * (i / 511) ** 1.1) for a, b in zip(top, bot))) for i in range(512)]; quad([(-w, y, -1), (w, y, -1), (w, y, z1), (-w, y, z1)], tmat(im, emit=e, rough=1, spec=0))
def wetground(c1, c2, x0, x1, y0, y1, rep, seed=0):
    m = tmat(tile(c1, c2, 6, var=8), rough=.16, spec=.6, coat=.5, rep=rep); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.3; g = N.new('ShaderNodeTexCoord'); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .42; r.inputs[2].default_value = .60; r.inputs[3].default_value = .04; r.inputs[4].default_value = .30; L.new(g.outputs['Object'], nz.inputs[0]); L.new(nz.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Roughness']); n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 16; L.new(g.outputs['Object'], n2.inputs[0]); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .10; bp.inputs['Distance'].default_value = .01; L.new(n2.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); quad([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], m)
def lamp(x, y, h=2.5):
    ir = mat('iron', (.05, .07, .07), rough=.4); gl = mat('lampg', (1, .78, .44), emit=9); obj(lathe([(.07, 0), (.08, .10), (.035, .18), (.028, h)], ir, 16), (x, y, 0)); obj(lathe([(.0, 0), (.07, .02), (.10, .13), (.07, .25), (0, .27)], gl, 20), (x, y, h)); obj(lathe([(.12, 0), (.07, .07), (0, .11)], ir, 20), (x, y, h + .24)); area((x, y - .05, h + .1), (x, y - .05, 0), .25, 32, (1, .76, .45))
def shop(q, y0, L, name, ic, c, seed):
    """q=-1 左边 / 1 右边的一间小店: 橱窗亮着暖光, 条纹雨棚, 二楼亮灯的窗"""
    P = products(); r = np.random.default_rng(seed); X = q * 1.78; col = A(*c) / 255; wl = mat('sw', tuple(.35 + .45 * col), rough=.75); tr = mat('st', tuple(col * .55), rough=.45); wd = mat('sd', (.50, .30, .16), rough=.5); y1 = y0 + L; ym = (y0 + y1) / 2; lit = mat('lit', (1, .80, .52), emit=3.2); cr = mat('cr', (.95, .90, .80), rough=.5); B = lambda m, x, y, z, sx, sy, sz, bev=0: box(m, (X + q * x, y, z), (sx, sy, sz), bev)
    B(wl, .28, ym, 3.95, .5, L, 2.7); B(tr, .20, ym, 2.52, .5, L, .10, .01); B(tr, .10, ym, .22, .30, L - .1, .44, .01)
    for y in (y0 + .09, y1 - .09): B(tr, .12, y, 1.3, .34, .18, 2.6, .01)
    B(mat('in', (.90, .72, .50), rough=.8), 1.3, ym, 1.4, .06, L, 2.6); B(lit, .75, ym, 2.44, .7, L - .5, .03)
    for z in (.75, 1.20, 1.65):
        B(wd, .95, ym, z, .42, L - .5, .03)
        for y in np.arange(y0 + .32, y1 - .28, .19): k = ['can', 'bag', 'box', 'bot'][int(r.integers(4))]; j = int(r.integers(0, 4)); obj(P[k][j], (X + q * .84, y, z + (.155 if k == 'box' else .016)), -q * pi / 2 + r.normal() * .15, (.15, .09, .26) if k == 'box' else 1)
    for y in np.linspace(y0 + .18, y1 - .18, 4): B(tr, .06, y, 1.4, .05, .045, 2.0)
    n = 9; w = L / n; aw = [mat('aw', tuple(np.clip(col * 1.05, 0, 1)), rough=.6), cr]
    for i in range(n): a, b = y0 + i * w, y0 + (i + 1) * w; xs, xe = X + q * .05, X - q * .42; quad([(xs, a, 2.44), (xs, b, 2.44), (xe, b, 2.14), (xe, a, 2.14)], aw[i % 2]); quad([(xe, a, 2.14), (xe, b, 2.14), (xe, b, 2.03), (xe, a, 2.03)], aw[i % 2])
    v = [(X - q * .02, y1 - .15, 2.60), (X - q * .02, y0 + .15, 2.60), (X - q * .02, y0 + .15, 3.02), (X - q * .02, y1 - .15, 3.02)]; v = v if q > 0 else [v[1], v[0], v[3], v[2]]; quad(v, tmat(signimg(name, ic, tuple(int(i * .85) for i in c), 1500, 250), emit=1.1, rough=.4))
    # 伸出来的小灯箱
    box(tmat(Image.new('RGB', (8, 8), (90, 50, 40))), (X - q * .30, y0 + .35, 2.85), (.44, .08, .44), .02, tmat(signimg(ic, '', (255, 236, 200), 300, 300) if 0 else icon(ic, c), emit=1.3))
    for y in np.linspace(y0 + .6, y1 - .6, 2): on = r.random() < .75; B(cr, .02, y, 3.95, .06, .78, 1.0, .01); B(mat('wn', (1, .78, .46), emit=1.9) if on else mat('wo', (.16, .20, .32), rough=.15), -.012, y, 3.95, .03, .64, .86); B(cr, -.03, y, 3.95, .03, .035, .86); B(cr, -.03, y, 3.95, .03, .64, .035)
    area((X - q * .15, ym, 2.0), (X - q * 1.4, ym, .2), 1.0, 26, (1, .78, .50))
def icon(e, c):
    im = Image.new('RGB', (300, 300), (255, 240, 212)); d = ImageDraw.Draw(im); d.rounded_rectangle([10, 10, 290, 290], 30, outline=tuple(c), width=14); q = Image.new('RGBA', (140, 140)); ImageDraw.Draw(q).text((70, 70), e, font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109), embedded_color=True, anchor='mm'); q = q.resize((200, 200), Image.LANCZOS); im.paste(q, (50, 50), q); return im
from sets import ImageFont
def street():
    world((.62, .66, .92), .62); skyq(46, (92, 104, 176), (255, 186, 150), 1.15); wetground((150, 140, 146), (96, 88, 98), -6, 6, -8, 46, (5, 22))
    Ls = [('喵喵书店', '📚', (46, 128, 120)), ('毛线铺', '🧶', (214, 84, 104)), ('小鱼面馆', '🍜', (224, 128, 44)), ('猫咪花店', '💐', (120, 96, 190))]; Rs = [('喵喵面包', '🥐', (226, 150, 52)), ('罐头铺', '🥫', (60, 120, 190)), ('喵喵奶茶', '🧋', (208, 74, 74)), ('钟表店', '⏰', (70, 140, 96))]
    for i in range(4): shop(-1, -.9 + i * 4.3, 3.9, *Ls[i], 3 + i); shop(1, -.2 + i * 4.3, 3.9, *Rs[i], 13 + i)
    for q in (-1, 1): box(mat('kerb', (.62, .60, .62), rough=.35, coat=.4), (q * 1.52, 8, .035), (.5, 34, .07), .015)
    for x, y in ((-1.22, 2.55), (1.24, 5.6), (-1.24, 9.6), (1.24, 13.5)): lamp(x, y)
    bl = mat('bulb', (1, .74, .36), emit=16); cb = mat('cb', (.05, .05, .06)); bd = lathe([(0, -.045), (.022, -.035), (.032, -.012), (.018, .018), (0, .02)], bl, 12)
    for k, y in enumerate((1.9, 4.4, 6.9, 9.6, 12.4)): w = np.linspace(-1, 1, 25); c = np.stack([w * 1.75, y + .3 * w * (-1) ** k, 3.05 - .32 * (1 - w ** 2)], -1); Mesh('wire', tube(c, .006, 5), tubef(25, 5), cb); [obj(bd, tuple(p)) for p in c[1:-1:2]]
    plant(-1.32, 1.2, .8); plant(1.34, 3.9, .85); plant(-1.34, 5.6, .85); plant(1.34, 8.4, .85)
    # 街尽头: 树 + 远处小楼
    Y = 19.; wl = mat('cw', (.93, .74, .56), rough=.8); tr = mat('ct', (.40, .16, .12), rough=.5); cr = mat('cr', (.95, .89, .78), rough=.5); lit = mat('cl', (1, .78, .48), emit=1.5); box(wl, (0, Y + .5, 2.2), (4.6, 1, 4.4)); box(tr, (0, Y + .4, 4.46), (5.0, 1.4, .16), .02); box(mat('sg', (.5, .1, .1), rough=.4), (-1.15, Y - .08, 2.88), (2.2, .12, .50), .03, tmat(signimg('猫咪茶馆', '🍵', (176, 48, 44), 1300, 296), emit=1.0, rough=.4))
    for x in (-1.45, 1.45): box(tr, (x, Y - .04, 1.35), (1.30, .10, 1.45)); box(lit, (x, Y - .09, 1.35), (1.14, .04, 1.29)); [box(tr, (x + a, Y - .12, 1.35), (.04, .03, 1.29)) for a in (-.19, .19)]; box(tr, (x, Y - .12, 1.60), (1.14, .03, .04)); box(tr, (x, Y - .05, .32), (1.30, .12, .60)); plant(x * 1.25, Y - .5, .9)
    box(tr, (0, Y - .04, 1.05), (.98, .10, 2.1)); box(lit, (0, Y - .09, 1.25), (.74, .04, 1.45)); box(tr, (0, Y - .12, 1.25), (.04, .03, 1.45))
    for i in range(11): a, b = -2.2 + i * .4, -1.8 + i * .4; m = mat('aw', (.82, .14, .12), rough=.6) if i % 2 == 0 else cr; quad([(a, Y - .75, 2.16), (b, Y - .75, 2.16), (b, Y - .02, 2.50), (a, Y - .02, 2.50)], m); quad([(a, Y - .75, 2.02), (b, Y - .75, 2.02), (b, Y - .75, 2.16), (a, Y - .75, 2.16)], m)
    for x in (-1.4, 0, 1.4): box(cr, (x, Y - .03, 3.75), (.80, .08, .80)); box(lit, (x, Y - .07, 3.75), (.66, .04, .66)); box(cr, (x, Y - .10, 3.75), (.035, .03, .66)); box(cr, (x, Y - .10, 3.75), (.66, .03, .035))
    area((0, Y - 2, 3.2), (0, Y, 1.4), 2.2, 60, (1, .84, .62))
    for x, k in ((-4.6, 1.5), (4.6, 1.5), (-3.4, 1.25), (3.4, 1.25), (-6.2, 1.8), (6.2, 1.8)): tree(x, 21 + abs(x) * .3, k)
    for i in range(9):
        h = R.uniform(4, 8.5); x = -12 + i * 3; box(mat('fb', tuple(A(.52, .46, .66) * R.uniform(.8, 1.2)), rough=.9), (x, 38, h / 2), (2.7, 1, h))
        for a in range(3):
            for b in range(int(h / 1.1) - 1):
                if R.random() < .6: box(mat('fw', (1, .78, .48), emit=1.7), (x - .8 + a * .8, 37.45, 1.4 + b * 1.1), (.42, .05, .6))
    area((0, -4, 4.4), (0, 2, 0), 3.5, 90, (.86, .86, 1))
def school():
    world((.98, .86, .74), .70); skyq(40, (150, 168, 214), (255, 212, 160), 1.15); wetground((196, 172, 146), (150, 126, 104), -9, 9, -8, 2.3, (7, 5)); wetground((206, 120, 92), (188, 104, 78), -9, 9, 2.3, 12, (7, 5)); br = tmat(tile((206, 118, 88), (170, 92, 68), 10, var=10), rough=.75, rep=(1.4, 1.4)); cr = mat('cr', (.95, .89, .78), rough=.6); gr = mat('gate', (.10, .32, .28), rough=.35, coat=.4)
    for q in (-1, 1): box(br, (q * 1.28, 2.2, .93), (.42, .42, 1.86), .01); box(cr, (q * 1.28, 2.2, 1.90), (.52, .52, .10), .015); obj(lathe([(0, .30), (.09, .26), (.14, .15), (.09, .04), (.05, 0)], mat('gl', (1, .84, .55), emit=5), 24), (q * 1.28, 2.2, 1.95)); box(br, (q * 3.6, 2.25, .55), (4.2, .26, 1.1), .01); box(cr, (q * 3.6, 2.25, 1.13), (4.25, .34, .08), .01); area((q * 1.28, 1.8, 2.4), (q * .6, .5, 0), .3, 18, (1, .80, .5))
    # 拱形门头 + 校名
    w = np.linspace(0, pi, 40); [Mesh('arch', tube(np.stack([1.28 * np.cos(w), w * 0 + 2.2, 1.98 + z + .30 * sin(w)], -1), .03, 8), tubef(40, 8), gr) for z in (0, .46)]
    for i, ch in enumerate('喵喵小学'): x = (i - 1.5) * .50; zz = 1.98 + .23 + .30 * np.sqrt(max(0, 1 - (x / 1.28) ** 2)); im = Image.new('RGB', (300, 300), (222, 60, 52)); ImageDraw.Draw(im).text((150, 146), ch, font=F(220), fill=(255, 246, 220), anchor='mm'); box(mat('sg', (.70, .10, .08), rough=.4), (x, 2.15, zz), (.44, .06, .44), .03, tmat(im, emit=.5, rough=.4))
    for q in (-1, 1):   # 推开的铁门
        for i in range(8): u = i / 7; box(gr, (q * (1.05 + .05 * u), 2.35 + u * .95, .82), (.028, .028, 1.5 + .12 * sin(u * pi)))
        for z in (.18, 1.35): o = box(gr, (q * 1.075, 2.83, z), (.03, .98, .035))
    # 教学楼
    yl = tmat(tile((250, 218, 150), (238, 204, 136), 5, var=4), rough=.8, rep=(3, 2)); quad([(-5.5, 9, 0), (5.5, 9, 0), (5.5, 9, 4.6), (-5.5, 9, 4.6)], yl); box(mat('rf', (.72, .26, .20), rough=.7), (0, 9, 4.7), (11.4, .8, .24), .02); box(br, (0, 8.9, 2.6), (1.7, .5, 5.2)); box(cr, (0, 8.6, .95), (1.22, .08, 1.9), .02); box(mat('dr', (.30, .14, .08), rough=.4), (0, 8.55, .90), (1.04, .06, 1.72)); [box(mat('dl', (1, .82, .52), emit=1.7), (q * .25, 8.51, 1.05), (.38, .04, 1.1)) for q in (-1, 1)]; [box(cr, (0, 8.45 - i * .28, .16 - i * .06), (1.6 + i * .25, .3, .10), .01) for i in range(2)]; ck = Image.new('RGB', (400, 400), (206, 118, 88)); d = ImageDraw.Draw(ck); d.ellipse([10, 10, 390, 390], fill=(255, 250, 236), outline=(90, 50, 40), width=18); d.line([(200, 200), (200, 80)], fill=(50, 34, 40), width=14); d.line([(200, 200), (270, 250)], fill=(50, 34, 40), width=18); box(br, (0, 8.62, 2.75), (.84, .02, .84), 0, tmat(ck, emit=.4))
    for x in (-4.4, -3.1, -1.8, 1.8, 3.1, 4.4):
        for z in (1.35, 3.15): box(cr, (x, 8.96, z), (.98, .10, 1.18)); box(mat('wn', (1, .82, .50), emit=1.6), (x, 8.90, z), (.84, .04, 1.04)); box(cr, (x, 8.87, z), (.05, .03, 1.04)); box(cr, (x, 8.87, z), (.84, .03, .05))
    for x, y, k in ((-2.4, 4.6, 1.25), (2.5, 4.3, 1.3), (-3.8, 5.6, 1.4), (4.0, 5.4, 1.4)): tree(x, y, k)
    plant(-1.75, 1.75, .85); plant(1.75, 1.75, .85); area((-1.5, -4, 4.2), (0, 1.8, 1.), 3., 150, (1, .88, .72)); area((0, 4.5, 4), (0, 8.8, 2), 3, 220, (1, .86, .68))
sets.SETS['street'] = street; sets.SETS['school'] = school
