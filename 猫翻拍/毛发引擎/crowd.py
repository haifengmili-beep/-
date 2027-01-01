"""python crowd.py <k> <n> <宽> <高> <输出目录>: 第 08 条的路人猫, 每只渲一张透明图 (cw_*.png + cw_*.json), 合成时一前一后夹住妈妈, 各自轻轻晃。
取景跟背景大图完全一样 (大 6%), 所以合成时用同一个窗口裁。"""
import sys, os, json, math
from movie import *
import furcat, seaside
seaside.restyle(); K = furcat.KIND; furcat.BACK = 9
C = dict(  # 名字: (体型, 毛色, 深色, 白, 帽衫)
 o=('mom', (.95, .55, .22), (.78, .32, .08), (1, .95, .88), (1., .72, .10)), g=('mom', (.42, .44, .50), (.16, .17, .21), (.95, .95, .96), (.55, .30, .80)), k=('mama', (.10, .10, .12), (.03, .03, .04), (.97, .97, .97), (.10, .58, .36)),
 b=('son', (.46, .29, .17), (.20, .11, .06), (.96, .90, .82), (.50, .34, .78)), w=('son', (.96, .95, .93), (.80, .78, .76), (1, 1, 1), (.98, .62, .16)), t=('son', (.88, .50, .22), (.62, .27, .08), (1, .95, .88), (.16, .50, .50)))
P = [  # (图名, 猫, x, y, 转身, 缩放)   f = 挡在妈妈前面, b = 在后面; 全都背对镜头看热闹
 ('f0', 'b', -1.02, -.25, 3.0, .92), ('f1', 't', -.37, -.22, -2.95, .95), ('b0', 'o', -1.38, 1.0, 2.7, 1.0), ('b1', 'w', -.74, 1.25, -2.9, .92), ('b2', 'b', -.12, 1.5, 2.9, .92), ('b3', 'w', .45, 1.25, -2.6, .95), ('b4', 'o', 1.20, .80, -2.5, 1.0),
 ('b5', 'b', -1.45, 2.7, 2.7, .95), ('b6', 't', -.45, 2.9, 2.9, .95), ('b7', 'k', .16, 2.8, -2.9, 1.1), ('b8', 't', .92, 2.5, -2.6, .95), ('b9', 'b', 1.60, 3.0, 2.7, .95)]
k, n, W, H = map(int, sys.argv[1:5]); out = sys.argv[5]; J = [p for p in P if not os.path.exists(f'{out}/cw_{p[0]}.png')]; J = sorted(J, key=lambda p: p[1]); q = len(J); J = J[q * k // n:q * (k + 1) // n]
if not J: sys.exit()
sc = setup(W, H, int(os.environ.get('SPP', 10)), 2); sc.cycles.adaptive_threshold = .06; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1
cats = {}
for c in {p[1] for p in J}:
    b, base, dark, wh, hood = C[c]; K['c' + c] = dict(K[b], base=base, dark=dark, white=wh); furcat.KNIT['c' + c] = furcat.HOOD['c' + c] = hood; cats[c] = Cat('c' + c, float(os.environ.get('HN', .8)), dress='new')
fl = Mesh('floor', [(-6, -4, 0), (6, -4, 0), (6, 8, 0), (-6, 8, 0)], [(0, 1, 2, 3)], mat('fl', (.7, .66, .60), rough=.6)); fl.o.is_shadow_catcher = True
wc, we, kc, ke, rc, re = LIGHT['seacrowd']; world(wc, we); loc, at, fov = CAM['seacrowd']; T = math.tan(math.radians(fov / 2)) * 1.06; camera(loc, at, 2 * math.degrees(math.atan(T))); L = [area((-2.0, -3.4, 3.4), (0, 0, .9), 1.7, ke * 1.18, kc), area((2.3, 2.2, 2.7), (0, 0, 1.2), 1.3, re, rc), area((-2.3, 2.2, 2.7), (0, 0, 1.2), 1.0, re * .7, rc)]; L0 = [o.location.copy() for o in L]
for name, c, x, y, yaw, z in J:
    for q, cat in cats.items():
        for v in vars(cat).values():
            for o in v if isinstance(v, list) else (v,):
                if isinstance(o, (Mesh, Hair)): o.o.hide_render = q != c
    for o, l in zip(L, L0): o.location = (l[0] + x * .6, l[1] + y, l[2])
    cat = cats[c]; cat.sc = z; cat.pose(t=x * 3 + 2, pos=(x, y, 0), yaw=yaw, smile=1, hy=.25 * sin(x * 9), ht=.06 * sin(y * 7), look=(.4 * sin(x * 5), 0), lid=(.8, -.65), noblink=True); cat.commit(); bpy.context.view_layer.update()
    mi = np.array(sc.camera.matrix_world.inverted()); q = mi @ A(x, y, 0, 1); render(f'{out}/_cw_{name}.png'); json.dump([float(.5 + q[0] / -q[2] / (2 * T) * H / W), float(.5 - q[1] / -q[2] / (2 * T))], open(f'{out}/cw_{name}.json', 'w')); im = np.array(Image.open(f'{out}/_cw_{name}.png')).astype('f4'); u = np.abs(np.arange(W) / W - (.5 + q[0] / -q[2] / (2 * T) * H / W)); im[..., 3] *= smooth(.44, .26, u); Image.fromarray(im.round().astype('u1')).save(f'{out}/_cw_{name}.png'); os.replace(f'{out}/_cw_{name}.png', f'{out}/cw_{name}.png')   # 影子往两边淡掉, 整张图平移时没有边
