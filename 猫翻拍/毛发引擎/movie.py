"""python movie.py <片名> frames <k> <n> <输出目录> | still <t,t,..> <输出目录>    24 帧/秒, 透明底只渲两只猫和道具, 背景另渲一张
镜头推拉摇全部用"变焦 + 移轴"做, 这样背景大图按同样的窗口裁切就能严丝合缝。"""
import sys, json, os
from furcat import *; from sets import tmat, bagmesh, label, SN, obj, F, mat
from cams import CAM; from PIL import Image, ImageDraw
from mathutils import Matrix
FPS = 24; sin, pi = np.sin, np.pi
def seg(t, a, b): return float(smooth(a, b, t))
def win(t, a, b, c, d): return seg(t, a, b) * (1 - seg(t, c, d))
def lerp(a, b, k): return a + (b - a) * k
def mixp(a, b, k): return tuple(lerp(np.array(a), np.array(b), k))
talk = lambda t: .25 + .75 * abs(sin(t * 9.5) * np.cos(t * 3.7 + .6))
def walk(st, L, up): return tuple((-L * sin((st + i) * pi), up * max(0, np.cos((st + i) * pi)) ** .8) for i in (0, 1))
def rollup(o, t, a, b, c, d, side=-1):
    """翻白眼: 眼珠从妈妈那边往上翻一圈, 停在上面, 露出下面的眼白"""
    k = win(t, a, a + .3, c, d); an = pi * lerp(.10, .62, seg(t, a, b)); lk = o.get('look', (0, 0)); o['look'] = (lk[0] * (1 - k) + side * k * np.cos(an) * .9, lk[1] * (1 - k) + k * (1.25 * sin(an) + .05 * sin(t * 6))); up, lo = o.get('lid', (.40, -.5)); o['lid'] = (up + .24 * k, lo + .06 * k); o['hp'] = o.get('hp', 0) - .07 * k; o['noblink'] = o.get('noblink', False) or k > .02
# ================================================================ 高傲的儿子 掉价的妈 (14 秒, 儿子左 妈妈右)
def proud(t):
    CUT = 11; st = t * 1.9; bob = .012 * abs(np.cos(st * pi)); hug = seg(t, 8.95, 9.5) * (1 - 0 * t); B = t >= CUT; sw = sin(st * pi)
    s = dict(t=t, pos=(-.27, 0, bob), lean=.012 * sw, feet=walk(st, .13, .07), smile=-1, lid=(.38, -.5), hands=((.155, -.215, 1.005), (-.135, -.265, .975)), hp=0., hy=0., ht=0.); m = dict(t=t, pos=(.24, -.05, bob * 1.3), lean=-.02 * sw, feet=walk(st + .12, .07, .05), smile=1); press = .7
    if not B:
        nz = win(t, -1, .4, 3.9, 4.4); rub = sin(t * 5); m.update(ht=-(.26 + .05 * rub) * nz, hy=-.22 * nz, hoff=(-(.05 + .015 * rub) * nz, 0, .012 * rub * nz), eyes='happy' if t < 4.1 else None, mouth=.6 + .3 * sin(t * 9) if t < 1.3 else 0); m['yaw'] = -.10; s['ht'] = .03 * nz
        s['look'] = (.75 * win(t, 3.05, 3.25, 5., 5.3), -.55 * win(t, 3.05, 3.25, 5., 5.3)); s['hy'] = .10 * win(t, 3.05, 3.4, 5., 5.3); rollup(s, t, .15, 1.5, 2.7, 3.0, 1)
        up = win(t, 4.2, 4.7, 8.8, 9.1); m['hy'] -= .42 * up; m['hp'] = -.30 * up; m['ht'] += .06 * up * sin(t * 6); m['look'] = (-.45 * up, .65 * up); m['pos'] = (.24 + .06 * up * (1 - hug), -.05, bob * 1.3)
        if 4.9 < t < 8.7: m['mouth'] = .9 * talk(t) * (.3 if 6.9 < t < 7.2 else 1)
        paw = win(t, 5., 5.35, 8.5, 8.8); tug = sin(t * 13) * seg(t, 5.3, 5.5) * (1 - seg(t, 6.8, 7.1)); hl = (-.35, -.20, .60 + .035 * tug); rest = [(-.24, -.10, .30), (.24, -.10, .30)]; m['hands'] = [mixp(rest[0], hl, paw), mixp(rest[1], (.20, -.32, .62 + .05 * sin(t * 8)), paw)]; s['lean'] += .012 * tug * paw
        if 5.6 < t < 6.05: s['eyes'] = 'shut'
        if t > 6.05: s['lid'] = (.30, -.5)
        sg = win(t, 7.05, 7.4, 8.3, 8.6); s['mouth'] = .8 * sg; s['smile'] = -1 + .6 * sg; s['hp'] -= .13 * sg; s['hoff'] = (0, 0, .02 * sg - .02 * win(t, 8.4, 8.7, 9, 9.3))
        if 7.55 < t < 8.2: s['eyes'] = 'shut'
        if hug > 0:
            q = sin((t - 9) * 7.5); m.update(eyes='happy' if t > 9.4 else None, mouth=0, hy=-.22 * hug, hp=0, ht=-(.28 + .05 * q) * hug, hoff=(-(.055 + .015 * q) * hug, 0, .012 * q * hug), look=(0, 0)); m['pos'] = (.24 - .015 * hug, -.05, bob * 1.3); hh = [(-.44, -.26, .64 + .01 * q), (-.12, -.36, .57 + .01 * q)]; m['hands'] = [mixp(m['hands'][i], hh[i], hug) for i in (0, 1)]; s['ht'] = -.05 * hug - .015 * q * hug; s['lean'] -= .02 * hug; press = .7; s['ears'] = .5 * hug; s['lid'] = (.42, -.5); s['look'] = (.5 * hug, -.3 * hug); rollup(s, t, 9.4, 10.6, 11.2, 11.5, 1)
    else:
        m.update(eyes='happy', mouth=.55 + .3 * sin(t * 9), ht=-.10 - .06 * sin(t * pi * 2), hy=-.12, hands=[(-.42, -.24, .62), (.22, -.30, .66 + .04 * sin(t * pi * 4))]); gl = seg(t, 12.3, 12.5); aw = seg(t, 13.3, 13.65)
        s.update(look=(gl * .85, -.5 * gl), hy=.05 * gl, lid=(.38 - .04 * gl, -.5), ears=.6 * gl, noblink=t > 12.2); s['look'] = tuple(np.array(s['look']) * (1 - 0)); rollup(s, t, 12.95, 13.5, 20, 21, 1); s['hy'] = lerp(s['hy'], -.30, aw); s['ht'] = -.05 * aw
    z = lerp(1.0 + .008 * t, 1.36 + .012 * (t - 9.6), seg(t, 8.5, 9.6)); z = z if not B else 1.42 + .01 * (t - CUT) + .06 * seg(t, 12.1, 13.); cy = lerp(0, .100, seg(t, 8.5, 9.6)) if not B else .112; cx = lerp(0, -.038, seg(t, 8.5, 9.6)) if not B else lerp(-.040, -.055, seg(t, 12.1, 13.))
    return 'airport', s, m, dict(zoom=z, cx=cx, cy=cy, pz=1.16 - .012 * t), {}
# ================================================================ 带儿子逛超市 (16 秒, 妈妈左 儿子右)
C1, C2, C3 = 6, 8.5, 11.5
def market(t):
    s = dict(t=t, smile=-1, lid=(.38, -.5), hp=0., hy=0., ht=0., pos=(0, 0, 0)); m = dict(t=t, smile=1); P = {}; z, cx, cy = 1., 0., 0.
    if t < C1:
        turn = seg(t, .5, 1.); up = win(t, .95, 1.3, 3.0, 3.35); get = seg(t, 4.35, 4.8); jp = abs(sin((t - 1.7) * pi * 2.5)) if 1.7 < t < 2.9 else 0; mv = seg(t, 2.85, 3.45); mw = win(t, 2.85, 2.95, 3.35, 3.45)
        m.update(pos=(lerp(.36, -.36, mv), lerp(-.05, -.28, win(t, 2.8, 3.1, 3.2, 3.5)) - .05 * mv, .11 * jp + .012 * abs(sin(t * 5)) + .03 * get * abs(sin(t * 7))), yaw=lerp(-.05, .55, turn) - .35 * mv - .15 * get, hp=-.28 * turn * (1 - get), look=(.25 * turn * (1 - get), .65 * turn * (1 - get)), hy=.15 * mv * (1 - get), squash=(.06 * (1 - jp) if 1.7 < t < 2.9 else 0), feet=walk(t * 4.5, .06 * mw, .05 * mw), noblink=t < 1); m['mouth'] = .35 + .3 * sin(t * 12) if up > .5 else (.7 * get if t > 4.4 else .25 * mv); m['smile'] = lerp(1, -.4, up)
        rest = [(-.24, -.10, .30), (.24, -.10, .30)]; rr = [(-.40, -.16, .94 + .03 * sin(t * 13)), (.41, -.12, .98 + .03 * sin(t * 13 + 1.5))]; hg = [(-.10, -.34, .42), (.11, -.34, .42)]; m['hands'] = [mixp(mixp(rest[i], rr[i], up), hg[i], get) for i in (0, 1)]
        if t > 4.75: m['eyes'] = 'happy'
        go = seg(t, 2.9, 3.4); gw = win(t, 2.9, 3.0, 3.3, 3.4); rc = win(t, 3.25, 3.6, 4.45, 4.85); p1 = seg(t, 3.8, 4.4); sd = win(t, .9, 1.1, 2.7, 3.)
        s.update(pos=(lerp(-.36, .20, go), lerp(.05, .02, go), .004 * sin(t * 2)), yaw=.05 * go + .14 * rc * (1 - p1), feet=walk(t * 4, .11 * gw, .06 * gw), look=(.75 * sd + .5 * rc * (1 - p1) - .5 * p1 * rc, -.4 * sd + .55 * rc * (1 - p1) - .4 * p1 * rc), hy=.16 * sd + .25 * rc * (1 - p1) - .15 * p1 * rc, hp=-.12 * rc * (1 - p1) + .03 * sd); s['mouth'] = .75 * win(t, 2.2, 2.35, 2.7, 2.85); s['smile'] = -1 + .5 * (s['mouth'] > 0)
        if 2.25 < t < 2.75: s['eyes'] = 'shut'
        top = np.array((.46, -.10, 1.52)); low = np.array((-.22, -.34, .84)); pth = lerp(top, low, p1) + np.array((.10, -.12, 0)) * sin(pi * p1); s['hands'] = (None, mixp((.21, -.04, .74), pth, rc)); rollup(s, t, 4.95, 5.5, 6.2, 6.4, -1)
        P['hero'] = (seg(t, 3.55, 3.7), p1, seg(t, 4.4, 4.75)); z = 1 + .006 * t + .05 * seg(t, 3.0, 4.0); cy = .01 * seg(t, 3, 4)
        if t > 3.4: P['press'] = .5
    elif t < C2:
        k = t - C1; q = sin(t * 6); m.update(pos=(-.27, -.06, .012 * abs(q)), yaw=.10, hy=.20, hp=-.18 + .18 * seg(t, 7.2, 7.4), ht=.12 + .13 * seg(t, 7.1, 7.4) + .03 * q, look=(.35, .55), mouth=.35 + .25 * sin(t * 8), hands=((-.17, -.35, .40), (.17, -.35, .40)), hoff=(.03 * seg(t, 7.1, 7.4), 0, 0))
        if t > 7.3: m['eyes'] = 'happy'; m['mouth'] = 0
        g = win(t, 6.1, 6.35, 7., 7.2); s.update(pos=(.22, .02, 0), look=(-.8 * g, -.5 * g), hy=-.10 * g, hands=((.155, -.215, 1.005), (-.135, -.265, .975))); rollup(s, t, 7.05, 7.9, 8.6, 8.8, -1); P['hug'] = 1; z = 1.32 + .02 * k; cy = .055; cx = -.01
    elif t < C3:
        k = t - C2; tk = seg(t, 9.75, 10.25); got = t >= 10.25; up = seg(t, 10.25, 10.6); hv = 1 - tk
        m.update(pos=(-.36, -.06, .035 * abs(sin(t * 7)) * up), lean=hv * .04 * sin(t * 5.5), squash=.04 * hv, yaw=.05, ht=.05 * sin(t * 4), hy=.25 * seg(t, 9.6, 9.9), hp=-.2 * tk, look=(.4 * tk, .6 * tk), smile=lerp(-.8, 1, tk)); m['mouth'] = .7 if got else (.3 + .25 * sin(t * 9) if t > 9.5 else 0); dn = [(-.335, -.12, .335), (.335, -.12, .335)]; ch = [(-.12, -.33, .60 + .03 * sin(t * 9)), (.12, -.33, .60 + .03 * sin(t * 9))]; m['hands'] = [mixp(dn[i], ch[i], up) for i in (0, 1)]
        if got: m['eyes'] = 'happy'
        elif t < 9.5: m['eyes'] = 'shut'
        lk = win(t, 8.8, 9., 10.2, 10.5); s.update(pos=(lerp(.40, .27, seg(t, 9.35, 9.8)) + .04 * up, .02, 0), look=(-.8 * lk, -.5 * lk), hy=-.2 * lk, hp=.06 * tk * (1 - up), lean=-.09 * tk * (1 - up), yaw=-.25 * tk * (1 - up)); r0 = [(-.21, -.05, .74), (.21, -.05, .74)]; rch = [(-.42, -.26, .62), (-.12, -.36, .60)]; cr = [(-.27, -.10, .76), (.27, -.10, .76)]; s['hands'] = [mixp(mixp(r0[i], rch[i], tk), cr[i], up) for i in (0, 1)]; rollup(s, t, 10.5, 11.1, 11.8, 12, -1); P['bags'] = (seg(t, 9.95, 10.35),); z = 1.0 + .012 * k; P['press'] = .5
    else:
        k = t - C3; st = k * 1.9; sw = sin(st * pi); bob = .012 * abs(np.cos(st * pi)); h = seg(t, 13.35, 13.8); g = win(t, 11.85, 12.05, 13.2, 13.35); wk = 1; q = sin(t * 7)
        s.update(pos=(.22, 0, bob), lean=.010 * sw, feet=walk(st, .13, .07), hands=((-.27, -.10, .76), (.27, -.10, .76)), mouth=.8 * g * talk(t), look=(-.6 * g, -.35 * g), hy=-.12 * g, ears=.5 * h, smile=-1 + .5 * g); rollup(s, t, 13.75, 14.6, 17, 18, -1)
        m.update(pos=(lerp(-.37, -.27, h), -.06, bob * 1.3), lean=-.015 * sw, feet=walk(st * 1.4, .07, .05), yaw=.08, hy=.25, hp=-.22 * (1 - h), look=(.4, .6), ht=(.26 + .04 * q) * h, hoff=((.05 + .012 * q) * h, 0, .01 * q * h), mouth=.35 * g if t < 13.3 else (.5 if t < 14.3 else 0)); rest = [(-.24, -.10, .30), (.24, -.10, .30)]; hh = [(.10, -.36, .56 + .01 * q), (.42, -.27, .66 + .01 * q)]; m['hands'] = [mixp(rest[i], hh[i], h) for i in (0, 1)]
        if h > .4: m['eyes'] = 'happy'
        P['bags'] = (1,); z = 1 + .008 * k + .22 * seg(t, 13.3, 14.1); cy = .01 * seg(t, 13.3, 14.1)
    return ('aisle' if t < C2 else 'checkout' if t < C3 else 'entrance'), s, m, dict(zoom=z, cx=cx, cy=cy, pz=1.05 - .012 * (t - C3) if t >= C3 else 1.), P
MOV = dict(proud=(proud, 14., 'l'), market=(market, 16., 'r'))
# ---------------------------------------------------------------- 道具
def group(ds):
    e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e)
    for o in ds: o.parent = e
    return e
def props():
    G = {}; mk = lambda i, sc=1.: obj(bagmesh(tmat(label(*SN[i], 600, 800), rough=.28, spec=.6, coat=.35)), (0, 0, 0), 0, sc)
    G['hero'] = group([mk(1, 1.0)]); G['h0'], G['h1'], G['h2'] = group([mk(2, .95)]), group([mk(1, .95)]), group([mk(0, 1.05)])
    im = Image.new('RGB', (700, 760), (250, 248, 242)); d = ImageDraw.Draw(im); d.text((350, 330), '喵喵', font=F(190), fill=(206, 34, 44), anchor='mm'); d.text((350, 520), '超市', font=F(150), fill=(206, 34, 44), anchor='mm')
    for b in range(2):
        o = [obj(bagmesh(tmat(im, rough=.35, spec=.5), .27, .27, .085))]; hm = mat('hd', (.95, .94, .90), rough=.4)
        for q in (-1, 1): u = np.linspace(0, pi, 15); c = np.stack([.05 * np.cos(u) * (1 + .3 * np.cos(u) ** 2), 0 * u + q * .012, .25 + .085 * sin(u)], -1); o.append(Mesh('h', tube(c, .006, 6), tubef(15, 6), hm).o)
        for j, (x, a) in enumerate(((-.07, .16), (.06, -.14), (0, .03))): p = mk((b * 3 + j + 3) % 8, .72); p.location = (x, .02 - j * .012, .125 + .03 * (j == 2)); p.rotation_euler = (0, a, 0); o.append(p)
        G['b%d' % b] = group(o)
    return G
def put(o, p, r=(0, 0, 0), s=1.): o.location = p; o.rotation_euler = r; o.scale = (s,) * 3
LIGHT = dict(airport=((1, .97, .95), .85, (1, .95, .88), 210, (.80, .90, 1), 170), aisle=((1, .97, .93), .95, (1, .96, .90), 190, (1, .93, .84), 120), checkout=((1, .97, .93), .95, (1, .96, .90), 190, (1, .93, .84), 120), entrance=((.98, .97, 1), .95, (1, .95, .88), 210, (1, .92, .82), 130))
def main():
    name, mode = sys.argv[1:3]; fn, dur, side = MOV[name]; out = sys.argv[-1]; os.makedirs(out, exist_ok=True); W, H, spp = int(os.environ.get('RW', 720)), int(os.environ.get('RH', 1280)), int(os.environ.get('SPP', 14))
    if mode == 'frames': k, n = int(sys.argv[3]), int(sys.argv[4]); ts = [(i, i / FPS) for i in range(k, round(dur * FPS), n)]
    else: ts = [(t, float(t)) for t in sys.argv[3].split(',')]
    sc = setup(W, H, spp, int(os.environ.get('BN', 3))); sc.cycles.adaptive_threshold = float(os.environ.get('AT', .03)); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.compression = 30
    if os.environ.get('TH'): sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ['TH'])
    son, mom = Cat('son'), Cat('mom'); G = props() if name == 'market' else {}
    fl = Mesh('floor', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], mat('fl', (.7, .66, .60), rough=.6)); fl.o.is_shadow_catcher = True; world((1, 1, 1), 1); key = area((-2.0, -3.4, 3.4), (0, 0, .9), 1.7, 200); rim = area((2.3, 2.2, 2.7), (0, 0, 1.2), 1.3, 120); rim2 = area((-2.3, 2.2, 2.7), (0, 0, 1.2), 1.0, 90)
    for i, t in ts:
        f = f'{out}/c_{i:05d}.png' if mode == 'frames' else f'{out}/c_{i}.png'
        if os.path.exists(f) and os.path.exists(f[:-3] + 'json'): continue
        st, S, M, C, P = fn(t); wc, we, kc, ke, rc, re = LIGHT[st]; b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (*wc, 1); b.inputs[1].default_value = we; key.data.color = kc; key.data.energy = ke * 1.18; rim.data.color = rim2.data.color = rc; rim.data.energy = re; rim2.data.energy = re * .7
        son.pose(**S); mom.pose(**M); fs, fm = son.sdf, mom.sdf; keep = ('eye', 'gl', 'nos', 'mo', 'tg'); mom.push(fs, .74, keep=keep); son.push(fm, .30, keep=keep); son.commit(); mom.commit()
        for g in G.values(): put(g, (0, 0, -50))
        w3 = lambda c, p: c.world(np.array([p], 'f8'))[0]
        if 'hero' in P:
            g1, p1, g2 = P['hero']; a = np.array((.88, .02, 1.42)); h = son.hand[1] + A(.0, -.055, lerp(-.02, -.14, p1)); q = w3(mom, (0, -.375, .29)); p = lerp(lerp(a, h, g1), q, g2); ry = lerp(lerp(-1.1, -.15, seg(p1, .1, .7)), M['yaw'], g2)
            put(G['hero'], p, (-.08, .06 * sin(t * 9) * g1 * (1 - g2), ry), 1.)
        if 'hug' in P:
            for n, x, y, zz, r in (('h0', -.145, -.335, .25, -.22), ('h1', .145, -.335, .25, .22), ('h2', 0, -.395, .225, .03)): put(G[n], w3(mom, (x, y, zz)), (-.10, r + .03 * sin(t * 6), M['yaw']))
        if 'bags' in P:
            for j in (0, 1): p = lerp(mom.hand[j], son.hand[j], P['bags'][0]) + A(0, -.03, -.325); p[2] = max(p[2], .006); put(G['b%d' % j], p, (.05 * sin(t * 5 + j), .06 * sin(t * (5.97 if t > C3 else 5.5) + j), .15 * sin(t * 2.2 + j * 2)))
        hx = .004 * sin(t * 1.9) + .0016 * sin(t * 4.3); hy = .003 * sin(t * 2.3 + 1); z, cx, cy = C['zoom'], C['cx'] + hx, C['cy'] + hy; loc, at, fov = CAM[st]; camera(loc, at, fov); cd = sc.camera.data; T = np.tan(np.radians(fov / 2)); cd.angle = 2 * np.arctan(T / z); cd.shift_x = cx * z; cd.shift_y = cy * z
        bpy.context.view_layer.update(); mi = np.array(sc.camera.matrix_world.inverted())
        def pr(p): q = mi @ np.r_[p, 1]; return [float(.5 + (q[0] / -q[2] / (2 * T) - cx) * z * H / W), float(.5 - (q[1] / -q[2] / (2 * T) - cy) * z)]
        info = dict(t=t, set=st, zoom=z, cx=cx, cy=cy, pz=C['pz'], sonTop=pr(son.head([[0, 0, 1.05]])[0]), momTop=pr(mom.head([[0, 0, 1.05]])[0]), sonB=pr(w3(son, (0, -.2, .80 if name == 'proud' else .92))), momB=pr(w3(mom, (0, -.26, .27))), foot=pr((0, 0, 0)))
        render(f); json.dump(info, open(f[:-3] + 'json', 'w'))
if __name__ == '__main__': main()
