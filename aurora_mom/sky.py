"""真实雪坡全景 + 程序极光。摄影机在原点看向 +y; 方向 -> 颜色"""
import os, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
HERE = os.path.dirname(os.path.abspath(__file__)); Image.MAX_IMAGE_PIXELS = None
def ss(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
N = 2048; EXT = 9.
_r = np.random.default_rng(11); _t = [gaussian_filter(_r.normal(size=(256, 256)), 3, mode='wrap') for _ in range(4)]; _t = [t / t.std() for t in _t]
def noise(i, x, y): return map_coordinates(_t[i], [y * 256 % 256, x * 256 % 256], order=1, mode='grid-wrap')
def field(t):
    """俯视的极光带: 几条弯曲的薄帘, 随时间飘"""
    g = np.linspace(-EXT, EXT, N); X, Y = np.meshgrid(g, g); o = np.zeros((N, N))
    wx = .55 * noise(0, X * .030 + t * .0016, Y * .030) + .22 * noise(1, X * .085 - t * .0030, Y * .085 + t * .001)
    for y0, a, w, sp in ((1.9, 1., .10, 1.), (3.5, .85, .15, -.7), (6.0, .7, .24, .8), (.2, .55, .12, -1.), (-2.2, 1., .15, .8), (-4.6, .8, .2, -1)):
        d = Y - y0 - .42 * np.sin(X * .62 + y0 + t * .10 * sp) - .28 * X * .35 - wx * (.9 + .12 * abs(y0))
        k = .45 + .55 * ss(-1.0, 1.3, noise(2, X * .045 + sp * t * .005, Y * .01 + y0))           # 一段亮一段暗
        ray = .50 + .5 * ss(-1.1, 1.5, noise(3, X * .42 + sp * t * .012, Y * .03 + y0 * .3 + t * .003)) * (.55 + .45 * ss(-1.2, 1.2, noise(1, X * 1.3 - sp * t * .02, Y * .05 + y0)))       # 竖条纹
        o += a * k * ray * np.exp(-np.where(d < 0, d / (w * .32), d / (w * 1.3)) ** 2 )
    return o.astype('f4')
LAY = 72; HH = np.linspace(1., 2.55, LAY)
def aurora(d, F, t):
    """d (...,3) 单位方向 -> 线性 RGB"""
    sh = d.shape[:-1]; z = np.maximum(d[..., 2], .03).ravel(); hx = (d[..., 0].ravel() / z); hy = (d[..., 1].ravel() / z); o = np.zeros((len(z), 3), 'f4')
    G, T, P, R = np.array([.10, 1., .38]), np.array([.05, .75, .75]), np.array([.55, .22, .95]), np.array([.9, .16, .45])
    dist = np.hypot(hx, hy); fade = np.exp(-dist * .10) * ss(.03, .16, d[..., 2].ravel())
    yy, xx = np.indices(sh); J = ((52.9829189 * ((.06711056 * xx + .00583715 * yy) % 1)) % 1).ravel() - .5; dh = HH[1] - HH[0]
    for h0 in HH:
        h = h0 + J * dh
        e = ((h - 1) / 1.55)[:, None]; f = map_coordinates(F, [(hy * h + EXT) / (2 * EXT) * (N - 1), (hx * h + EXT) / (2 * EXT) * (N - 1)], order=1, mode='constant')
        I = ss(-.01, .05, e) * np.exp(-e * 3.1) * (1 - ss(.75, 1, e)); c = G * (1 - ss(.1, .4, e)) + (T * .25 + P * .75) * ss(.1, .4, e) * (1 - .5 * ss(.5, .9, e)) + R * .5 * ss(.5, .9, e); o += f[:, None] * I * c
    return (o * (fade * 17 / LAY )[:, None]).reshape(*sh, 3)
def flat(t): return 1 + .13 * np.sin(1.1 * t + .4) + .07 * np.sin(2.7 * t)   # 整体明暗呼吸
# ---- 星星 (钉在天球上)
_s = np.random.default_rng(4); _v = _s.normal(size=(9000, 3)); _v[:, 2] = np.abs(_v[:, 2]); STAR = _v / np.linalg.norm(_v, axis=1)[:, None]; SM = np.minimum(_s.pareto(1.6, 9000) * .16 + .05, 2.2); SC = np.clip(np.array([1, 1, 1.]) + _s.normal(0, .12, (9000, 1)) * np.array([1, 0, -1.]), .6, 1.3)
def stars(R, k, W, Hh, t):
    o = np.zeros((Hh, W, 3), 'f4'); q = STAR @ R; ok = q[:, 2] < -.05; q = q[ok]; x = q[:, 0] / -q[:, 2] / k + W / 2; y = Hh / 2 - q[:, 1] / -q[:, 2] / k; m = SM[ok] * (1 + .25 * np.sin(t * (2 + SM[ok] * 3) + x)); c = SC[ok]
    i = (x > 3) & (x < W - 4) & (y > 3) & (y < Hh - 4)
    for X, Y, M, C in zip(x[i], y[i], m[i], c[i]):
        x0, y0 = int(X), int(Y); g = np.arange(-3, 4); w = np.exp(-(((g + x0 - X)[None] ** 2 + (g + y0 - Y)[:, None] ** 2) / (.9 + .7 * M))); o[y0 - 3:y0 + 4, x0 - 3:x0 + 4] += (w * M)[..., None] * C
    return o * .55
# ---- 全景: 转线性, 抠天空
_E = None
def pano():
    global _E
    if _E is None:
        E = (np.asarray(Image.open(HERE + '/tex/snowy_hillside.jpg').convert('RGB')) / 255.).astype('f4') ** 2.2; h, w = E.shape[:2]; L = E @ np.array([.3, .59, .11], 'f4')
        E = np.dstack([E, skymask(E, L)]); _E = E.astype('f4')
    return _E
def skymask(E, L):
    """天空: 从顶上往下连通的亮区; 树枝之间用亮度做软边"""
    h, w = L.shape; from scipy.ndimage import label
    hi = gaussian_filter(L, 1.0); thr = np.where(np.arange(h)[:, None] < h * .40, .05, np.where(np.arange(h)[:, None] < h * .455, .09, .20)); m = hi > thr; m[int(h * .497):] = False
    lab, n = label(m); keep = np.unique(lab[:int(h * .2)]); m = np.isin(lab, keep[keep > 0]); top = np.zeros_like(m); top[:int(h * .2)] = True
    return gaussian_filter((m | top).astype('f4'), .7)
def sample(E, d, az):
    h, w = E.shape[:2]; u = (az / 360 + np.arctan2(d[..., 0], d[..., 1]) / (2 * np.pi)) % 1; u = np.where(u - u.mean() > .5, u - 1, u); v = .5 - np.arcsin(np.clip(d[..., 2], -1, 1)) / np.pi
    x0 = int(u.min() * w) - 4; x1 = int(u.max() * w) + 5; y0 = max(0, int(v.min() * h) - 4); y1 = min(h, int(v.max() * h) + 5); c = E[y0:y1, np.arange(x0, x1) % w]
    return np.stack([map_coordinates(c[..., q], [v * h - .5 - y0, u * w - .5 - x0], order=1, mode='nearest') for q in range(E.shape[2])], -1)
def dirs(R, fov, W, Hh):
    k = np.tan(fov / 2) / (Hh / 2); X, Y = np.meshgrid((np.arange(W) + .5 - W / 2) * k, (Hh / 2 - np.arange(Hh) - .5) * k); d = np.stack([X, Y, -np.ones_like(X)], -1); return (d / np.linalg.norm(d, axis=-1, keepdims=True)) @ R.T, k
def tone(x): x = np.maximum(x, 0); y = 1 - np.exp(-x * 1.25); return y ** (1 / 2.2)
def background(R, fov, W, Hh, t, az, gain=1.):
    """线性 RGB 背景"""
    d, k = dirs(R, fov, W, Hh); F = field(t); s = 3 if W % 3 == 0 and Hh % 3 == 0 else 2; dl, _ = dirs(R, fov, W // s, Hh // s); a = aurora(dl, F, t); a = np.stack([zoom(gaussian_filter(a[..., i], (1.6, 1.1)), s, order=1, grid_mode=True, mode='nearest') for i in range(3)], -1) * flat(t) * gain
    gl = np.stack([gaussian_filter(a[..., i], 45) for i in range(3)], -1); el = np.clip(d[..., 2], 0, 1)[..., None]
    sky = np.array([.0035, .009, .026]) * (1 - .4 * el) + np.array([.008, .026, .034]) * np.exp(-el * 9) + a + .16 * gl
    sky += stars(R, k, W, Hh, t) * np.clip(1 - .6 * a.max(-1, keepdims=True), .1, 1) * ss(.0, .25, d[..., 2])[..., None]
    P = sample(pano(), d, az); L = P[..., :3] @ np.array([.3, .59, .11]); m = P[..., 3:]; amb = a.mean((0, 1)) / max(a.mean(), 1e-6)   # 雪地吃极光的颜色
    L = np.clip(L, 0, 1)[..., None] ** 1.45; near = ss(.0, -.35, d[..., 2])[..., None]
    gnd = L * (np.array([.17, .31, .66]) + np.array([.10, .80, .46]) * (.36 * flat(t)) * (1 - .25 * near)) * gain ** .5
    o = sky * m + gnd * (1 - m); q = WIN @ R; ok = q[:, 2] < -.1
    for (x, y, z), b in zip(q[ok], WB[ok]):   # 山谷小镇的暖灯
        x, y = x / -z / k + W / 2, Hh / 2 - y / -z / k; u = W / 1080
        if -40 < x < W + 40 and 0 < y < Hh: r_ = int(34 * u) + 2; x0, y0 = int(x), int(y); xs = np.arange(max(0, x0 - r_), min(W, x0 + r_)); ys = np.arange(max(0, y0 - r_), min(Hh, y0 + r_)); dd = (xs[None] - x) ** 2 + (ys[:, None] - y) ** 2; o[ys[:, None], xs[None]] += (b * (np.exp(-dd / (2 * (1.9 * u + .3) ** 2)) * 1.5 + .10 * np.exp(-dd / (2 * (10 * u) ** 2))))[..., None] * np.array([1., .56, .20])
    return o
def _win():
    r = np.random.default_rng(8); P = pano()[..., :3].sum(-1); h, w = P.shape; o = []
    while len(o) < 46:
        u, v = r.uniform(.49, .66), r.uniform(.500, .516)
        if P[int(v * h), int(u * w)] < .12: o.append((u, v))
    return np.array(o)
WB = np.random.default_rng(3).uniform(.35, 1, 46); WIN = None
def setaz(az):
    global WIN
    q = _win(); a = (q[:, 0] - az / 360) * 2 * np.pi; e = (.5 - q[:, 1]) * np.pi; WIN = np.stack([np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)], 1)
def look_at(yaw, pitch):
    f = np.array([np.sin(yaw) * np.cos(pitch), np.cos(yaw) * np.cos(pitch), np.sin(pitch)]); r = np.cross(f, [0, 0, 1.]); r /= np.linalg.norm(r); u = np.cross(r, f); return np.stack([r, u, -f], 1)
if __name__ == '__main__':
    import time
    ims = []
    for az, p, fov, t in ((168, 14, 66, 10), (150, 14, 66, 12), (190, 14, 66, 14), (160, 2, 50, 2), (200, 0, 50, 3)):
        q = time.time(); setaz(az); b = background(look_at(0, np.radians(p)), np.radians(fov), 540, 960, t, az); ims.append((tone(b) * 255).astype('u1')); print(time.time() - q)
    Image.fromarray(np.concatenate(ims, 1)).save('output/_sky.jpg', quality=92)
