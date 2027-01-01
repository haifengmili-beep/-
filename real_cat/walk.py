"""真实房间里走动的猫。python walk.py <输出目录> <宽> <采样> <毛量倍数> <帧号,帧号 或 起:止:步>
只渲猫和影子(透明底); 房间由 comp.py 从实拍全景里取。1 单位 = 10 厘米; 摄影机在全景拍摄点 (原点), 地面 z = -H。"""
import sys, os, warnings; warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__)); OUTD, W, SPP, DN, FR = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
src = open(HERE + '/cat.py').read(); cut = src.index('# ---------- 身体 (坐姿)'); w0 = src.index('def whiskers():'); w1 = src.index('# ---------- 镜头 / 光 / 场景'); m0 = src.index('def mouthline():')
src = src[:cut] + src[min(m0, w0):w1]; src = src.replace('OUT, VIEW, W, SPP, DN = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])', '')
i = src.index('HY = float('); j = src.index('def headfur'); src = src[:i] + 'HR = np.eye(3); HP = np.zeros(3); HS = 1.; toW = lambda p: p; CAMP = A(0, -40, 9)\n' + src[j:]
OBJ = []
src = src.replace("link(bpy.data.objects.new(name, d))\n", "OBJ.append(('m', link(bpy.data.objects.new(name, d)), v))\n").replace("link(bpy.data.objects.new(name, c)); c.materials", "OBJ.append(('h', link(bpy.data.objects.new(name, c)), P)); c.materials")
exec(compile(src, 'cat.py', 'exec')); from path import *
# ---------- 站姿身体, 腿的静止骨架 (y, z)
RF = [A(-1.16, 1.95), A(-.90, 1.22), A(-1.08, .40), A(-1.20, .08)]; RB = [A(1.18, 1.98), A(.80, 1.22), A(1.50, .62), A(1.30, .08)]; XF, XB = .235, .255
def torso(p):
    d = ell(p, (0, -1.02, 1.98), (.44, .74, .60)); d = smin(d, ell(p, (0, .15, 1.95), (.44, 1.15, .47)), .35); d = smin(d, ell(p, (0, 1.12, 2.0), (.43, .66, .54)), .3); return smin(d, cap(p, (0, -1.40, 2.20), (0, -2.02, 2.72), .41, .30), .3)
def leg(p, J, x, r, front):
    P3 = lambda q: (x, q[0], q[1]); d = cap(p, P3(J[0]), P3(J[1]), *r[0]); d = smin(d, cap(p, P3(J[1]), P3(J[2]), *r[1]), .07); d = smin(d, cap(p, P3(J[2]), (x, J[3][0], .13), *r[2]), .05); y = J[3][0] - .06
    d = smin(d, ell(p, (x, y, .095), (.135, .18, .10)), .05)
    for j in (-1.5, -.5, .5, 1.5): d = smin(d, ell(p, (x + j * .063, y - .15 + .015 * j * j, .070), (.038, .070, .068)), .018)
    return d
def legs(p, front):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    return leg(q, RF, XF, ((.24, .165), (.150, .100), (.100, .105)), 1) if front else leg(q, RB, XB, ((.36, .215), (.185, .095), (.090, .100)), 0)
def bf(p): return np.maximum(smin(smin(torso(p), legs(p, 1), .14), legs(p, 0), .16), -p[..., 2] + .004)
def segd(p, a, b): q = p[:, 1:]; ab = b - a; h = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(q - a - h[:, None] * ab, axis=1)
def weights(p):
    """每点: 属于哪条腿 (0 左前 1 右前 2 左后 3 右后) + [躯干, 大腿, 小腿, 脚] 权重"""
    back = p[:, 1] > .1; L = np.where(back, 2, 0) + (p[:, 0] > 0); W4 = np.zeros((len(p), 4))
    for b, J in ((False, RF), (True, RB)):
        k = back == b; q = p[k]; d = np.stack([segd(q, J[i], J[i + 1]) / (1.25 if i == 0 else 1) for i in range(3)], 1); w = np.exp(-(d - d.min(1, keepdims=True)) / .055); w /= w.sum(1, keepdims=True)
        t = sm(1.42, 1.98, q[:, 2] + .25 * np.maximum(0, .16 - np.abs(q[:, 0])) * 4); far = sm(.45, .85, np.abs(q[:, 1] - J[0][0] * .9)) * sm(1.15, 1.5, q[:, 2]); t = np.maximum(t, far); W4[k] = np.c_[t, w * (1 - t)[:, None]]
    return L, W4.astype('f4')
def ik(a, c, l1, l2, s):
    d = c - a; D = min(np.hypot(*d), (l1 + l2) * .998); e = d / np.hypot(*d); x = (l1 ** 2 - l2 ** 2 + D * D) / (2 * D); h = np.sqrt(max(l1 ** 2 - x * x, 0)); return a + e * x + s * h * A(-e[1], e[0]), a + e * D
def bone(r0, r1, p0, p1, x0, x1, side):
    """静止骨 r0->r1 转到 p0->p1 的仿射 (3x4)"""
    a = np.arctan2(*(p1 - p0)[::-1]) - np.arctan2(*(r1 - r0)[::-1]); c, s = np.cos(a), np.sin(a); R = A([1, 0, 0], [0, c, -s], [0, s, c]); L = np.hypot(*(r1 - r0)); u = (r1 - r0) / L; sh = np.zeros((3, 3)); sh[0, 1:] = u * (x1 - x0) / L; M = R + sh; t = A(x0, *p0) - M @ A(0, *r0); return np.c_[M, t]
def pose(t):
    """返回: 根(位置, 朝向), 四条腿的骨矩阵, 躯干位移"""
    s = V * t; pos, h = path(s); ph = s / STRIDE; c, sn = np.cos(h), np.sin(h); R = A([c, -sn, 0], [sn, c, 0], [0, 0, 1]); bob = .035 * np.sin(4 * np.pi * ph + .6); M = []
    for i, (off, x, J, y0) in enumerate(((.25, -XF, RF, 0), (.75, XF, RF, 0), (0., -XB, RB, 0), (.5, XB, RB, 0))):
        front = i < 2; u = ph - off; n = np.floor(u); f = u - n; home = J[3][0] - (.02 if front else .10)   # 落脚点钉在地板上
        foot = lambda k: path((k + off + DUTY / 2) * STRIDE - home)   # 沿路线前进 s 时, 第 k 步脚的世界位置
        def wp(k): q, hh = foot(k); return A(*q) + x * .62 * A(np.cos(hh), np.sin(hh))
        if f < DUTY: q = wp(n); z = 0.; pit = -.55 * sm(.78, 1, f / DUTY) * (1 if front else .8); lift = .0
        else: g = (f - DUTY) / (1 - DUTY); e = g * g * (3 - 2 * g); q = wp(n) * (1 - e) + wp(n + 1) * e; z = (.36 if front else .24) * np.sin(np.pi * g ** .8); pit = -1.25 * np.sin(np.pi * min(1, g * .8 + .17)) * (1 - g) ** .5 + .22 * np.sin(np.pi * g) * g
        l = R.T @ A(*(q - pos), 0); toe = A(l[1], .08 + z); cp, sp = np.cos(pit), np.sin(pit); v = J[2] - J[3]; v = A(cp * v[0] - sp * v[1], sp * v[0] + cp * v[1]); base = .12 * np.clip((toe[0] - home) / 1.0, -1, 1) * (1 if front else -.2); wr = toe + v + A(0, .05 * -np.sin(pit) * 2)
        top = J[0] + A(.16 * np.clip(toe[0] - home, -1, 1) * (1 if front else .25), bob * (1 if front else .8) + (.05 if front else .03) * (f < DUTY) * np.sin(np.pi * f / DUTY)); l1, l2 = np.hypot(*(J[1] - J[0])), np.hypot(*(J[2] - J[1]))
        d = J[2] - J[0]; side = np.sign(d[0] * (J[1] - J[0])[1] - d[1] * (J[1] - J[0])[0]); kn, wr = ik(top, wr, l1, l2, side)
        X = [x, x + (l[0] - x) * .35, x + (l[0] - x) * .8, l[0]]; M.append([bone(J[a], J[a + 1], *(((top, kn), (kn, wr), (wr, toe))[a]), X[a] - x, X[a + 1] - x, 0) for a in range(3)])
    return pos, h, R, np.array(M), bob, ph
def skin(p, L, W4, P, T):
    """P: (n,k,3) 或 (n,3); 线性混合蒙皮"""
    pos, h, R, M, bob, ph = P; q = p if p.ndim == 3 else p[:, None]; o = q.copy().astype('f4'); o[..., 2] += bob; o = o * W4[:, 0][:, None, None]
    for a in range(3):
        B = M[L, a].astype('f4'); o += W4[:, a + 1][:, None, None] * (np.einsum('nij,nkj->nki', B[:, :, :3], q.astype('f4')) + B[:, None, :, 3])
    w = W4[:, 0][:, None]; y = q[:, 0, 1][:, None]; o[..., 0] += w * (.045 * np.sin(2 * np.pi * ph - 1.1 * y + .5)); hu = .05 * np.sin(2 * np.pi * ph + np.sign(q[:, 0, 0])[:, None] * 1.57 + np.where(y < 0, .4, 2.)); o[..., 2] += w * hu * sm(.05, .3, np.abs(q[:, 0, 0]))[:, None]   # 脊柱左右摆 + 肩胛轮流耸
    o = o @ R.T.astype('f4') + A(*pos, -H).astype('f4'); return o.reshape(p.shape)
bv, bt = grid(bf, (-.75, -2.5, -.02), (.75, 2.0, 3.2), .022); nb = len(OBJ); mesh('body', bv, bt, SKIN, np.tile(A(.14, .095, .07), (len(bv), 1))); BW = weights(bv)
HS_, H0 = 1.12, A(0, -2.26, 2.98)
p = scatter(bv, bt, 1150000 * DN); hl = (p - H0) / HS_; p = p[(p[:, 2] > .012) & (bf(p) < .02) & (hf0(hl) > .0)]; n = grad(bf, p, .012); x, y, z = p.T; ax = np.abs(x); lg = sm(1.55, 1.15, z); foot = sm(.30, .12, z); ff = (foot * sm(0, .3, n[:, 2]))[:, None]; chest = sm(-1.2, -1.9, y + .5 * (z - 2.2)) * sm(1.3, 1.7, z)
fl = np.stack([x * .2, 1.0 * (1 - lg) * (1 - .75 * chest) + .12, -(.30 + 1.0 * lg + .8 * chest)], -1); fl = fl * (1 - ff) + A(0, -1, -.1) * ff; L_ = .21 + .07 * chest + .05 * sm(1.75, 1.5, z) * (1 - lg); L_ = L_ * (1 - .50 * lg) * (1 - .55 * foot); wv = .10 * wob(p, 2.6, 31)
st = sm(-.05, .45, np.sin((y + .22 * (z - 2) * np.sign(.2 - y) + wv) * 12.5)) * sm(1.45, 1.75, z) * sm(-1.75, -1.35, y); spine = sm(.10, .04, ax + wv * .3) * sm(2.2, 2.35, z) * sm(-1.6, -1.3, y); ls = sm(.0, .5, np.sin(z * 12 + wv * 5)) * lg * sm(.45, .65, z) * .85 * sm(.05, .2, ax)
bib = sm(.05, -.05, ax - .22 + wv * .4) * chest; wh = np.maximum(bib, sm(.52, .42, z + wv * .5)); bel = .55 * sm(1.66, 1.5, z) * (1 - lg); wh = np.maximum(wh, bel); ne = sm(.0, .5, np.sin((y * .8 - z * .6) * 11 + wv * 6)) * sm(-1.3, -1.6, y) * sm(.18, .3, ax) * .8; dk = np.maximum.reduce([st, spine, ls, ne])
hair('bfur', strands(p, n, fl, L_, .26, .15, .42, 20), furcol(p, dk * (1 - wh), wh, .25), FUR, .0052 if DN < .6 else .004); HW = weights(p); body_o = OBJ[nb:]
# 头 (刚体)
nh = len(OBJ); mesh('head', hv, ht, SKIN, skinc(hv)); hair('hfur', *headfur(), FUR, .0034 if DN < .6 else .0026); hair('efur', *ears(), FUR, .0026); eyes(); mouthline(); whiskers(); head_o = OBJ[nh:]
# 尾巴: 存成 (沿长度, 截面) 坐标, 每帧放回新的曲线
NT = 200; TT = np.linspace(0, 1, NT); TL = 2.65
def tail(t):
    w = 2 * np.pi * V * t / STRIDE; a = np.radians(22 + 62 * sm(0, .35, TT) + 55 * sm(.62, 1, TT) + 5 * np.sin(w * 2 - 3 * TT)); b = .22 * np.sin(w - 2.6 * TT) * sm(0, .5, TT); d = np.stack([np.sin(b), np.cos(b) * np.cos(a), np.cos(b) * np.sin(a)], -1); c = A(0, 1.60, 2.20) + np.cumsum(d, 0) * TL / NT
    sd = norm(np.cross(d, A(0, 1., 0) * .0 + np.stack([0 * a, -np.sin(a), np.cos(a)], -1))); return c, np.stack([sd, np.cross(d, sd), d], 1)
c0, F0 = tail(0.); a_ = np.linspace(0, 2 * np.pi, 16, endpoint=False); RT = .115 * (1 - .42 * TT); tv = np.stack([np.outer(RT, np.cos(a_)), np.outer(RT, np.sin(a_)), np.zeros((NT, 16))], -1).reshape(-1, 3); tk = np.repeat(np.arange(NT), 16)
i = np.arange((NT - 1) * 16).reshape(NT - 1, 16); tf = np.stack([i, np.roll(i, -1, 1), np.roll(i, -1, 1) + 16, i + 16], -1).reshape(-1, 4); nt = len(OBJ); mesh('tail', tv, tf, SKIN, np.tile(A(.1, .07, .05), (len(tv), 1)))
m = int(130000 * DN); k = rng.integers(0, NT, m); b = rng.uniform(0, 6.283, m); n = np.stack([np.cos(b), np.sin(b), 0 * b], -1); e = int(1500 * DN) + 200; k = np.r_[k, np.full(e, NT - 1)]; q = norm(rng.normal(size=(e, 3))); q[:, 2] = np.abs(q[:, 2]); n = np.r_[n, q]
off = k / NT * TL + np.r_[rng.uniform(-.01, .01, m), np.zeros(e)]; p = n * RT[k][:, None] + np.outer(off, A(0, 0, 1)); S_ = strands(p, n, np.tile(A(0, 0, 1.), (len(p), 1)), .18 * (1 - .15 * TT[k]), .34, .15, .45, 24)
s1 = S_[..., 2] / TL * NT; kk = np.clip(s1.astype(int), 0, NT - 1); S_[..., 2] -= kk / NT * TL; tu = TT[k]; hair('tfur', S_, furcol(p, np.maximum(sm(-.1, .4, np.sin(tu * 52)), sm(.84, .9, tu)), 0, .1), FUR, .0046 if DN < .6 else .0036); tail_o = OBJ[nt:]
def put(o, kind, v):
    if kind == 'm': o.data.vertices.foreach_set('co', v.astype('f').ravel()); o.data.update()
    else: o.data.points.foreach_set('position', v.astype('f').ravel()); o.data.update_tag()
def setframe(t):
    P = pose(t); pos, h, R, M, bob, ph = P; G = A(*pos, -H)
    for (kd, o, v), (L, W4) in zip(body_o, (BW, HW)): put(o, kd, skin(v, L, W4, P, t))
    ph4 = 4 * np.pi * ph; yaw, pit, rol = look(t); Rh = R @ rotm(yaw, pit + .03 * np.sin(ph4 + 1.2), rol + .02 * np.sin(ph4 / 2)); at = R @ (H0 + A(.02 * np.sin(ph4 / 2), .03 * np.sin(ph4 + 2.2), bob * .5)) + G
    for kd, o, v in head_o: put(o, kd, (v.reshape(-1, 3) @ Rh.T) * HS_ + at)
    c, F = tail(t); c = c + A(0, 0, bob); put(tail_o[0][1], 'm', (np.einsum('nj,njk->nk', tv, F[tk]) + c[tk]) @ R.T + G); put(tail_o[1][1], 'h', (np.einsum('nmj,nmjk->nmk', S_, F[kk]) + c[kk]) @ R.T + G)
# ---------- 光: 全景本身; 地面只接影子
from mathutils import Matrix
S = bpy.context.scene; cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); S.camera = cam; cam.data.sensor_fit = 'VERTICAL'
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; N, LK = w.node_tree.nodes, w.node_tree.links; bg = next(n for n in N if n.type == 'BACKGROUND'); e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(TEX + '/room.hdr'); LK.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.
d = bpy.data.meshes.new('f'); d.from_pydata([(-60, -60, -H), (60, -60, -H), (60, 60, -H), (-60, 60, -H)], [], [(0, 1, 2, 3)]); d.materials.append(mat('fl', .45, .4, col=(.50, .33, .18))); fo = link(bpy.data.objects.new('floor', d)); fo.is_shadow_catcher = True
S.render.engine = 'CYCLES'; c = S.cycles; c.samples = SPP; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.adaptive_min_samples = 6; c.max_bounces = 7; c.transmission_bounces = 7; c.glossy_bounces = 4; c.diffuse_bounces = 2; S.render.use_border = True; S.render.use_persistent_data = True; c.sample_clamp_indirect = 6; S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = W * 16 // 9
S.view_settings.view_transform = 'AgX'; S.view_settings.look = LOOK; S.view_settings.exposure = EXPO; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; os.makedirs(OUTD, exist_ok=True)
for f in (range(*map(int, FR.split(':'))) if ':' in FR else map(int, FR.split(','))):
    o = f'{OUTD}/{f:04d}.png'
    if os.path.exists(o) and not os.environ.get('FORCE'): continue
    t = f / FPS; setframe(t); R3, fov = camera(t); cam.matrix_world = Matrix(R3.tolist()).to_4x4(); cam.data.angle_y = fov
    S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = box(t)
    S.render.filepath = os.path.abspath(o[:-4] + '.part.png'); bpy.ops.render.render(write_still=True); os.rename(o[:-4] + '.part.png', o); print('ok', f, flush=True)
