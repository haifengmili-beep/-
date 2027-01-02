"""《妈妈在脑子里失去了他一百次》动作时间线。python film.py <输出目录> <宽> <采样> <毛量> <帧 @a:b:步 或 a,b,c>"""
import sys, time, os
import numpy as np
FPS = 24; STEP = dict(morning=2, noon=2, night=2, car=2, panic=2, memory=2)   # 每隔几帧渲一张 (默认 3), 中间由 comp.py 用光流补
SHOTS = [('hook', 3.4), ('morning', 4.0), ('noon', 3.4), ('dusk', 3.8), ('night', 3.6), ('sick', 2.4), ('rain', 2.4), ('alone', 2.4), ('car', 2.0), ('panic', 4.6), ('city', 5.6), ('type', 10.4), ('read', 5.6), ('memory', 7.6), ('call', 6.0), ('end', 5.4)]
CUT = {}; _t = 0.
for _n, _d in SHOTS: CUT[_n] = round(_t, 3); _t += _d
TOTAL = round(_t, 3); DUR = dict(SHOTS)
def ease(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def kf(t, *k):
    v = k[0][1]
    for (a, x), (b, y) in zip(k, k[1:]): v = v + (np.asarray(y) - np.asarray(x)) * ease(a, b, t)
    return v
def bl(t, *ts, d=.16): return max([0.] + [max(0., 1 - abs(t - x) / d) for x in ts]) ** .7
def talk(t, a, b): return (ease(a, a + .08, t) - ease(b - .1, b, t)) * (.25 + .45 * abs(np.sin((t - a) * 9))) if a < t < b else 0.
def shotof(t):
    for n, d in SHOTS:
        if t < CUT[n] + d - 1e-6: return n, t - CUT[n]
    return 'end', t - CUT['end']
G = lambda y, p=0.: ((y, p), (y, p))
MPH = (.05, -2.3, .72)   # 妈妈桌上手机的位置
def tap(u, *ts, s=.84):   # 爪子伸到手机上点几下 -> 身体坐标
    return lambda w: ((.16 / s, -1.88 / s, (1.02 + .16 * min([1.] + [abs(u - x) / .16 for x in ts])) / s), w)
def drop(u, a, d=1.5): return 0. if u < a else min(1., ((u - a) / d)) ** 1.4 if u < a + d + .5 else 0.
def state(t):
    n, u = shotof(t); D = DUR[n]; sh = lambda a, s: a * np.sin(t * .9 + s) + .5 * a * np.sin(t * 1.9 + 2 * s)
    ear = lambda s, b=0.: (b + .12 * max(0, np.sin(t * 6 + s) * np.sin(t * 2.2 + 2 * s)), b + .12 * max(0, np.sin(t * 5.3 + s + 2) * np.sin(t * 2 + s)))
    M = dict(t=t, breath=np.sin(t * 2.6), pos=(0., 0.), gaze=G(0, .16)); S = dict(t=t, breath=np.sin(t * 2.2), pos=(0., 0.)); R = dict(name=n, mom=None, son=None, kit=None, tears=None, mph=MPH, sph=None, props=['table', 'meal', 'frame'], head=0., patch=False)
    md = lambda z0, z1, x=0., aim=2.62, fov=33: ((x + .25 * np.sin(t * .35), -10.5 + (z1 - z0) * -u / D * 0 - 0, 3.5), (x * .5, 0, aim), kf(u, (0, z0 * fov), (D, z1 * fov)), sh(.004, 3))
    if n == 'hook':   # 夜里, 妈妈盯着手机掉眼泪
        M.update(sad=0.95, pitch=.13, roll=.03 * np.sin(t * .8), brow=.75, smile=-.45, squint=.10, blink=(bl(u, 1.25),) * 2, ear=ear(1, .38), gaze=G(0, .10)); R.update(mom=M, mood='night', tears=(drop(u, 1.15, 1.9), drop(u, -.1, 2.4)), cam=((.10, -9, 2.5), (.02, 0, 2.36), kf(u, (0, 23.5), (D, 21.5)), 0))
    elif n == 'morning':   # 高高兴兴发早安
        w = ease(.2, .5, u) * (1 - ease(2.2, 2.6, u)); M.update(paw=(None, tap(u, .7, .95, 1.2, 1.5, 1.8)(w)), pitch=kf(u, (.1, .02), (.5, .16), (2.3, .16), (2.8, .05)), yaw=.04 * np.sin(u * 2), roll=kf(u, (2.3, 0), (2.9, .14)), smile=.85, brow=.35, squint=.12, blink=(max(bl(u, .4, 3.4), .0),) * 2, open=.35 * ease(2.5, 2.8, u) * (1 - ease(3.3, 3.6, u)), ear=ear(0)); R.update(mom=M, mood='morning', cam=md(1.03, .97, .35))
    elif n == 'noon':      # 歪头看手机, 扭头装不看, 又飞快看回来
        M.update(sad=kf(u, (0, .1), (2.4, .1), (2.9, .6)), pitch=kf(u, (0, .12), (1.1, .12), (1.4, -.02), (2.2, -.02), (2.4, .17)), yaw=kf(u, (1.1, 0), (1.45, .62), (2.15, .62), (2.38, 0)), roll=kf(u, (0, .0), (.5, .20), (1.1, .20), (1.4, 0), (2.5, 0), (3., -.16)), smile=kf(u, (0, .35), (2.5, 0.)), brow=kf(u, (0, .3), (2.5, .6)), blink=(bl(u, .8, 1.25, 2.9),) * 2, gaze=G(kf(u, (1.5, 0), (1.7, -.45), (2.1, -.45), (2.3, 0)), .14), ear=ear(2, .05)); R.update(mom=M, mood='noon', cam=md(.97, .93, -.35))
    elif n == 'dusk':      # 趴低一点盯着屏幕, 叹气
        sg = np.sin(np.pi * np.clip((u - 1.9) / 1.3, 0, 1)); M.update(sad=0.9, fwd=.22 + .05 * sg, squash=.02 + .03 * sg, pitch=.16 + .06 * sg, yaw=.03 * np.sin(u), smile=-.25, brow=.65, blink=(max(.16, bl(u, .7), .9 * ease(1.9, 2.2, u) * (1 - ease(2.9, 3.1, u))),) * 2, ear=ear(3, .22 + .12 * sg), roll=.06, gaze=G(0, .16)); R.update(mom=M, mood='dusk', cam=md(.94, .88, .3, 2.5))
    elif n == 'night':     # 一遍遍打电话
        w = ease(.0, .2, u); j = .02 * np.sin(u * 23) * ease(1.5, 2.2, u); M.update(sad=0.9, paw=(None, tap(u, .45, 1.25, 2.0, 2.3, 2.6, 2.9)(w)), pitch=.15 + .03 * np.sin(u * 5), yaw=j + kf(u, (1.5, 0), (1.7, .22), (2., 0)), lean=.03 * np.sin(u * 3), smile=-.5, brow=.9, open=talk(u, .7, 1.3) + talk(u, 2.1, 2.9) * .9, blink=(bl(u, 1.6, 2.05),) * 2, ear=ear(4, .45), gaze=G(0, .16)); R.update(mom=M, mood='night', cam=md(.90, .78, -.25, 2.6))
    elif n == 'sick':      # 想象: 发烧
        S.update(sad=0.8, pitch=.10 + .05 * np.sin(u * 2.4), roll=.16 + .06 * np.sin(u * 1.7), lean=.16 + .05 * np.sin(u * 1.5), squash=.04, blink=(max(.60 + .18 * np.sin(u * 2.6), bl(u, 1.2)),) * 2, smile=-.4, brow=.6, open=.22 + .14 * np.sin(u * 7), ear=(.55, .65), breath=1.8 * np.sin(u * 7)); R.update(son=S, mood='sick', patch=True, props=['desk', 'patch'], mph=None, cam=((.3, -10, 3.3), (.18, 0, 2.95), kf(u, (0, 27.5), (D, 25.)), .05 * np.sin(u * 1.2)))
    elif n == 'rain':      # 想象: 没带伞
        j = .02 * np.sin(u * 40); S.update(sad=0.9, pitch=.20, yaw=kf(u, (0, -.3), (1.2, .22), (D, .25)) + j, roll=j * .8 - .05, fwd=.10, squash=.05, lean=j, blink=(max(.38, bl(u, .6, 1.5)),) * 2, smile=-.45, brow=.5, squint=.2, ear=(.75, .8)); R.update(son=S, mood='rain', props=['street'], mph=None, cam=((-.3, -12, 2.4), (0, 0, 2.45), kf(u, (0, 32), (D, 29)), 0))
    elif n == 'alone':     # 想象: 一个人躲着哭
        sob = max(0, np.sin(u * 8.)) ** 2; S.update(sad=1.0, pitch=.22 + .05 * sob, yaw=-.16, roll=-.10, fwd=.14, squash=.05 - .02 * sob, hop=.02 * sob, blink=(max(.45, bl(u, 1.)),) * 2, smile=-.6, brow=1., squint=.35, open=.18 * sob, ear=(.8, .7)); R.update(son=S, mood='alone', props=['desk'], mph=None, tears=(drop(u, -.6, 1.7), drop(u, .3, 1.7)), cam=((.4, -10, 3.1), (.02, 0, 2.85), kf(u, (0, 25.5), (D, 23)), 0))
    elif n == 'car':       # 想象: 车灯 (只有光, 什么都没发生)
        f = ease(.45, .7, u); S.update(sad=0.3, yaw=kf(u, (.3, -.75), (.6, .05)), pitch=-.05 * f, blink=(0., 0.), brow=f, smile=-.3, open=.45 * f, ear=(.2 + .6 * f, .2 + .6 * f), gaze=G(0, 0), squash=.05 * f); R.update(son=S, mood='car', props=['street'], mph=None, head=ease(.35, D, u) ** 1.7 * 26000, cam=((0, -12, 2.6), (0, 0, 2.75), kf(u, (0, 32), (D, 24)), 0))
    elif n == 'panic':     # 甩头: 呸呸呸! 然后愣住, 掉泪
        a = ease(0, .15, u) * (1 - ease(2.3, 2.7, u)); k = np.sin(u * 15); w = ease(.0, .25, u) * (1 - ease(2.5, 3.1, u)); pw = lambda sg: ((sg * .13, -1.30, 1.98 + .04 * k * a), w)
        M.update(sad=0.9, paw=(None, pw(.35)), pole=((-.6, .3, -.8), (.6, .3, -.8)), yaw=.52 * a * k, hop=.05 * a * abs(np.sin(u * 7.5)), roll=.17 * a * np.sin(u * 15 + 1.2), pitch=.02 + .13 * ease(2.4, 3., u), lean=.05 * a * np.sin(u * 7.5), blink=(max(.95 * a * (.5 + .5 * np.sign(np.sin(u * 3.2 + 1.2))) * (u < 2.2), bl(u, 3.1)),) * 2, smile=-.55, brow=1., open=(.60 * a * (.6 + .4 * abs(k))) + .10 * (1 - a), squint=.10, ear=(.85 - .35 * ease(2.6, 3.2, u),) * 2, gaze=G(0, .10)); R.update(mom=M, mood='panic' if u < 2.55 else 'night', tears=(drop(u, 3.5, 1.5), drop(u, 2.9, 1.7)), cam=((.0, -9.4, 3.0), (0, 0, 2.5), kf(u, (0, 27), (2.3, 30), (2.9, 26.5), (D, 24.5)), .05 * a * np.sin(u * 6)))
    elif n == 'city':      # 现实: 儿子加完班, 伸懒腰, 翻过手机
        y = np.sin(np.pi * np.clip((u - .15) / 1.3, 0, 1)) ** .8; w = ease(1.5, 2.0, u); ph = kf(u, (1.55, (.95, -1.9, .10)), (2.15, (.72, -1.75, 2.15))) + A3(sh(.02, 1), 0, sh(.02, 2)); sur = ease(2.5, 2.7, u)
        S.update(yaw=kf(u, (0, -.1), (1.4, -.1), (1.9, .20)), pitch=-.16 * y + kf(u, (1.4, 0), (2., .12)), open=.95 * y + .18 * sur * (1 - ease(3.1, 3.5, u)) + talk(u, 4.1, 5.0) * .5, blink=(max(.30 * (1 - sur), y ** .5, bl(u, 1.75, 3.5)),) * 2, squint=.2 * (1 - sur), smile=kf(u, (0, 0), (3.4, 0), (4., .35)), brow=.5 * sur, ear=ear(5, .30 * y), gaze=G(.22 * w, .18 * w), paw=(None, ((.62, -1.52, 1.50), w)), pole=((-.6, .5, -.6), (.9, .1, -.6)))
        R.update(son=S, mood='city', props=['desk', 'laptop', 'mug'], mph=None, sph=(tuple(ph), None if u < 1.75 else (0, -.5, 3.1)), cam=((.35, -11, 3.9), (.05, 0, 2.95), kf(u, (0, 36), (D, 32)), 0))
    elif n == 'type':      # 妈妈: 打了删, 删了打
        on = ease(.25, .5, u); w = ease(1.2, 1.5, u) * (1 - ease(8.6, 9.1, u)); tp = [x for a, b in ((1.5, 2.5), (3.9, 5.1), (6.3, 7.)) for x in np.arange(a, b, .22)] + [8.3]
        M.update(sad=kf(u, (0, .9), (.4, .4), (1.5, .9), (7.6, .9), (8.6, .55)), paw=(None, tap(u, *tp)(w)), pitch=kf(u, (0, .16), (.25, .16), (.5, .02), (1.2, .15), (8.8, .15), (9.4, .04)), yaw=.03 * np.sin(u * 1.3), roll=.03 * np.sin(u * .9), brow=kf(u, (0, .7), (.5, 1.), (1.2, .8)), smile=kf(u, (0, -.4), (.5, -.05), (1.5, -.45), (7.4, -.45), (8.4, .7)), blink=(max(bl(u, .9, 3.1, 5.6, 7.3, 9.2), 0),) * 2, squint=.1 + .25 * ease(7.8, 8.6, u), open=.25 * on * (1 - ease(.9, 1.2, u)), ear=ear(1, kf(u, (0, .4), (.4, 0.), (1.5, .3), (8.4, .12))), gaze=G(0, .12)); R.update(mom=M, mood='night', tears=(max(drop(u, .8, 2.2), drop(u, 4.6, 2.2), drop(u, 8.6, 1.9)), max(drop(u, 2.6, 2.2), drop(u, 6.4, 2.4))), cam=((.12 * np.sin(t * .4), -9, 2.9), (0, 0, 2.42), kf(u, (0, 29), (D, 24)), 0))
    elif n == 'read':      # 儿子: 一条条往上翻, 笑容没了
        S.update(sad=kf(u, (1.5, 0), (3., .9)), yaw=.18, pitch=kf(u, (0, .08), (D, .15)), roll=kf(u, (1.5, .02), (3., -.05)), smile=kf(u, (0, .25), (1.6, .25), (2.6, -.4)), brow=kf(u, (1.6, .1), (3., .9)), squint=.15 * ease(3, 4, u), blink=(max(.22 * (1 - ease(2, 2.6, u)), bl(u, 1.3, 3.0, 4.6)),) * 2, ear=ear(5, kf(u, (1.8, 0), (3., .5))), gaze=G(.2, .16 + .03 * np.sin(u * 4)), paw=(None, ((.62, -1.52, 1.50), 1.)), pole=((-.6, .5, -.6), (.9, .1, -.6))); R.update(son=S, mood='city', props=['desk', 'laptop', 'mug'], mph=None, sph=((.74 + sh(.015, 1), -1.75, 2.12), (0, -.5, 3.1)), tears=(0., drop(u, 3.9, 2.2)), cam=((.25, -10, 3.3), (.12, 0, 2.95), kf(u, (0, 28), (D, 24)), 0))
    elif n == 'memory':    # 小时候: 妈妈妈妈妈妈 / 哎
        hp = lambda *a: sum(np.sin(np.pi * np.clip((u - x) / .30, 0, 1)) for x in a); H = hp(.25, 1.25, 2.25, 2.75, 3.25, 3.7, 4.1); K = dict(t=t, breath=np.sin(t * 4), pos=(.72, -.95), hop=.16 * H, squash=.04 * (1 - min(1, H)), yaw=-.42 + .06 * np.sin(u * 5), pitch=-.26, roll=-.10 + .06 * np.sin(u * 3), open=.75 * min(1, H) * (u < 4.6), smile=.8, brow=.6, blink=(max(bl(u, .9, 2.), ease(5.2, 5.5, u)),) * 2, ear=ear(6), lean=-.25 * ease(4.7, 5.2, u), gaze=G(-.2, -.1))
        M.update(sad=.8, pos=(-.42, .1), yaw=.30, roll=kf(u, (0, .16), (4.6, .16), (5.2, .24)), pitch=.20, lean=.12 * ease(4.6, 5.2, u), smile=.72, squint=.25, brow=.5, blink=(max(ease(4.9, 5.3, u), ease(2.3, 2.5, u) * (1 - ease(3.0, 3.15, u)), bl(u, 1.2)),) * 2, open=sum(talk(u, a, a + .34) for a in (.72, 1.72, 2.55, 3.05, 3.5, 3.95, 4.35)) * .9, ear=ear(1), gaze=G(.2, .2)); R.update(mom=M, kit=K, mood='memory', props=['table'], mph=None, cam=((.1 + .15 * np.sin(t * .4), -10.5, 3.2), (.06, 0, 2.28), kf(u, (0, 31.5), (D, 27.5)), 0))
    else:                  # 手机亮了: 妈 我想你了 / 哎!
        r = ease(.15, .4, u); M.update(sad=kf(u, (0, .9), (.4, .5), (2.6, .5)), pitch=kf(u, (0, .18), (.15, .18), (.4, -.02), (1.3, .08)), yaw=.03 * np.sin(u * 2), roll=kf(u, (3., 0), (3.6, .08)), brow=.5 + .5 * r, smile=kf(u, (0, -.35), (1.5, 0), (2.6, 1.)), squint=.25 * ease(2.6, 3.1, u), open=.28 * r * (1 - ease(.9, 1.2, u)) + .55 * (ease(3.1, 3.3, u) - ease(3.8, 4.1, u)), blink=(max(bl(u, 1.1, 2.3), ease(3.15, 3.4, u) * (1 - ease(4., 4.2, u)), ease(4.5, 4.8, u)),) * 2, ear=ear(1, kf(u, (0, .4), (.3, 0))), gaze=G(0, .10)); R.update(mom=M, mood='hope', tears=(max(drop(u, 1.5, 2.), drop(u, 4.2, 2.4)), max(drop(u, 2.2, 2.2), drop(u, 5., 2.))), cam=((0, -9.4, 2.95), (0, 0, 2.42), kf(u, (0, 27), (6., 23.5)), 0))
    return R
def A3(*v): return np.array(v, 'f8')
def plan():
    r = []
    for n, d in SHOTS[:-1]:   # 结尾卡片用最后一张虚化, 不另渲
        a, b = round(CUT[n] * FPS), round((CUT[n] + d) * FPS) - 1; q = set(range(a, b, STEP.get(n, 3))) | {b}
        if n == 'panic': q |= set(range(a, a + 62))
        r += sorted(q)
    return r
if __name__ == '__main__':
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); from set import *
    out, W, SPP, DN, FR = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]; os.makedirs(out, exist_ok=True)
    ok = plan(); fr = ok[slice(*[int(x) if x else None for x in FR[1:].split(':')])] if FR[0] == '@' else [int(x) for x in FR.split(',')]
    if os.environ.get('TH'): bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = int(os.environ['TH'])
    X = Set(W, SPP); C = {}; E = {}; cur = None
    def get(k):   # 用到哪只才建哪只, 省内存
        if k not in C:
            C[k] = c = Cat('mom' if k == 'mom' else 'son', DN * (.6 if k == 'kit' else 1), *((.45, 1.5) if k == 'kit' else ())); E[k] = dict(scarf=Scarf(c, (.72, .05, .09) if k == 'mom' else (.02, .09, .32), k == 'mom'), tears=Tears(c))
            [X.faces.objects.link(q[1]) for q in c.head]
        return C[k]
    mp, sp = Phone((.93, .42, .50)), Phone((.06, .09, .16))
    for f in fr:
        o = f'{out}/{f:04d}.png'
        if os.path.exists(o) and not os.environ.get('FORCE'): continue
        lock = o[:-4] + '.lock'
        if os.path.exists(lock) and time.time() - os.path.getmtime(lock) < 900: continue
        open(lock, 'w').close(); t0 = time.time(); t = f / FPS; R = state(t); X.show(R['props'])
        for k in ('mom', 'son', 'kit'):
            if R[k]: c = get(k); c.pose(**R[k]); E[k]['scarf'].set(t); E[k]['tears'].set((R['tears'] or (0, 0)) if k != 'kit' else (0, 0))
            if k in C:
                for q in C[k].head + C[k].body: q[1].hide_render = not R[k]
                for q in E[k]['scarf'].all: q.hide_render = not R[k]
                if not R[k] or not R['tears']: E[k]['tears'].set((0, 0))
        if R['patch']: X.setpatch(C['son'])
        for p, q in ((mp, R['mph']), (sp, R['sph'])):
            for b in p.all: b.hide_render = not q
        if R['mph']: mp.set(A(*MPH), A(0, -.4, 2.7)); glow = (A(*MPH) + A(0, .06, .05), A(0, -.4, 2.7))
        elif R['sph']:
            at, fc = R['sph']; (sp.set(A(*at), A(*fc), .06) if fc else sp.flat(A(at[0], at[1], .06), .3)); glow = (A(*at) + norm(A(0, -.5, 3.1) - A(*at)) * .1, A(0, -.5, 3.1)) if fc else None
        else: glow = None
        X.mood(R['mood'], glow, R['head']); X.camera(*R['cam']); X.shoot(o[:-4] + '.part.png'); os.rename(o[:-4] + '.part.png', o); os.remove(lock); print('ok', f, R['name'], round(time.time() - t0, 1), flush=True)
