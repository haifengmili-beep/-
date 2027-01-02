"""泪痕在画面里的位置: 每个有泪的关键帧, 左右各 30 个点 -> tex/tears.npz。python tears.py [cover]"""
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from set import *
from film import *
import sys; CV = sys.argv[1:] == ['cover']
if CV: import cover
C = {}; K = []; V = []
def path(cat):
    of = cat.g['onface']; z = np.linspace(-.05, -.295, 30); w = np.linspace(0, 1, 30); r = []
    for sg in (-1, 1): p = of(sg * (.165 + .035 * np.sin(w * np.pi) + .02 * w), z); r.append(p + cat.g['grad'](cat.g['hf0'], p) * .03)
    return r
for f in ([0] if CV else plan()):
    R = cover.pose() if CV else state(f / FPS)
    if not CV and shotof(f / FPS + 1e-4)[0] not in ('hook', 'alone', 'panic', 'type', 'read', 'call'): continue
    k = 'mom' if R['mom'] else 'son'
    if k not in C: c = Cat(k, .01); C[k] = c, path(c)
    c, P = C[k]; c.pose(**R[k]); loc, at, fov, *ro = R['cam']; loc, at = A(*loc), A(*at); roll = ro[0] if ro else 0
    d = norm(at - loc); r = norm(np.cross(d, A(0, 0, 1))); u = np.cross(r, d); q, s = np.cos(roll), np.sin(roll); r, u = q * r + s * u, q * u - s * r; F = 960 / np.tan(np.radians(fov) / 2); o = []
    for p in P: w = c.head_at(p) - loc; z = w @ d; o.append(np.stack([540 + F * (w @ r) / z, 960 - F * (w @ u) / z, F / z], -1))
    K.append(f); V.append(o)
np.savez_compressed(HERE + ('/tex/tears_cover.npz' if CV else '/tex/tears.npz'), k=np.array(K), v=np.array(V, 'f4')); print(len(K), V[0][0][::10])
