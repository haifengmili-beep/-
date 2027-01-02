"""封面 (专门摆拍)。node render.js still cover && python cover.py"""
import numpy as np; from comp import *
im = Image.open('out/still/cover.jpg').convert('RGB').resize((W, H), Image.LANCZOS).convert('RGBA')
g = np.zeros((H, W, 4), 'u1'); g[..., 3] = (np.clip((np.arange(H) - 1000) / 300, 0, 1)[:, None] * 120).astype('u1'); g[..., :3] = (40, 14, 50); im.alpha_composite(Image.fromarray(g))
for s_, y in (('儿子？', 335), ('怎么不接电话？', 455)): L = bubble(s_, True, 58); paste(im, L, W - 50 - L.width / 2, y)
paste(im, C_(chip, '17 条未回复', 50, (226, 48, 62, 250)), 235, 335)
paste(im, C_(text, '你不回消息那天', 114), W / 2, 1152); paste(im, C_(text, '*妈妈有多煎熬*', 132), W / 2, 1290)
im.convert('RGB').save('output/cover_9x16.jpg', quality=95); im.crop((0, 240, W, 1680)).convert('RGB').save('output/cover_3x4.jpg', quality=95)
