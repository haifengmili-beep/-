"""封面 (专门摆拍)。node render.js still cover && python cover.py"""
import numpy as np; from comp import *
im = Image.open('out/still/cover.jpg').convert('RGB').resize((W, H), Image.LANCZOS).convert('RGBA')
g = np.zeros((H, W, 4), 'u1'); g[..., 3] = (np.clip((np.arange(H) - 930) / 420, 0, 1)[:, None] * 150).astype('u1'); g[..., :3] = (40, 14, 50); im.alpha_composite(Image.fromarray(g))
paste(im, C_(text, '你不回消息那天', 118), W / 2, 1130); paste(im, C_(text, '*妈妈有多煎熬*', 138), W / 2, 1285); paste(im, C_(chip, '17 条未回复', 46, (226, 48, 62, 245)), W / 2, 1430)
im.convert('RGB').save('output/cover_9x16.jpg', quality=95); im.crop((0, 240, W, 1680)).convert('RGB').save('output/cover_3x4.jpg', quality=95)
