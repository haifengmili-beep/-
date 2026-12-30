"""03 妈妈假装看报纸 (15 秒): 儿子在沙发上打电话, 妈妈举着报纸偷听, 报纸却拿反了。
沙发、毯子、茶几跟猫一起渲 (影子才对), 墙和窗是一张固定背景。妈妈在左, 儿子在右。"""
from movie import *
import sets
from sets import box, lathe, quad, plant, bagmesh, sky, signimg, F, ImageFont
from mathutils import Matrix, Vector
PZ = dict(son=-.12, mom=.15); SX = .22
def rbox(p, c, h, r): q = np.abs(p - A(*c)) - (A(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def solid(f, lo, hi, h, m, name='sofa'): v, t = grid(f, lo, hi, h); return Mesh(name, v, t, m)
# ---------------------------------------------------------------- 动作
T_LOOK, T_HIDE, T_SAY, T_FLIP = 9.35, 9.72, 12.0, 13.15
def phone(t):
    P = dict(phone=1); talkon = 1 - seg(t, 9.15, 9.35); q = sin(t * 6)
    # 妈妈: 先装模作样 -> 斜眼 -> 屁股挪两下 -> 耳朵贴过去 -> 被发现 -> 缩回去举报纸挡脸 -> 把报纸转正
    h1, h2 = seg(t, 3.35, 3.7), seg(t, 4.35, 4.7); hop = sin(pi * np.clip((t - 3.35) / .35, 0, 1)) + sin(pi * np.clip((t - 4.35) / .35, 0, 1)); near = seg(t, 5.0, 5.9); hide = seg(t, T_HIDE, T_HIDE + .17); inn = 1 - hide; peek = win(t, .75, .95, 2.0, 2.15) + seg(t, 2.35, 2.55)
    x = -.475 + .045 * h1 + .045 * h2 + .02 * near; x = lerp(x, -.485, hide); ear = near * inn; shock = win(t, 6.35, 6.6, T_HIDE + .02, T_HIDE + .14); frz = seg(t, T_LOOK + .1, T_LOOK + .25)
    m = dict(t=t, pos=(x, 0, PZ['mom'] + .035 * hop), lean=.05 * (h1 + h2) * .5 * inn + .055 * ear, squash=.05 * hop * 0 + .03 * win(t, 3.66, 3.74, 3.8, 3.95) + .03 * win(t, 4.66, 4.74, 4.8, 4.95), smile=.5, hy=.05 * peek * inn + .16 * ear, ht=.05 * (h1 + h2) * inn + .17 * ear + .012 * q * ear * (1 - frz), hp=.10 * (1 - peek) * inn - .02 * ear, hoff=(.035 * ear, -.01 * ear, 0), look=(.92 * peek * inn, -.50 * (1 - peek) * inn + .10 * ear), noblink=shock > .1)
    lid = mixp((.78, -.55), (.66, -.50), peek * (1 - near)); m['lid'] = mixp(mixp(lid, (.80, -.62), near), (1.10, -.90), shock); m['mouth'] = .42 * shock * (.85 + .15 * sin(t * 3)); m['smile'] = lerp(.5, -.3, near * inn); m['ears'] = -.18 * ear
    if hide > 0:
        look2 = win(t, T_FLIP - .55, T_FLIP - .4, T_FLIP + .45, T_FLIP + .6); dn = seg(t, T_FLIP + .5, T_FLIP + .8); wd = win(t, T_SAY + .35, T_SAY + .5, T_FLIP + .6, T_FLIP + .8)
        m['lid'] = mixp(m['lid'], mixp((.80, -.56), (1.08, -.88), wd), hide); g = win(t, 10.25, 10.35, 10.75, 10.87) + win(t, 11.35, 11.5, 11.85, 12.0) + win(t, T_SAY + .1, T_SAY + .2, T_FLIP - .5, T_FLIP - .4); m['look'] = (lerp(m['look'][0], .85 * g - .55 * win(t, 11., 11.1, 11.3, 11.4), hide), lerp(m['look'][1], -.95 * look2 + .3 * win(t, 11., 11.1, 11.3, 11.4), hide)); m['hp'] = lerp(m['hp'], .10 * look2, hide); m['smile'] = 1; m['ears'] = .35 * hide * (1 - dn); m['noblink'] = t > T_SAY + .3 and t < T_FLIP + .8
        m['ht'] += .05 * sin(t * 7) * dn; m['mouth'] = max(.0, .55 * talk(t)) * win(t, T_FLIP + .8, T_FLIP + .9, 14.75, 14.9)
        if t > T_FLIP + .85: m['eyes'] = 'happy'
    else: dn = 0
    # 报纸: 中心 (世界), 转角, 平时在下巴底下, 躲的时候只露眼睛
    up = hide * (1 - .62 * dn); fl = seg(t, T_FLIP, T_FLIP + .42); cz = .765 + .205 * up - .05 * near * inn + .03 * hop; tremble = .006 * sin(t * 47) * win(t, T_HIDE + .2, T_HIDE + .4, T_FLIP - .1, T_FLIP); px = x + .02 * ear
    P['paper'] = dict(c=(px + tremble, -.435 - .03 * sin(pi * fl), cz + .010 * sin(t * 1.7)), a=pi * (1 - fl) + .03 * sin(t * 1.3) + .05 * ear, t=t, k=.65 * sin(pi * fl)); grip = 1 - win(t, T_FLIP - .10, T_FLIP + .04, T_FLIP + .34, T_FLIP + .48)
    c = A(*P['paper']['c']); pr_ = lambda i: locp(c + mixp((-.07 if i == 0 else .07, .10, -.10), ((-.292 if i == 0 else .292), .055, -.055 + .012 * sin(t * 2 + i)), grip), m['pos'], 0, m['lean']); m['hands'] = [pr_(0), pr_(1)]
    # 儿子: 打电话时轻声细语 -> 停住 -> 慢慢转头 -> 面无表情 -> 翻白眼
    tn = seg(t, T_LOOK + .1, T_LOOK + .75); cold = seg(t, 9.2, 9.6); rel = seg(t, 14.0, 14.3); s = dict(t=t, pos=(SX, 0, PZ['son']), lean=.012 * sin(t * 1.5) * talkon, hy=(.10 + .05 * sin(t * 1.1)) * (1 - tn) - .42 * tn + .16 * rel, hp=.03 * sin(t * 2.3) * talkon + .05 * tn - .02 * rel, ht=(.05 + .025 * sin(t * 1.9)) * (1 - tn), look=((.45 * sin(t * .9) + .1) * (1 - tn) - .85 * tn, (.25 + .1 * sin(t * 1.4)) * (1 - tn) - .28 * tn - .22 * win(t, T_SAY - .15, T_SAY, 13.6, 13.8)), smile=lerp(.55, -1, cold), lid=mixp((.52, -.46), (.36, -.46), cold), hands=[(-.10, -.32, .79), (.3, -.1, .9)])
    s['mouth'] = .55 * talk(t + .4) * win(t, -1, 0, 2.5, 2.6) + .55 * talk(t) * win(t, 3.3, 3.45, 5.35, 5.5) + .5 * talk(t) * win(t, 6.7, 6.85, 8.6, 8.75) + .5 * abs(sin((t - T_SAY) * 8)) * win(t, T_SAY, T_SAY + .08, 13.0, 13.1) + .3 * win(t, 9.95, 10.05, 10.25, 10.35)
    if 2.65 < t < 3.25 or 5.65 < t < 6.4: s['eyes'] = 'happy'
    rollup(s, t, 13.85, 14.5, 20, 21, 1)
    if t > 13.8: s['noblink'] = True
    P['drop'] = seg(t, 9.9, 10.3)
    # 镜头: 慢推 -> 推到妈妈脸 -> 慢慢拉回来 (不突然跳)
    z1 = seg(t, 5.2, 6.7); z2 = seg(t, 8.95, 10.25); k = z1 * (1 - z2); z = 1.0 + .10 * seg(t, 0, 5.2) + .05 * seg(t, 10.8, 14.5) - .07 * z2; z = z * (1 - k) + k * (1.92 + .05 * (t - 6.7)); return 'living', s, m, dict(zoom=z, cx=-.050 * k - .014 * seg(t, 10.8, 14.5), cy=.030 * k, pz=1.), P
# ---------------------------------------------------------------- 道具
def paperimg():
    W, H = 1500, 1040; im = Image.new('RGB', (W, H), (240, 234, 218)); d = ImageDraw.Draw(im); ink = (38, 34, 40); e = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109)
    def em(c, x, y, z): q = Image.new('RGBA', (140, 140)); ImageDraw.Draw(q).text((70, 70), c, font=e, embedded_color=True, anchor='mm'); q = q.resize((z, z), Image.LANCZOS); im.paste(q, (x - z // 2, y - z // 2), q)
    def txt(x0, y0, x1, y1):
        for y in range(y0, y1, 20): d.rectangle([x0, y, x1 - (60 if (y - y0) // 20 % 5 == 4 else 0), y + 8], fill=(150, 144, 138))
    d.rectangle([780, 40, 1460, 250], fill=(196, 36, 44)); d.text((1120, 143), '喵喵日报', font=F(158), fill=(255, 250, 238), anchor='mm'); d.text((1120, 330), '小鱼干涨价啦！', font=F(88), fill=ink, anchor='mm'); d.rectangle([790, 400, 1200, 760], fill=(150, 200, 224)); em('🐟', 995, 580, 300); txt(1230, 405, 1455, 770); txt(790, 800, 1110, 1000); txt(1140, 800, 1455, 1000)
    d.text((370, 95), '猫咪副刊', font=F(92), fill=ink, anchor='mm'); d.line([(40, 160), (710, 160)], fill=ink, width=6); txt(45, 190, 360, 520); d.rectangle([390, 190, 705, 520], fill=(248, 206, 110)); em('🧶', 548, 350, 230); d.rectangle([45, 560, 705, 800], fill=(66, 128, 110)); d.text((375, 680), '罐头半价', font=F(130), fill=(255, 246, 214), anchor='mm'); txt(45, 830, 360, 1000); txt(390, 830, 705, 1000); d.line([(745, 30), (745, 1010)], fill=(200, 192, 176), width=4); return im
class Paper:
    W, H, n, m = .31, .215, 41, 25
    def __init__(s):
        u, v = np.meshgrid(np.linspace(-1, 1, s.n), np.linspace(-1, 1, s.m)); s.u, s.v = u.ravel(), v.ravel(); i = np.arange((s.m - 1) * (s.n - 1)); q = (i // (s.n - 1)) * s.n + i % (s.n - 1); f = np.stack([q, q + 1, q + s.n + 1, q + s.n], -1); s.M = Mesh('paper', np.zeros((len(s.u), 3)), f, tmat(paperimg(), rough=.8, spec=.15)); d = s.M.d; uv = d.uv_layers.new(); idx = np.zeros(len(d.loops), 'i'); d.loops.foreach_get('vertex_index', idx); uv.data.foreach_set('uv', np.c_[(s.u + 1) / 2, (s.v + 1) / 2][idx].ravel())
    def set(s, c, a, t, k=0):
        u, v = s.u, s.v; x, z = u * s.W * (1 - .25 * k), v * s.H; ca, sa = np.cos(a), np.sin(a); X, Z = x * ca - z * sa, x * sa + z * ca   # 皱褶跟着纸走, 弯折跟着手走
        y = .085 * np.abs(u) ** 1.25 + .006 * np.sin(u * 9 + v * 4) + .004 * np.sin(v * 11 - u * 5 + t * 2) + .018 * (Z / s.H) ** 2 * np.sin(t * 2.1) * .5 + .012 * np.exp(-(v / .05) ** 2) * 0 - .05 * k * (1 - np.abs(u)); s.M.set(np.stack([X, y, Z], -1) + A(*c))
def bump(x, y, cx, r): return sum(.115 * np.exp(-((x - cx - q * r) / .085) ** 2) for q in (-1, 1)) * smooth(.12, -.02, y)
class Blanket:
    """盖在两只猫腿上的毛毯: 膝盖的鼓包跟着猫挪"""
    def __init__(s, n=1.):
        nu, nv = 121, 64; L = 1.14; u, w = np.meshgrid(np.linspace(-.86, .80, nu), np.linspace(0, L, nv)); x, w = u.ravel(), w.ravel(); s.x, s.w = x, w; i = np.arange((nv - 1) * (nu - 1)); q = (i // (nu - 1)) * nu + i % (nu - 1); f = np.stack([q, q + 1, q + nu + 1, q + nu], -1)[:, ::-1]
        def col(x, w): a = A(.93, .80, .62); b = A(.50, .36, .74); c = A(.98, .93, .84); sx, sw = np.abs(((x * 5.2) % 1) - .5) * 2, np.abs(((w * 5.2 + .2) % 1) - .5) * 2; k = (.5 * (smooth(.55, .62, sx) + smooth(.55, .62, sw)))[:, None]; o = a + (b - a) * k; l = np.maximum(smooth(.10, .05, sx), smooth(.10, .05, sw))[:, None]; return o + (c - o) * l * .8
        s.M = Mesh('blanket', np.zeros((len(x), 3)), f, mat('blk', rough=.95, attr=True, spec=.05, sheen=.3), col(x, w)); N = int(90000 * n); s.hx, s.hw = rng.uniform(-.855, .795, N), rng.uniform(.0, L, N); s.j = rng.normal(size=(N, 3)) * .006 + np.stack([wob(np.c_[s.hx, s.hw, s.hx * 0], 22, 60 + i) for i in range(3)], -1) * .007; s.hair = Hair('blkh', N, K, np.tile(.0011 * (1 - .7 * ST ** 1.5), (N, 1)), col(s.hx, s.hw) * rng.uniform(.85, 1.15, (N, 1)), furmat('blkf'))
    def surf(s, x, w, cx):
        R_ = .07; y0, yf = .22, -.36; a = y0 - yf - R_; arc = R_ * pi / 2; th = np.clip((w - a) / R_, 0, pi / 2); y = np.where(w < a, y0 - w, yf + R_ - R_ * np.sin(th)); top = .505 + .010 * np.sin(x * 9 + w * 5) + .004 * np.sin(x * 23 - w * 11); b = sum(bump(x, y, c, r) for c, r in zip(cx, (.115, .115))); b = b + .05 * np.exp(-((x - cx[0]) / .2) ** 2 - ((x - cx[0]) / .2) ** 2) * 0
        hang = np.maximum(w - a - arc, 0); z = top + b * (1 - .15 * th / (pi / 2)) - R_ * (1 - np.cos(th)) - hang; fold = (.022 * np.sin(x * 19 + 1) + .014 * np.sin(x * 41)) * smooth(0, .25, hang); return np.stack([x, y - fold - b * .35 * smooth(.3, 0, hang) * (w > a - .1), z], -1)
    def set(s, cx):
        s.M.set(s.surf(s.x, s.w, cx)); p = s.surf(s.hx, s.hw, cx); e = 1e-3; n = norm(np.cross(s.surf(s.hx, s.hw + e, cx) - p, s.surf(s.hx + e, s.hw, cx) - p)); n = np.where((n[:, 1:2] - n[:, 2:3]) > .0, -n, n); d = ST[None, :, None]; s.hair.set(p[:, None] + (n * .016)[:, None] * d + (s.j + A(0, -.004, -.008))[:, None] * d ** .8)
def furniture():
    """沙发 + 茶几 (跟猫一起渲)"""
    fab = mat('fab', (.36, .52, .56), rough=.95, spec=.05, sheen=.5); N, L = fab.node_tree.nodes, fab.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 160; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .3; bp.inputs['Distance'].default_value = .004; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    puff = lambda p, c, h, r, k=.03: rbox(p, c, h, r) - k * np.prod(np.clip(1 - ((p - A(*c)) / A(*h))[..., [0, 2]] ** 2, 0, 1), -1)
    for q in (-1, 1): solid(lambda p: puff(p, (q * .475, .37, .80), (.47, .12, .33), .085), (q * .475 - .52, .15, .40), (q * .475 + .52, .60, 1.2), .02, fab)
    solid(lambda p: rbox(p, (0, .56, .60), (1.12, .10, .46), .06), (-1.2, .4, .1), (1.2, .7, 1.12), .025, fab); solid(lambda p: rbox(p, (0, .02, .37), (.96, .36, .10), .05), (-1.0, -.4, .2), (1.0, .42, .5), .025, fab); solid(lambda p: rbox(p, (0, .05, .17), (1.0, .36, .12), .03), (-1.05, -.4, .0), (1.05, .5, .32), .025, fab)
    for q in (-1, 1): solid(lambda p: rbox(p, (q * 1.06, .08, .40), (.13, .46, .31), .09), (q * 1.06 - .16, -.45, .05), (q * 1.06 + .16, .6, .75), .02, fab)
    # 抱枕
    cu = mat('cu', (.95, .72, .30), rough=.9, sheen=.4); o = solid(lambda p: rbox(p, (0, 0, 0), (.20, .055, .20), .05) - .045 * np.prod(np.clip(1 - (p[..., [0, 2]] / .2) ** 2, 0, 1), -1), (-.25, -.15, -.25), (.25, .15, .25), .013, cu).o; o.location = (.80, .16, .70); o.rotation_euler = (-.25, .35, -.25)
    # 茶几: 橘子盘, 茶杯, 薯片, 遥控器
    wd = mat('tb', (.60, .36, .18), rough=.35, coat=.3); solid(lambda p: rbox(p, (0, -1.22, .07), (1.1, .30, .110), .025), (-1.15, -1.56, -.06), (1.15, -.88, .20), .012, wd); Z = .181
    pl = mat('plate', (.95, .94, .92), rough=.2, coat=.6); obj(lathe([(0, .012), (.07, .012), (.15, .035), (.155, .040), (.15, .045), (.07, .022), (0, .022)], pl, 48), (-.40, -1.18, Z)); r = .052; om = mat('or', (.97, .42, .03), rough=.4, spec=.5, sss=.1); od = lathe([(1e-4, r * .9)] + [(r * sin(a), r * .93 * np.cos(a)) for a in np.linspace(.15, pi - .02, 16)], om, 24); gm = mat('om', (.10, .30, .06), rough=.5)
    for i, (x, y, z) in enumerate([(-.055, .02, 0), (.055, .02, 0), (0, -.06, 0), (0, .10, .0), (0, .01, .075)]): obj(od, (-.40 + x, -1.18 + y, Z + .07 + z), i, 1, .2 * (i - 2)); obj(lathe([(0, .008), (.008, .004), (.009, 0)], gm, 8), (-.40 + x, -1.18 + y, Z + .115 + z))
    mg = mat('mug', (.86, .30, .34), rough=.25, coat=.5); obj(lathe([(0, 0), (.040, 0), (.044, .01), (.046, .10), (.041, .10), (.038, .015), (0, .015)], mg, 40), (.42, -1.20, Z)); u = np.linspace(-1.35, 1.35, 15); Mesh('h', tube(np.stack([.42 + .042 + .030 * np.cos(u), u * 0 - 1.20, Z + .052 + .032 * np.sin(u)], -1), .0065, 8), tubef(15, 8), mg); obj(lathe([(0, .088), (.0415, .088)], mat('tea', (.42, .18, .05), rough=.05), 24), (.42, -1.20, Z))
    p = obj(bagmesh(tmat(label(*SN[1], 600, 800), rough=.28, spec=.6, coat=.35)), (.13, -1.30, Z + .03), .5, .85); p.rotation_euler = (-1.40, 0, .5)
class Props:
    def __init__(s, n=1.):
        furniture(); s.paper, s.blk = Paper(), Blanket(n); bk = mat('phb', (.16, .20, .34), rough=.22, coat=.6); v, f = grid(lambda p: rbox(p, (0, 0, 0), (.044, .0075, .090), .007) if 0 else np.maximum(np.maximum(rbox(p * A(1, 0, 1), (0, 0, 0), (.044, 1, .090), .014), np.abs(p[..., 1]) - .0075), -9), (-.06, -.02, -.105), (.06, .02, .105), .0035); s.ph = Mesh('phone', v, f, bk).o
        cm = mat('cam', (.05, .05, .07), rough=.1, coat=1); gd = mat('pw', (.96, .80, .36), rough=.4)
        for o in [box(cm, (-.018, -.0095, .062), (.040, .005, .040), .003)] + [box(mat('l', (.5, .55, .65), rough=.1), (-.018 + a * .009, -.0125, .062 + a * .009), (.011, .003, .011)) for a in (-1, 1)] + [obj(lathe([(0, .002), (r, .002), (r, 0)], gd, 20), (x, -.0076, z), 0, 1, pi / 2) for x, z, r in ((0, -.028, .015), (-.017, -.008, .0065), (-.006, .002, .0065), (.007, .002, .0065), (.018, -.008, .0065))]: o.parent = s.ph
    def place(s, son, S, P):
        """先摆好头, 手机贴着脸, 手再去握; drop=1 时手机从耳边放下来一点"""
        k = P['drop']; son.pose(**S); c = lerp(A(1.06, -.70, -.20), A(1.36, -.62, -.62), k); n = norm(A(.50, -.86, 0)); up = norm(A(.16, .22, 1.) if k < .01 else lerp(A(.16, .22, 1.), A(.45, .0, 1.), k)); X = norm(np.cross(n, up)); X = -X; Z = norm(np.cross(X, -n)); o = son.head(np.array([c, c + X, c - n, c + Z])); ax = [norm(o[i] - o[0]) for i in (1, 2, 3)]; M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2] = ax[0], ax[1], ax[2]; M[:3, 3] = o[0]
        if np.linalg.det(M[:3, :3]) < 0: M[:3, 0] *= -1
        s.ph.matrix_world = Matrix(M.tolist()) @ Matrix.Scale(1.25, 4); h = o[0] - ax[1] * .022 - ax[2] * .085 ; S['hands'][1] = locp(h, S['pos'], 0, S.get('lean', 0)); s.paper.set(**P['paper'])
    def blanket(s, S, M): s.blk.set((M['pos'][0], S['pos'][0]))
# ---------------------------------------------------------------- 背景: 墙 窗 灯 画 书架
def living():
    sky(-2.6, e=1.0); Y = 2.3; pk = mat('wall', (.86, .70, .60), rough=.9); cream = mat('cr', (.95, .92, .86), rough=.5); wd = mat('wd', (.55, .33, .17), rough=.45); H = 3.1; X0, X1 = -2.4, 2.4; a, b, z0, z1 = -1.12, -.12, .95, 2.35
    for v in (((X0, 0), (a, 0), (a, H), (X0, H)), ((b, 0), (X1, 0), (X1, H), (b, H)), ((a, 0), (b, 0), (b, z0), (a, z0)), ((a, z1), (b, z1), (b, H), (a, H))): quad([(x, Y, z) for x, z in v], pk)
    for q in (X0, X1): quad([(q, -8, 0), (q, Y, 0), (q, Y, H), (q, -8, H)], pk)
    quad([(X0, -8, 0), (X1, -8, 0), (X1, Y, 0), (X0, Y, 0)], tmat(tile((178, 120, 72), (140, 90, 52), 6, var=8), rough=.35, rep=(3, 6))); quad([(X0, Y, H), (X1, Y, H), (X1, -1, H), (X0, -1, H)], cream); box(cream, (0, Y - .02, .06), (4.8, .04, .12))
    for x in (a, (a + b) / 2, b): box(cream, (x, Y - .01, (z0 + z1) / 2), (.05, .10, z1 - z0 + .05))
    for z in (z0, 1.80, z1): box(cream, ((a + b) / 2, Y - .01, z), (b - a, .09, .05))
    box(cream, ((a + b) / 2, Y - .10, z0 - .03), (b - a + .24, .24, .05), .01)
    for i, x in enumerate((-2.6, -1.1, .3)): tree(x, 8.5 + i, .95)
    quad([(-30, 3, -.8), (30, 3, -.8), (30, 60, -.8), (-30, 60, -.8)], mat('gr', (.25, .45, .14), rough=.9))
    cu = mat('curt', (.96, .82, .62), rough=.9, sheen=.3); n = nn = 60
    for q, x0 in ((-1, a - .30), (1, b - .10)):
        u = np.linspace(0, 1, n); V = []; [V.append((x0 + .40 * w, Y - .13 + .035 * sin(w * 40), z)) for z in (2.52, .55) for w in u]; Mesh('cu', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], cu)
    r = lathe([(.014, 0), (.014, 1.9)], wd, 12); obj(r, (a - .42, Y - .13, 2.54), 0, 1, 0, pi / 2)
    # 右边: 挂画 + 书架 + 落地灯
    def pic(x, z, w, h, e, c): im = Image.new('RGB', (600, int(600 * h / w)), c); q = Image.new('RGBA', (140, 140)); ImageDraw.Draw(q).text((70, 70), e, font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109), embedded_color=True, anchor='mm'); q = q.resize((360, 360), Image.LANCZOS); im.paste(q, (120, im.size[1] // 2 - 180), q); box(wd, (x, Y - .03, z), (w + .07, .04, h + .07), .008); box(cream, (x, Y - .055, z), (w, .01, h), 0, tmat(im, rough=.5))
    pic(.52, 2.10, .34, .42, '🐱', (250, 214, 150)); pic(.94, 2.18, .30, .30, '🐾', (176, 214, 206)); pic(.93, 1.80, .30, .24, '🐟', (240, 178, 170)); box(wd, (.75, Y - .13, 1.42), (1.15, .24, .035), .006)
    x = .24; bc = [(.75, .22, .20), (.20, .42, .46), (.93, .70, .28), (.90, .86, .78), (.36, .30, .50), (.40, .58, .36)]
    while x < .82: w = R.uniform(.028, .05); h = R.uniform(.17, .25); box(mat('bk', bc[int(R.integers(6))], rough=.6), (x + w / 2, Y - .13, 1.44 + h / 2), (w * .94, .15, h)); x += w
    plant(1.02, Y - .13, .42); [setattr(o, 'location', (o.location.x, o.location.y, 1.435)) for o in bpy.data.objects if abs(o.location.x - 1.02) < 1e-4 and abs(o.location.y - Y + .13) < 1e-4]
    sh = mat('shade', (1, .86, .62), rough=.8, emit=1.6); obj(lathe([(.012, 0), (.012, 1.55)], mat('br', (.60, .42, .20), rough=.3), 12), (1.28, 1.5, 0)); obj(lathe([(.21, 1.45), (.13, 1.78)], sh, 40), (1.28, 1.5, 0)); plant(-1.42, 1.55, 1.35)
    area((0, -2.5, 2.9), (0, 1.5, 1.2), 2.5, 90, (1, .93, .84)); area((1.28, 1.2, 1.9), (.8, 2.3, 1.6), .3, 9, (1, .75, .45))
from sets import tree, tile, R
sets.SETS['living'] = living
