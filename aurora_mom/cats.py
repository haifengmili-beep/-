"""两只猫: 儿子 = 虎斑, 妈妈 = 白色渐层。每只各有走路 (walk) 和坐着 (sit) 两套身体, 各在自己的命名空间里。"""
import os, re, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); A = lambda *v: np.array(v, 'f8')
RAW = open(HERE + '/cat.py').read(); WALK = open(HERE + '/walkcat.py').read()
MOM = """
WHITE, BASE, DARK, WARM = A(.86, .84, .80), A(.68, .66, .63), A(.13, .125, .13), A(.70, .66, .60)
def furcol(p, dark, white, warm=0., _f=furcol):
    return _f(p, np.clip(np.asarray(dark) * .36 + .06, 0, 1), np.asarray(white), 0)
"""
def base(who, dn):
    s = RAW; s = s.replace("OUT, VIEW, W, SPP, DN = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])", f"DN = {dn}").replace('bpy.ops.wm.read_factory_settings(use_empty=True); ', '')
    s = s.replace("os.path.dirname(os.path.abspath(__file__))", repr(HERE))
    s = s.replace("a / .46) ** 2 + (b / .60)", "a / .55) ** 2 + (b / .66)")   # 夜里瞳孔放大
    s = s.replace("g = norm(look * .45 + EF[k][0] * .55)", "g = norm(A(0, -1, .16) * .45 + EF[k][0] * .55)")
    o = "np.sin((y * 1.0 + z * .25 + wv) * 13.5 + 1.5 * np.sin(z * 2.2))"; assert o in s   # 坐着的背影: 横纹顺着背往下排 + 脊背一条深线
    s = s.replace(o, "np.sin((y * .45 + z * .95 - .35 * ax + wv * .8) * 12.5)").replace("bib = sm(.06, -.06, ax - .25", "dk = np.maximum(dk, sm(.13, .05, ax + wv * .4) * sm(.25, .5, y) * sm(.4, .7, z)); bib = sm(.06, -.06, ax - .25")
    if who == 'mom': s = s.replace("# ---------- 头\n", MOM + "# ---------- 头\n"); s = s.replace("A(.36, .27, .045)", "A(.20, .36, .09)").replace("A(.15, .22, .065)", "A(.06, .26, .12)").replace("A(.34, .22, .17)", "A(.50, .40, .36)")
    s = s.replace("link(bpy.data.objects.new(name, d))\n", "OBJ.append(('m', link(bpy.data.objects.new(name, d)), v))\n").replace("link(bpy.data.objects.new(name, c)); c.materials", "OBJ.append(('h', link(bpy.data.objects.new(name, c)), P)); c.materials")
    return s
def put(o, kind, v):
    if kind == 'm': o.data.vertices.foreach_set('co', v.astype('f').ravel()); o.data.update()
    else: o.data.points.foreach_set('position', v.astype('f').ravel()); o.data.update_tag()
class Cat:
    def __init__(s, who, mode, dn, scale=1.):
        s.who, s.mode, s.sc = who, mode, scale; src = base(who, dn); ns = s.ns = {'__name__': who, 'OBJ': []}
        if mode == 'walk':
            cut = src.index('# ---------- 身体 (坐姿)'); w0, w1, m0 = src.index('def whiskers():'), src.index('# ---------- 镜头 / 光 / 场景'), src.index('def mouthline():'); src = src[:cut] + src[min(m0, w0):w1]
            i, j = src.index('HY = float('), src.index('def headfur'); src = src[:i] + 'HR = np.eye(3); HP = np.zeros(3); HS = 1.; CAMP = A(0, -40, 9); toW = lambda p: p\n' + src[j:]; exec(compile(src, 'cat', 'exec'), ns)
            w = WALK[WALK.index('# ---------- 站姿身体'):WALK.index('# ---------- 光: 全景本身')]
            if who == 'mom': w = w.replace("A(.14, .095, .07)", "A(.5, .42, .38)").replace("A(.1, .07, .05)", "A(.5, .42, .38)")
            ns.update(H=0., V=1., STRIDE=3.5, DUTY=.62, path=lambda q: (A(0, -q), 0.), look=lambda t: s.head)
            exec(compile(w, 'walk', 'exec'), ns); ns['put'] = s._put
        else:
            src = src[:src.index('# ---------- 镜头 / 光 / 场景')]; i, j = src.index('HY = float('), src.index('def headfur'); src = src[:i] + 'HR = np.eye(3); HP = A(.02, -.52, 3.24); HS = 1.28; CAMP = A(0, -40, 9); toW = lambda p: p\n' + src[j:]
            if who == 'mom': src = src.replace("A(.16, .11, .085)", "A(.5, .42, .38)")
            exec(compile(src, 'cat', 'exec'), ns); O = ns['OBJ']; exec("hair('bfur', *body(), FUR, .0048 if DN < .6 else .0036)", ns); s.nb = len(O); exec("mesh('head', hv, ht, SKIN, skinc(hv)); hair('hfur', *headfur(), FUR, .0034 if DN < .6 else .0026); hair('efur', *ears(), FUR, .0026); eyes(); mouthline(); whiskers()", ns); s.objs = O
            s.earl = []
        s.pos, s.rz = A(0, 0, 0), 0.
    def _place(s, v): c, n = np.cos(s.rz), np.sin(s.rz); R = A([c, -n, 0], [n, c, 0], [0, 0, 1]); return (v.reshape(-1, 3) * s.sc) @ R.T + s.pos
    def _put(s, o, kind, v): put(o, kind, s._place(v))
    def walk(s, dist, pos, head=(0, 0, 0)):
        """dist: 走过的路 (世界单位); pos: 起点"""
        s.head = head; s.pos = A(*pos); s.ns['setframe'](dist / s.sc)
    def sit(s, pos, rz, head, t, lean=0., ear=0.):
        """head = (左右转, 抬头(负), 歪头); lean = 往一边靠"""
        s.pos = A(*pos); s.rz = rz; br = .012 * np.sin(2 * np.pi * t / 2.9 + (1 if s.who == 'mom' else 0)); PV = A(0, -.22, 3.02)
        def bend(v):
            z = np.clip(v[:, 2], 0, None); w = (z / 3.1) ** 2; o = v.copy(); o[:, 0] += lean * w; o[:, 2] -= .16 * lean * lean * w
            b = br * np.exp(-((z - 1.7) / .8) ** 2); o[:, 0] += v[:, 0] * b * 1.3; o[:, 1] += (v[:, 1] - .4) * b
            k = np.exp(-((v[:, 1] + 1.15) / .35) ** 2) * (v[:, 2] < .5) * np.clip(.7 - v[:, 0], 0, 1.2); o[:, 2] += .16 * k * max(0, np.sin(1.9 * t + (0 if s.who == 'son' else 2))) ** 3; return o   # 尾巴尖轻轻抬
        R = s.ns['rotm'](head[0], head[1], head[2] + np.arctan(lean * 2 / 3.1) * .9); HP = A(.02, -.52, 3.24)
        at = bend(PV[None])[0] + R @ (HP - PV)
        for i, (kd, o, v) in enumerate(s.objs):
            q = v.reshape(-1, 3); s._put(o, kd, bend(q) if i < s.nb else (q * 1.28) @ R.T + at)
