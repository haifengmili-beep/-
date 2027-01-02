"""封面: 专门摆拍 (不是截帧)。python cover.py render ; python cover.py"""
import sys, os
def pose():
    import film
    R = film.state(1.7); R['mom'].update(pitch=-.02, roll=.10, sad=1., brow=1., blink=(0., 0.), squint=.05, smile=-.6, open=.12, ear=(.5, .5), gaze=film.G(0, .02)); R['tears'] = (1., .62); R['cam'] = ((.0, -9, 2.9), (0, 0, 2.43), 21., 0); R['props'] = ['table']; return R
if __name__ == '__main__' and sys.argv[1:] == ['render']:
    import film, bpy, subprocess; subprocess.run([sys.executable, 'tears.py', 'cover'], check=True); R0 = pose(); st = lambda t: R0
    film.state = st; film.plan = lambda: [0]; sys.argv = ['film.py', 'out/cover', '1080', '16', '.45', '0']; src = open('film.py').read(); src = src[src.index("if __name__ == '__main__':"):]; exec(compile(src, 'film.py', 'exec'), {**vars(film), '__name__': '__main__'})
elif __name__ == '__main__':
    import comp, numpy as np, cv2; from PIL import Image; from comp import *
    def make(h, out):
        B = cv2.resize(bg.plate('night'), (W, H)) ** (1 / 2.2); c = comp.load('out/cover', 0); o = (1440 - 1080) // 2
        a = c[..., 3:]; rgb = np.clip(c[..., :3] / np.maximum(a, 1e-3), 0, 1) ** .74; I = np.clip(comp.wet((rgb * a + B * (1 - a)).astype('f4'), np.load('tex/tears_cover.npz')['v'][0], (1., .62)), 0, 1); im = Image.fromarray((I * 255).astype('u1')).convert('RGBA')
        top = (H - h) // 2 if h < H else 0; y0 = 250   # 3:4 取中间, 标题和脸都在中间 1080x810 里
        im = im.transform(im.size, Image.AFFINE, (1 / 1.065, 0, 540 * (1 - 1 / 1.065), 0, 1 / 1.065, 0), Image.BICUBIC); g = np.zeros((H, W, 4), 'u1'); g[..., 3] = (np.clip((np.arange(H) - 860) / 420, 0, 1)[:, None] * 165).astype('u1'); g[..., :3] = (18, 10, 30); im.alpha_composite(Image.fromarray(g))
        paste(im, C_(text, '你不回消息那天', 118), W / 2, 1120); paste(im, C_(text, '*妈妈有多煎熬*', 138), W / 2, 1275)
        b = C_(bubble, '儿子？回妈一句……', True, 50); paste(im, C_(chip, '17 条未回复', 44, (222, 48, 56, 240)), W / 2, 1420)
        im.crop((0, top, W, top + h)).convert('RGB').save(out, quality=95)
    make(1920, 'output/mom_waiting_cover_9x16.jpg'); make(1440, 'output/mom_waiting_cover_3x4.jpg')
