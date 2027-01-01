"""路线、步伐、摄影机 (walk.py 和 comp.py 共用)"""
import numpy as np
FPS, DUR, H = 24, 6.0, 14.; V, STRIDE, DUTY = 4.1, 3.5, .62; LOOK, EXPO = 'AgX - Medium High Contrast', 1.3
pol = lambda a, d: np.array([np.cos(np.radians(a)), np.sin(np.radians(a))]) * d
B0, B1, B2 = pol(57, 37), pol(50, 21), pol(27, 10.5)
_u = np.linspace(0, 1, 2001)[:, None]; _p = (1 - _u) ** 2 * B0 + 2 * _u * (1 - _u) * B1 + _u ** 2 * B2; _s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(_p, axis=0), axis=1))]
def path(s):
    """弧长 s -> 位置, 朝向 (猫静止时脸朝 -y)"""
    def at(s): return np.array([np.interp(s, _s, _p[:, k]) for k in (0, 1)]) + np.minimum(s, 0) * _d(_p[1] - _p[0]) + np.maximum(s - _s[-1], 0) * _d(_p[-1] - _p[-2])
    p = at(s); d = at(s + .05) - at(s - .05); return p, np.arctan2(d[1], d[0]) + np.pi / 2
_d = lambda v: v / np.linalg.norm(v)
def ease(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def look(t):
    """头: 先看一眼旁边, 再抬头看镜头"""
    p, h = path(V * t); to = np.arctan2(-p[1], -p[0]) + np.pi / 2 - h; to = np.clip((to + np.pi) % (2 * np.pi) - np.pi, -.75, .75)
    side = .50 * ease(.9, 1.5, t) * (1 - ease(2.0, 2.7, t)); up = ease(2.5, 3.4, t); return side + .85 * to * up, .08 - .46 * up, .07 * up * np.sin(1.2 * t)
def camera(t):
    """手持: 慢慢跟着猫转, 稍微拉近"""
    q = lambda t: np.array([*path(V * t)[0], -H + 2.1]); c = sum(q(t + d) for d in (-.5, -.25, 0, .25, .5)) / 5; c = c + np.array([.25 * np.sin(1.3 * t), .22 * np.sin(1.7 * t + 1), .20 * np.sin(2.1 * t + 2) + .10 * np.sin(4.3 * t)])
    f = _d(c); r = _d(np.cross(f, [0, 0, 1.])); u = np.cross(r, f); return np.stack([r, u, -f], 1), np.radians(20 + 9 * ease(1, 5.5, t))
def box(t):
    """猫和影子在画面里的范围 (0..1, 左下为原点), 只渲这一块"""
    R3, fov = camera(t); q = np.array([[x, y, z] for x in (-1.3, 1.3) for y in (-3.4, 3.2) for z in (0, 4.5)]); pos, h = path(V * t); cs, sn = np.cos(h), np.sin(h)
    g = lambda q: np.stack([cs * q[:, 0] - sn * q[:, 1] + pos[0], sn * q[:, 0] + cs * q[:, 1] + pos[1], q[:, 2] - H], 1); a = np.arange(0, 2 * np.pi, .3); ring = np.stack([3.1 * np.cos(a), 4.1 * np.sin(a), 0 * a], 1)
    q = np.r_[g(q), g(ring)] @ R3; k = np.tan(fov / 2); y = q[:, 1] / -q[:, 2] / k / 2 + .5; x = q[:, 0] / -q[:, 2] / (k * 9 / 16) / 2 + .5; return [float(np.clip(v, 0, 1)) for v in (x.min(), x.max(), y.min(), y.max() + .03)]
