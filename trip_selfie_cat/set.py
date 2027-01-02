"""场景: 墨尔本码头木台 + 灯光 + 自拍杆手机 + 丝巾。背景照片由 comp.py 合成, 这里渲透明底。"""
import os, numpy as np, bpy
from mathutils import Matrix
from cats import *
def mat(name, col, rough=.5, spec=.4, metal=0, coat=0, tex=None, scale=1., loc=(0, 0, 0), gain=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs; I['Base Color'].default_value = (*col, 1); I['Roughness'].default_value = rough; I['Specular IOR Level'].default_value = spec; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat
    if tex:
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(HERE, 'tex', tex)); im.projection = 'BOX'; im.projection_blend = .1; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; mp.inputs['Location'].default_value = loc; nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], im.inputs[0])
        bc = nt.nodes.new('ShaderNodeGamma'); bc.inputs[1].default_value = .78; hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value = gain; hs.inputs['Saturation'].default_value = .8; nt.links.new(im.outputs[0], bc.inputs[0]); nt.links.new(bc.outputs[0], hs.inputs['Color']); nt.links.new(hs.outputs[0], I['Base Color']); bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .05; nt.links.new(im.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], I['Normal'])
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
class Scarf:
    """妈妈的丝巾: 绕脖一圈 + 蝴蝶结尾巴, 随风飘。儿子是细项圈。"""
    def __init__(s, cat, col, silk):
        s.c = cat; s.silk = silk; m = mat('scarf', col, .62 if silk else .5, .35); s.n, s.k = 90, 18; s.ring = obj('ring', np.zeros((s.n * s.k, 3)), tube_mesh(s.n, s.k), m, True); s.m = m; s.t = []
        if silk:
            i = np.arange(29 * 10); q = (i // 10) * 11 + i % 10
            for _ in range(4): o = obj('tail', np.zeros((30 * 11, 3)), np.stack([q, q + 1, q + 12, q + 11], -1), m, True); b = o.modifiers.new('s', 'SOLIDIFY'); b.thickness = .012; s.t.append(o)
            s.knot = obj('knot', np.zeros((24 * 12, 3)), tube_mesh(24, 12), m, True)
        else: s.tag = obj('tag', np.zeros((24 * 12, 3)), tube_mesh(24, 12), mat('brass', (.9, .62, .22), .25, .5, 1.), True)
    def set(s, t):
        a = np.linspace(0, 2 * np.pi, s.n); silk = s.silk; rx, ry = (.56, .58) if silk else (.50, .52); C0 = A(0, -.15, 2.66); e1, e2 = A(1, 0, 0), norm(A(0, .93, .42)); C = C0 + np.outer(np.cos(a) * rx, e1) + np.outer(np.sin(a) * ry, e2)
        r = (.085 + .010 * np.sin(a * 7)) if silk else .045; v = tube(C, r, s.k).reshape(s.n, s.k, 3)
        if silk: b = np.linspace(0, 2 * np.pi, s.k, endpoint=False); f = 1 + .10 * np.sin(b * 5 + a[:, None] * 2.5); v = C[:, None] + (v - C[:, None]) * f[..., None]
        put(s.ring, 'm', s.c.bend_root(v.reshape(-1, 3)))
        K = C0 + A(.02, 0, 0) - e2 * (ry + .07) + A(0, -.03, 0); u = np.linspace(0, np.pi, 24); an = np.linspace(0, 2 * np.pi, 12, endpoint=False); rr = .095 if silk else .085; kv = np.stack([np.outer(np.sin(u), np.cos(an)) * (1.0 if silk else .9), np.outer(np.sin(u), np.sin(an)) * .8, np.outer(np.cos(u), np.ones(12)) * 1.05], -1).reshape(-1, 3) * rr + K - (A(0, 0, .10) if not silk else 0); put(s.knot if silk else s.tag, 'm', s.c.bend_root(kv))
        if silk:
            w = np.linspace(0, 1, 30)[:, None]; x = np.linspace(-1, 1, 11)[None]
            for j, o in enumerate(s.t):
                sg = (-1, 1, -1, 1)[j]
                if j < 2:   # 两片垂下来的尾巴
                    ph = t * 4.2 + j * 1.7; L = (.62, .52)[j]; W = .035 + .15 * w ** .7; X = K[0] + sg * (.05 + .22 * w) + x * W + .05 * w * np.sin(ph - 4 * w); Y = K[1] - .05 - .10 * np.sin(np.pi * w) - .04 * np.cos(x * 5 + 2 * w) * w - .07 * w * np.sin(ph * 1.1 - 5 * w + 1); Z = K[2] - L * w + .05 * w * np.sin(ph * .8)
                else:   # 蝴蝶结两个圈
                    th = w * 2 * np.pi; X = K[0] + sg * (.17 * (1 - np.cos(th))) * (1 + 0 * x); Y = K[1] - .02 - .07 * np.sin(th) + 0 * x; Z = K[2] + .03 * (1 - np.cos(th)) + x * (.03 + .065 * (1 - np.cos(th)))
                put(o, 'm', s.c.bend_root(np.stack(np.broadcast_arrays(X, Y, Z), -1).reshape(-1, 3)))
class Phone:
    def __init__(s):
        s.case = box('case', (0, 0, 0), (.31, .04, .64), mat('case', (.93, .42, .50), .35, .5, coat=.3), .06); s.scr = box('scr', (0, 0, 0), (.285, .006, .605), mat('scr', (.02, .02, .03), .08, .6, coat=1), .004); s.lens = [box('lens%d' % i, (0, 0, 0), (.065, .02, .065), mat('lens', (.03, .03, .04), .1, .6, coat=1), .02) for i in range(2)]; s.stick = obj('stick', np.zeros((20 * 14, 3)), tube_mesh(20, 14), mat('steel', (.75, .76, .78), .25, .5, 1.), True); s.grip = obj('grip', np.zeros((20 * 14, 3)), tube_mesh(20, 14), mat('grip', (.05, .05, .06), .5), True)
    def set(s, hand, at, face, tilt=0., show=True):
        """hand: 爪心; at: 手机中心; face: 屏幕朝向的点 (None = 隐藏手机只留杆)"""
        for o in (s.case, s.scr, *s.lens): o.hide_render = not show
        d = norm(at - hand); end = at - d * (.60 if show else 0); k = np.linspace(0, 1, 20)[:, None]; put(s.stick, 'm', tube(hand + (end - hand) * k, .028)); put(s.grip, 'm', tube(hand + d * (-.38 + .80 * k), .062))
        if show:
            y = norm(at - face); x = norm(np.cross(y, A(0, 0, 1))); z = np.cross(x, y); c, q = np.cos(tilt), np.sin(tilt); x, z = c * x + q * z, c * z - q * x; R = np.stack([x, y, z], 1)
            def pl(o, l): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = at + R @ A(*l); o.matrix_world = Matrix(M.tolist())
            pl(s.case, (0, 0, 0)); pl(s.scr, (0, -.041, 0)); pl(s.lens[0], (-.16, .045, .46)); pl(s.lens[1], (-.16, .045, .29))
class Set:
    def __init__(s, W, SPP):
        S = s.S = bpy.context.scene; wd2 = mat('wood2', (.4, .3, .2), .8, .2, tex='planks.jpg', scale=.11, gain=1.25)
        y = -1.95
        for i in range(8): box('pl%d' % i, (0, y + .31, -.14), (16, .305, .14), mat('wood', (.4, .3, .2), .75, .25, tex='planks.jpg', scale=.12, loc=(.37 * i, .925 - .0768 * ((i * 5 + 3) % 12), .3), gain=1.5), .03); y += .64
        box('beam', (0, -1.55, -.75), (16, .22, .46), wd2, .05)
        for x in (-5.2, 0.1, 5.4): box('post', (x, -1.5, -4.5), (.42, .42, 3.4), wd2, .08)
        s.cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(s.cam); S.camera = s.cam; s.cam.data.sensor_fit = 'VERTICAL'
        w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; N, LK = w.node_tree.nodes, w.node_tree.links; bg = next(n for n in N if n.type == 'BACKGROUND'); e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(HERE + '/tex/sky.hdr'); mp = N.new('ShaderNodeMapping'); tc = N.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = np.radians(float(os.environ.get('ENV', 150))); LK.new(tc.outputs['Generated'], mp.inputs[0]); LK.new(mp.outputs[0], e.inputs[0]); LK.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(os.environ.get('EV', .55))
        s.area((-2.6, -10, 7.5), (.3, 0, 2.4), 4.5, 1050, (1, .95, .88)); s.area((4, -9, 4), (.3, 0, 2.2), 5, 320, (.92, .96, 1.)); s.area((5, 5, 6), (0, 0, 2.6), 3, 900, (1, .80, .60)); s.area((-5, 5, 5), (0, 0, 2.6), 3, 500, (1, .86, .72))
        S.render.engine = 'CYCLES'; c = S.cycles; c.samples = SPP; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.adaptive_min_samples = 6; c.max_bounces = 6; c.transmission_bounces = 6; c.glossy_bounces = 3; c.diffuse_bounces = 2; c.sample_clamp_indirect = 5; S.render.use_persistent_data = True; S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = W * 16 // 9
        S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = float(os.environ.get('EXP', .28)); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
    def area(s, loc, at, size, e, col):
        l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = e; l.color = col; o = bpy.data.objects.new('a', l); s.S.collection.objects.link(o); R = s.look(A(*loc), A(*at)); o.matrix_world = Matrix(R.tolist()); o.visible_camera = False
    def look(s, loc, at, roll=0.):
        f = norm(at - loc); r = norm(np.cross(f, A(0, 0, 1))); u = np.cross(r, f); c, q = np.cos(roll), np.sin(roll); M = np.eye(4); M[:3, :3] = np.stack([c * r + q * u, c * u - q * r, -f], 1); M[:3, 3] = loc; return M
    def camera(s, loc, at, fov, roll=0.): s.cam.matrix_world = Matrix(s.look(A(*loc), A(*at), roll).tolist()); s.cam.data.angle_y = np.radians(fov)
    def shoot(s, path): s.S.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
