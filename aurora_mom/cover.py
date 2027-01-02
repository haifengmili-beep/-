"""封面: 背影镜头 + 大标题。python cover.py → output/cover_9x16.jpg, cover_3x4.jpg"""
import sys; sys.argv = ['x', 'out/cat', 'out/cv', '1080', '331']
from comp import *
CAP.clear(); f = 331; t = f / FPS; s = 'C'; R, fov = cam(t); sky.setaz(AZ[s]); B = sky.tone(sky.background(R, fov, W, H, t + 4, AZ[s], 1.35) * 1.25); C, a = cat(f)
im = Image.fromarray((np.clip(B * (1 - a) + C * 1.12, 0, 1) * 255).astype('u1'))
# 放大, 让猫更大
z = 1.3; w, h = int(W / z), int(H / z); x0, y0 = int(W * .5 - w / 2), H - h - 20; im = im.crop((x0, y0, x0 + w, y0 + h)).resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2))
def title(im, rows):
    im = im.copy()
    for s, px, y, col in rows:
        f = font(px, 900); w = ImageDraw.Draw(im).textlength(s, font=f); x = (im.width - w) / 2; sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).text((x, y + 6), s, font=f, fill=255, stroke_width=16, stroke_fill=255); im.paste((8, 14, 40), (0, 0), sh.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .7)))
        ImageDraw.Draw(im).text((x, y), s, font=f, fill=col, stroke_width=9, stroke_fill=(20, 22, 60))
    return im
Y, Wh = (255, 226, 92), (255, 255, 255)
title(im, [('妈妈第一次', 150, 330, Wh), ('看见极光', 210, 510, Y)]).save('output/cover_9x16.jpg', quality=94)
title(im.crop((0, H - 1440 - 60, W, H - 60)), [('妈妈第一次', 140, 110, Wh), ('看见极光', 200, 275, Y)]).save('output/cover_3x4.jpg', quality=94)
