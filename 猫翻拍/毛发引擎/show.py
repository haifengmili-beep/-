"""04 妈妈的悬浮术 (18 秒): 妈妈变魔术让大鸡腿"悬浮", 其实是爸爸的黑尾巴贴着黑毛衣在托着; 她一鞠躬, 爸爸把道具吃了。
妈妈在左 (礼帽 披风 魔术棒), 爸爸在右 (黑毛衣 红领结)。背景 stage: 客厅里的家庭晚会小舞台。"""
from movie import *
import sets
from sets import box, lathe, quad, plant, tile, F, ImageFont, R
from mathutils import Matrix
MX, DX = -.46, .33
# ---------------------------------------------------------------- 时间点
T_UP, T_COUGH, T_JUMP, T_BOW, T_SWING, T_B1, T_B2, T_RISE, T_TURN, T_LIE, T_LAST, T_K = 4.0, 5.05, 5.55, 7.75, 8.45, 9.35, 10.05, 10.45, 10.95, 12.15, 13.95, 15.78
def key(t, K):
    """[(时刻, 值)] 之间平滑过渡"""
    v = np.array(K[0][1], 'f8')
    for (a, x), (b, y) in zip(K, K[1:]): v = v + (np.array(y, 'f8') - np.array(x, 'f8')) * seg(t, a, b)
    return v
def show(t):
    P = {}; q = sin(t * 6)
    # ---- 鸡腿 (爸爸身体坐标): 悬浮 -> 该升没升 -> 一声咳嗽蹿上去 -> 妈妈鞠躬时送到嘴边 -> 举着啃剩的 -> 悄悄藏到身后
    low, high = (0, -.435, .770), (.0, -.475, 1.005); mouth = (.105, -.515, 1.185); held = (.345, -.41, 1.11); side = (.47, -.12, .80); hid = (.30, .27, .72)
    c = key(t, [(0, low), (T_JUMP, low), (T_JUMP + .16, (0, -.475, 1.045)), (T_JUMP + .40, high), (T_SWING, high), (T_SWING + .40, (.27, -.52, 1.09)), (T_B1 - .12, mouth), (T_B1 + .16, mouth), (T_B1 + .36, (.17, -.53, 1.13)), (T_B2 - .12, mouth), (T_B2 + .16, mouth), (T_B2 + .5, held), (T_LIE + .25, held), (T_LIE + 1.0, side), (T_LIE + 1.6, hid)])
    fl = (1 - seg(t, T_SWING - .2, T_SWING)); c = c + A(.012 * sin(t * 1.3) * fl, 0, .020 * sin(t * 2.5) * fl) + A(.022, 0, 0) * sin(t * 40) * win(t, T_COUGH + .1, T_COUGH + .3, T_JUMP + .2, T_JUMP + .45)
    ang = float(key(t, [(0, (.10,)), (T_SWING, (.10,)), (T_B1 - .12, (-.85,)), (T_B2 + .16, (-.85,)), (T_B2 + .5, (.22,)), (T_LIE + .25, (.22,)), (T_LIE + 1.0, (.7,))])[0]) + .05 * sin(t * 2.1)
    P['leg'] = dict(c=c, a=ang, bite=0 if t < T_B1 else 1 if t < T_B2 else 2); ax = A(sin(ang), 0, np.cos(ang)); tip = c - ax * .118 + A(0, .030, 0)
    e = win(t, T_SWING, T_SWING + .45, T_LIE + .5, T_LIE + 1.3); h = seg(t, T_LIE + .8, T_LIE + 1.6); z_ = tip[2]
    p2 = mixp(mixp((.345, -.02, .50), (.42, .02, .62), e), (.36, .18, .52), h); p3 = mixp(mixp((.225, -.315, lerp(.56, .62, seg(t, T_JUMP, T_JUMP + .2))), (.475, -.17, .90), e), (.38, .26, .60), h); wv = .018 * sin(t * 3.1) * e
    tail = [(.02, .19, .51), mixp((.27, .22, .46), (.24, .25, .50), h), p2, tuple(A(*p3) + A(wv, 0, wv))]
    if h < .5: tail.append(tuple(mixp(lerp(A(*p3), tip, .5) + A(.0, -.02 * (1 - e), 0), lerp(A(*p3), tip, .55) + A(.05, -.05, .08), e)))
    tail.append(tuple(tip)); P['h'] = h
    # ---- 爸爸: 面无表情站着 -> 盯鸡腿 -> 被咳嗽吓一激灵 -> 鸡腿到鼻子底下, 咽口水 -> 偷吃 -> 僵住 -> 嘴硬 -> 吓呆
    drool = win(t, 3.35, 3.8, T_COUGH + .1, T_COUGH + .22) + win(t, 6.35, 6.7, 7.75, 7.95); st = win(t, T_COUGH + .1, T_COUGH + .2, T_JUMP + .5, T_JUMP + .8); peek = win(t, 7.95, 8.1, 8.5, 8.65); eat = win(t, T_SWING + .3, T_SWING + .75, T_B2 + .3, T_B2 + .55); chew = seg(t, T_B1 + .2, T_B1 + .3) * (1 - seg(t, T_TURN + .30, T_TURN + .36)) + win(t, T_LIE - .05, T_LIE, 13.55, 13.7) * .0; frz = win(t, T_TURN + .28, T_TURN + .38, T_LIE - .1, T_LIE + .05); lie = win(t, T_LIE, T_LIE + .2, 13.7, 13.9); scare = seg(t, 15.05, 15.2)
    ch = sin(t * 17) * chew; d = dict(t=t, pos=(DX, 0, 0), lean=.010 * sin(t * 1.4), smile=-.75, lid=(.34, -.46), hands=[(-.335, -.06, .575), (.335, -.02, .575)], hy=.0, hp=.0, ht=.02 * sin(t * 1.1), tailp=tail, look=(0, 0))
    d['look'] = (-.05 * drool - .95 * peek + .15 * eat - .9 * frz + (.85 * lie) - .8 * win(t, 14.3, 14.5, 15.0, 15.1) - .5 * scare + .5 * sin(t * 1.7) * win(t, .8, 1.1, 3.1, 3.4), -.95 * drool - .35 * peek - .55 * eat - .30 * frz + .45 * lie - .2 * win(t, 14.3, 14.5, 15.0, 15.1))
    d['hp'] = .16 * drool + .06 * eat + .035 * ch - .06 * lie - .05 * st; d['hy'] = -.16 * peek + .05 * eat - .12 * frz + .30 * lie - .14 * win(t, 14.3, 14.5, 15.0, 15.1); d['ht'] += .05 * eat + .05 * lie
    d['lid'] = mixp(mixp(d['lid'], (.62, -.55), drool), (1.12, -.92), max(st, frz, scare)); d['squash'] = -.03 * win(t, T_COUGH + .1, T_COUGH + .18, T_COUGH + .3, T_COUGH + .5) + .02 * win(t, T_B1 - .1, T_B1, T_B1 + .1, T_B1 + .3); d['ears'] = .55 * max(.6 * st, frz) + .95 * scare + .25 * peek
    bite = lambda b: win(t, b - .32, b - .10, b - .02, b + .07); d['mouth'] = 1.15 * bite(T_B1) + 1.15 * bite(T_B2) + .20 * max(0, ch) + .22 * drool * (.6 + .4 * sin(t * 5)) + .60 * talk(t) * win(t, T_LIE + .1, T_LIE + .2, 13.35, 13.5) + .40 * scare; d['smile'] = -.75 + 1.3 * chew + .5 * drool
    d['noblink'] = max(st, frz, scare, peek, drool) > .1 or T_B1 - .4 < t < T_B2 + .3
    if T_B2 + .22 < t < T_TURN + .1: d['eyes'] = 'happy'
    # 结尾: 妈妈发火, 一脚正中屁股, 爸爸打着转飞出画面 (绕身体中心转)
    fly = max(0, t - T_K - .05); sq_ = win(t, T_K - .02, T_K + .05, T_K + .08, T_K + .2)
    back_ = win(t, 14.3, 14.6, T_K - .05, T_K + .02); d['lean'] += .06 * back_; d['ears'] = max(d['ears'], .8 * back_)
    if fly > 0:
        an_ = 4.6 * fly ** 1.1; c0 = A(0, 0, .80); c1 = c0 @ rot(0, 0, an_).T; o_ = A(DX + .10 * min(1, fly / .04) + 1.75 * fly, -.05 * fly, 1.7 * fly - 1.2 * fly ** 2); d['pos'] = tuple(o_ + c0 - c1); d['lean'] = an_; w_ = sin(t * 34)
        d['hands'] = [mixp(d['hands'][0], (-.46, -.14, 1.18 + .10 * w_), seg(fly, 0, .1)), mixp(d['hands'][1], (.46, -.14, 1.18 - .10 * w_), seg(fly, 0, .1))]; d['feet'] = ((.10 * w_ - .06, .05), (-.10 * w_ - .06, .05)); d['mouth'] = 1.15; d['smile'] = -.6; d['look'] = (.35 * sin(t * 26), .35 * np.cos(t * 26))
        d['squash'] = .09 * sq_
    d['hoff'] = (0, -.012 * eat, .006 * ch - .012 * win(t, 7.15, 7.25, 7.3, 7.45))
    # ---- 妈妈
    up = win(t, 1.45, 1.75, 2.45, 2.7); dn = win(t, 2.6, 2.9, 3.6, 3.85); cast = win(t, T_UP - .1, T_UP + .25, 6.15, 6.5); co = win(t, T_COUGH - .3, T_COUGH - .12, T_JUMP + .1, T_JUMP + .3); ta = win(t, 6.2, 6.5, T_BOW - .1, T_BOW + .15); bow = win(t, T_BOW, T_BOW + .45, T_RISE, T_RISE + .5); turn = win(t, T_TURN, T_TURN + .35, T_LAST - .15, T_LAST + .15); bye = win(t, 15.85, 16.15, 16.65, 16.95); mad = seg(t, T_TURN + .3, T_TURN + .55); last = seg(t, T_LAST, T_LAST + .3); calm = seg(t, 16.55, 16.8); fury = last * (1 - calm); stamp = win(t, 14.0, 14.1, 14.14, 14.24) + win(t, 14.45, 14.55, 14.59, 14.69); yell = win(t, 14.95, 15.05, T_K - .32, T_K - .2)
    wind = win(t, T_K - .36, T_K - .16, T_K - .10, T_K - .02); kick = win(t, T_K - .10, T_K, T_K + .20, T_K + .50); go = seg(t, T_K - .34, T_K - .04) * (1 - .55 * seg(t, T_K + .35, T_K + .8)); hop = win(t, T_K - .30, T_K - .18, T_K - .14, T_K - .03); side_ = win(t, T_K - .34, T_K - .08, T_K + .35, T_K + .75)
    work = max(up, dn, cast); jump = win(t, T_JUMP + .15, T_JUMP + .3, T_JUMP + .35, T_JUMP + .5); shock = win(t, T_TURN + .3, T_TURN + .42, T_LIE + .3, T_LIE + .6)
    m = dict(t=t, pos=(MX + .22 * go, -.24 * go, .045 * jump + .07 * hop), yaw=.20 * work + .22 * turn + .10 * fury * (1 - side_) + 1.12 * side_, lean=.03 * work + .02 * q * ta, hy=.18 * work + .10 * cast + .42 * turn + .45 * bye + .10 * co, hp=-.03 + .50 * bow + .10 * dn - .10 * cast * (1 - co) - .05 * turn, ht=.05 * sin(t * 2.7) * (1 - turn) + .06 * last * sin(t * 2.2), twist=(0, -.17 * bow), squash=.085 * bow + .012 * abs(sin(t * 5)) * ta - .015 * jump, look=(.55 * work + .75 * turn + .85 * bye + .35 * co, .45 * cast * (1 - co) - .35 * dn + .30 * co + .25 * turn))
    m['slant'] = .42 * fury; m['hy'] += .12 * fury * (1 - side_) - .55 * side_; m['hp'] += fury * (.10 * sin(t * 23) * yell + .05) - .16 * kick; m['ht'] = m['ht'] * (1 - fury) + .05 * fury * sin(t * 31) * yell; m['look'] = (m['look'][0] * (1 - fury) + .75 * fury * (1 - side_), m['look'][1] + .30 * fury * (1 - side_)); m['twist'] = (0, m['twist'][1] + .14 * kick - .05 * yell); m['squash'] += .035 * stamp
    m['feet'] = ((0, 0), (.20 * wind - .52 * kick, .15 * stamp + .13 * wind + .47 * kick))
    m['smile'] = lerp(1, -1, max(co, mad * (1 - calm))); m['lid'] = mixp(mixp((.74, -.62), (.36, -.42), co), mixp((1.08, -.88), (.30, -.40), seg(t, T_LIE + .3, T_LIE + .7)), mad); m['lid'] = mixp(m['lid'], mixp((.42, -.52), (.74, -.62), calm), last)
    m['mouth'] = .65 * talk(t) * (win(t, .15, .3, 1.35, 1.5) + win(t, 1.6, 1.75, 2.4, 2.5) + win(t, 2.7, 2.85, 3.55, 3.7) + win(t, T_UP + .05, T_UP + .15, 4.75, 4.85) + win(t, 6.3, 6.45, 7.55, 7.7) + 1.35 * win(t, 14.05, 14.15, 14.8, 14.9) + win(t, 16.8, 16.9, 17.6, 17.75)) + .75 * (win(t, T_COUGH - .02, T_COUGH + .05, T_COUGH + .15, T_COUGH + .22) + win(t, T_COUGH + .30, T_COUGH + .36, T_COUGH + .46, T_COUGH + .54)) + .60 * talk(t) * win(t, T_TURN + .5, T_TURN + .6, 12.0, 12.1)
    m['mouth'] += (.85 + .25 * sin(t * 21)) * yell + .75 * kick
    m['ears'] = .45 * mad * (1 - last) + .85 * fury + .3 * co; m['noblink'] = shock > .1 or co > .1 or fury > .1
    if .45 < t < 1.3 or 5.95 < t < T_BOW + .2 or T_BOW + .2 <= t < T_RISE + .2 or t > 16.75: m['eyes'] = 'happy'
    # 手: 0 = 画面左 (张开 / 叉腰), 1 = 画面右拿魔术棒 (世界坐标)
    wd = lambda w: locp(w, m['pos'], m['yaw'], m['lean']); sw = sin((t - 1.45) * 7); s2 = sin((t - 2.6) * 7)
    rest = wd((-.10, -.30, .73 + .01 * q)); hu = wd((-.075 + .06 * sw, -.36, 1.02)); hd = wd((-.075 + .06 * s2, -.38, .535)); rise = seg(t, T_UP + .15, T_UP + .75) - .35 * co + .35 * seg(t, T_JUMP, T_JUMP + .15); hc = wd((-.09, -.36, .74 + .28 * rise + .015 * sin(t * 15) * cast * (1 - co))); tada = (.36, -.16, .98 + .02 * q); bw = (.20, -.30, .50); po = wd((-.055, -.34, .92 + .012 * sin(t * 9))); la = mixp(wd((-.10, -.34, .93 + (.05 * sin(t * 19)) * (1 - side_))), (.27, -.30, .93 + .02 * sin(t * 7)), calm); la = mixp(la, (.34, -.02, .80), side_)
    H = A(*mixp(tada, rest, seg(t, 1.05, 1.45)))
    for tg, k in ((hu, up), (hd, dn), (hc, cast), (tada, ta), (bw, bow), (po, turn), (la, last)): H = lerp(H, A(*tg), k)
    lh = A(*mixp((-.37, -.15, .97 - .02 * q), (-.24, -.20, .50), seg(t, 1.05, 1.45)))
    for tg, k in (((-.36, -.17, .92), max(up, dn) * .7), ((-.35, -.20, .98), cast * (1 - co)), ((-.07, -.33, .80), co), ((-.37, -.15, .97 + .02 * q), ta), ((-.36, -.05, .66), bow), ((-.27, -.17, .52), max(turn, last)), ((-.36, .02, .86), side_)): lh = lerp(lh, A(*tg), k)
    m['hands'] = [tuple(lh), tuple(H)]
    dr = key(t, [(0, (.35, -.25, 1)), (1.05, (.35, -.25, 1)), (1.45, (.8, -.25, .5))]); 
    for tg, k in (((1, -.12, .28), up), ((1, -.12, -.12), dn), ((.9, -.10, .1 + .7 * rise), cast), ((.35, -.25, 1), ta), ((.7, -.45, -.5), bow), ((1, .02, .42), turn), (mixp((1, .02, .30 + .35 * sin(t * 19)), (.25, -.4, 1), calm), last)): dr = lerp(dr, A(*tg), k)
    P['wand'] = dr
    # ---- 镜头: 慢推 -> 鞠躬时推近偷吃的爸爸 -> 慢慢拉回两只 -> 结尾再推一点
    k = seg(t, T_BOW + .25, T_SWING + .75) * (1 - seg(t, T_B2 + .35, T_TURN + .45)); z = 1.0 + .05 * seg(t, 0, 4) + .03 * seg(t, T_JUMP, T_JUMP + .2) + .02 * seg(t, 11.4, 13) ; shk = .012 * sin(t * 75) * max(0, 1 - abs(t - T_K - .12) / .22) + .003 * sin(t * 60) * yell; k2 = win(t, T_B2 + .35, T_TURN + .45, T_LIE + 1.0, T_LAST) * (1 - k)
    P['t'] = t; return 'stage', d, m, dict(zoom=z * (1 - k) + k * (1.26 + .02 * (t - 9)), cx=.062 * k + .020 * k2 + shk, cy=.004 + .022 * k + .6 * shk, pz=1.), P
# ---------------------------------------------------------------- 道具
def rbox(p, c, h, r): q = np.abs(p - A(*c)) - (A(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
class Props:
    def __init__(s):
        # 大鸡腿: 完整 / 咬一口 / 咬两口
        meat = lambda p: smin(ell(p, (0, 0, .055), (.094, .084, .108)), cap(p, (0, 0, .0), (0, 0, -.075), .060, .026), .06) - .003 * wob(p, 55, 3) - .0015 * wob(p, 160, 4); cs = [(A(-.055, -.055, .135), .078), (A(.045, -.065, .100), .080)]; mm = mat('meat', rough=.32, attr=True, spec=.5, coat=.45); s.legs = []
        for n in range(3):
            def f(p, n=n):
                d = meat(p)
                for c, r in cs[:n]: d = np.maximum(d, r - np.linalg.norm(p - c, axis=-1) + .010 * wob(p, 60, 6) + .004 * wob(p, 170, 7))
                return d
            v, tr = grid(f, (-.12, -.12, -.12), (.12, .12, .19), .0045); w = wob(v, 26, 9); c = A(.62, .20, .025) + (A(.34, .075, .012) - A(.62, .20, .025)) * smooth(-.1, .5, w)[:, None] + (A(.86, .44, .09) - A(.62, .20, .025)) * smooth(.1, .6, wob(v, 40, 12))[:, None] * .5
            inn = np.zeros(len(v))
            for c0, r in cs[:n]: inn = np.maximum(inn, smooth(r + .016, r + .009, np.linalg.norm(v - c0, axis=1) + .010 * wob(v, 60, 6)))
            c = c + (A(.80, .50, .30) * (1 + .30 * wob(v * A(1, 1, .25), 150, 5))[:, None] - c) * inn[:, None]; s.legs.append(Mesh('leg', v, tr, mm, c).o)
        bo = lambda p: smin(smin(cap(p, (0, 0, .02), (0, 0, -.150), .0165, .0140), np.linalg.norm(p - A(-.016, 0, -.158), axis=-1) - .021, .012), np.linalg.norm(p - A(.016, 0, -.158), axis=-1) - .021, .012); v, tr = grid(bo, (-.06, -.05, -.20), (.06, .05, .05), .0045); s.bone = Mesh('bone', v, tr, mat('bone', (.96, .91, .80), rough=.35, coat=.3, sss=.15)).o
        # 魔术棒
        k, wt = mat('wk', (.012, .012, .016), rough=.18, coat=.8), mat('ww', (.96, .94, .90), rough=.25, coat=.5); s.wd = obj(lathe([(0, 0), (.0125, 0), (.0125, .24), (0, .24)], k, 20)); s.w2 = [obj(lathe([(0, a), (.0132, a), (.0132, b), (0, b)], wt, 20)) for a, b in ((-.045, .0), (.24, .30))]
        # 礼帽 (头的坐标) + 金星星
        hv = []; prof = [(0, .56), (.27, .56), (.29, .545), (.285, .30), (.27, .06), (.285, .035), (.42, .055), (.44, .045), (.42, .025), (.26, .0), (0, .0)]; n = 48; a = np.arange(n) / n * 2 * pi; V = np.concatenate([np.stack([r * np.cos(a), r * np.sin(a), z + 0 * a + (.05 * np.cos(a) ** 2 if r > .3 else 0)], -1) for r, z in prof]); s.hatv = V; s.hat = Mesh('hat', V, tubef(len(prof), n)[:, ::-1], mat('hat', (.020, .018, .026), rough=.35, sheen=.6, coat=.25))
        bp = [(.272, .07), (.293, .07), (.297, .175), (.276, .175)]; s.bandv = np.concatenate([np.stack([r * np.cos(a), r * np.sin(a), z + 0 * a], -1) for r, z in bp]); s.band = Mesh('band', s.bandv, tubef(4, n)[:, ::-1], mat('band', (.85, .04, .08), rough=.35, coat=.3))
        an = np.arange(10) / 10 * 2 * pi + pi / 2; rr = np.where(np.arange(10) % 2 == 0, .088, .040); sv = np.stack([rr * np.cos(an), 0 * an - .300, .30 + rr * np.sin(an)], -1); s.starv = np.r_[sv, [[0, -.335, .30]]]; s.star = Mesh('star', s.starv, [(i, (i + 1) % 10, 10) for i in range(10)], mat('star', (1., .72, .16), rough=.25, coat=.7)); s.star.d.shade_flat()
        # 红披风 (妈妈身体坐标): 从肩膀绕到背后垂到小腿
        nu, nv = 61, 34; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); s.u, s.v = u.ravel(), v.ravel(); i = np.arange((nv - 1) * (nu - 1)); q = (i // (nu - 1)) * nu + i % (nu - 1); s.cape = Mesh('cape', np.zeros((len(s.u), 3)), np.stack([q, q + 1, q + nu + 1, q + nu], -1), mat('cape', (.70, .025, .06), rough=.45, sheen=.7, spec=.3)); md = s.cape.o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .008
    def place(s, dad, mom, P):
        L = P['leg']; o = dad.world(np.array([L['c']]))[0]; M = Matrix.Translation(o) @ Matrix.Rotation(L['a'], 4, 'Y'); s.leg_w = o; sc = Matrix.Scale(1.18, 4)
        for i, g in enumerate(s.legs): g.matrix_world = M @ sc; g.hide_render = i != L['bite']
        s.bone.matrix_world = M @ sc
        h = mom.hand[1]; d = norm(A(*P['wand'])); up = Matrix(np.c_[(lambda x: np.stack([x, np.cross(d, x), d], -1))(norm(np.cross(A(0, 1., .2), d)))].tolist()).to_4x4(); W = Matrix.Translation(h + A(0, -.035, -.01)) @ up; s.tip_w = h + d * .30
        for g in [s.wd] + s.w2: g.matrix_world = W
        tilt = rot(0, -.05, .16); hh = lambda v: mom.head((v * 1.0) @ tilt.T + A(.06, -.10, .80)); s.hat.set(hh(s.hatv)); s.band.set(hh(s.bandv)); s.star.set(hh(s.starv))
        t = P['t'] if 't' in P else 0; a = s.u * 1.45; z = .800 - .60 * s.v; r = .165 + .135 * smooth(0, .35, s.v) + .10 * s.v + .016 * np.sin(s.u * 17 + 1.5 * np.sin(t * 1.7)) * smooth(.1, .8, s.v); x = r * 1.12 * np.sin(a); y = r * np.cos(a) + .02 + .02 * np.sin(t * 2.2 + s.v * 4) * s.v; s.cape.set(mom.world(mom.body(np.stack([x, y, z], -1))))
# ---------------------------------------------------------------- 背景: 客厅小舞台
def emoji(e, z): q = Image.new('RGBA', (140, 140)); ImageDraw.Draw(q).text((70, 70), e, font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109), embedded_color=True, anchor='mm'); return q.resize((z, z), Image.LANCZOS)
def stage():
    world((1, .95, .90), .60); Y = 2.2; H = 4.4; X = 2.3; wall = mat('wall', (.27, .58, .60), rough=.9); cream = mat('cr', (.95, .92, .86), rough=.5); gold = mat('gold', (.95, .68, .24), rough=.3, coat=.5)
    quad([(-X, Y, 0), (X, Y, 0), (X, Y, H), (-X, Y, H)], wall)
    for q in (-X, X): quad([(q, -10, 0), (q, Y, 0), (q, Y, H), (q, -10, H)], wall)
    quad([(-X, -10, 0), (X, -10, 0), (X, Y, 0), (-X, Y, 0)], tmat(tile((186, 128, 80), (146, 96, 58), 6, var=8), rough=.28, rep=(3, 6))); quad([(-X, Y, H), (X, Y, H), (X, -10, H), (-X, -10, H)], cream); box(cream, (0, Y - .02, .07), (X * 2, .04, .14))
    # 圆地毯
    im = Image.new('RGB', (1024, 1024), (250, 226, 196)); d = ImageDraw.Draw(im)
    for r, c in ((500, (232, 104, 96)), (430, (252, 232, 204)), (400, (244, 178, 92)), (300, (252, 232, 204))): d.ellipse([512 - r, 512 - r, 512 + r, 512 + r], fill=c)
    im.paste((206, 92, 70), (302, 302, 722, 722), emoji('🐾', 420).split()[3]); a = np.linspace(0, 2 * pi, 97)[:-1]; me = bpy.data.meshes.new('rug'); me.from_pydata([(1.18 * np.cos(x), .75 * sin(x) + .05, .006) for x in a], [], [tuple(range(96))]); uv = me.uv_layers.new(); [setattr(uv.data[l.index], 'uv', (.5 + .488 * np.cos(a[l.vertex_index]), .5 + .488 * sin(a[l.vertex_index]))) for l in me.loops]; me.materials.append(tmat(im, rough=.95, bump=260)); obj(me)
    # 两边的珊瑚红幕布, 腰上金绳扎起来
    cu = mat('curt', (.86, .20, .20), rough=.75, sheen=.5, spec=.2); n, m = 110, 40
    for q in (-1, 1):
        u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m)); z = 4.05 * (1 - v) + .02; w = .30 + .34 * np.exp(-((z - 4.05) / 1.1) ** 2) - .13 * np.exp(-((z - 1.05) / .30) ** 2) + .04 * smooth(.8, 0, z); x = q * (1.66 - u * w); y = Y - .22 + .045 * np.sin(u * 44) * (1 - .5 * np.exp(-((z - 1.05) / .2) ** 2)); i = np.arange((m - 1) * (n - 1)); k = (i // (n - 1)) * n + i % (n - 1); Mesh('cu', np.stack([x, y, z], -1).reshape(-1, 3), np.stack([k, k + 1, k + n + 1, k + n], -1), cu); box(gold, (q * 1.57, Y - .27, 1.05), (.22, .06, .05), .02)
    x = np.linspace(-1.8, 1.8, 200); V = np.concatenate([np.stack([x, Y - .30 - .03 * np.sin(x * 60), 0 * x + z - (.10 * abs(np.sin(x * pi / .6)) if z < 4.0 else 0)], -1) for z in (4.25, 3.80)]); Mesh('val', V, [(i, i + 1, 201 + i, 200 + i) for i in range(199)], cu)
    # 彩旗
    fc = [mat('fg', c, rough=.8, sheen=.3) for c in ((.92, .28, .26), (.98, .74, .20), (.95, .92, .84), (.26, .50, .78), (.95, .50, .56))]
    for x0, x1, z0, sag, y in ((-1.36, 1.36, 3.50, .30, Y - .05), (-1.36, 1.36, 2.86, .28, Y - .04)):
        u = np.linspace(-1, 1, 15); x = (x0 + x1) / 2 + u * (x1 - x0) / 2; z = z0 - sag * (1 - u ** 2); [Mesh('fl', [(x[i] + .010, y, z[i]), (x[i + 1] - .010, y, z[i + 1]), ((x[i] + x[i + 1]) / 2, y - .02, (z[i] + z[i + 1]) / 2 - .17)], [(0, 2, 1)], fc[i % 5]) for i in range(14)]; Mesh('st', tube(np.stack([x, 0 * x + y - .004, z], -1), .005, 6), tubef(15, 6), cream)
    # 灯串
    wr = mat('wr', (.10, .22, .14), rough=.6); bl = [mat('bl', c, emit=e) for c, e in (((1, .78, .36), 5), ((1, .50, .42), 4), ((.60, .90, 1), 3.5), ((1, .92, .60), 5))]; sb = lathe([(0, .0)] + [(.026 * sin(a_), .034 - .034 * np.cos(a_)) for a_ in np.linspace(.2, pi, 10)], bl[0], 14); ds = [sb.copy() for _ in bl]; [(g.materials.clear(), g.materials.append(b)) for g, b in zip(ds, bl)]
    for (x0, x1, z0, sag) in ((-1.36, 1.36, 3.60, .22), (-1.36, 1.36, 2.28, .20)):
        u = np.linspace(-1, 1, 60); C = np.stack([(x0 + x1) / 2 + u * (x1 - x0) / 2, 0 * u + Y - .08, z0 - sag * (1 - u ** 2)], -1); Mesh('w', tube(C, .004, 6), tubef(60, 6), wr); [obj(ds[j % 4], (C[i][0], Y - .10, C[i][2] - .068)) for j, i in enumerate(range(2, 60, 5))]
    # 气球 礼物盒 音箱 绿植
    def balloon(x, y, z, c, r=.17): m_ = mat('ba', c, rough=.12, coat=.7, spec=.5, sss=.1); obj(lathe([(0, -r * 1.25), (.018, -r * 1.24), (.012, -r * 1.17)] + [(r * sin(a_) * (1 - .12 * np.cos(a_) * -1 * (a_ < pi / 2)), -r * 1.15 * np.cos(a_)) for a_ in np.linspace(.08, pi - .01, 22)], m_, 32), (x, y, z)); zz = np.linspace(z - r * 1.25, .35, 12); Mesh('st', tube(np.stack([x + .02 * np.sin(zz * 5), 0 * zz + y, zz], -1), .002, 5, (1, 0, 0)), tubef(12, 5), cream)
    for x, y, z, c in ((-.98, 1.62, 1.50, (.98, .72, .16)), (-.80, 1.72, 1.24, (.94, .36, .44)), (-1.06, 1.52, 1.18, (.36, .66, .90)), (.96, 1.66, 1.46, (.94, .40, .30)), (.82, 1.74, 1.18, (.62, .46, .86)), (1.08, 1.54, 1.16, (.98, .76, .22))): balloon(x * 1.22, y, z * 1.22 - .08, c, .20)
    for x, y, w, h, c, c2 in ((-.92, 1.35, .34, .26, (.92, .42, .46), (.98, .86, .50)), (-.66, 1.45, .22, .20, (.34, .62, .72), (1, .95, .85)), (.98, 1.40, .30, .34, (.95, .72, .30), (.86, .22, .24)), (.72, 1.45, .22, .17, (.56, .44, .78), (.98, .90, .70))):
        x, w, h = x * 1.2, w * 1.15, h * 1.15
        rb = mat('rb', c2, rough=.4, coat=.3); box(mat('gf', c, rough=.55), (x, y, h / 2), (w, w * .9, h), .012); box(rb, (x, y, h / 2), (w * .16, w * .92, h + .008), .004); box(rb, (x, y, h / 2), (w * 1.02, w * .15, h + .008), .004)
        for q in (-1, 1): a_ = np.linspace(0, 2 * pi, 20); Mesh('bw', tube(np.stack([x + q * .05 * (1 - np.cos(a_)), 0 * a_ + y - .02, h + .03 + .035 * np.sin(a_) + .012 * (1 - np.cos(a_))], -1), .012, 6), tubef(20, 6), rb)
    # 地上几片彩纸
    for i in range(46): c = [(.95, .35, .36), (.98, .78, .22), (.36, .68, .86), (.60, .80, .40)][i % 4]; box(mat('cf', c, rough=.5), (R.uniform(-1.3, 1.3), R.uniform(-.9, 1.6), .012), (.030, .018, .002), 0, None, R.random() * 3)
    area((-.2, -2.0, 3.0), (0, 1.6, 1.3), 2.2, 120, (1, .94, .86)); area((0, .6, 3.0), (0, 2.1, 1.6), 1.2, 30, (1, .86, .66))
sets.SETS['stage'] = stage
