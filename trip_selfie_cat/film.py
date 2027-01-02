"""《和儿子合影有多难》动作时间线。python film.py <输出目录> <宽> <采样> <毛量> <帧 a:b:步 或 a,b,c>"""
import sys, time, os
import numpy as np
FPS = 24; CUT = dict(A=0., B=3.2, C=6.0, P1=8.7, D=9.7, P2=11.8, E=13.0, F=14.8, END=16.6)
def ease(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def kf(t, *k):
    v = k[0][1]
    for (a, x), (b, y) in zip(k, k[1:]): v = v + (np.asarray(y) - np.asarray(x)) * ease(a, b, t)
    return v
def bl(t, *ts, d=.13): return max([0.] + [max(0., 1 - abs(t - x) / d) for x in ts]) ** .7   # 眨眼
def talk(t, a, b): return (ease(a, a + .08, t) - ease(b - .1, b, t)) * (.28 + .5 * abs(np.sin((t - a) * 11)) * (.6 + .4 * np.sin((t - a) * 5.3)))
def twitch(t, f, s): return np.sin(t * f + s) * np.sin(t * f * .37 + 2 * s)
def state(t):
    """-> 儿子姿势, 妈妈姿势, 手机, 镜头"""
    S = dict(t=t, breath=np.sin(t * 2.4)); M = dict(t=t, breath=np.sin(t * 2.9 + 1)); G = lambda y, p=0.: ((y, p), (y, p)); sh = lambda a, s: a * np.sin(t * 1.1 + s) + .5 * a * np.sin(t * 2.3 + 2 * s)
    ear = lambda s, b=0.: (b + .10 * max(0, twitch(t, 7, s)) , b + .10 * max(0, twitch(t, 6, s + 2)))
    hold = (1.02, -1.20, 2.10 + .03 * np.sin(t * 2.)); ph = None
    if t < CUT['B']:   # 妈妈: 儿子, 咱俩合个影! 儿子把脸转开
        M.update(pos=(1.12, -.1), yaw=kf(t, (0, -.55), (.9, -.70), (1.25, -.62), (2.5, -.62), (2.8, -.35)), pitch=-.05 + .05 * np.sin(t * 6) * (t < 1.5), smile=kf(t, (0, .9), (2.0, .9), (2.5, .15)), open=talk(t, .25, 1.45), blink=(bl(t, .75, 2.3),) * 2, squint=kf(t, (0, .15), (2.2, .15), (2.5, 0)), ear=ear(1, kf(t, (0, 0.), (2.1, 0), (2.5, .35))), gaze=G(-.25), roll=kf(t, (0, -.08), (1, .05), (2, -.02)), brow=kf(t, (0, .5), (2, .8)))
        S.update(pos=(-.98, 0), yaw=kf(t, (0, .10), (.35, .10), (.75, .48), (1.55, .48), (2.0, -.85)), pitch=kf(t, (0, .0), (1.5, .03), (2., -.14)), blink=(max(.34, bl(t, .5, 1.75)),) * 2, squint=.15, smile=kf(t, (0, -.05), (1.3, -.05), (1.6, -.35)), open=talk(t, 2.0, 2.35) * .6, ear=ear(0, kf(t, (0, .0), (1.3, .05), (1.8, .5))), gaze=G(kf(t, (0, 0.), (.3, .35), (1.5, .35), (1.9, -.3))), roll=kf(t, (1.5, 0.), (2., .06)))
        ph = dict(at=(1.30 + sh(.03, 1), -2.1, 3.92 + sh(.03, 2)), face=(.3, 0, 3.), tilt=.05); cam = ((.15 + .1 * np.sin(t * .8), -12 + .28 * t, 3.5), (.10, 0, 2.2 + .05 * t), 37.5)
    elif t < CUT['C']:   # 一屁股一屁股挪过去, 贴上去蹭: 就一张嘛~
        u = t - CUT['B']; hop = lambda a: np.sin(np.pi * np.clip((u - a) / .24, 0, 1)); x = kf(u, (.08, 1.12), (.32, .93), (.50, .93), (.74, .74)); rub = np.sin((u - 1.) * 7.) * ease(.95, 1.1, u) * (1 - ease(2.1, 2.4, u))
        M.update(pos=(x, -.1), hop=.14 * (hop(.08) + hop(.5)), squash=.05 * (hop(.28) + hop(.70)), lean=kf(u, (.7, 0.), (1.0, -.42), (2.5, -.42)) + .05 * rub, yaw=kf(u, (0, -.35), (.8, -.35), (1.0, -.22)) + .05 * rub, roll=kf(u, (.7, 0), (1., -.26)) + .05 * rub, pitch=-.10 + .07 * rub, blink=(max(bl(u, .4), ease(.9, 1.05, u) * (1 - ease(2.25, 2.4, u))),) * 2, smile=kf(u, (0, .5), (.5, 1.)), brow=.5, squint=.25 * ease(.8, 1., u), open=talk(u, 1.05, 2.0), ear=ear(1, .05))
        S.update(pos=(-.98, 0), lean=kf(u, (.7, 0.), (1.0, -.26), (2.6, -.20)) + .04 * rub, yaw=kf(u, (0, -.75), (.9, -.75), (1.15, -.5), (1.7, -.5), (2.1, .05)), roll=kf(u, (.8, .06), (1.05, .02)) + .03 * rub, pitch=kf(u, (0, -.1), (1.8, -.06), (2.2, .10), (2.7, .04)), blink=(max(.38, bl(u, .6), ease(1.85, 2.05, u) * (1 - ease(2.45, 2.6, u))),) * 2, squint=.3, smile=-.3, ear=ear(0, kf(u, (0, .5), (.9, .5), (1.05, .9), (2.2, .6))), gaze=G(kf(u, (.2, -.3), (.5, .45), (1.2, .45), (1.5, .1)), kf(u, (1.1, 0.), (1.4, -.32), (1.85, -.32), (2.1, 0))), squash=.02 * ease(1.9, 2.3, u))   # 翻白眼 -> 叹气
        ph = dict(at=(1.75 + sh(.05, 1), -1.9, 4.5 + sh(.05, 2)), face=(.3, 0, 3.), tilt=.1); cam = ((-.05 + .05 * np.sin(t), -9.6 + .12 * u, 3.55), (-.17, 0, 2.5), 36.)
    elif t < CUT['E']:   # 手机自拍画面
        two = t >= CUT['D'] - 1e-6; u = t - CUT[('C', 'D')[two]]; M.update(pos=(.80, -.15), lean=-.30, roll=-.12, yaw=-.06 + sh(.02, 1), smile=1., squint=.18, brow=.3)
        S.update(pos=(-.92, 0), lean=-.05, roll=.02)
        cam = ((-.10 + sh(.05, 1), -6.5 + sh(.05, 4), 3.85 + sh(.05, 2)), (-.20 + sh(.03, 3), 0, 2.70 + sh(.03, 5)), 49., sh(.012, 6))
        if not two:   # 3-2-1, 最后一刻挤出假笑
            M.update(yaw=kf(u, (0, -.35), (.5, -.35), (.8, -.05)), blink=(bl(u, .65, 1.6),) * 2, open=talk(u, .15, .55) + .25 * ease(1.9, 2.1, u), pitch=-.04 + .03 * np.sin(u * 5), ear=ear(1))
            f = ease(1.95, 2.25, u); S.update(yaw=kf(u, (0, -.30), (.9, -.30), (1.3, .04)), pitch=kf(u, (0, .06), (1.9, .06), (2.3, -.04)), blink=(max(.42 - .10 * f, bl(u, 1.0)),) * 2, squint=.15 + .55 * f, smile=-.25 + f * (1.38 + .07 * np.sin(u * 46)), smirk=.14 * f * np.sin(u * 38), ear=ear(0, .30 + .25 * f), gaze=G(kf(u, (0, -.25), (.5, .35), (.9, .35), (1.2, 0.))), roll=.02 + .05 * f)
        else:         # 再来一张! -> 鬼脸
            f = ease(1.42, 1.62, u); w = .10 * np.sin((u - 1.5) * 26) * f * np.exp(-max(0, u - 1.5) * 5)
            M.update(yaw=kf(u, (0, -.45), (.65, -.45), (.95, -.03)), open=talk(u, .1, .65) + .55 * ease(1.3, 1.5, u), blink=(max(bl(u, .8), ease(1.45, 1.6, u)),) * 2, squint=.18 + .5 * ease(1.4, 1.6, u), ear=ear(1), pitch=-.06 + .03 * np.sin(u * 6))
            gz = lambda s: (kf(u, (0, 0.), (.25, 0.), (.45, .40), (.95, .40), (1.15, 0.), (1.42, 0), (1.6, s * .52)), .12 * f)
            S.update(yaw=kf(u, (0, 0), (.9, 0.), (1.1, -.1), (1.4, -.1), (1.62, .10)), pitch=.03 + .07 * ease(1.1, 1.3, u) * (1 - f) - .10 * f, blink=(max(.42 * (1 - f), bl(u, 1.1)),) * 2, squint=.25 * (1 - f), smile=kf(u, (0, .25), (.5, -.25), (1.0, -.1), (1.25, .35), (1.6, .5)), smirk=.35 * ease(1.05, 1.25, u) * (1 - f), ear=ear(0, .25 + .68 * f), gaze=(gz(1), gz(-1)), brow=f, open=.72 * f, tongue=f * (1 + .5 * w), tside=.6 * f * np.sin(u * 9), roll=.02 + .30 * f + w, hop=.05 * np.sin(np.pi * np.clip((u - 1.42) / .25, 0, 1)))
    else:   # 妈妈看照片笑得停不下来, 儿子别过脸偷偷笑
        u = t - CUT['E']; la = np.sin(u * 17) * ease(.15, .3, u); M.update(pos=(.84, -.1), yaw=kf(u, (0, .05), (1.1, .05), (1.4, -.3)), pitch=.24 - .22 * ease(.25, .45, u) + .035 * la, smile=1.05, squint=1., blink=(ease(.25, .4, u),) * 2, open=.25 + .60 * ease(.15, .3, u) + .12 * la, hop=.025 * abs(la), lean=-.10 + .04 * np.sin(u * 4), roll=-.05 + .08 * np.sin(u * 4.5), ear=ear(1))
        S.update(pos=(-.96, 0), yaw=kf(u, (0, .30), (.35, .30), (.75, -.55), (1.8, -.48)), pitch=-.03, blink=(max(.36, bl(u, .6)),) * 2, squint=.2 + .5 * ease(.9, 1.2, u), smile=kf(u, (0, -.1), (.85, -.1), (1.2, .85)), ear=ear(0, kf(u, (0, .2), (1, .1))), gaze=G(kf(u, (.3, .3), (.7, -.2), (.95, -.2), (1.2, .42))), lean=-.06)
        hold = (.72, -1.25, 1.55); ph = dict(at=(.98, -2.0, 1.85), face=(.95, -.3, 3.1), tilt=.12); cam = ((0, -9.4 + .15 * u, 3.6), (-.14, 0, 2.45), 37.)
    M['paw'] = (None, (hold, 1.)); return S, M, ph, cam
def plan():
    """要渲的时间段 -> 帧号"""
    r = []; 
    for a, b in ((0., CUT['P1']), (CUT['D'], CUT['P2']), (CUT['E'], CUT['F'])): r += [f for f in range(round(CUT['END'] * FPS)) if a <= f / FPS < b]
    return r
if __name__ == '__main__':
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); from set import *
    out, W, SPP, DN, FR = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]; os.makedirs(out, exist_ok=True)
    ok = plan(); fr = ok[slice(*[int(x) if x else None for x in FR[1:].split(':')])] if FR[0] == '@' else [int(x) for x in FR.split(',')]
    if os.environ.get('TH'): bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = int(os.environ['TH'])
    X = Set(W, SPP); son = Cat('son', DN); mom = Cat('mom', DN); sc = Scarf(mom, (.72, .05, .09), True); co = Scarf(son, (.02, .09, .32), False); ph = Phone()
    for f in fr:
        o = f'{out}/{f:04d}.png'; 
        if os.path.exists(o) and not os.environ.get('FORCE'): continue
        lock = o[:-4] + '.lock'
        if os.path.exists(lock) and time.time() - os.path.getmtime(lock) < 600: continue
        open(lock, 'w').close(); t0 = time.time(); t = f / FPS; S, M, p, cam = state(t); son.pose(**S); mom.pose(**M); sc.set(t); co.set(t); h = mom.paws[1][0]
        if p: ph.set(h, A(*p['at']), A(*p['face']), p['tilt'])
        else: ph.set(h, A(cam[0][0] + 1.0, cam[0][1] + .9, cam[0][2] - 1.9), None, show=False)
        X.camera(*cam); X.shoot(o[:-4] + '.part.png'); os.rename(o[:-4] + '.part.png', o); os.remove(lock); print('ok', f, round(time.time() - t0, 1), flush=True)
