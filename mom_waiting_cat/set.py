"""场景: 桌面 + 灯光(早/午/傍晚/夜/想象/回忆) + 手机、饭碗、相框、电脑、退热贴、眼泪、丝巾。房间照片由 comp.py 合成, 这里渲透明底。"""
import os, numpy as np, bpy
from mathutils import Matrix
from cats import *
def mat(name, col, rough=.5, spec=.4, metal=0, coat=0, tex=None, scale=1., gain=1., emit=0, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs; I['Base Color'].default_value = (*col, 1); I['Roughness'].default_value = rough; I['Specular IOR Level'].default_value = spec; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Transmission Weight'].default_value = trans
    if trans: I['IOR'].default_value = 1.33
    if emit: I['Emission Color'].default_value = (*col, 1); I['Emission Strength'].default_value = emit
    if tex:
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(HERE, 'tex', tex)); im.projection = 'BOX'; im.projection_blend = .1; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], im.inputs[0]); hs = nt.nodes.new('ShaderNodeMixRGB'); hs.blend_type = 'MULTIPLY'; hs.inputs[0].default_value = 1; hs.inputs[2].default_value = (*[c * gain for c in col], 1); nt.links.new(im.outputs[0], hs.inputs[1]); nt.links.new(hs.outputs[0], I['Base Color'])
    return m
def obj(name, v, f, m, smooth=False):
    d = bpy.data.meshes.new(name); d.from_pydata(np.asarray(v).tolist(), [], [list(map(int, q)) for q in f]); d.materials.append(m); d.update()
    if smooth: d.shade_smooth()
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); return o
def box(name, c, h, m, bev=.05):
    v = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * A(*h); o = obj(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m); o.location = c
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4
    return o
def tube_mesh(n, k): i = np.arange((n - 1) * k).reshape(n - 1, k); return np.stack([i, np.roll(i, -1, 1), np.roll(i, -1, 1) + k, i + k], -1).reshape(-1, 4)
def tube(C, r, k=14):
    T = norm(np.gradient(C, axis=0)); u = norm(np.cross(T, A(.3, .2, 1.))); w = np.cross(T, u); a = np.linspace(0, 2 * np.pi, k, endpoint=False); r = np.broadcast_to(r, len(C)); return (C[:, None] + r[:, None, None] * (np.cos(a)[:, None] * u[:, None] + np.sin(a)[:, None] * w[:, None])).reshape(-1, 3)
def lathe(name, prof, c, m, k=64):
    p = np.array(prof); a = np.linspace(0, 2 * np.pi, k, endpoint=False); v = np.stack([p[:, 0, None] * np.cos(a), p[:, 0, None] * np.sin(a), np.broadcast_to(p[:, 1, None], (len(p), k))], -1).reshape(-1, 3); o = obj(name, v, tube_mesh(len(p), k), m, True); o.location = c; return o
def ball(name, m, n=20, k=16): return obj(name, np.zeros((n * k, 3)), tube_mesh(n, k), m, True)
def ballv(n=20, k=16): u = np.linspace(.001, np.pi - .001, n); a = np.linspace(0, 2 * np.pi, k, endpoint=False); return np.stack([np.outer(np.sin(u), np.cos(a)), np.outer(np.sin(u), np.sin(a)), np.outer(np.cos(u), np.ones(k))], -1).reshape(-1, 3)
class Scarf:
    """妈妈的丝巾: 绕脖一圈 + 蝴蝶结; 儿子是细项圈 + 小铜牌。"""
    def __init__(s, cat, col, silk):
        s.c = cat; s.silk = silk; m = mat('scarf', col, .62 if silk else .5, .35); s.n, s.k = 90, 18; s.ring = obj('ring', np.zeros((s.n * s.k, 3)), tube_mesh(s.n, s.k), m, True); s.t = []
        if silk:
            i = np.arange(29 * 10); q = (i // 10) * 11 + i % 10
            for _ in range(4): o = obj('tail', np.zeros((30 * 11, 3)), np.stack([q, q + 1, q + 12, q + 11], -1), m, True); b = o.modifiers.new('s', 'SOLIDIFY'); b.thickness = .012; s.t.append(o)
            s.knot = obj('knot', np.zeros((24 * 12, 3)), tube_mesh(24, 12), m, True)
        else: s.knot = obj('tag', np.zeros((24 * 12, 3)), tube_mesh(24, 12), mat('brass', (.9, .62, .22), .25, .5, 1.), True)
        s.all = [s.ring, s.knot, *s.t]
    def set(s, t):
        a = np.linspace(0, 2 * np.pi, s.n); silk = s.silk; rx, ry = (.56, .58) if silk else (.50, .52); C0 = A(0, -.15, 2.66); e1, e2 = A(1, 0, 0), norm(A(0, .93, .42)); C = C0 + np.outer(np.cos(a) * rx, e1) + np.outer(np.sin(a) * ry, e2)
        r = (.085 + .010 * np.sin(a * 7)) if silk else .045; v = tube(C, r, s.k).reshape(s.n, s.k, 3)
        if silk: b = np.linspace(0, 2 * np.pi, s.k, endpoint=False); f = 1 + .10 * np.sin(b * 5 + a[:, None] * 2.5); v = C[:, None] + (v - C[:, None]) * f[..., None]
        put(s.ring, 'm', s.c.bend_root(v.reshape(-1, 3)))
        K = C0 + A(.02, 0, 0) - e2 * (ry + .07) + A(0, -.03, 0); u = np.linspace(0, np.pi, 24); an = np.linspace(0, 2 * np.pi, 12, endpoint=False); rr = .095 if silk else .085; kv = np.stack([np.outer(np.sin(u), np.cos(an)), np.outer(np.sin(u), np.sin(an)) * .8, np.outer(np.cos(u), np.ones(12)) * 1.05], -1).reshape(-1, 3) * rr + K - (A(0, 0, .10) if not silk else 0); put(s.knot, 'm', s.c.bend_root(kv))
        if silk:
            w = np.linspace(0, 1, 30)[:, None]; x = np.linspace(-1, 1, 11)[None]
            for j, o in enumerate(s.t):
                sg = (-1, 1, -1, 1)[j]
                if j < 2: ph = t * 1.2 + j * 1.7; L = (.62, .52)[j]; W = .035 + .15 * w ** .7; X = K[0] + sg * (.05 + .20 * w) + x * W + .015 * w * np.sin(ph - 4 * w); Y = K[1] - .05 - .10 * np.sin(np.pi * w) - .04 * np.cos(x * 5 + 2 * w) * w; Z = K[2] - L * w
                else: th = w * 2 * np.pi; X = K[0] + sg * (.17 * (1 - np.cos(th))) * (1 + 0 * x); Y = K[1] - .02 - .07 * np.sin(th) + 0 * x; Z = K[2] + .03 * (1 - np.cos(th)) + x * (.03 + .065 * (1 - np.cos(th)))
                put(o, 'm', s.c.bend_root(np.stack(np.broadcast_arrays(X, Y, Z), -1).reshape(-1, 3)))
class Tears:
    """一边一颗泪珠 + 泪痕, 贴着脸颊的毛往下滑。k = (左, 右) 0..1 进度, 0 = 没有"""
    def __init__(s, cat):
        s.c = cat; m = mat('tear', (.82, .92, 1.), .04, .8, trans=.8, coat=1, emit=.22); s.m = m; of = cat.g['onface']; z = np.linspace(-.065, -.30, 30); s.path = []
        for sg in (-1, 1):
            x = sg * (.165 + .035 * np.sin(np.linspace(0, np.pi, 30)) + .02 * np.linspace(0, 1, 30)); p = of(x, z); n = cat.g['grad'](cat.g['hf0'], p); s.path.append(p + n * (.030 + .012 * sm(0, .25, np.linspace(0, 1, 30)))[:, None])
        s.b = [ball('bead', m) for _ in range(2)]; s.st = [obj('streak', np.zeros((30 * 10, 3)), tube_mesh(30, 10), m, True) for _ in range(2)]; s.all = s.b + s.st
    def set(s, k):
        for i in (0, 1):
            v = k[i]; s.b[i].hide_render = s.st[i].hide_render = v <= .01
            if v <= .01: continue
            P = s.path[i]; u = min(v, 1) * 29; j = int(min(u, 28)); c = P[j] + (P[j + 1] - P[j]) * (u - j); r = .040 * min(1, v * 6); b = ballv(); b[:, 2] = b[:, 2] * 1.35 + .35 * (b[:, 2] > 0) * b[:, 2] ** 2
            put(s.b[i], 'm', s.c.head_at(c + b * r)); q = np.linspace(0, u, 30); C = np.stack([np.interp(q, np.arange(30), P[:, a]) for a in range(3)], -1); put(s.st[i], 'm', s.c.head_at(tube(C + np.linspace(0, 1e-4, 30)[:, None], .0095 * np.linspace(.6, 1, 30), 10)))
class Phone:
    def __init__(s, col):
        g = mat('scr', (.75, .88, 1.), .2, .6, emit=.7); s.p = [(box('case', (0, 0, 0), (.33, .035, .68), mat('case', col, .35, .5, coat=.3), .06), (0, 0, 0)), (box('scr', (0, 0, 0), (.305, .006, .645), g, .004), (0, -.036, 0))] + [(box('lens', (0, 0, 0), (.06, .02, .06), mat('lens', (.03, .03, .04), .1, .6, coat=1), .02), (-.18, .04, z)) for z in (.50, .34)]; s.all = [o for o, _ in s.p]
    def set(s, at, face, roll=0.):
        """屏幕朝向 face"""
        y = norm(at - face); x = norm(np.cross(y, A(0, 0, 1))); z = np.cross(x, y); c, q = np.cos(roll), np.sin(roll); x, z = c * x + q * z, c * z - q * x; R = np.stack([x, y, z], 1)
        for o, l in s.p: M = np.eye(4); M[:3, :3] = R; M[:3, 3] = at + R @ A(*l); o.matrix_world = Matrix(M.tolist())
    def flat(s, at, a):   # 屏幕朝下扣在桌上
        s.set(at, at + A(np.sin(a) * .001, np.cos(a) * .001, -1.))
MOODS = {  # 环境强度/颜色, 主光, 补光, 左轮廓, 右轮廓 (能量, 颜色), 手机光
    'morning': (.75, (1, .98, .95), (1000, (1, .93, .80)), (300, (.92, .96, 1)), (500, (1, .9, .78)), (900, (1, .92, .8)), 0),
    'noon':    (.85, (1, 1, 1), (900, (1, .98, .94)), (420, (.95, .98, 1)), (400, (1, 1, 1)), (700, (1, .97, .9)), 0),
    'dusk':    (.40, (1, .72, .50), (560, (1, .60, .32)), (110, (.75, .7, 1)), (300, (1, .55, .35)), (1500, (1, .50, .22)), 6),
    'night':   (.13, (.55, .68, 1), (130, (.7, .78, 1)), (60, (.5, .62, 1)), (620, (1, .62, .32)), (420, (.42, .58, 1)), 46),
    'city':    (.16, (.75, .78, 1), (260, (1, .80, .58)), (70, (.55, .65, 1)), (700, (.55, .5, 1)), (700, (1, .55, .35)), 22),
    'sick':    (.20, (.62, .80, 1), (150, (.62, .82, 1)), (70, (.5, .7, 1)), (240, (.5, .75, 1)), (420, (.55, .8, 1)), 0),
    'rain':    (.16, (.6, .72, 1), (110, (.6, .75, 1)), (50, (.5, .6, 1)), (900, (1, .68, .35)), (500, (.45, .6, 1)), 0),
    'alone':   (.10, (.6, .7, 1), (40, (.55, .68, 1)), (30, (.5, .6, 1)), (150, (.5, .6, 1)), (800, (.62, .78, 1)), 0),
    'car':     (.10, (.6, .7, 1), (60, (.6, .7, 1)), (40, (.5, .6, 1)), (400, (1, .6, .3)), (400, (.5, .6, 1)), 0),
    'panic':   (.12, (.6, .6, 1), (90, (.7, .7, 1)), (80, (1, .35, .3)), (700, (1, .30, .25)), (500, (.45, .5, 1)), 40),
    'memory':  (.80, (1, .86, .64), (1000, (1, .83, .55)), (330, (1, .88, .72)), (900, (1, .78, .45)), (1700, (1, .74, .38)), 0),
    'hope':    (.22, (.9, .85, .9), (220, (1, .82, .62)), (90, (.8, .8, 1)), (800, (1, .68, .36)), (500, (1, .7, .45)), 60)}
class Set:
    def __init__(s, W, SPP):
        S = s.S = bpy.context.scene; s.G = {}; G = s.G
        G['table'] = [box('table', (0, -1.2, -.16), (9, 3.6, .16), mat('wood', (1., .74, .52), .42, .4, coat=.15, tex='planks.jpg', scale=.10, gain=.85), .06)]
        G['desk'] = [box('desk', (0, -1.2, -.16), (9, 3.6, .16), mat('desk', (.055, .045, .05), .25, .5, coat=.5), .06)]
        sm_ = mat('street', (.55, .55, .6), .22, .6, coat=.6, tex='planks.jpg', scale=.0, gain=.1); nt = sm_.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 7; nz.inputs['Detail'].default_value = 6; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .1
        for q, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (-6.5, 1.5, 1., 0.)): mr.inputs[q].default_value = v
        for p, q in ((tc.outputs['Object'], sx.inputs[0]), (sx.outputs[1], mr.inputs[0]), (mr.outputs[0], b.inputs['Alpha']), (tc.outputs['Object'], nz.inputs['Vector']), (nz.outputs[0], bp.inputs['Height']), (bp.outputs[0], b.inputs['Normal'])): nt.links.new(p, q)
        G['street'] = [box('street', (0, 6, -.16), (40, 14, .16), sm_, 0)]
        white = mat('china', (.86, .85, .82), .18, .5, coat=.6); blue = mat('blue', (.10, .22, .50), .2, .5, coat=.6)
        SB = .74; bowl = [(.0, .05), (.28, .05), (.30, .0), (.34, .0), (.34, .06), (.55, .22), (.70, .46), (.735, .56), (.71, .56), (.66, .44), (.5, .24), (.0, .14)]; c = (-1.12, -1.75, 0)
        G['meal'] = [lathe('bowl', bowl, c, white), lathe('rim', [(.700, .44), (.735, .53), (.742, .53), (.712, .44)], c, blue)]; dm = mat('dump', (.90, .80, .62), .42, .4); r = np.random.default_rng(4)
        for i in range(9):   # 一碗饺子
            a = i * 2.4; q = (.40 if i < 6 else .14) * (1 if i else .3); b = ballv(24, 24); x, y, z = b.T; e = np.maximum(0, -np.abs(y) * 6 + .9) * (z > 0); v = np.stack([x * .25 * (1 - .15 * z), y * .12 + .05 * x * x, z * .12 + e * .05 * (1 + .25 * np.sin(x * 16))], -1); th = a + 1.2; v[:, :2] = v[:, :2] @ A([np.cos(th), np.sin(th)], [-np.sin(th), np.cos(th)]); o = obj('d', v, tube_mesh(24, 24), dm, True); o.location = (c[0] + q * np.cos(a), c[1] + q * np.sin(a), .47 + .08 * (i >= 6)); G['meal'].append(o)
        for o in G['meal']: o.scale = (SB,) * 3; o.location = A(*c) + (A(*o.location) - A(*c)) * SB
        G['frame'] = [box('fr', (0, 0, 0), (.62, .05, .76), mat('frw', (.42, .22, .10), .4, .4, coat=.3), .03), box('mt', (0, 0, 0), (.54, .01, .68), mat('mt', (.9, .88, .84), .7), 0)]; ph = os.path.join(HERE, 'tex', 'kitten.jpg')
        if os.path.exists(ph):
            m = bpy.data.materials.new('pic'); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(ph); nt.links.new(im.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .3
            o = obj('pic', [(-.47, 0, -.61), (.47, 0, -.61), (.47, 0, .61), (-.47, 0, .61)], [(0, 1, 2, 3)], m); uv = o.data.uv_layers.new(); [setattr(uv.data[i], 'uv', q) for i, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; G['frame'].append(o)
        for o, y in zip(G['frame'], (0, -.045, -.06)):
            M = np.eye(4); R = R_((0, 0, 1), -.35) @ R_((1, 0, 0), -.20); M[:3, :3] = R * .80; M[:3, 3] = A(1.33, .30, .62) + R @ A(0, y * .8, 0); o.matrix_world = Matrix(M.tolist())
        sil = mat('sil', (.55, .56, .60), .3, .5, .9); G['laptop'] = [box('lb', (-1.5, -1.9, .05), (1.15, .75, .04), sil, .03), box('ls', (0, 0, 0), (1.15, .03, .74), sil, .03)]; M = np.eye(4); M[:3, :3] = R_((1, 0, 0), .30); M[:3, 3] = (-1.5, -2.85, .78); G['laptop'][1].matrix_world = Matrix(M.tolist())
        G['mug'] = [lathe('mug', [(0, .03), (.25, .0), (.27, .05), (.27, .62), (.25, .62), (.24, .1), (0, .08)], (1.75, -1.7, 0), mat('mugm', (.75, .16, .12), .25, .5, coat=.5)), lathe('cof', [(.24, .50), (0.001, .50)], (1.75, -1.7, 0), mat('cofm', (.05, .022, .01), .08, .6))]
        G['patch'] = [obj('patch', np.zeros((15 * 9, 3)), [(j * 15 + i, j * 15 + i + 1, j * 15 + i + 16, j * 15 + i + 15) for j in range(8) for i in range(14)], mat('patchm', (.30, .62, .95), .35, .4, coat=.3), True)]; b = G['patch'][0].modifiers.new('s', 'SOLIDIFY'); b.thickness = .03
        s.cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(s.cam); S.camera = s.cam; s.cam.data.sensor_fit = 'VERTICAL'
        w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; N, LK = w.node_tree.nodes, w.node_tree.links; s.bg = next(n for n in N if n.type == 'BACKGROUND'); e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(HERE + '/tex/lythwood_room.hdr'); mp = N.new('ShaderNodeMapping'); tc = N.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = np.radians(150); s.tint = N.new('ShaderNodeMixRGB'); s.tint.blend_type = 'MULTIPLY'; s.tint.inputs[0].default_value = 1; LK.new(tc.outputs['Generated'], mp.inputs[0]); LK.new(mp.outputs[0], e.inputs[0]); LK.new(e.outputs[0], s.tint.inputs[1]); LK.new(s.tint.outputs[0], s.bg.inputs[0])
        s.L = [s.area(*q) for q in (((-3.2, -9, 7.5), (0, 0, 2.4), 4.5), ((4.5, -9, 4), (0, 0, 2.2), 5), ((-5, 5, 5.5), (0, 0, 2.8), 3), ((5, 5, 6), (0, 0, 2.8), 3))]; s.glow = s.area((0, -2, 1), (0, 0, 3), .7); s.glow2 = s.area((0, -2, 1), (0, 0, 3), .7); s.faces = bpy.data.collections.new('faces'); s.glow.light_linking.receiver_collection = s.faces; s.head = s.area((1.5, -14, 2.2), (0, 0, 2.2), 1.2)
        S.render.engine = 'CYCLES'; c = S.cycles; c.samples = SPP; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .1; c.adaptive_min_samples = 3; c.max_bounces = 5; c.transmission_bounces = 4; c.glossy_bounces = 2; S.cycles_curves.subdivisions = 1; c.diffuse_bounces = 2; c.sample_clamp_indirect = 5; S.render.use_persistent_data = True; S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = W * 16 // 9
        S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .28; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
    def mood(s, name, glow=None, head=0., head_x=1.5):
        e, tint, *L, g = MOODS[name]; s.bg.inputs[1].default_value = e; s.tint.inputs[2].default_value = (*tint, 1)
        for o, (en, col) in zip(s.L, L): o.data.energy = en; o.data.color = col
        s.glow.hide_render = glow is None or g == 0; s.glow2.hide_render = s.glow.hide_render; s.glow.data.energy = g * .8; s.glow2.data.energy = g * .025; s.glow.data.color = s.glow2.data.color = (.72, .86, 1.)
        if glow is not None: s.glow.matrix_world = s.glow2.matrix_world = Matrix(s.look(glow[0], glow[1]).tolist())
        s.head.hide_render = bool(head <= 0); s.head.data.energy = max(head, .001); s.head.data.color = (1, .97, .9); s.head.matrix_world = Matrix(s.look(A(head_x, -14, 2.2), A(0, 0, 2.3)).tolist())
    def show(s, names):
        for k, v in s.G.items():
            for o in v: o.hide_render = k not in names
    def setpatch(s, cat):
        u, v = [q.ravel() for q in np.meshgrid(np.linspace(-1, 1, 15), np.linspace(-1, 1, 9))]; x = u * .20; z = .215 + v * .055 - .02 * u * u; p = cat.g['onface'](x, z); n = cat.g['grad'](cat.g['hf0'], p); put(s.G['patch'][0], 'm', cat.head_at(p + n * .055))
    def area(s, loc, at, size):
        l = bpy.data.lights.new('a', 'AREA'); l.size = size; o = bpy.data.objects.new('a', l); s.S.collection.objects.link(o); o.matrix_world = Matrix(s.look(A(*loc), A(*at)).tolist()); o.visible_camera = False; return o
    def look(s, loc, at, roll=0.):
        f = norm(at - loc); r = norm(np.cross(f, A(0, 0, 1))); u = np.cross(r, f); c, q = np.cos(roll), np.sin(roll); M = np.eye(4); M[:3, :3] = np.stack([c * r + q * u, c * u - q * r, -f], 1); M[:3, 3] = loc; return M
    def camera(s, loc, at, fov, roll=0.): s.cam.matrix_world = Matrix(s.look(A(*loc), A(*at), roll).tolist()); s.cam.data.angle_y = np.radians(fov)
    def shoot(s, path): s.S.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
