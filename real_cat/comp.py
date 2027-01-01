"""把猫放进实拍房间。python comp.py <猫帧目录> <输出目录> <宽> <帧号...>"""
import sys, os, numpy as np; from scipy.ndimage import map_coordinates; from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); from path import *
IN, OUT, W = sys.argv[1], sys.argv[2], int(sys.argv[3]); TEX = os.environ.get('TEX', HERE + '/tex'); os.makedirs(OUT, exist_ok=True); png = OUT + '/../room_agx.png'
if not os.path.exists(png):
    import bpy; i = bpy.data.images.load(TEX + '/room8k.hdr'); S = bpy.context.scene; S.view_settings.view_transform = 'AgX'; S.view_settings.look = LOOK; S.view_settings.exposure = EXPO; S.render.image_settings.file_format = 'PNG'; i.save_render(png, scene=S)
E = np.asarray(Image.open(png).convert('RGB')).astype('f4'); EH, EW = E.shape[:2]; hh = W * 16 // 9
fr = sys.argv[4]; fr = range(*map(int, fr.split(':'))) if ':' in fr else map(int, fr.split(','))
for f in fr:
    R, fov = camera(f / FPS); k = np.tan(fov / 2) / (hh / 2); X, Y = np.meshgrid((np.arange(W) + .5 - W / 2) * k, (hh / 2 - np.arange(hh) - .5) * k); d = np.stack([X, Y, -np.ones_like(X)], -1) @ R.T; u = .5 - np.arctan2(d[..., 1], d[..., 0]) / (2 * np.pi); v = .5 - np.arctan2(d[..., 2], np.hypot(d[..., 0], d[..., 1])) / np.pi
    x0 = int((u.min()) * EW) - 4; x1 = int(u.max() * EW) + 5; c = E[:, np.arange(x0, x1) % EW]; B = np.stack([map_coordinates(c[..., q], [v * EH - .5, u * EW - .5 - x0], order=3, mode='nearest') for q in range(3)], -1)
    I = np.asarray(Image.open(f'{IN}/{f:04d}.png').convert('RGBA').resize((W, hh), 3)).astype('f4'); a = I[..., 3:] / 255; bx = box(f / FPS); gx, gy = (np.arange(W) + .5) / W, 1 - (np.arange(hh) + .5) / hh; e1 = lambda v, p: np.where(p > 0, ease(p, p + .20, v), 1); e2 = lambda v, p: np.where(p < 1, 1 - ease(p - .20, p, v), 1); ft = (e1(gx, bx[0]) * e2(gx, bx[1]))[None] * e1(gy, bx[2])[:, None]; sh = ((I[..., :3].max(-1) < 14) & (a[..., 0] < .8)); a = np.where(sh[..., None], a * ft[..., None], a); o = I[..., :3] * a + B * (1 - a); o += np.random.default_rng(f).normal(0, 1.6, (hh, W, 1)); Image.fromarray(np.clip(o, 0, 255).astype('u1')).save(f'{OUT}/{f:04d}.jpg', quality=95)
