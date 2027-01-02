"""《带妈妈看极光》 分镜 + 渲猫。python film.py <输出目录> <宽> <采样> <毛量> <帧号表>"""
import sys, os, numpy as np
from sky import look_at, ss, flat
FPS, DUR = 24, 15.; A = lambda *v: np.array(v, 'f8'); CUT = (4.5, 8.75)
AZ = {'A': 176, 'B': 236, 'C': 152}; CAMH = {'A': 6.2, 'B': 2.6, 'C': 2.9}; V = 4.0
def shot(t): return 'A' if t < CUT[0] else 'B' if t < CUT[1] else 'C'
def cam(t):
    s = shot(t); w = lambda a, f, p=0: a * np.sin(f * t + p)
    if s == 'A': return look_at(np.radians(w(.25, 1.1)), np.radians(-1.5 + w(.2, 1.5, 1))), np.radians(54)
    if s == 'B': u = (t - CUT[0]) / (CUT[1] - CUT[0]); return look_at(np.radians(w(.2, 1.)), np.radians(4.3 + w(.15, 1.3, 1))), np.radians(36 - 3 * u)
    u = ss(CUT[1], DUR, t); return look_at(np.radians(0), np.radians(14 + 4 * u)), np.radians(64 + 3 * u)
def acts(t):
    """每只猫: 位置/朝向/头/靠"""
    s = shot(t); g = -CAMH[s]
    if s == 'A':
        d = V * t; n = ss(1.0, 1.5, t) * (1 - ss(2.5, 3.0, t)); m = ss(1.5, 2.0, t) * (1 - ss(2.9, 3.4, t)); up = ss(3.1, 3.9, t)
        return dict(son=dict(d=d, pos=(-1.35, 31, g - .12), head=(.62 * n, .02 - .30 * up, 0)), mom=dict(d=d + .9, pos=(1.2, 32.0, g - .12), head=(-.62 * m, .04 - .26 * m - .34 * up, .05 * m)))
    if s == 'B':
        q = t - CUT[0]; up = ss(.1, 1.1, q); sl = ss(1.9, 2.5, q); up2 = ss(.5, 1.6, q)   # 妈妈看呆, 儿子转头看妈妈
        return dict(son=dict(pos=(-1.02, 13.2, g - .08), rz=.10, head=(.06 + .62 * sl, -.34 * up + .24 * sl, .06 * sl), lean=.05), mom=dict(pos=(1.06, 13.0, g - .08), rz=-.06, head=(-.05 + .05 * np.sin(.9 * q), -.05 - .36 * up2, .05 * np.sin(.7 * q)), lean=0.))
    q = t - CUT[1]; l = ss(2.0, 3.6, q); r = ss(3.2, 4.4, q)     # 背影: 妈妈 (右) 慢慢靠到儿子肩上
    return dict(son=dict(pos=(-.95, 15.5, g - .08), rz=np.pi, head=(-.12 * np.sin(.6 * q) * (1 - r), -.34 + .10 * r, -.20 * r), lean=.06 * r), mom=dict(pos=(.98, 15.4, g - .08), rz=np.pi, head=(.12 * np.sin(.5 * q + 1), -.36 + .08 * l, .20 * l), lean=.34 * l))
def box(t):
    s = shot(t); R, fov = cam(t); P = []; a = acts(t); k = np.tan(fov / 2)
    for c in a.values():
        p = A(*c['pos']) - A(0, c.get('d', 0), 0); ym = (-4.5, 4.5) if s == 'A' else (-3.4, 3.4); P += [p + A(x, y, z) for x in (-3.3, 3.3) for y in ym for z in (0, 4.7)]
    q = np.array(P) @ R; x = q[:, 0] / -q[:, 2] / (k * 9 / 16) / 2 + .5; y = q[:, 1] / -q[:, 2] / k / 2 + .5; return [float(np.clip(v, 0, 1)) for v in (x.min(), x.max(), y.min(), y.max())]
def frames(spec):
    if spec == 'all':   # 走路逐帧; 坐着的动作慢, 隔帧渲, 中间的合成时补
        n = int(FPS * DUR); return [f for f in range(n) if shot(f / FPS) == 'A' or f % 2 == 0 or f == n - 1 or shot((f + 1) / FPS) != shot(f / FPS) or shot((f - 1) / FPS) != shot(f / FPS)]
    return list(range(*map(int, spec.split(':')))) if ':' in spec else list(map(int, spec.split(',')))
if __name__ == '__main__':
    import bpy; from mathutils import Matrix, Vector; import sky
    OUT, W, SPP, DN = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]); os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); from cats import Cat
    todo = [f for f in frames(sys.argv[5]) if not os.path.exists(f'{OUT}/{f:04d}.png')]; S = bpy.context.scene; L = S.collection.objects.link; C = {}
    def get(who, mode):
        if (who, mode) not in C:
            n = set(bpy.data.objects); C[who, mode] = Cat(who, mode, DN, 1. if who == 'son' else .90); C[who, mode].all = list(set(bpy.data.objects) - n)
        return C[who, mode]
    # 环境光: 一圈极光 + 夜空 + 雪地反光
    ew, eh = 256, 128; u, v = np.meshgrid((np.arange(ew) + .5) / ew, (np.arange(eh) + .5) / eh); az = (.5 - u) * 2 * np.pi; el = (v - .5) * np.pi; d = np.stack([np.cos(az) * np.cos(el), np.sin(az) * np.cos(el), np.sin(el)], -1)
    E = sky.aurora(d, sky.field(6.), 6.); up = (d[..., 2] > 0)[..., None]; E = np.where(up, E * 1.25 + A(.035, .06, .13), A(.055, .13, .15)); im = bpy.data.images.new('env', ew, eh, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709' ; im.pixels.foreach_set(np.dstack([E, np.ones((eh, ew))]).astype('f').ravel()); im.update(); im.pack()
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; N, K = w.node_tree.nodes, w.node_tree.links; bg = next(n for n in N if n.type == 'BACKGROUND'); e = N.new('ShaderNodeTexEnvironment'); e.image = im; K.new(e.outputs[0], bg.inputs[0])
    def area(size, en, col):
        l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = en; l.color = col; o = bpy.data.objects.new('a', l); L(o); o.visible_camera = False; return o
    def aim(o, loc, at): o.location = Vector(loc); o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    key, rim, warm = area(9, 1, (.42, 1., .66)), area(5, 1, (.55, .62, 1.)), area(4, 1, (1., .72, .50))
    dm = bpy.data.meshes.new('f'); dm.from_pydata([(-90, -90, 0), (90, -90, 0), (90, 90, 0), (-90, 90, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('sn'); m.use_nodes = True; next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.7, .75, .8, 1); dm.materials.append(m); fl = bpy.data.objects.new('floor', dm); L(fl); fl.is_shadow_catcher = True
    cm = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); L(cm); S.camera = cm; cm.data.sensor_fit = 'VERTICAL'
    S.render.engine = 'CYCLES'; c = S.cycles; c.samples = SPP; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .05; c.adaptive_min_samples = 5; c.max_bounces = 6; c.transmission_bounces = 6; c.glossy_bounces = 3; c.diffuse_bounces = 2; c.sample_clamp_indirect = 5; S.render.use_border = True; S.render.use_persistent_data = True; S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = W * 16 // 9
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; import time
    for f in todo:
        t0 = time.time(); t = f / FPS; s = shot(t); mode = 'walk' if s == 'A' else 'sit'; ac = acts(t); fl.location.z = -CAMH[s]
        for who, a in ac.items():
            k = get(who, mode)
            if mode == 'walk': k.walk(a['d'], a['pos'], a['head'])
            else: k.sit(a['pos'], a['rz'], a['head'], t, a['lean'])
        for (who, mo), k in C.items():
            for o in k.all: o.hide_render = mo != mode
        p = (A(*ac['son']['pos']) + A(*ac['mom']['pos'])) / 2 - A(0, ac['son'].get('d', 0), 0); g = flat(t)
        if s == 'C': aim(key, p + A(-3, 9, 13), p + A(0, 0, 2)); aim(rim, p + A(9, -4, 8), p + A(0, 0, 2)); aim(warm, p + A(-7, -10, 5), p + A(0, 0, 2)); E3 = (2600, 900, 330)
        else: aim(key, p + A(-5, -8, 11), p + A(0, 0, 2.4)); aim(rim, p + A(8, 7, 8), p + A(0, 0, 2)); aim(warm, p + A(6, -10, 3.5), p + A(0, 0, 2.4)); E3 = (1250, 1900, 420)
        for o, en in zip((key, rim, warm), E3): o.data.energy = en * (g if o is key else 1)
        bg.inputs[1].default_value = .62 * g; S.view_settings.exposure = .15
        R, fov = cam(t); cm.matrix_world = Matrix(R.tolist()).to_4x4(); cm.data.angle_y = fov; S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = box(t)
        o = f'{OUT}/{f:04d}.png'; S.render.filepath = os.path.abspath(o[:-4] + '.part.png'); bpy.ops.render.render(write_still=True); os.rename(o[:-4] + '.part.png', o); print('ok', f, round(time.time() - t0, 1), flush=True)
