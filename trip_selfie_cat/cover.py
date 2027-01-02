"""封面: 单独摆拍的姿势 (不是成片截图)。python cover.py render [宽 采样 毛量] ; python cover.py comp"""
import sys, os, numpy as np
CAM = ((-.10, -6.1, 3.95), (-.10, 0, 3.22), 49., .0)
def poses():
    from film import state, CUT
    S, M, p, c = state(CUT['P2'] - .05)
    S.update(pos=(-.84, 0), lean=.02, yaw=.12, pitch=-.08, roll=.24, blink=(0., 0.), squint=0., smile=.55, smirk=0., open=.80, tongue=1.05, tside=.35, ear=(.95, .75), brow=1.)
    M.update(pos=(.80, -.15), lean=-.32, roll=-.16, yaw=-.16, pitch=-.03, smile=1.05, open=.75, blink=(1., 1.), squint=.6, brow=.6)
    return S, M
if sys.argv[1] == 'render':
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); from set import *
    W, SPP, DN = (int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 2 else (1080, 24, .6)
    X = Set(W, SPP); son = Cat('son', DN); mom = Cat('mom', DN); sc = Scarf(mom, (.72, .05, .09), True); co = Scarf(son, (.02, .09, .32), False); ph = Phone(); S, M = poses(); son.pose(**S); mom.pose(**M); sc.set(0); co.set(0); ph.set(mom.paws[1][0], A(.9, -5.2, 2.), None, show=False); X.camera(*CAM); X.shoot('out/cover_cat.png')
else:
    from comp import *
    bg = sea(560, 830, 2.75, 3., 0); im = toim(catlayer('out/cover_cat.png', bg))
    paste(im, textlayer('儿子唯一肯拍的合照', 106, (255, 226, 84), (38, 44, 92), 25), W / 2, 640); im = im.convert('RGB'); os.makedirs('output', exist_ok=True)
    im.save('output/cover_9x16.jpg', quality=95); im.crop((0, 240, 1080, 1680)).save('output/cover_3x4.jpg', quality=95)
