"""真实照片背景: 从 360° 全景里取一块, 虚化 + 按时间调色。plate(镜头) -> (高, 宽, 3) 线性 0..1"""
import os, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); W, H = 1080, 1920; _im = {}
def pano(n):
    if n not in _im: _im[n] = (cv2.imread(f'{HERE}/tex/bg_{n}.jpg')[..., ::-1].astype('f4') / 255) ** 2.2
    return _im[n]
def view(n, u0, pitch, fov, w, h):
    P = pano(n); ph, pw = P.shape[:2]; f = h / 2 / np.tan(np.radians(fov) / 2); x, y = np.meshgrid((np.arange(w) - w / 2) / f, (h / 2 - np.arange(h)) / f); c, s = np.cos(np.radians(pitch)), np.sin(np.radians(pitch)); Y = c - s * y; Z = s + c * y
    lon = np.arctan2(x, Y) / (2 * np.pi) + u0; lat = .5 - np.arctan2(Z, np.hypot(x, Y)) / np.pi; return cv2.remap(P, ((lon % 1) * pw).astype('f4'), (lat * ph).astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
def glow(h, w, x, y, r, col, a): Y, X = np.mgrid[0:h, 0:w]; return np.exp(-(((X - x * w) / w) ** 2 + ((Y - y * h) / w) ** 2) / r ** 2)[..., None].astype('f4') * np.array(col, 'f4') * a
#        照片, 中心经度, 俯仰, 视角, 虚化, 亮度, 颜色
LOOK = dict(morning=('lythwood_room', .648, 2, 62, 7, 1.0, (1.06, 1., .90)), noon=('lythwood_room', .648, 2, 62, 7, 1.08, (1, 1.01, 1.02)), dusk=('lythwood_room', .648, 2, 62, 7, .62, (1.35, .78, .48)),
    night=('lythwood_room', .648, 2, 62, 7, .085, (.62, .78, 1.35)), hope=('lythwood_room', .648, 2, 62, 7, .16, (1.15, .85, .75)), memory=('lythwood_room', .648, 2, 62, 11, 1.15, (1.25, 1., .68)),
    sick=('hotel_room', .82, 4, 62, 14, .16, (.55, .85, 1.25)), rain=('cobblestone_street_night', .42, 8, 66, 9, .55, (.72, .85, 1.25)), alone=('hotel_room', .58, 4, 60, 16, .07, (.5, .75, 1.4)), car=('cobblestone_street_night', .63, 6, 66, 12, .35, (.85, .9, 1.2)), city=('shanghai_bund', .565, 7, 44, 9, .8, (1., .92, 1.1)))
def plate(k, pad=1.12):
    n, u, p, fv, sig, gain, col = LOOK[k]; w, h = int(W * pad), int(H * pad); I = view(n, u, p, fv, w, h)
    if n == 'lythwood_room' and k in ('night', 'hope', 'dusk'):   # 窗外跟着天黑: 亮的窗户换成夜色
        I = I.copy(); lum = I.mean(-1, keepdims=True); m = np.zeros((h, w), 'f4'); x0, x1, y0, y1 = WIN; m[int(y0 * h):int(y1 * h), max(0, int(x0 * w)):int(x1 * w)] = 1; m = cv2.GaussianBlur(m, (0, 0), 8)[..., None]
        out = np.array((.16, .32, .95) if k != 'dusk' else (1.9, .62, .20), 'f4') * ((.25 + .25 * lum) if k != 'dusk' else (.3 + .8 * lum)); m = m * (.55 if k == 'dusk' else 1); I = I * (1 - m) + out * m * 1.5; r = np.random.default_rng(3)
        for _ in range(26 if k != 'dusk' else 0): cv2.circle(I, (int(r.uniform(.0, .42) * w), int(r.uniform(.60, .79) * h)), int(r.uniform(7, 16)), [float(c) * float(r.uniform(4, 11)) for c in ((1, .55, .2), (1, .8, .5), (.5, .7, 1))[r.integers(3)]], -1, cv2.LINE_AA)
    I = np.minimum(I, 1.5 if k not in ('night', 'hope') else 9) * gain * np.array(col, 'f4')
    if k in ('night', 'hope'): a = 1 if k == 'night' else 1.7; I += glow(h, w, .93, .40, .30, (1., .50, .18), .30 * a) * (.35 + 3 * view(n, u, p, fv, w, h)) + glow(h, w, .05, .46, .22, (1., .45, .15), .12 * a)
    if k == 'city':   # 写字楼落地窗的窗框
        I = cv2.GaussianBlur(I, (0, 0), sig); hi = np.maximum(I - .35, 0); I = I + 1.2 * cv2.GaussianBlur(hi, (0, 0), 26)
        for x in (.17, .80): I[:, int((x - .012) * w):int((x + .012) * w)] = (.012, .011, .016)
        I[int(.235 * h):int(.245 * h)] = (.012, .011, .016); return np.clip(cv2.GaussianBlur(I, (0, 0), 4), 0, 1)
    return np.clip(cv2.GaussianBlur(I, (0, 0), sig), 0, 1)
WIN = (-.1, .435, .295, .815)
if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['plates']:   # 给 three.js 用的背景图 (夜里也调亮一些, 更饱和)
        G = dict(night=2.1, hope=1.9, dusk=1.5, sick=3.4, rain=1.7, alone=3.6, car=1.5, city=1.15, morning=1.05, noon=1.0, memory=1.1)
        for k in LOOK:
            I = np.clip(plate(k) * G[k], 0, 1) ** (1 / 2.2); m = I.mean(-1, keepdims=True); cv2.imwrite(f'{HERE}/tex/plates/{k}.jpg', (np.clip(m + (I - m) * 1.15, 0, 1) * 255).astype('u1')[..., ::-1], [1, 94])
        sys.exit()
    r = []
    for k in LOOK: r.append(cv2.resize((plate(k) ** (1 / 2.2) * 255).astype('u1'), (270, 480), interpolation=cv2.INTER_AREA))
    cv2.imwrite(sys.argv[1], np.hstack(r)[..., ::-1])
