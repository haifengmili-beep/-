"""真实感场景: 机场大厅 / 超市货架 / 收银台 / 超市门口。每个镜头先渲一张高质量背景图。"""
from furcat import *
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, sys, tempfile
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'Heavy.otf'); TMP = tempfile.mkdtemp(); R = np.random.default_rng(3); _n = [0]
def img(im):
    _n[0] += 1; p = f'{TMP}/{_n[0]}.png'; im.save(p); return bpy.data.images.load(p)
def tmat(im, rough=.4, emit=0, spec=.4, coat=0, rep=None, bump=0):
    m = mat('t', (1, 1, 1), rough=rough, spec=spec, coat=coat); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); t = N.new('ShaderNodeTexImage'); t.image = img(im); L.new(t.outputs[0], b.inputs['Base Color'])
    if emit: L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if rep: u = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (rep[0], rep[1], 1); L.new(u.outputs['UV'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0])
    if bump: n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .01; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
def obj(d, loc=(0, 0, 0), rz=0, sc=(1, 1, 1), rx=0, ry=0): o = bpy.data.objects.new(d.name, d); o.location = loc; o.rotation_euler = (rx, ry, rz); o.scale = sc if np.ndim(sc) else (sc,) * 3; bpy.context.scene.collection.objects.link(o); return o
def quad(v, m, name='q'):
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(map(float, p)) for p in v], [], [(0, 1, 2, 3)]); u = d.uv_layers.new(); u.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); d.materials.append(m); return obj(d)
_c = {}
def boxd(m, bev=.0, front=None):
    k = (m.name, bev, front and front.name)
    if k in _c: return _c[k]
    import bmesh; b = bmesh.new(); bmesh.ops.create_cube(b, size=1); d = bpy.data.meshes.new('box'); b.to_mesh(d); d.uv_layers.new(); d.materials.append(m)
    if front:
        d.materials.append(front)
        for p in d.polygons:
            if p.normal.y < -.5:
                p.material_index = 1
                for l in p.loop_indices: v = d.vertices[d.loops[l].vertex_index].co; d.uv_layers[0].data[l].uv = (v.x + .5, v.z + .5)
    _c[k] = d; return d
def box(m, c, s, bev=0, front=None, rz=0):
    o = obj(boxd(m, bev, front), c, rz, s)
    if bev: q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 3
    return o
def lathe(prof, m, n=32, label=None):
    a = np.linspace(0, 2 * np.pi, n + 1); P = np.array(prof, 'f8'); v = np.stack([np.outer(P[:, 0], np.sin(a)), -np.outer(P[:, 0], np.cos(a)), np.repeat(P[:, 1:], n + 1, 1)], -1).reshape(-1, 3); w = n + 1; f = [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(len(P) - 1) for j in range(n)]
    d = bpy.data.meshes.new('lathe'); d.from_pydata(v.tolist(), [], f); uv = d.uv_layers.new(); z0, z1 = (label[1:] if label else (0, 1)); d.materials.append(m)
    if label: d.materials.append(label[0])
    for p in d.polygons:
        for l in p.loop_indices: q = d.loops[l].vertex_index; uv.data[l].uv = (((q % w) / n * 2 + .5) % 2.0001, (v[q][2] - z0) / (z1 - z0))
        if label and z0 - 1e-6 <= p.center.z <= z1 + 1e-6: p.material_index = 1
    d.shade_smooth(); return d
def F(s): return ImageFont.truetype(FONT, s)
def label(name, sub, bg, bg2, ic, w=300, h=400):
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im)
    for y in range(h): d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * y / h) for a, b in zip(bg, bg2)))
    d.ellipse([w * .08, h * .10, w * .92, h * .46], fill=(255, 252, 240)); z = int(w * .78 / len(name)); z = min(z, int(h * .22)); d.text((w / 2, h * .28), name, font=F(z), fill=tuple(int(c * .75) for c in bg), anchor='mm')
    e = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109); q = Image.new('RGBA', (140, 140)); ImageDraw.Draw(q).text((70, 70), ic, font=e, embedded_color=True, anchor='mm'); z = int(min(w, h) * .5); q = q.resize((z, z), Image.LANCZOS); im.paste(q, ((w - z) // 2, int(h * .49)), q); d.text((w / 2, h * .92), sub, font=F(int(h * .055)), fill=(255, 255, 255), anchor='mm'); return im
def bagmesh(m, w=.2, h=.27, t=.045, n=22):
    u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)); puff = np.clip((1 - np.abs(u) ** 2.6) * (1 - np.abs(v * 1.10) ** 3.2), 0, 1) ** .6; wr = .0035 * np.sin(u * 16 + v * 3) * np.abs(v) ** 3 + .002 * np.sin(v * 13 + u * 7); wd = w / 2 * (1 - .06 * (1 - np.abs(v) ** 6))
    fr = np.stack([u * wd, -puff * t - wr, (v + 1) * h / 2], -1).reshape(-1, 3); bk = fr * [1, -1, 1]; i = np.arange((n - 1) ** 2); q = i // (n - 1) * n + i % (n - 1); f = np.stack([q, q + 1, q + n + 1, q + n], -1); d = bpy.data.meshes.new('bag'); d.from_pydata(np.r_[fr, bk].tolist(), [], np.r_[f, f[:, ::-1] + n * n].tolist()); uv = d.uv_layers.new(); U = np.c_[(u.ravel() + 1) / 2, (v.ravel() + 1) / 2]; U = np.r_[U, U]
    idx = np.zeros(len(d.loops), 'i'); d.loops.foreach_get('vertex_index', idx); uv.data.foreach_set('uv', U[idx].ravel()); d.shade_smooth(); d.materials.append(m); return d
SN = [('喵薯片', '原味', (240, 140, 20), (214, 92, 10), '🥔'), ('虾条喵', '海苔', (30, 150, 70), (10, 104, 52), '🦐'), ('奶酪脆', '浓香', (30, 110, 215), (16, 70, 160), '🧀'), ('小鱼脆', '香辣', (214, 36, 40), (150, 14, 28), '🐟'), ('肉松卷', '咸香', (140, 80, 190), (98, 46, 146), '🍗'), ('玉米圈', '黄油', (250, 196, 30), (232, 150, 10), '🌽'), ('番茄棒', '酸甜', (232, 70, 60), (190, 30, 40), '🍅'), ('海苔片', '轻盐', (22, 100, 90), (10, 66, 62), '🍙')]
def snack(i): n, s, a, b, e = SN[i]; return bagmesh(tmat(label(n, s, a, b, e), rough=.28, spec=.6, coat=.35))
def tile(c, g, n=4, z=1024, var=5):
    im = Image.new('RGB', (z, z), g); d = ImageDraw.Draw(im); q = z // n
    for i in range(n):
        for j in range(n): v = int(R.normal() * var); d.rectangle([i * q + 2, j * q + 2, i * q + q - 3, j * q + q - 3], fill=tuple(int(np.clip(k + v, 0, 255)) for k in c))
    a = np.asarray(im).astype('f4'); no = np.asarray(Image.fromarray((R.random((90, 90)) * 255).astype('u1')).resize((z, z), Image.BICUBIC)).astype('f4') / 255 - .5; no2 = np.asarray(Image.fromarray((R.random((400, 400)) * 255).astype('u1')).resize((z, z), Image.BICUBIC)).astype('f4') / 255 - .5; return Image.fromarray(np.clip(a + (no * 14 + no2 * 12)[..., None], 0, 255).astype('u1'))
def signimg(t, ic, c, w=700, h=280):
    im = Image.new('RGB', (w, h), c); d = ImageDraw.Draw(im); d.rounded_rectangle([14, 14, w - 14, h - 14], 40, outline=(255, 255, 255), width=8); d.text((w * (.40 if ic else .5), h / 2), t, font=F(int(h * .5)), fill=(255, 255, 255), anchor='mm')
    if ic: q = Image.new('RGBA', (140, 140)); ImageDraw.Draw(q).text((70, 70), ic, font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109), embedded_color=True, anchor='mm'); z = int(h * .62); q = q.resize((z, z), Image.LANCZOS); im.paste(q, (int(w * .72), (h - z) // 2), q)
    return im
def hang(t, ic, c, x, y, z, w=1.1, h=.44, top=3.6):
    wt = mat('w', (.92, .92, .92)); box(wt, (x, y, z), (w, .05, h), .02, tmat(signimg(t, ic, c), emit=.25)); [box(wt, (x + q * w * .38, y, (z + h / 2 + top) / 2), (.012, .012, top - z - h / 2)) for q in (-1, 1)]

# ================================================================ 超市
def store_base(x0=-2.6, x1=2.6, y0=-9, y1=17, H=3.6, ceil=(.86, .84, .80)):
    f = tmat(tile((226, 214, 196), (176, 164, 148)), rough=.13, spec=.5, rep=((x1 - x0 + 8) / 2.4, (y1 - y0) / 2.4)); quad([(x0 - 4, y0, 0), (x1 + 4, y0, 0), (x1 + 4, y1, 0), (x0 - 4, y1, 0)], f)
    quad([(x0 - 4, y1, H), (x1 + 4, y1, H), (x1 + 4, y0, H), (x0 - 4, y0, H)], tmat(tile((236, 234, 228), (200, 198, 192), 4), rough=.9, rep=(6, 16))); em = mat('panel', (1, .965, .90), emit=9)
    for y in np.arange(y0 + 1, y1, 2.1):
        for x in (-2.4, 0, 2.4): box(em, (x, y, H - .01), (1.15, .5, .02))
def price():
    im = Image.new('RGB', (1024, 64), (214, 60, 36)); d = ImageDraw.Draw(im)
    for i in range(8): x = i * 128 + 18; d.rectangle([x, 8, x + 84, 56], fill=(255, 255, 250)); d.text((x + 42, 31), f'{R.integers(3, 29)}.{R.integers(0, 10)}', font=F(30), fill=(210, 30, 30), anchor='mm')
    return im
_p = {}
def products():
    if _p: return _p
    _p['bag'] = [snack(i) for i in range(8)]; cans = [('金枪鱼', '罐头', (230, 74, 50), (180, 40, 30), '🐟'), ('鸡肉冻', '罐头', (250, 180, 40), (226, 130, 20), '🍗'), ('三文鱼', '罐头', (40, 130, 190), (20, 84, 150), '🍣'), ('大虾冻', '罐头', (70, 160, 90), (36, 116, 64), '🦐')]; me = mat('metal', (.8, .8, .8), rough=.25); me.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
    lab = [tmat(label(a, b, c, d, e, 420, 300), rough=.35) for a, b, c, d, e in cans]; _p['can'] = [lathe([(0, .118), (.046, .118), (.05, .12), (.05, .112), (.05, .008), (.05, 0)], me, label=(l, .008, .112)) for l in lab]
    bx = [('猫粮', '全价', (120, 70, 170), (80, 40, 130), '🐱'), ('脆谷乐', '早餐', (240, 170, 30), (220, 120, 10), '🥣'), ('奶饼干', '牛奶味', (70, 150, 220), (40, 100, 180), '🍪'), ('鱼片粥', '即食', (220, 80, 80), (170, 40, 50), '🍲')]; _p['box'] = [boxd(mat('bx', tuple(np.array(c) / 255 * .8)), 0, tmat(label(a, b, c, d, e), rough=.4)) for a, b, c, d, e in bx]
    bt = [('橙汁', '100%', (250, 150, 20), (230, 110, 0), '🍊'), ('葡萄汁', '果味', (130, 60, 160), (90, 30, 120), '🍇'), ('牛奶', '鲜', (60, 140, 220), (30, 100, 180), '🥛'), ('草莓汁', '果味', (235, 70, 100), (200, 40, 70), '🍓')]; _p['bot'] = [lathe([(0, .27), (.018, .27), (.018, .245), (.016, .24), (.02, .215), (.042, .18), (.045, .16), (.045, .055), (.045, .01), (.04, 0)], mat('liq', tuple(np.array(c) / 255 * .85), rough=.12, spec=.6, coat=.5), label=(tmat(label(a, b, c, d, e, 420, 300), rough=.4), .055, .16)) for a, b, c, d, e in bt]; return _p
def shelf(x, y0, y1, face, H=2.25, seed=0, hero=None):
    """face=+1 朝 +x, -1 朝 -x; hero=y: 第 5 层 y 处站着要拿的那包虾条 (物体名 HERO, 藏起来就是拿走后的空位)"""
    r = np.random.default_rng(seed); P = products(); wh = mat('shelf', (.90, .87, .82), rough=.4); rail = [tmat(price(), rough=.4) for _ in range(3)]; rz = np.pi / 2 * face; L = y1 - y0; D = .46; bx = x - face * D / 2
    box(wh, (x - face * (D + .02), (y0 + y1) / 2, H / 2), (.04, L, H)); lv = [.12, .50, .86, 1.22, 1.58, 1.92]
    for y in np.arange(y0, y1 + .01, 1.5): box(wh, (bx, y, H / 2), (D, .035, H))
    for z in lv:
        box(wh, (bx, (y0 + y1) / 2, z - .015), (D, L, .03))
        for k, y in enumerate(np.arange(y0, y1 - .01, 1.5)):
            q = quad([(0, 0, 0), (1.5, 0, 0), (1.5, 0, .05), (0, 0, .05)], rail[k % 3]); q.rotation_euler[2] = rz; q.location = (x + face * .004, y if face > 0 else y + 1.5, z - .045)
    box(tmat(Image.new('RGB', (8, 8), (196, 84, 58))), (bx, (y0 + y1) / 2, H + .04), (D + .02, L, .10))
    for li, z in enumerate(lv[:-1] + [lv[-1]]):
        kind = ['box', 'bot', 'can', 'bag', 'bag', 'bag'][li] if (seed % 2 == 0) else ['box', 'box', 'bot', 'bag', 'can', 'bag'][li]; w = dict(box=.205, bot=.105, can=.112, bag=.205)[kind]; y = y0 + .08; c = 0; run = 0
        while y < y1 - .1:
            if run == 0: c = int(r.integers(0, len(P[kind]))); run = int(r.integers(3, 6)) * (1 if w > .15 else 2)
            run -= 1
            if abs((y - y0) % 1.5) > .06 and r.random() > .025:
                for dp in ((.06, .20) if kind != 'box' else (.09,)):
                    j = r.normal() * .006; px = x - face * (dp + abs(j))
                    if hero and li == 4 and abs(y + w / 2 - hero) < .52:
                        o = obj(P['bag'][1], (x - face * (.005 if dp < .1 and abs(y + w / 2 - hero) < .1 else dp), y + w / 2, z + (.007 if dp < .1 else .002)), rz, .96)
                        if dp < .1 and abs(y + w / 2 - hero) < .1: o.name = 'HERO'
                        continue
                    if kind == 'box': obj(P[kind][c], (px, y + w / 2, z + .14), rz + r.normal() * .03, (.18, .09, .28))
                    elif kind == 'bag': obj(P[kind][c], (px, y + w / 2, z + .002), rz + r.normal() * .06, (.96, 1, 1.0 + r.normal() * .02), rx=-.09)
                    else:
                        for up in ((0, .121) if kind == 'can' else (0,)): obj(P[kind][c], (px, y + w / 2, z + .001 + up), rz + r.normal() * .25)
            y += w
def fridge(y, x0=-2.2, x1=2.2):
    P = products(); dk = mat('fr', (.10, .11, .12), rough=.4); gl = mat('gl', (.9, .97, 1), rough=.02, trans=0, alpha=.08, spec=.8); em = mat('fe', (.85, .95, 1), emit=5); box(dk, ((x0 + x1) / 2, y + .5, 1.15), (x1 - x0, .06, 2.3)); box(tmat(signimg('冷饮  鲜奶', '🥛', (30, 110, 190), 2000, 260), emit=.7), ((x0 + x1) / 2, y, 2.42), (x1 - x0, .1, .28)); q = quad([(x0, y - .06, 2.28), (x1, y - .06, 2.28), (x1, y - .06, 2.56), (x0, y - .06, 2.56)], tmat(signimg('冷饮  鲜奶', '🥛', (30, 110, 190), 2000, 170), emit=.8))
    for x in np.arange(x0, x1 + .01, (x1 - x0) / 5): box(dk, (x, y, 1.15), (.05, .06, 2.3)); box(em, (x + .05, y + .1, 1.15), (.02, .02, 2.1))
    for z in (.15, .6, 1.05, 1.5, 1.9):
        box(mat('s', (.8, .85, .88)), ((x0 + x1) / 2, y + .28, z), (x1 - x0, .4, .02)); c = 0
        for i, x in enumerate(np.arange(x0 + .1, x1 - .05, .11)):
            if i % 5 == 0: c = int(R.integers(0, 4))
            obj(P['bot'][c], (x, y + .14, z + .01), R.normal() * .2)
def fruit(x, y, rz=0):
    wd = mat('crate', (.56, .34, .16), rough=.6); hue = [((.95, .42, .04), .045), ((.80, .06, .04), .042), ((.45, .66, .10), .042), ((.98, .78, .10), .04)]
    from mathutils import Matrix; M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz, 4, 'Z'); os = []
    for i, (c, r) in enumerate(hue):
        cx = (i % 2 - .5) * .64; cy = (i // 2) * .42 - .2; z0 = .62 + (i // 2) * .16; m = mat('fr', c, rough=.32, spec=.5, sss=.1); d = lathe([(0, r * .96)] + [(r * np.sin(a) + 1e-4, r * np.cos(a) - r * .1 * np.exp(-(a / .35) ** 2)) for a in np.linspace(.12, np.pi - .02, 12)], m, 18); os.append(box(wd, (cx, cy, z0 - .12), (.62, .40, .16), .01))
        for k in range(4):
            for a in np.arange(-.25 + k * .02, .27 - k * .02, r * 2.02):
                for b in np.arange(-.15 + k * .02, .17 - k * .02, r * 2.02): os.append(obj(d, (cx + a + R.normal() * .005, cy + b, z0 - .02 + k * r * 1.4), R.random() * 6, 1, R.normal() * .4))
    os.append(box(mat('g', (.12, .32, .16)), (0, 0, .28), (1.3, .86, .56), .02))
    for o in os: o.matrix_world = M @ o.matrix_basis
def cart(x, y, rz):
    me = mat('chrome', (.75, .76, .78), rough=.22); me.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1; rd = mat('red', (.80, .07, .06), rough=.35); bk = mat('bk', (.03, .03, .03)); os = []
    def bar(a, b, r=.006, m=me):
        from mathutils import Vector; a, b = Vector(a), Vector(b); d = lathe([(r, 0), (r, 1)], m, 8); o = obj(d, a); o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler(); o.scale = (1, 1, (b - a).length); os.append(o)
    c = lambda u, v, w: ((u - .5) * (.42 + .10 * w), (v - .5) * (.62 + .18 * w), .42 + .36 * w)
    for i in range(9): u = i / 8; bar(c(u, 0, 0), c(u, 0, 1)); bar(c(u, 1, 0), c(u, 1, 1)); bar(c(u, 0, 0), c(u, 1, 0))
    for i in range(12): v = i / 11; bar(c(0, v, 0), c(0, v, 1)); bar(c(1, v, 0), c(1, v, 1))
    for w in (0, .5, 1): R_ = .006 if w < 1 else .011; bar(c(0, 0, w), c(1, 0, w), R_); bar(c(1, 0, w), c(1, 1, w), R_); bar(c(1, 1, w), c(0, 1, w), R_); bar(c(0, 1, w), c(0, 0, w), R_)
    for q in (-1, 1): bar((q * .2, .42, .16), (q * .25, .46, .95), .012); bar((q * .2, .42, .16), (q * .2, -.34, .16), .012); [os.append(obj(lathe([(0, -.015), (.05, -.015), (.05, .015), (0, .015)], bk, 16), (q * .2, w, .06), 0, 1, 0, np.pi / 2)) for w in (-.32, .40)]
    bar((-.27, .48, .97), (.27, .48, .97), .018, rd); P = products(); [os.append(obj(P['bag'][k], ((k % 3 - 1) * .14, (k // 3) * .16 - .15, .48), R.normal() * .6, 1, -.2)) for k in range(6)]
    from mathutils import Matrix; bpy.context.view_layer.update(); M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz, 4, 'Z')
    for o in os: o.matrix_world = M @ o.matrix_basis
def aisle():
    world((1, .98, .95), .62); store_base(-1.7, 1.7); shelf(.86, -4.5, 12, -1, seed=2, hero=.3975); shelf(-1.62, -4.5, 12, 1, seed=1); fridge(14.2); hang('零食', '🍿', (222, 74, 54), -.62, 3.2, 2.62); hang('罐头', '🥫', (32, 150, 130), -.62, 6.6, 2.62); hang('饮料', '🥤', (54, 120, 210), -.62, 10, 2.62); cart(-.95, 5.2, .25)
def checkout():
    world((1, .98, .95), .62); store_base(-3, 3)
    for i, x in enumerate((-1.62, 1.62)):
        y = 2.4; rd = mat('ct', (.86, .84, .80), rough=.35); box(rd, (x, y + .9, .42), (.75, 2.6, .84), .03); box(mat('b', (.03, .03, .035), rough=.5), (x, y + .7, .86), (.5, 1.9, .03)); box(mat('o', (.90, .30, .12), rough=.4), (x, y - .41, .42), (.76, .03, .80)); box(mat('scr', (.05, .05, .06), rough=.2), (x, y + 2.1, 1.25), (.36, .05, .26), .01); box(mat('st', (.2, .2, .2)), (x, y + 2.1, 1.0), (.04, .04, .4)); box(mat('po', (.92, .92, .92)), (x + .3, y - .2, 1.35), (.04, .04, 1.4)); box(mat('po', (.92, .92, .92)), (x + .3, y - .2, 2.1), (.44, .10, .44), .04, tmat(signimg(str(3 + i), '', (240, 120, 30), 300, 300), emit=1.2)); P = products(); [obj(P['bag'][(k * 3 + i) % 8], (x + R.normal() * .1, y + .1 + k * .26, .885), R.normal() * .6, 1, -1.45) for k in range(6)]
    for x in (-1.75, 2.3): shelf(x + .24, 6.2, 13, 1, seed=int(x * 10) % 7); shelf(x - .24 - .46 + .2, 6.2, 13, -1, seed=int(x * 7) % 5 + 1)
    for i, (t, e, c) in enumerate([('零食', '🍿', (222, 74, 54)), ('罐头', '🥫', (32, 150, 130)), ('饮料', '🥤', (54, 120, 210))]): hang(t, e, c, -1.75 + i * 1.75, 6, 2.65)
    fridge(14.6, -3.5, 3.5); fruit(-.42, 6.4, .06); fruit(1.0, 6.6, -.06); cart(-.75, 4.4, .5)
def plant(x, y, s=1.):
    pot = mat('pot', (.88, .86, .82), rough=.5); obj(lathe([(0, .02), (.15, .02), (.17, .05), (.20, .40), (.18, .40), (.16, .34), (0, .34)], pot, 28), (x, y, 0), 0, s); lf = [mat('lf', c, rough=.4, spec=.4) for c in ((.10, .32, .08), (.16, .42, .12), (.07, .24, .07))]
    for m in lf:
        V, Fs = [], []
        for k in range(46):
            a = R.random() * 6.28; e = R.uniform(.35, 1.45); L = R.uniform(.35, .75); d = A(np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e)); sd = norm(np.cross(d, A(0, 0, 1.))); u = np.linspace(0, 1, 9)[:, None]; c = A(0, 0, .34) + d * L * u + A(0, 0, -.32) * u ** 2.2 + d * A(1, 1, 0) * .1 * u ** 2; w = (.045 * np.sin(np.pi * np.clip(u, .02, .99)) ** .8); q = len(V) // 1; b = len(V); V += (c + sd * w).tolist() + (c + A(0, 0, -.012)).tolist() + (c - sd * w).tolist()
            for i in range(8): Fs += [(b + i, b + i + 1, b + 10 + i, b + 9 + i), (b + 9 + i, b + 10 + i, b + 19 + i, b + 18 + i)]
        d = bpy.data.meshes.new('leaf'); d.from_pydata(V, [], Fs); d.shade_smooth(); d.materials.append(m); obj(d, (x, y, 0), 0, s)
def sky(rot_=2.2, el=.75, e=.9):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; b = N['Background']; g = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .0; r.color_ramp.elements[0].color = (.86, .92, .98, 1); r.color_ramp.elements[1].position = .55; r.color_ramp.elements[1].color = (.13, .36, .82, 1); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.2; n.inputs['Detail'].default_value = 9; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 2.6); cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .50; cr.color_ramp.elements[1].position = .66; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = (1, 1, 1, 1)
    L.new(g.outputs['Generated'], sp.inputs[0]); L.new(sp.outputs[2], r.inputs[0]); L.new(g.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); L.new(n.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], mx.inputs[0]); L.new(r.outputs[0], mx.inputs[6]); L.new(mx.outputs[2], b.inputs[0]); b.inputs[1].default_value = e
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 2.4; s.angle = .02; s.color = (1, .93, .82); o = bpy.data.objects.new('s', s); o.rotation_euler = (.85, 0, rot_); bpy.context.scene.collection.objects.link(o)
def tree(x, y, s=1.):
    lf = mat('tl', (.16, .40, .08), rough=.6); tk = mat('tk', (.25, .16, .09), rough=.8); box(tk, (x, y, s * .8), (.12 * s, .12 * s, 1.6 * s)); P = []
    for k in range(9): c = R.normal(size=3) * [.45, .45, .35]; P.append(norm(R.normal(size=(420, 3))) * R.uniform(.75, 1.05, (420, 1)) * .55 + c)
    P = np.concatenate(P); a = norm(R.normal(size=P.shape)) * .075; b = norm(np.cross(a, R.normal(size=P.shape))) * .05; v = np.stack([P - a, P - b, P + a, P + b], 1).reshape(-1, 3); d = bpy.data.meshes.new('tree'); d.from_pydata((v + [0, 0, 2.1]).tolist(), [], np.arange(len(v)).reshape(-1, 4).tolist()); d.materials.append(lf); obj(d, (x, y, 0), R.random() * 6, s)
def entrance():
    sky(2.75, e=1.0); st = tmat(tile((206, 196, 182), (150, 142, 132), 6, var=9), rough=.55, rep=(6, 5), bump=60); quad([(-7, -7, 0), (7, -7, 0), (7, 1.0, 0), (-7, 1.0, 0)], st); Y = 1.0
    wl = tmat(tile((228, 206, 178), (196, 176, 150), 8, var=7), rough=.7, rep=(1.2, 1.2)); fr = mat('frm', (.05, .06, .075), rough=.3); W = 1.45; H = 2.12
    for q in (-1, 1): quad([(q * W if q > 0 else -7, Y, 0), (7 if q > 0 else -W, Y, 0), (7 if q > 0 else -W, Y, 5), (q * W if q > 0 else -7, Y, 5)], wl); box(fr, (q * W, Y, H / 2), (.12, .22, H)); box(fr, (q * (W - .12) , Y + .1, H / 2), (.05, .05, H))
    quad([(-W, Y, H), (W, Y, H), (W, Y, 5), (-W, Y, 5)], wl); box(fr, (0, Y, H), (W * 2 + .12, .22, .12)); red = tmat(signimg('喵喵超市', '', (206, 34, 44), 1800, 400), rough=.3, emit=.55); box(mat('sg', (.7, .05, .07), rough=.3), (0, Y - .12, 2.52), (2.5, .16, .54), .03, red)
    gl = mat('glass', (.85, .95, 1), rough=.02, alpha=.13, spec=1.)
    for q in (-1, 1): quad([(q * 1.40, Y - .06, .02), (q * .98, Y - .06, .02), (q * .98, Y - .06, H - .08), (q * 1.40, Y - .06, H - .08)], gl); [box(fr, (q * x, Y - .06, H / 2 - .03), (.045, .045, H - .08)) for x in (1.38, .98)]; box(tmat(signimg('自动门', '', (40, 120, 200), 300, 120)), (q * 1.18, Y - .09, 1.35), (.22, .01, .09))
    m = Image.new('RGB', (1200, 420), (34, 84, 66)); ImageDraw.Draw(m).text((600, 210), '欢迎光喵', font=F(210), fill=(236, 232, 214), anchor='mm'); quad([(-1.05, -.05, .008), (1.05, -.05, .008), (1.05, .75, .008), (-1.05, .75, .008)], tmat(m, rough=.95, bump=300)); plant(-1.55, .45, 1.1); plant(1.55, .45, 1.1)
    f = tmat(tile((226, 214, 196), (176, 164, 148)), rough=.13, rep=(4, 7)); quad([(-4, Y, .001), (4, Y, .001), (4, 16, .001), (-4, 16, .001)], f); quad([(-4, 16, 3.4), (4, 16, 3.4), (4, Y, 3.4), (-4, Y, 3.4)], mat('c', (.9, .89, .86))); em = mat('panel', (1, .95, .86), emit=11)
    for y in np.arange(2, 16, 2.1): [box(em, (x, y, 3.39), (1.15, .5, .02)) for x in (-2, 0, 2)]
    for x in (-1.9, 1.9): shelf(x, 4.4, 12, -np.sign(x), seed=int(x * 10) % 7)
    fridge(14.2); fruit(-1.15, 2.9, .15); hang('零食', '🍿', (222, 74, 54), -.75, 5.0, 2.55, top=3.4); hang('饮料', '🥤', (54, 120, 210), .75, 5.0, 2.55, top=3.4)
# ================================================================ 机场
def board():
    im = Image.new('RGB', (1500, 900), (12, 20, 44)); d = ImageDraw.Draw(im); d.rectangle([0, 0, 1500, 130], fill=(240, 180, 30)); d.text((40, 65), '出发  DEPARTURES', font=F(72), fill=(20, 24, 40), anchor='lm')
    for i, (a, b, c, e, k) in enumerate([('CAT88', '小鱼岛', '09:30', '登机中', 1), ('MIAO6', '罐头城', '09:55', '准点', 0), ('PAW21', '猫薄荷谷', '10:10', '准点', 0), ('NAP05', '晒太阳湾', '10:25', '延误', 2), ('BOX77', '纸箱镇', '10:40', '准点', 0), ('YARN3', '毛线山', '11:05', '准点', 0)]): y = 200 + i * 118; [d.text((x, y), s, font=F(62), fill=((90, 240, 140), (90, 240, 140), (255, 110, 90))[k] if x > 1000 else (240, 244, 255), anchor='lm') for x, s in ((40, a), (360, b), (760, c), (1090, e))]; d.line([(30, y + 58), (1470, y + 58)], fill=(40, 56, 96), width=3)
    return im
def plane(x, y, z, rz, s=1.):
    wh = mat('pl', (.93, .94, .95), rough=.25, coat=.5); bl = mat('pb', (.92, .42, .12), rough=.3); b = lathe([(.02, 0), (.7, .5), (1.25, 1.6), (1.5, 3.2), (1.5, 14), (1.3, 17), (.7, 20), (.15, 22)], wh, 40); from mathutils import Matrix; os = [obj(b, (0, 0, 2.6), 0, 1, -np.pi / 2)]; dk = mat('pw', (.05, .07, .1), rough=.1)
    for q in (-1, 1): os += [quad([(q * 1.2, 8, 2.1), (q * 10, 13, 2.7), (q * 10, 14.2, 2.7), (q * 1.2, 12.5, 2.1)], wh), quad([(q * .4, 18.6, 3.1), (q * 4, 20.6, 3.3), (q * 4, 21.4, 3.3), (q * .4, 21, 3.1)], wh), obj(lathe([(.5, 0), (.62, .4), (.6, 1.8), (.35, 2.6)], bl, 24), (q * 3.8, 8.2, 1.4), 0, 1, -np.pi / 2)] + [box(dk, (q * 1.47, 3.8 + i * .72, 2.95), (.05, .28, .36)) for i in range(17)]
    os += [quad([(0, 17.6, 3.9), (0, 21.6, 3.6), (0, 22.6, 8), (0, 21, 8)], bl), box(dk, (0, 1.05, 3.15), (1.3, .7, .28), .08)]; bpy.context.view_layer.update(); M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4)
    for o in os: o.matrix_world = M @ o.matrix_basis
def airport():
    sky(-1.95, e=.9); X0, X1, Y0, Y1, H = -1.75, 1.75, -8, 15.4, 4.2; quad([(X0, Y0, 0), (X1 + 2, Y0, 0), (X1 + 2, Y1, 0), (X0, Y1, 0)], tmat(tile((214, 210, 204), (170, 166, 160), 4, var=4), rough=.10, spec=.5, rep=(2.4, 10))); quad([(X0, Y1, H), (X1 + 2, Y1, H), (X1 + 2, Y0, H), (X0, Y0, H)], mat('ce', (.90, .90, .89), rough=.8)); wd = mat('slat', (.66, .43, .24), rough=.45); wh = mat('wh', (.93, .93, .93), rough=.35); em = mat('le', (1, .94, .84), emit=14)
    for y in np.arange(Y0, Y1, .42): box(wd, ((X0 + X1) / 2 - .2, y, H - .16), (X1 - X0 - .5, .10, .20))
    for x in (-.95, .85): box(em, (x, (Y0 + Y1) / 2, H - .28), (.10, Y1 - Y0, .04))
    quad([(-60, -30, -.6), (X0 - .1, -30, -.6), (X0 - .1, 90, -.6), (-60, 90, -.6)], mat('ap', (.46, .47, .48), rough=.8)); gl = mat('glass', (.8, .92, 1), rough=.02, alpha=.07, spec=.9)
    for y in np.arange(Y0, Y1, 2.2):
        box(wh, (X0, y, H / 2), (.14, .09, H)); 
        for z in (.08, 1.05, 3.1): box(wh, (X0, y + 1.1, z), (.07, 2.2, .06))
    quad([(X0, Y1, 0), (X0, Y0, 0), (X0, Y0, H), (X0, Y1, H)], gl); plane(-7.5, 7, -.5, .25, .7); plane(-1.6, 25, -.55, -.62, .60); [box(wh, (x, Y1, H / 2), (.07, .10, H)) for x in np.arange(X0, X1 + 2, .9)]; [box(wh, ((X0 + X1) / 2, Y1, z), (4.5, .08, .06)) for z in (.08, 1.05, 2.9)]; quad([(-60, Y1 + .1, -.61), (60, Y1 + .1, -.61), (60, 120, -.61), (-60, 120, -.61)], mat('ap2', (.46, .47, .48), rough=.8)); None; [tree(-26 + i * 1.9, 54 + (i % 3), 1.5) for i in range(12)]
    [obj(lathe([(.24, 0), (.24, H)], mat('col', (.90, .89, .87), rough=.25), 40), (-1.45, y, 0)) for y in (5.2, 10.8)]
    # 右边一排店
    P = products(); sh = [('小鱼咖啡', '☕', (150, 84, 44)), ('毛线礼品', '🧶', (206, 70, 90)), ('猫咪书店', '📚', (36, 110, 120)), ('罐头便利', '🥫', (222, 130, 30))]
    for i, (t, e, c) in enumerate(sh):
        y0 = .6 + i * 5.2; y1 = y0 + 4.7; box(mat('wl', (.88, .84, .78), rough=.6), (X1 + .1, y1 + .25, H / 2), (.5, .5, H)); q = box(mat('wl2', tuple(np.array(c) / 255 * .7), rough=.5), (X1 + .02, (y0 + y1) / 2, 3.0), (.3, y1 - y0, .7), .02); q2 = quad([(X1 - .15, y1 - .3, 2.72), (X1 - .15, y0 + .3, 2.72), (X1 - .15, y0 + .3, 3.28), (X1 - .15, y1 - .3, 3.28)], tmat(signimg(t, e, c, 1500, 210), emit=1.3)); box(mat('wl3', (.9, .87, .82)), (X1 + .1, (y0 + y1) / 2, 4.0), (.4, y1 - y0, 1.3)); box(mat('bk', (.80, .66, .48), rough=.6), (X1 + 1.7, (y0 + y1) / 2, 1.5), (.1, y1 - y0, 3)); box(mat('sl', (1, .90, .74), emit=7), (X1 + .8, (y0 + y1) / 2, 2.64), (.9, y1 - y0 - .8, .03))
        for z in (.45, .95, 1.45, 1.95):
            box(wd, (X1 + 1.45, (y0 + y1) / 2, z), (.35, y1 - y0 - .3, .03))
            for y in np.arange(y0 + .3, y1 - .3, .25): k = ['can', 'bag', 'box', 'bot'][(i + int(z * 2)) % 4]; j = int(R.integers(0, 4)); obj(P[k][j], (X1 + 1.38, y, z + (.155 if k == 'box' else .016)), -np.pi / 2 + R.normal() * .1, (.18, .09, .28) if k == 'box' else 1)
        box(wd, (X1 + .45, y0 + 1.6, .45), (.6, 1.6, .9), .02)
    for y in (3.6, 7.0, 9.0, 12.8):
        se = mat('seat', (.10, .16, .24), rough=.45); me = mat('mt', (.7, .7, .72), rough=.3)
        for k in range(3): box(se, (-1.30, y - .62 + k * .58, .44), (.50, .52, .08), .03); o = box(se, (-1.55, y - .62 + k * .58, .74), (.08, .52, .54), .03); o.rotation_euler[1] = -.15
        box(me, (-1.33, y - .04, .36), (.06, 1.8, .06)); [box(me, (-1.33, y + q, .18), (.4, .05, .36)) for q in (-.7, .6)]
    plant(-1.2, 1.9, 1.15); plant(-1.2, 5.6, 1.2); plant(1.25, 5.55, 1.15); plant(1.3, 10.75, 1.2)
    fb = tmat(board(), emit=1.5, rough=.3); box(mat('fb', (.04, .05, .07), rough=.3), (.62, 7.6, 2.85), (1.55, .12, .93), .02, fb); [box(wh, (.62 + q, 7.6, 3.75), (.03, .03, 1.0)) for q in (-.7, .7)]; im = signimg('登机口  A1-A9', '✈️', (30, 60, 110), 1500, 260); box(mat('fb', (.04, .05, .07)), (-.5, 9.5, 2.95), (2.2, .1, .4), .02, tmat(im, emit=1.0))
    for (x, y, c) in ((1.28, 2.7, (.90, .30, .26)), (1.02, 3.2, (.96, .72, .18))): box(mat('lg', c, rough=.35, coat=.4), (x, y, .36), (.38, .24, .56), .05); [box(mat('hd', (.2, .2, .2)), (x + q, y + .08, .78), (.018, .018, .34)) for q in (-.09, .09)]; box(mat('hd', (.1, .1, .1)), (x, y + .08, .95), (.22, .03, .03), .01)
SETS = dict(airport=airport, aisle=aisle, checkout=checkout, entrance=entrance)
def track(movie, st, k, n, W, H, spp, out):
    """会走的镜头: 按每帧走过的距离逐帧渲背景 (相机跟着往后退), 已有的跳过"""
    import movie as M, math; from cams import CAM
    fn, dur, _ = M.MOV[movie]; L = sorted({round(c['off'] * 1000) for i in range(0, round(dur * M.FPS), int(os.environ.get('EVERY', 1))) for q, _, _, c, _ in (fn(i / M.FPS),) if q == st and c.get('off') is not None}); l, a, f = CAM[st]; sc = setup(W, H, spp, 4); sc.cycles.adaptive_threshold = .05; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1; sc.render.use_persistent_data = True; (SETS if st in SETS else __import__('sets').SETS)[st](); f = 2 * math.degrees(math.atan(math.tan(math.radians(f / 2)) * 1.06))
    for o in L[k::n] + (['gap'] if st == 'aisle' and k == 0 else []):
        p = f'{out}/{st}_{o if o == "gap" else "%04d" % o}.png'
        if os.path.exists(p): continue
        if o == 'gap': bpy.data.objects['HERO'].hide_render = True; o = 0   # 零食被拿走以后的货架
        d = o / 1000; camera((l[0], l[1] + d, l[2]), (a[0], a[1] + d, a[2]), f); render(p[:-4] + '_tmp.png'); os.replace(p[:-4] + '_tmp.png', p)
if __name__ == '__main__' and sys.argv[1] == 'track': track(sys.argv[2], sys.argv[3], *map(int, sys.argv[4:9]), sys.argv[9])
elif __name__ == '__main__':
    n, W, H, spp, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; cam = eval(sys.argv[6]); s = setup(W, H, spp, 5); s.cycles.adaptive_threshold = .02; n == 'living' and __import__('phone'); n in ('street', 'school') and __import__('rain'); n.startswith('sea') and __import__('seaside'); n in ('security', 'belt', 'xray', 'walk') and __import__('security'); SETS[n]() if n in SETS else __import__('sets').SETS[n](); camera(*cam); render(out)
