"""走路镜头的背景加速: 每 STEP 帧渲一张关键背景 (带深度), 中间帧按深度重投影, 前后两张混合。
python dolly.py keys|warp <片名> <场景> <k> <n> <输出目录>"""
import sys, os, math, numpy as np
from PIL import Image
STEP = 4; KB = float(os.environ.get('KB', .48)); W, H = 720, 1280; mode, movie, st = sys.argv[1:4]; k, n = int(sys.argv[4]), int(sys.argv[5]); out = sys.argv[6]; KD = f'{out}/keys_{st}'; os.makedirs(KD, exist_ok=True)
import movie as M
from cams import CAM
fn, dur, _ = M.MOV[movie]; L = sorted({round(c['off'] * 1000) for i in range(round(dur * M.FPS)) for q, _, _, c, _ in (fn(i / M.FPS),) if q == st and c.get('off') is not None}); KEY = sorted(set(L[::STEP]) | {L[-1]}); l, a, f = CAM[st]; T = math.tan(math.radians(f / 2)) * 1.06; F = H / 2 / T; pitch = math.atan2(a[2] - l[2], math.hypot(a[1] - l[1], a[0] - l[0])); yaw = math.atan2(a[0] - l[0], a[1] - l[1])
fw = np.array([math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch)]); rt = np.array([math.cos(yaw), -math.sin(yaw), 0]); up = np.cross(rt, fw)
if mode == 'keys':
    import sets, bpy; from furcat import setup, camera, render; from mathutils import Vector
    sc = setup(W, H, int(os.environ.get('KSPP', 12)), 4); sc.cycles.adaptive_threshold = .05; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1; sc.render.use_persistent_data = True; sets.SETS[st]()
    from mathutils.bvhtree import BVHTree; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V, P_, nv = [], [], 0   # 全场景合成一棵树, 只建一次
    for ob in list(bpy.data.objects):
        if ob.type != 'MESH' or (ob.data.materials and ob.data.materials[0] and ob.data.materials[0].name.startswith('glass')): continue
        e = ob.evaluated_get(dg); me = e.to_mesh(); c = np.zeros(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', c); m_ = np.array(ob.matrix_world); V.append(c.reshape(-1, 3) @ m_[:3, :3].T + m_[:3, 3]); me.calc_loop_triangles(); t_ = np.zeros(len(me.loop_triangles) * 3, 'i'); me.loop_triangles.foreach_get('vertices', t_); P_.append(t_.reshape(-1, 3) + nv); nv += len(me.vertices); e.to_mesh_clear()
    tree = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(P_).tolist(), all_triangles=True); print('TREE', nv, flush=True)
    U_ = fw + rt * ((np.arange(W) + .5 - W / 2) / F)[None, :, None] + up * ((H / 2 - np.arange(H) - .5) / F)[:, None, None]; S_ = np.linalg.norm(U_, axis=-1); U_ = U_ / S_[..., None]
    for o in KEY[k::n]:
        p = f'{KD}/{o:04d}.png'
        if os.path.exists(p) and os.path.exists(p[:-3] + 'npy'): continue
        d = o / 1000; camera((l[0], l[1] + d, l[2]), (a[0], a[1] + d, a[2]), 2 * math.degrees(math.atan(T))); O0 = Vector((l[0], l[1] + d, l[2])); Z = np.full((H, W), 200., 'f4')
        for j in range(H):
            for i, q in enumerate(U_[j].tolist()):
                h = tree.ray_cast(O0, q)[3]
                if h is not None: Z[j, i] = h / S_[j, i]
        print('DEPTH', o, flush=True)
        render(p[:-4] + '_tmp.png'); np.save(p[:-3] + 'npy', Z); os.replace(p[:-4] + '_tmp.png', p); print('KEY', o, flush=True)
else:
    X, Y = np.meshgrid(np.arange(W) + .5, np.arange(H) + .5); C = {}
    def load(o):
        if o not in C: C.clear() if len(C) > 2 else None; C[o] = np.asarray(Image.open(f'{KD}/{o:04d}.png').convert('RGB')).astype('f4'), np.load(f'{KD}/{o:04d}.npy')
        return C[o]
    def warp(o, d):
        I, Z = load(o); mv = np.array([0, (d - o) / 1000, 0]); mr, mu, mf = mv @ rt, mv @ up, mv @ fw; px, py = X.copy(), Y.copy()
        for _ in range(6):
            z = Z[np.clip(py, 0, H - 1).astype(int), np.clip(px, 0, W - 1).astype(int)]; x, y = (px - W / 2) / F * z - mr, (H / 2 - py) / F * z - mu; ex, ey = W / 2 + F * x / (z - mf) - X, H / 2 - F * y / (z - mf) - Y; px, py = px - ex, py - ey
        u, v = np.clip(px - .5, 0, W - 1.001), np.clip(py - .5, 0, H - 1.001); i, j = u.astype(int), v.astype(int); a_, b_ = (u - i)[..., None], (v - j)[..., None]; q = (I[j, i] * (1 - a_) + I[j, i + 1] * a_) * (1 - b_) + (I[j + 1, i] * (1 - a_) + I[j + 1, i + 1] * a_) * b_; return q, np.exp(-np.hypot(ex, ey) * 1.5) * (1 - .98 * ((px < 0) | (px > W) | (py < 0) | (py > H))) + 1e-4
    for o in L[k::n]:
        p = f'{out}/{st}_{o:04d}.png'
        if os.path.exists(p): continue
        i = max(0, np.searchsorted(KEY, o, 'right') - 1); a0 = KEY[i]; b0 = KEY[min(i + 1, len(KEY) - 1)]; I0, w0 = warp(a0, o); u = (o - a0) / max(1, b0 - a0); I1, w1 = warp(b0, o); w0, w1 = w0 * (1 - u) + 1e-6, w1 * u; r = (I0 * w0[..., None] + I1 * w1[..., None]) / (w0 + w1)[..., None]
        if o in KEY: q = np.pad(r, ((1, 1), (1, 1), (0, 0)), 'edge'); q = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; q = (q[:, :-2] + 2 * q[:, 1:-1] + q[:, 2:]) / 4; r = r * (1 - KB) + q * KB   # 关键帧没重采样过, 比补帧锐, 柔一点免得每 4 帧闪一下
        Image.fromarray(np.clip(r + .5, 0, 255).astype('u1')).save(p[:-4] + '_t.png'); os.replace(p[:-4] + '_t.png', p)
