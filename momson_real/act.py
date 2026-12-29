"""15 秒的动作: 一直迎着镜头往前走; 看 -> 摸头 -> 斜眼 -> 大笑 -> 亲脸 -> 儿子把脸扭向一边 (不笑)。"""
from quad import *
FPS, DUR = 24, 15.; sin, pi = np.sin, np.pi; SPEED = V * SC   # 米/秒
def seg(t, a, b): return float(smooth(a, b, t))
def win(t, a, b, c, d): return seg(t, a, b) * (1 - seg(t, c, d))
def lerp(a, b, k): return a + (b - a) * k
SONX, MOMX = .385, -.385
def rollup(o, t, a, b, c, d):
    k = win(t, a, a + .3, c, d); an = pi * lerp(.10, .62, seg(t, a, b)); lk = o['look']; o['look'] = (lk[0] * (1 - k) - k * np.cos(an) * .9, lk[1] * (1 - k) + k * 1.25 * sin(an)); u, l = o['lid']; o['lid'] = (u + .24 * k, l + .06 * k); o['noblink'] = o.get('noblink') or k > .02
def act(t, mom, son):
    """返回走过的距离 (米)。猫在世界里真的往 -y 走"""
    d = SPEED * t; laugh = win(t, 7., 7.25, 9., 9.3); pat = win(t, 2.45, 3., 4.75, 5.3); kiss = win(t, 10.2, 10.8, 12.0, 12.45); w = sin((t - 2.95) * 2 * pi * 1.35) * win(t, 2.95, 3.1, 4.55, 4.8); q = sin(t * 6)
    aw = seg(t, 12.95, 13.6); side = win(t, 5.15, 5.4, 6.6, 6.9); press = win(t, 2.95, 3.1, 4.6, 4.9)
    # 儿子: 不笑。被摸/被亲闭眼忍着 -> 斜眼 -> 翻白眼 -> 最后把整张脸扭到另一边
    S = dict(smile=-1, lid=(.40, -.5), look=(-.85 * side + .5 * aw, -.35 * side + .1 * aw), yaw=-.30 * side + .05 * sin(t * .9) * (1 - side) * (1 - aw) + 1.02 * aw - .10 * kiss, hp=.03 + .07 * press - .03 * abs(w) * press - .15 * aw, ht=.05 * kiss + .02 * w + .06 * aw, lean=-.02 * press - .05 * kiss, rise=-.05 * press, ears=.45 * max(press, kiss) + .3 * side + .25 * aw, hoff=(.02 * kiss, 0, -.02 * press), noblink=aw > .1)
    if 3.0 < t < 4.75 or 10.75 < t < 11.35: S['eyes'] = 'shut'
    if 14.2 < t: S['lid'] = (.40 - .55 * seg(t, 14.2, 14.5), -.5 + .0 * t)
    rollup(S, t, 11.35, 12.0, 12.6, 12.9); son.pose(t, pos=(SONX, -d, 0), **S)
    # 妈妈: 抬爪摸头 / 大笑 / 贴过去亲; 最后还是笑眯眯看着他
    end = seg(t, 13.5, 14.); top = son.h.head(np.array([[-.30 + .10 * w, -.42, .98 + .10 * abs(w)]]))[0] + A(0, -.01, .045)
    M = dict(smile=1, look=(.55 * (1 - laugh), .22), yaw=lerp(.80, .12, laugh) + .04 * sin(t * 1.3) + .12 * kiss, hp=lerp(-.14, -.06, laugh) - .03 * kiss, ht=.05 + .03 * sin(t * 1.7) + .03 * laugh * sin(t * 21) + .12 * pat + .17 * kiss + .10 * end, lean=-.05 * pat - .13 * kiss, rise=.05 * pat + .10 * kiss + .02 * laugh * abs(sin(t * 10.5)), neck=-.10 * kiss, hoff=(.085 * kiss + .010 * q * kiss, -.03 * kiss, 0), arm=pat, armT=top, pawr=-.9, mouth=laugh * (.85 + .25 * sin(t * 21)), ears=.15 * laugh)
    if 3.0 < t < 4.6 or laugh > .4 or 10.8 < t < 12.1 or t > 14.: M['eyes'] = 'happy'
    mom.pose(t, pos=(MOMX, -d, 0), **M); fs, fm = son.sdf, mom.sdf
    mom.push(fs, .72); son.push(fm, .30); son.commit(); mom.commit(); return d
