"""08 带妈妈去旅游, 就像带个小孩 (15 秒): 儿子照顾妈妈的一个个小画面, 基本不说话。
包 我来拿 -> 瓶盖 我来拧 -> 风扇 我来举 -> 照片 我来拍 -> 人多: 儿子到处找妈妈, 找着了从人群里揪着帽子拽出来 -> 夕阳下牵紧她的手。妈妈在左, 儿子在右。"""
from movie import *
import sets, security, furcat
cap = furcat.cap
from sets import box, lathe, quad, signimg, tile, tmat, R
from phone import rbox, solid
import sea_time
MS, RZ = .84, .88      # 妈妈整体缩小; 儿子胳膊自然垂下时手的高度
def restyle():
    """用户 2026-12-31: 儿子高一点、帅一点, 妈妈小一点"""
    import furcat
    furcat.KIND['son'].update(leg=.74, hip=.75, neck=1.45, hs=.315, hx=.93, head=1.725, belly=.190, chest=.172, arm=.56, armr=.056, legr=.080, legx=.098, sh=.158, eye=.195, ex=.40, slant=.21, iris=((.38, .72, .95), (.05, .22, .48)), base=(.60, .63, .69), dark=(.15, .165, .205))
    furcat.KIND['mama'].update(base=(.96, .88, .77), dark=(.74, .55, .39), white=(1., .97, .92), back=9, iris=((.42, .22, .07), (.12, .05, .015)))   # 毛色也换: 儿子银灰虎斑蓝眼睛, 妈妈奶茶奶油白
    furcat.JK.update(hood=True, casual=True, body=(.90, .93, .95), rib=(.06, .30, .56), line=(.96, .45, .36))   # 现在穿母子帽衫 (hood); hood=False 就是花衬衫 + 条纹 T 恤
def ml_(w, pos, yaw=0, lean=0): return tuple(A(*locp(w, pos, yaw, lean)) / MS)   # 世界坐标 -> 缩小版妈妈的手
def sea(t):
    k, u = sea_time.TL[min(len(sea_time.TL) - 1, int(round(t * 24)))]; return (walkA, bottleB, fanF, photoG, crowdC, handD)[k](u / 24)
def clock(t): k, u = sea_time.TL[min(len(sea_time.TL) - 1, int(round(t * 24)))]; return k, (u + sea_time.OFF[k]) / 24   # (第几段, 老时间)
def fanF(t):
    """妈妈热得直喘, 儿子举着小风扇给她吹, 自己满头汗"""
    on = seg(t, .15, .45); q = sin(t * 5); mp, sp = (-.27, -.03, 0), (.32, -.06, 0); fan = A(.115, -.40, 1.04 + .008 * sin(t * 6)); w0 = A(.38, -.46, .96); f = A(*mixp(w0, fan, on)); sl = -.05 * on; pant = abs(sin(t * 9)) * (1 - on)
    m = dict(t=t, pos=mp, lean=.05 * on + .012 * q, hands=[(-.13, -.35, .62 + .012 * q), (.12, -.35, .62 - .012 * q)], hy=.30 * on, hp=lerp(.08, -.14, on), ht=.06 * q * on, hoff=(.02 * on, 0, -.02 * pant), mouth=lerp(.35 + .4 * pant, .40 + .1 * q, on), smile=lerp(-.4, 1, on), lid=(.60, -.45), look=(.4, .1), ears=.25 * on + .08 * sin(t * 31) * on, noblink=True)
    if t > .42: m['eyes'] = 'happy'
    s = dict(t=t, pos=sp, lean=sl, hands=[locp(f + rot(-.62) @ rot(0, .06, -.10) @ A(0, .0, -.30), sp, 0, sl), (.31, -.08, RZ)], smile=lerp(-1, .15, seg(t, .9, 1.3)), lid=(.42, -.5), look=(-.85, -.5), hy=-.26, hp=.08, ht=-.03 * on)
    return 'seafan', s, m, dict(zoom=1.09 + .03 * t, cx=.028, cy=.006, pz=1.), dict(fan=(f, t), pack=1, case=(.62, .42), hang=1)
def photoG(t):
    """儿子举手机给妈妈拍照, 妈妈换了两个姿势"""
    p2 = seg(t, .92, 1.12); hop = jump(t, .90, .07, .28); q = sin(t * 5); mp, sp = (-.33, .02, hop), (.36, -.02, 0); yw = -.62
    a_ = [(-.150, -.33, .845), (.150, -.33, .845)]; b_ = [(-.40, -.10, 1.06 + .02 * q), (.36, -.12, 1.10 - .02 * q)]
    m = dict(t=t, pos=mp, yaw=.16, lean=.03 * q, hands=[mixp(a_[i], b_[i], p2) for i in (0, 1)], smile=1, hy=.12, ht=lerp(.16, -.12, p2) + .02 * q, hp=-.05, lid=(.92, -.72), look=(.35, .2), mouth=.75 * p2 + .1, feet=((0, 0, 0), (0, 0, 0)))
    if t > 1.12 or t < .85: m['eyes'] = 'happy'
    ph = A(-.02, -.43, 1.235); s = dict(t=t, pos=sp, yaw=yw, lean=0, squash=.03 + .02 * win(t, .2, .4, .8, .95), hands=[(ph[0] - .125, ph[1] + .02, ph[2] - .02), (ph[0] + .125, ph[1] + .02, ph[2] - .02)], smile=lerp(-.6, .5, seg(t, .9, 1.3)), lid=(.46, -.45), look=(-.45, -.35), hy=.06, hp=.10)
    return 'seaphoto', s, m, dict(zoom=1.07 + .03 * t, cx=.024, cy=.008, pz=1.), dict(phone=(ph, yw), pack=1, case=(.60, .42), hang=1)
def walkA(t):
    """0-6.5 沉甸甸的双肩包压在妈妈背上, 走不动停下来喘 -> 儿子也停下, 问累不累 -> 慢慢把包从她背上拎起来 (举在两人中间看得清清楚楚) -> 侧过身背到自己背上 -> 转回来, 妈妈一身轻, 嘴上说不累"""
    LS, LM = .33, .22; d, am = run(t, .52, .75, .65); Y = .84 - d; bs, ss = bobs(d, LS, .015 * am); bm, sm = bobs(d * .97 + .05, LM, .018 * am); ss *= am; sm *= am
    off = seg(t, 2.95, 3.25); hv = 1 - off; pant = abs(sin(t * 5.5)) * hv; yes = win(t, 5.3, 5.55, 9, 9.1); up_ = win(t, 3.1, 3.5, 4.5, 5.0)
    mp = A(-.37, Y + .10, max(0, bm - .018 * am) + .06 * win(t, 3.30, 3.42, 3.46, 3.60) + .05 * win(t, 5.30, 5.42, 5.46, 5.60)); my = lerp(.60, .10, seg(t, 3.0, 3.8)); mln = (.045 + .03 * hv) * sm; a = win(t, 1.05, 1.35, 2.3, 2.6)
    m = dict(t=t, pos=tuple(mp), yaw=my, lean=mln, feet=gait(d * .97 + .05, LM, .05, am), twist=(0, -.10 * hv), hoff=(0, -.05 * hv, -.045 * hv - .035 * pant), smile=lerp(-.6, 1, off), mouth=lerp(.35 + .3 * pant, max(.5 * win(t, 3.3, 3.45, 4.0, 4.3), .85 * talk(t) * yes * (t < 6.1), .3 * yes), off), lid=mixp((.42 + .1 * pant, -.40), (.98, -.78), off), look=(.55 * off, .75 * up_ + .5 * yes - .35 * hv), hy=lerp(-.22, .30, off), hp=lerp(.20, -.10 - .08 * up_, off), ht=.05 * sm + .04 * sin(t * 2.3) * off, noblink=t < 3.6,
             hands=[mixp((-.13, -.27, .56), mixp((-.29, -.16 - .05 * sm, .40), (-.10, -.36, .66 + .02 * sin(t * 13)), yes), off), mixp((.13, -.27, .56), (.28, -.16 + .05 * sm, .40), off)])   # 累的时候两手揪着背带
    yw = .95 * win(t, 3.85, 4.40, 5.00, 5.45); sl = .010 * ss - .13 * win(t, 2.15, 2.60, 2.9, 3.35) + .04 * win(t, 3.2, 3.5, 3.9, 4.3); land = win(t, 4.42, 4.52, 4.56, 4.85) + .5 * win(t, 4.85, 4.92, 4.95, 5.1); sp = A(.30, Y, bs)
    # 包: 提手的位置 妈妈背后 -> 举高 (停一下) -> 儿子背后; 两手揪背带颠一颠, 再转回来
    k1, k2 = seg(t, 2.75, 3.45), seg(t, 3.80, 4.45); SC = lerp(1.6, 1.15, max(.35 * k1, k2)); Rm = rot(my, 0, 0) @ rot(0, 0, mln); g0 = mp + Rm @ (A(0, .29, .21) * MS) + Rm @ A(0, 0, .425 * SC) - A(0, 0, .01 * abs(sin(t * 5.5))); g1 = A(-.24, Y + .10, 1.58 + .012 * sin(t * 7) * k1); g2 = sp + rot(yw, 0, 0) @ rot(0, 0, sl) @ A(0, .275, .78 + .425 * 1.15); g = A(*mixp(mixp(g0, g1, k1), g2, k2)) + A(0, 0, .05) * sin(pi * k2)
    hold, tug = win(t, 2.2, 2.65, 4.0, 4.3), win(t, 4.1, 4.45, 5.0, 5.35); str_ = lambda q: (q * .15, -.25, 1.08 - .035 * land); hnd = mixp(mixp((-.31, -.13 + .03 * ss, .90), str_(-1), tug), locp(g + A(.02, -.02, .03), sp, yw, sl), hold); b = win(t, 5.25, 5.45, 5.75, 5.9); lk = max(a, b, seg(t, 2.1, 2.3) * (1 - seg(t, 3.7, 3.9)))
    s = dict(t=t, pos=tuple(sp), yaw=yw, lean=sl, squash=.035 * land, feet=gait(d, LS, .08, am), smile=-1, lid=(.40, -.5), look=(-.85 * lk, -.4 * max(a, b)), hy=-.24 * lk - .35 * yw, mouth=.5 * a * talk(t), hands=[hnd, mixp((.43, .08, .91), str_(1), win(t, 3.95, 4.4, 4.95, 5.4))], noblink=t < 1.0); rollup(s, t, 5.85, 6.25, 9, 9.1, -1)
    P = dict(case=(.75, Y + .12), hang=1, psc=lerp(1.15, 1., seg(t, 5.0, 5.4)))
    if t >= 4.42: P['pack'] = 1
    else: P['mpack'] = (g, SC, lerp(lerp(.60 + pi, 2 * pi - .30, k1), pi + .95, k2), lerp(mln, 0, k1) + .16 * sin(pi * k1) - .22 * sin(pi * k2), t < 2.85)
    return 'seawalk', s, m, dict(zoom=1.05 + .006 * t, cx=0, cy=0, pz=1.), P
def bottleB(t):
    """3-7.4 妈妈怎么拧都拧不开, 嘴上说不用帮 -> 儿子拿过来, 啵一下就开了 -> "那是妈先拧松的!" """
    a = 1 - seg(t, 3.95, 4.2); hv = abs(sin((t - 3.0) * pi / .48)) ** .7; ef = seg(t, 3.0, 3.1) * (1 - seg(t, 5.05, 5.2)); e2 = seg(t, 4.0, 4.25) * (1 - seg(t, 5.0, 5.2)); sh = sin(t * 52) * ef * (.35 + .65 * hv); tw = sin((t - 3.0) * pi / .48) * ef; gv = seg(t, 5.05, 5.3); bk = seg(t, 6.1, 6.40); wow = win(t, 5.88, 5.96, 6.3, 6.5);
    mp = (-.32, -.05, jump(t, 5.9, .04, .28)); sp = (.30, -.09, 0); sl = -.13 * win(t, 5.0, 5.25, 5.4, 5.65) - .09 * win(t, 6.05, 6.25, 6.42, 6.7); sq = .035 * ef + .055 * e2 * hv; mln = .05 * tw * (1 + .8 * e2)
    # 瓶子 (世界坐标 + 倾斜): 妈妈手里 -> 儿子胸前 -> 还给妈妈
    b0 = A(.0 + .010 * sh, -.43, lerp(.44, .36, e2) + .10 * gv); r0 = .22 * tw + .10 * sh; w0 = A(*mp) + b0 * MS; w1 = A(*sp) + A(-.05, -.36, .98); w2 = A(*mp) + A(0, -.43, .44) * MS; k1 = seg(t, 5.3, 5.68); wb = A(*mixp(mixp(w0, w1, k1), w2, bk)); wb = wb + A(0, -.05, 0) * sin(pi * k1); fl = win(t, 5.80, 5.88, 5.98, 6.15); rb = r0 * (1 - k1) + .16 * k1 * (1 - bk) - .10 * fl
    up = lambda h: wb + rot(0, 0, rb) @ A(0, 0, h)
    idle = [(-.25, -.16, .46), (.25, -.16, .46)]; hug = [locp(up(.085), mp, 0, mln), locp(up(.265), mp, 0, mln)]; hug = [tuple(A(*h) / MS) for h in hug]; hug[0] = (hug[0][0] - .075, hug[0][1] + .02, hug[0][2]); hug[1] = (hug[1][0] + .035 + .05 * tw, hug[1][1] - .015 * tw, hug[1][2] + .02)
    hb = [(hug[0][0] - .0, hug[0][1], hug[0][2]), (.085, hug[0][1], hug[0][2] + .02)]; rel = seg(t, 5.28, 5.42); ch = [(-.13, -.34, .66), (.13, -.34, .66)]; mh = [mixp(mixp(hug[i], ch[i], rel), hb[i], seg(t, 6.24, 6.42)) for i in (0, 1)]
    m = dict(t=t, pos=mp, lean=mln, squash=sq, twist=(0, -.05 * e2), feet=((0, 0, -.05 * e2), (0, 0, .05 * e2)), hoff=(.012 * sh, -.02 * e2, .010 * sh), hands=mh, ears=.75 * ef * (.4 + .6 * hv), smile=lerp(-1, 1, seg(t, 6.35, 6.6)), hp=.16 * ef + .06 * e2 - .10 * seg(t, 5.3, 5.5), hy=.05 * tw + .28 * seg(t, 5.25, 5.5), ht=.09 * tw, mouth=.30 * ef * hv * a + .62 * e2 * hv + .95 * wow, lid=mixp(mixp((.62, -.30), (.95, -.75), seg(t, 5.2, 5.4)), (1.15, -.9), wow), look=(.75 * seg(t, 5.2, 5.4), -.8 * ef + .35 * seg(t, 5.3, 5.5)), noblink=True)
    if 3.5 < t < 3.72 or 4.18 < t < 5.0: m['eyes'] = 'shut'
    if t > 6.36: m['eyes'] = 'happy'
    # 儿子
    gb = seg(t, 4.95, 5.22); L_, R_ = (-.31, -.08, RZ), (.31, -.08, RZ); hl = locp(up(.20) + A(.075, .02, .0), sp, 0, sl); hl2 = locp(up(.10) + A(-.075, .01, 0), sp, 0, sl); hr = locp(up(.29) + A(.055 - .10 * fl, -.01, .02 + .07 * fl), sp, 0, sl); off = seg(t, 5.98, 6.2)
    s = dict(t=t, pos=sp, lean=sl, squash=.05 * win(t, 5.0, 5.25, 5.4, 5.65), smile=-1, lid=(.40, -.5), look=(-.85 + .5 * win(t, 5.6, 5.75, 6.1, 6.25), -.6), hy=-.24 + .14 * win(t, 5.6, 5.75, 6.1, 6.25), hp=.07, hands=[mixp(mixp(L_, mixp(hl, hl2, seg(t, 5.45, 5.7)), gb), L_, seg(t, 6.42, 6.7)), mixp(mixp(R_, hr, seg(t, 5.5, 5.75)), R_, off)]); rollup(s, t, 6.6, 7.1, 9, 9.1, -1)
    return 'seadrink', s, m, dict(zoom=1.11 + .10 * seg(t, 3.1, 4.4) - .09 * seg(t, 4.7, 6.0), cx=.022 - .012 * seg(t, 3.1, 4.4) + .012 * seg(t, 4.7, 6.0), cy=.012, pz=1.), dict(bottle=(wb, rb, seg(t, 5.86, 5.9), t), pack=1, case=(.58, .42), hang=1)
def crowdC(t):
    """0-4.7 人多 (远景): 围观的人背对镜头挤成一堵墙, 妈妈钻在最里面, 缝里只露一点后脑勺/草帽/粉衣角; 儿子在右边手搭凉棚到处找 -> 猛一回头看见衣角 -> 伸手进人群揪着帽子拽出来 (前排那只被挤开, 见 overlay.js), 她这才转过脸来, 两人挨着"""
    M1, M2 = A(-.66, .30, 0), A(-.10, -.10, 0); S0, S1, S2, S3 = A(.70, -.20, 0), A(.50, -.16, 0), A(.20, .10, 0), A(.36, -.06, 0)
    bk = seg(t, 3.30, 3.78); drag = win(t, 3.26, 3.34, 3.68, 3.88); hold = seg(t, 3.78, 3.95); peek = 1 - seg(t, 3.16, 3.26); st = sin(t * 24)
    mp = M1 + (M2 - M1) * bk; mp = A(mp[0] + .035 * peek * sin(t * 2.6), mp[1], .07 * peek * abs(sin(t * 6)) + .035 * abs(sin(pi * bk)))
    turn = seg(t, 3.74, 4.04); my = -2.72 * (1 - turn)   # 妈妈背对儿子和镜头, 被拽出来才转身
    scan = sin((t - 1.3) * 5.2) * peek; mln = .20 * drag - .10 * hold + .02 * st * hold; ft = tuple((.06 * q * st * hold, .045 * max(0, q * st) * hold, 0) for q in (1, -1)); want = max(drag, hold)
    m = dict(t=t, pos=tuple(mp), yaw=my, lean=mln * (1 if turn > .5 else -1) * abs(2 * turn - 1), feet=ft, hands=[mixp((-.27, -.13, .44), (-.42, -.20, .72 + .04 * st), want), mixp((.27, -.13, .44), (.05, -.38, .70 - .04 * st), want)], hy=.42 * scan - .40 * hold * turn, ht=.08 * scan + .10 * drag, hp=-.10 * peek, look=(.8 * scan - .7 * hold, .15), smile=1 - 1.3 * drag, mouth=.5 * peek + .75 * drag + .25 * hold, lid=(1.08, -.84), ears=.5 * drag, noblink=True)
    # 儿子: 右边找 -> 挪两步往左上边找 (没往下看) -> 又往右找 -> 猛回头看见
    w1, w2, w3 = seg(t, .72, 1.05), seg(t, 2.42, 3.02), seg(t, 3.30, 3.78); sp = S0 + (S1 - S0) * w1 + (S2 - S1) * w2 + (S3 - S2) * w3; see = seg(t, 2.14, 2.26); far = 1 - see
    d1 = np.linalg.norm(sp - S0) if t < 2.4 else np.linalg.norm(sp - S1) if t < 3.2 else np.linalg.norm(sp - S2); mv = win(t, .72, .76, 1.0, 1.05) + win(t, 2.42, 2.48, 2.94, 3.02) + win(t, 3.30, 3.36, 3.70, 3.78); yaw = -.55 * win(t, .70, .80, .98, 1.12) - .80 * win(t, 2.38, 2.50, 2.92, 3.12)
    ga = tuple((y * mv * (1 if t < 3.2 else -.6), z * mv) for y, z in gait(d1 + .05, .27, .09)); tip = win(t, .10, .24, .62, .72) + win(t, 1.12, 1.24, 2.0, 2.12)
    pan = lerp(lerp(.30, -.58, seg(t, .55, .85)), .34, seg(t, 1.50, 1.78)) + .12 * sin(t * 6.5) * far; o = win(t, .22, .30, .62, .75) + win(t, 1.62, 1.70, 1.98, 2.1) + .9 * win(t, 2.16, 2.24, 2.42, 2.55); vis = far * seg(t, -.3, -.1)
    reach = win(t, 2.96, 3.18, 9, 9.1); hd = A(*mixp(mp + rot(my) @ (A(.0, .17, .84) * MS), mp + rot(0, 0, mln) @ (A(.115, .03, .80) * MS), turn)); sl = -.10 * win(t, 3.02, 3.2, 3.3, 3.5); up_ = A(.225, -.36, 1.86)
    s = dict(t=t, pos=tuple(sp + A(0, 0, .012 * abs(sin(d1 * 11)) * mv)), yaw=yaw, lean=sl, tip=.8 * tip, feet=ga, hands=[mixp((-.31, -.08, RZ), locp(hd, sp, yaw, sl), reach), mixp((.31, -.08, RZ), up_, vis)], smile=-1, lid=mixp((.62, -.62), (1.0, -.8), min(1, o)), look=(lerp(1.5 * pan, -.9, see), lerp(.12, -.5, see)), hy=lerp(pan, -.42 + .30 * seg(t, 2.4, 2.55) * (1 - seg(t, 2.95, 3.1)), see), hp=lerp(-.05, .10, see), mouth=.65 * o, ears=.5 * o, noblink=t < 3.2)
    rollup(s, t, 4.0, 4.45, 9, 9.1, -1); z = seg(t, 3.25, 4.25)
    return 'seacrowd', s, m, dict(zoom=1.13 + .012 * t + .24 * z, cx=.012 + .040 * z, cy=-.022 - .012 * z, pz=1.), dict(crowd=1, pack=1, case=(1.08, .10), hang=1)
def handD(t):
    """夕阳: 儿子牵紧妈妈的手往前走, 妈妈一路还在东张西望"""
    V, LS, LM = .50, .32, .21; d = V * t; Y = .95 - d; bs, ss = bobs(d, LS, .015); bm, sm = bobs(d + .05, LM, .020); q = sin(t * 3.4); sw = .05 * sin(t * 5.2); sp, mp = (.29, Y, bs), (-.33, Y + .02, bm); h = A(-.035, Y - .21 + sw, .765 + .3 * abs(sw)); nod = seg(t, .9, 1.3)
    m = dict(t=t, pos=mp, lean=.035 * sm, feet=gait(d + .05, LM, .05), smile=1, mouth=.45 + .1 * q, hy=lerp(-.42, .30, nod), ht=.06 * q, hp=lerp(-.06, -.16, nod), look=(lerp(-.7, .6, nod), .55 * nod), lid=(.95, -.74), hands=[(-.29, -.13 - .06 * sm, .45), ml_(h + A(-.01, 0, -.015), mp, 0, .035 * sm)])
    if t > 1.35: m['eyes'] = 'happy'
    s = dict(t=t, pos=sp, lean=.008 * ss, feet=gait(d, LS, .08), smile=lerp(-1, .55, seg(t, 1.1, 1.6)), lid=(.44, -.45), noblink=t < .8, look=(-.85 * seg(t, .3, .5), -.55 * seg(t, .3, .5)), hy=-.24 * seg(t, .3, .55), hp=.07, hands=[locp(h, sp, 0, .008 * ss), (.43, .08, .91)])
    return 'seadusk', s, m, dict(zoom=1.05 + .012 * t, cx=0, cy=.012, pz=1.), dict(pack=1, case=(.74, Y + .12), hang=1)
jump = security.jump
# ---------------------------------------------------------------- 道具
class Props(security.Props):
    def __init__(s, son, mom, n=1.):
        super().__init__(son, mom, n); mom.sc = MS
        # 橘子汁: 透明瓶 + 果汁 + 标签 + 白瓶盖
        cl = mat('bcl', (.97, .96, .92), rough=.05, spec=.7, alpha=.22); ju = mat('juice', (1., .46, .04), rough=.2, coat=.5); cp = mat('bcap', (.10, .62, .52), rough=.35, coat=.4); wl = Image.new('RGB', (1000, 260), (255, 250, 236)); d = ImageDraw.Draw(wl); d.rectangle([0, 0, 1000, 26], fill=(250, 130, 20)); d.rectangle([0, 234, 1000, 260], fill=(250, 130, 20)); [d.text((x, 130), '橘子汁', font=sets.F(120), fill=(236, 96, 16), anchor='mm') for x in (0, 500, 1000)]
        B_ = [obj(lathe([(0, .004), (.050, .004), (.057, .014), (.057, .150), (.050, .180), (.027, .215), (.025, .246)], cl, 36)), obj(lathe([(0, .009), (.047, .009), (.053, .018), (.053, .148), (.046, .176), (.030, .198), (0, .198)], ju, 36)), obj(lathe([(.0580, .045), (.0580, .125)], ju, 36, label=(tmat(wl, rough=.5), .045, .125)))]; s.hid['bottle'] = group(B_)
        a = np.linspace(0, 2 * pi, 41); s.hid['bcap'] = group([obj(lathe([(0, .034), (.027, .034), (.031, .030), (.032, .0), (.028, 0)], cp, 36))] + [obj(sets.boxd(cp), (.032 * np.cos(q), .032 * sin(q), .015), q, (.004, .003, .026)) for q in a[:-1:2]])
        # 手持小风扇 + 手机
        dk = mat('phk', (.03, .035, .05), rough=.2, coat=.8); wf, bf_, hb_, wt = mat('fanw', (.30, .80, .74), rough=.3, coat=.5), mat('fanb', (1., .36, .34), rough=.35, coat=.4), mat('fanh', (.97, .95, .90), rough=.3, coat=.5), mat('fang', (.99, .98, .95), rough=.3, coat=.3)
        w = np.linspace(0, 2 * pi, 65); ring = lambda R_, y, th, m_: Mesh('ring', tube(np.stack([R_ * np.cos(w), 0 * w + y, R_ * sin(w)], -1), th, 10), tubef(65, 10), m_); hub = lambda pr, m_: obj(lathe(pr, m_, 40), (0, 0, 0), 0, 1, pi / 2)
        L = [hub([(.128, -.034), (.140, -.034), (.146, -.020), (.146, .020), (.140, .034), (.128, .034), (.126, 0), (.128, -.034)], wf), hub([(0, .050), (.024, .048), (.034, .040), (.034, .030), (0, .030)], wf)] + [ring(r_, -.038 - .010 * (1 - r_ / .13), .0026, wt) for r_ in (.060, .095)]   # 外壳圆筒 + 中间圆盖 + 网罩
        for q in np.arange(12) / 12 * 2 * pi: L += [Mesh('sp', tube(np.array([[u * np.cos(q + 2.2 * (u - .03)), -.036 - .010 * (1 - u / .13), u * sin(q + 2.2 * (u - .03))] for u in np.linspace(.030, .131, 8)]), .0026, 6, (0, 0, 1)), tubef(8, 6), wt)]
        L += [solid(lambda p, q=q: np.maximum(cap(p, (q * .080, 0, .125), (q * .105, 0, .180), .034, .010), np.abs(p[..., 1]) - .018), (.02 if q > 0 else -.15, -.04, .09), (.15 if q > 0 else -.02, .04, .21), .005, wf) for q in (-1, 1)]   # 两只小猫耳朵
        L += [solid(lambda p: rbox(p, (0, 0, -.165), (.026, .024, .030), .014), (-.05, -.05, -.21), (.05, .05, -.12), .005, wf), solid(lambda p: rbox(p, (0, 0, -.285), (.034, .030, .110), .028), (-.05, -.05, -.41), (.05, .05, -.16), .005, hb_), box(bf_, (0, -.031, -.205), (.022, .008, .022), .004)]; s.hid['fan'] = group([getattr(o, 'o', o) for o in L]); V, Fc = [], []
        for i in range(4):
            for j, u in enumerate(np.linspace(.022, .118, 9)):
                for v in np.linspace(-1, 1, 5): an = i * pi / 2 + .35 * u / .118 + v * .50 * sin(pi * min(.80, .25 + u / .17)); V.append((u * np.cos(an), v * .012, u * sin(an)))
                if j: k = len(V); Fc += [(k - 10 + q, k - 9 + q, k - 4 + q, k - 5 + q) for q in range(4)]
        s.hid['blade'] = group([Mesh('blade', V, Fc, bf_).o]); s.hid['phone'] = group([box(dk, (0, 0, 0), (.185, .014, .092), .006), box(mat('phc', (.98, .56, .60), rough=.35, coat=.4), (0, -.006, 0), (.180, .010, .087), .006), box(dk, (-.062, -.014, .018), (.036, .010, .040), .004)])
        # 草帽 (妈妈头的局部坐标)
        def lat(prof, n=64): a = np.arange(n) / n * 2 * pi; P_ = np.array(prof); v = np.stack([np.outer(P_[:, 0], sin(a)), -np.outer(P_[:, 0], np.cos(a)), np.repeat(P_[:, 1:], n, 1)], -1).reshape(-1, 3); return v, tubef(len(P_), n)
        cr = [(.02, 1.17), (.20, 1.165), (.36, 1.13), (.45, 1.05), (.49, .92), (.51, .78), (.52, .70)]; br = [(.52 + .46 * u, .70 - .05 * u + .05 * u * u) for u in np.linspace(.06, 1, 12)]; v, f_ = lat(cr + br + [(.985, .675)] + [(.52 + .46 * u, .665 - .05 * u + .05 * u * u) for u in np.linspace(1, .06, 6)]); rr = np.hypot(v[:, 0], v[:, 1]); an = np.arctan2(v[:, 0], v[:, 1]); wv = .5 + .5 * sin(rr * 95 + v[:, 2] * 60) * np.sign(sin(an * 32)); Rt = rot(0, -.20); s.hv = [v @ Rt.T + A(0, .10, .0)]; s.hm = [Mesh('hat', v, f_, mat('straw_', rough=.8, attr=True), A(.93, .72, .40) * (.78 + .30 * wv)[:, None])]
        v, f_ = lat([(.525, .705), (.540, .72), (.532, .80), (.515, .875), (.49, .88)]); s.hv.append(v @ Rt.T + A(0, .10, 0)); s.hm.append(Mesh('band', v, f_, mat('band', (.93, .26, .38), rough=.5)))
        # 儿子额头上的墨镜
        sp_, sf_ = sph(28, 18); s.gv, s.gm = [], []; ln = mat('lens', (.012, .014, .022), rough=.05, spec=.8, coat=1); fr = mat('gfr', (.02, .02, .025), rough=.25, coat=.6); Rg = rot(0, -.62); C = A(0, -.80, .66); w = np.linspace(0, 2 * pi, 33)
        for q in (-1, 1):
            Rq = Rg @ rot(q * .30); c = C + A(q * .29, .055, 0); sup = lambda a, k: np.sign(a) * abs(a) ** k
            s.gv.append((np.stack([sup(sp_[:, 0], .8) * .235, sp_[:, 1] * .05, sup(sp_[:, 2], .8) * .165 - .02 * np.abs(sp_[:, 0])], -1)) @ Rq.T + c); s.gm.append(Mesh('lens', s.gv[-1], sf_, ln)); rim = np.stack([sup(np.cos(w), .8) * .240, 0 * w, sup(sin(w), .8) * .170], -1) @ Rq.T + c; s.gv.append(tube(rim, .022, 8)); s.gm.append(Mesh('rim', s.gv[-1], tubef(33, 8), fr)); u = np.linspace(0, 1, 10)[:, None]; arm = c + Rq @ A(q * .235, 0, .06) + A(q * .42, .75, -.02) * u + A(q * .10, 0, 0) * sin(pi * u); s.gv.append(tube(arm, .020, 8)); s.gm.append(Mesh('tmp', s.gv[-1], tubef(10, 8), fr))
        s.gv.append(tube(np.array([C + Rg @ A(x, -.02 - .03 * (1 - (x / .09) ** 2), .05) for x in np.linspace(-.09, .09, 7)]), .022, 8)); s.gm.append(Mesh('brg', s.gv[-1], tubef(7, 8), fr))
        # 双肩包: 芥末黄, 肩带宽一点, 贴着帽衫最外面从肩膀一直到腰 (用户 2027-01: 背上以后要看得到肩带)
        for m_ in bpy.data.materials:
            if m_.name in ('cv', 'cv2'): next(n_ for n_ in m_.node_tree.nodes if n_.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (*((1., .50, .05) if m_.name == 'cv' else (.95, .36, .02)), 1)
        from mathutils.bvhtree import BVHTree
        def straps(cat, x0, x1, zs, zl, zc, w_):
            """肩带中心线: 从背后 zs 高, 翻过肩膀, 沿胸口到 zl, 再往腋下后面收"""
            sc_, cat.sc = cat.sc, 1.; cat.pose(t=0); cat.sc = sc_; T_ = []; out = []
            for k_, fc in (('cl', cat.cl), ('sl0', cat.sl[0]), ('sl1', cat.sl[1])): T_.append(BVHTree.FromPolygons([tuple(p) for p in cat.V[k_]], [tuple(p.vertices) for p in fc.d.polygons]))
            def cast(o, d): h = [(b.ray_cast(tuple(o), tuple(d))) for b in T_]; h = [q_ for q_ in h if q_[0] is not None]; return min(h, key=lambda q_: q_[3]) if h else None
            for q in (-1, 1):
                P_ = []
                for a in np.linspace(-.55, pi * .5, 15):   # 绕着 (x, 0, zc) 从背后到正前方
                    d = A(0, np.cos(a), sin(a)) if a < pi / 2 else A(0, 0, 1); d = A(0, np.cos(a + .0), sin(a)); h = cast(A(q * x0, 0, zc) + d * 1.2, -d)
                    if h: P_.append(A(*h[0]) + d * .030)
                for a in np.linspace(pi * .5, pi, 9)[1:]:
                    d = A(0, np.cos(a), sin(a)); h = cast(A(q * x0, 0, zc) + d * 1.2, -d)
                    if h: P_.append(A(*h[0]) + d * .030)
                for u in np.linspace(.08, 1, 8):
                    h = T_[0].ray_cast((q * lerp(x0, x1, u), -1.2, lerp(zc, zl, u)), (0, 1, 0))
                    if h[0] is not None: P_.append(A(*h[0]) + A(0, -.028, 0))
                for a in np.linspace(.75, 2.1, 7):   # 从胸前绕过腋下到背后
                    d = A(q * sin(a), -np.cos(a), 0); o = A(0, 0, zl - .03 * (a - .6)); h = T_[0].ray_cast(tuple(o + d * 1.2), tuple(-d))
                    if h[0] is not None and abs(h[0][0]) > x1: P_.append(A(*h[0]) + d * .028)
                P_ = np.array(P_)
                for _ in range(3): P_[1:-1] = (P_[:-2] + 2 * P_[1:-1] + P_[2:]) / 4
                L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P_, axis=0), axis=1))]; c = np.stack([np.interp(np.linspace(0, L_[-1], 44), L_, P_[:, i]) for i in range(3)], -1); nn = norm(c - A(q * x0 * .6, .0, 0) * A(1, 1, 0) - A(0, 0, 1) * np.minimum(c[:, 2], zc)[:, None]); out.append((security.ribbon(c, nn, w_, .020), c))
            return out
        st_ = straps(son, .135, .155, 1.0, .86, 1.20, .070); s.ps = [(v, m_) for (v, _), (_, m_) in zip(st_, s.ps)]; s.bc = [c[int(np.argmin(np.abs(c[:, 2] - .98) + (c[:, 1] > 0)))] + A(0, -.012, 0) for _, c in st_]
        for o_ in s.bk: o_.scale = tuple(A(*o_.scale) * 1.45)
        s.pm = [(v, Mesh('pm', v, tubef(44, 10), s.ps[0][1].o.data.materials[0])) for v, _ in straps(mom, .100, .130, .66, .50, .66, .056)]   # 妈妈身上的背带
    def place(s, st, S, M, P, t):
        super().place(st, S, M, P, t); Tr = lambda p, r=np.eye(3): np.block([[np.asarray(r), A(*p)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); mom, son = s.mom, s.son
        [m_.set(mom.head(v)) for m_, v in zip(s.hm, s.hv)]; [m_.set(son.head(v)) for m_, v in zip(s.gm, s.gv)]
        if 'bottle' in P:
            wb, rb, op, tt = P['bottle']; r = rot(0, 0, rb); s.show('bottle', Tr(wb, r)); cap = wb + r @ A(0, 0, .230); s.show('bcap', Tr(cap, r) if op < .5 else Tr(son.hand[1] + A(-.035, -.05, .035), rot(.3, .5, .3)))
        if 'fan' in P: f, tt = P['fan']; r = rot(-.62) @ rot(0, .06, -.10); s.show('fan', Tr(f, r)); s.show('blade', Tr(f, r @ rot(0, 0, tt * 13.2)))
        if 'phone' in P: ph, yw = P['phone']; Rb = rot(yw); s.show('phone', Tr(A(*S['pos']) + Rb @ A(*ph), Rb * 1.3))
        if 'hang' in P:   # 妈妈的小挎包挂在箱子拉杆上
            h = A(P['case'][0], P['case'][1] + .05, .925); sw = .02 * sin(t * 2); b = h + A(sw, -.20, -.33); s.show('bag', Tr(b, rot(0, 0, sw))); r0, r1 = b + A(-.094, 0, .112), b + A(.094, 0, .112); top = h + A(0, -.01, .015); c = security.spline([r0, mixp(r0, top, .55), top, mixp(r1, top, .55), r1], 60); s.lps.set(security.ribbon(c, np.tile(A(0, -1., .1), (60, 1)), .016, .006))
        on = 'mpack' in P and P['mpack'][4]; [m_.set(mom.world(mom.body(v)) if on else v + A(0, 0, -50)) for v, m_ in s.pm]   # 双肩包在妈妈背上: 背带 + 大包
        if 'psc' in P and 'pack' in P: r = rot(S.get('yaw', 0)) @ rot(0, 0, S.get('lean', 0)); s.show('packg', Tr(son.world(son.body(np.array([[0, .275, .78]])))[0], r @ rot(pi) * P['psc']))   # 刚背上时大一点, 看得清
        if 'mpack' in P: g, k_, yw_, ti, _ = P['mpack']; r = rot(yw_) @ rot(0, 0, 0); r = rot(0, 0, ti) @ r; s.show('packg', Tr(g - r @ A(0, 0, .425 * k_), r * k_))
# ---------------------------------------------------------------- 海边栈道
def skyimg(dusk):
    W, H = 2400, 1500; r = np.random.default_rng(5); y = np.linspace(0, 1, H)[:, None, None]; st = [(0, (74, 92, 176)), (.35, (168, 120, 190)), (.62, (250, 138, 128)), (.85, (252, 168, 112)), (1, (255, 196, 128))] if dusk else [(0, (14, 92, 206)), (.45, (44, 140, 232)), (.8, (104, 184, 244)), (1, (164, 214, 246))]
    im = np.concatenate([np.interp(y, [a for a, _ in st], [c[i] for _, c in st]) for i in range(3)], -1); im = np.repeat(im, W, 1); X, Y = np.meshgrid(np.arange(W), np.arange(H)); n = np.zeros((H, W))
    for k, a in ((5, 1.), (11, .55), (24, .3), (55, .16), (120, .08)): n += a * (np.asarray(Image.fromarray((r.random((k, k * 2)) * 255).astype('u1')).resize((W, H), Image.BICUBIC)).astype('f4') / 255 - .5)
    cl = np.zeros((H, W))
    for i in range(15):   # 一团团的云: 平底, 蓬松的顶
        cx, cy, sz = r.uniform(0, W), r.uniform(.42, .93) * H, r.uniform(90, 210); 
        for j in range(9): u = r.uniform(-1, 1); rr = sz * (.55 - .3 * abs(u)) * r.uniform(.7, 1.1); dx, dy = X - cx - u * sz * 1.25, (Y - cy + rr * .35) * 1.5; cl = np.maximum(cl, 1 - (dx * dx + dy * dy) / rr ** 2)
    a = np.clip((cl + n * .75 - .18) / .45, 0, 1)[..., None]; a = a * a * (3 - 2 * a); sh = np.clip(.5 + n[..., None] * .9 + .25, 0, 1); c = (A(255, 176, 150) * (1 - sh) + A(255, 236, 200) * sh) if dusk else (A(206, 224, 242) * (1 - sh) + A(255, 255, 255) * sh); im = im * (1 - a * .88) + c * a * .88
    if dusk: d = np.hypot(X - W * .455, Y - H * .885); im += np.exp(-(d / 330) ** 1.3)[..., None] * A(60, 62, 40); s_ = np.clip((62 - d) / 5, 0, 1)[..., None]; im = im * (1 - s_) + A(255, 250, 214) * s_
    return Image.fromarray(np.clip(im, 0, 255).astype('u1'))
def palm(x, y, s=1., seed=0, bend=.5):
    r = np.random.default_rng(seed); tk = mat('ptk', (.44, .30, .19), rough=.85); u = np.linspace(0, 1, 40); c = np.stack([x + bend * s * u ** 2, y + 0 * u, 3.3 * s * u - .5], -1); rad = s * (.115 - .05 * u + .012 * np.abs(sin(u * 60))); Mesh('ptr', tube(c, rad, 12), tubef(40, 12), tk); T = c[-1]
    for i in range(3): obj(lathe([(0, .09 * s), (.06 * s, .06 * s), (.085 * s, 0), (.06 * s, -.07 * s), (0, -.09 * s)], mat('pco', (.36, .24, .10), rough=.6), 14), tuple(T + A(.10 * np.cos(i * 2.1), .10 * sin(i * 2.1), -.10) * s))
    for i in range(13):
        az = i * 2.4 + r.uniform(-.2, .2); el = r.uniform(.15, .95); L = s * r.uniform(1.35, 1.75); n = 22; w = np.linspace(0, 1, n); h = A(np.cos(az), sin(az), 0); ax = T + h * (L * w * np.cos(el * .6))[:, None] + A(0, 0, 1) * (L * (el * w - 1.05 * w ** 2))[:, None]; sd = np.cross(h, A(0, 0, 1)); V, Fc = [], []; g = tuple(A(.13, .40, .09) * r.uniform(.75, 1.35))
        for j in range(1, n):
            for q in (-1, 1): ll = L * .36 * sin(pi * min(1, w[j] * .86 + .14)) ** .7; k = len(V); p = ax[j]; V += [p - h * .012 * s, p + h * .020 * s, p + sd * q * ll + h * ll * .55 - A(0, 0, ll * .55)]; Fc.append((k, k + 1, k + 2))
        Mesh('leaf', V, Fc, mat('leaf', g, rough=.45, spec=.4)); Mesh('rib', tube(ax, .010 * s, 5), tubef(n, 5), mat('ribm', (.40, .52, .16), rough=.5))
def parasol(x, y, c1, c2, s=1., h=2.1, z0=-.45, tilt=.12):
    wh = mat('ppole', (.94, .93, .90), rough=.4); obj(lathe([(.022, 0), (.022, h)], wh, 12), (x, y, z0)); n = 10
    for i in range(n):
        a = np.linspace(i, i + 1, 5) / n * 2 * pi; rr = np.linspace(0, 1, 7); V = np.array([[s * q * np.cos(b), s * q * sin(b), -.42 * s * q ** 1.8] for q in rr for b in a]) @ rot(0, 0, tilt).T + A(x, y, z0 + h); Fc = [(k * 5 + j, k * 5 + j + 1, k * 5 + j + 6, k * 5 + j + 5) for k in range(6) for j in range(4)]; Mesh('par', V, Fc, mat('pc', c1 if i % 2 else c2, rough=.7))
def stall(x, y, name, ic, c, rz=0.):
    """木头小摊: 条纹棚 + 招牌 + 台面上的椰子"""
    wd = mat('swd', (.62, .40, .22), rough=.6); wh = mat('swh', (.97, .94, .88), rough=.6); col = mat('sc', tuple(A(*c) / 255 * .85), rough=.6); os = [box(col, (0, 0, .45), (.7, 1.9, .9), .02), box(wd, (-.03, 0, .93), (.86, 2.05, .06), .015)] + [box(wd, (a, b, 1.2), (.06, .06, 2.4)) for a in (-.32, .55) for b in (-.92, .92)] + [box(wd, (.55, 0, 1.3), (.04, 1.9, 1.5))]
    for z in np.arange(.18, .85, .16): os.append(box(wh, (-.355, 0, z), (.012, 1.88, .02)))
    for i in range(10): a, b = -1.05 + i * .21, -1.05 + (i + 1) * .21; m = wh if i % 2 else col; os += [quad([(-.72, b, 2.12), (-.72, a, 2.12), (.62, a, 2.62), (.62, b, 2.62)], m), quad([(-.72, b, 1.95), (-.72, a, 1.95), (-.72, a, 2.12), (-.72, b, 2.12)], m)]
    os.append(quad([(-.74, .85, 2.16), (-.74, -.85, 2.16), (-.74, -.85, 2.58), (-.74, .85, 2.58)], tmat(signimg(name, ic, c, 1300, 320), emit=.35, rough=.5))); g = mat('scoco', (.36, .58, .13), rough=.4, coat=.3); cd = lathe([(0, .19)] + [(.09 * sin(a), .095 - .095 * np.cos(a)) for a in np.linspace(2.6, .05, 12)], g, 20)
    for i in range(6): os.append(obj(cd, (-.25 + .2 * (i % 2), -.75 + .13 * i, .96)))
    fr = [((1, .45, .08), .055), ((.98, .80, .12), .06), ((.92, .16, .18), .05)]
    for i in range(12): cc, r_ = fr[i % 3]; os.append(obj(lathe([(0, r_)] + [(r_ * sin(a) + 1e-4, r_ * np.cos(a)) for a in np.linspace(.2, 3.1, 9)], mat('sf', cc, rough=.35, coat=.3), 16), (-.28 + .13 * (i // 4), .25 + .14 * (i % 4), .96 + r_)))
    bpy.context.view_layer.update(); Mx = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz, 4, 'Z')
    for o in os: o.matrix_world = Mx @ o.matrix_basis
def shore(dusk=False):
    lam = bpy.data.lights.new('sun', 'SUN'); lam.energy = 2.4 if dusk else 3.4; lam.angle = .03; lam.color = (1, .62, .34) if dusk else (1, .95, .86); so = bpy.data.objects.new('sun', lam); bpy.context.scene.collection.objects.link(so); from mathutils import Vector; so.rotation_euler = (Vector((.30, -1., -.42)) if dusk else Vector((.55, .55, -1.))).to_track_quat('-Z', 'Y').to_euler(); world((.98, .74, .70) if dusk else (.74, .88, 1), .62 if dusk else .80)
    quad([(-62, 72, -3), (62, 72, -3), (62, 72, 60), (-62, 72, 60)], tmat(skyimg(dusk), emit=.80 if dusk else .95, rough=1, spec=0))
    # 海: 细碎波纹
    m = mat('sea', (.10, .20, .34) if dusk else (.02, .34, .47), rough=.16, spec=.6); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 1.5, 1); no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 5; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .12; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], no.inputs[0]); L.new(no.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); quad([(-62, -12, -.9), (62, -12, -.9), (62, 72, -.9), (-62, 72, -.9)], m)
    # 沙滩在右边, 浪花边
    u = np.linspace(-12, 60, 80); xe = 1.9 + .35 * sin(u * .5) + .012 * np.clip(u, 0, 99) ** 1.75; sd = tmat(tile((244, 218, 168), (242, 214, 164), 2, var=2), rough=.95, bump=40, rep=(1, 1)); V = np.r_[np.c_[xe, u, u * 0 - .93], np.c_[xe + 1.6, u, u * 0 - .62], np.c_[xe * 0 + 60, u, u * 0 - .40]]; Fc = [(k * 80 + j, (k + 1) * 80 + j, (k + 1) * 80 + j + 1, k * 80 + j + 1) for k in (0, 1) for j in range(79)]; Mesh('sand', V, Fc, mat('sand', (.93, .78, .54), rough=.95)); fo = mat('foam', (.98, .99, 1), rough=.8)
    for k, o in enumerate((0, -.55, -1.3)): w = (.16, .08, .05)[k]; x_ = xe + o + .12 * sin(u * 1.7 + k * 2); Mesh('foam', np.r_[np.c_[x_ - w, u, u * 0 - .885], np.c_[x_ + w * (1 + .5 * sin(u * 3)), u, u * 0 - .875]], [(j, 80 + j, 81 + j, j + 1) for j in range(79)], fo)
    # 木栈道
    r = np.random.default_rng(4); pal = [mat('pl%d' % i, tuple(A(.52, .32, .18) * k), rough=.62, spec=.3) for i, k in enumerate((.82, .92, 1., 1.1, 1.2))]
    for y in np.arange(-7, 34, .185): box(pal[r.integers(0, 5)], (0, y, -.03), (3.3, .172, .06), .008)
    [box(pal[0], (x, 13, -.14), (.12, 41, .18)) for x in (-1.6, 1.6)]
    wh = mat('rail', (.96, .95, .92), rough=.45)
    for q, y0 in ((-1, -7), (1, 13.6)):
        for y in np.arange(y0, 33, 1.45): box(wh, (q * 1.55, y, .47), (.09, .09, .94), .012); obj(lathe([(0, .07), (.045, .05), (.06, .01), (.045, -.02), (0, -.02)], wh, 14), (q * 1.55, y, .97)); box(pal[0], (q * 1.55, y, -.6), (.12, .12, 1.1))
        for z in (.84, .55, .26): box(wh, (q * 1.55, (y0 + 33) / 2, z), (.045, 33 - y0, .06), .01)
    # 救生圈 + 灯 + 彩旗
    a = np.linspace(0, 2 * pi, 41); rc, w_ = mat('lbr', (.93, .20, .16), rough=.4, coat=.4), mat('lbw', (.98, .97, .94), rough=.4, coat=.4)
    for y in (2.6, 11.):
        for i in range(8): b_ = np.linspace(i, i + 1, 9) / 8 * 2 * pi; Mesh('lb', tube(np.stack([b_ * 0 - 1.46, y + .23 * np.cos(b_), .56 + .23 * sin(b_)], -1), .058, 12, (1, 0, 0)), tubef(9, 12), rc if i % 2 else w_)
    pm = mat('lpost', (.12, .26, .32), rough=.4, coat=.3); gl = mat('lglow', (1, .86, .58), emit=9 if dusk else 1.2); ys = (3.9, 9.7, 15.5, 21.3); FL = [mat('fg%d' % i, c, rough=.7) for i, c in enumerate(((.95, .26, .30), (1, .76, .16), (.16, .62, .72), (.98, .52, .62), (.98, .96, .92)))]
    for y in ys:
        for q in (-1, 1): obj(lathe([(.07, 0), (.045, .12), (.028, .3), (.024, 2.75), (.05, 2.78)], pm, 16), (q * 1.72, y, 0)); obj(lathe([(0, .27), (.085, .24), (.125, .13), (.085, .02), (.04, 0)], gl, 20), (q * 1.72, y, 2.78))
        w = np.linspace(-1, 1, 23); c = np.stack([w * 1.72, w * 0 + y, 2.76 - .34 * (1 - w ** 2)], -1); Mesh('wr', tube(c, .006, 5), tubef(23, 5), w_)
        for i in range(1, 22, 2): p = c[i]; Mesh('fl', [p + A(-.085, 0, 0), p + A(.085, 0, 0), p + A(0, .02, -.21)], [(0, 1, 2)], FL[(i // 2) % 5])
    stall(2.32, 7.4, '鲜椰子', '🥥', (30, 150, 120)); stall(2.36, 11.2, '烤鱼串', '🐟', (232, 104, 60))
    for i, (x, y, s_, b_) in enumerate(((2.5, 5.2, .98, -.55), (3.4, 9.4, 1.25, -.5), (3.1, 14.5, 1.2, -.7), (5.6, 11, 1.3, .6), (6.0, 18, 1.3, -.6), (8.5, 24, 1.5, .7), (3.9, 1.2, 1.05, .4))): palm(x, y, s_, i, b_)
    for x, y, c1, c2 in ((4.2, 9.8, (.95, .28, .32), (.98, .96, .92)), (5.0, 15.4, (.10, .52, .74), (.98, .96, .92)), (7.2, 14, (1, .74, .18), (.98, .96, .92)), (6.6, 21, (.96, .45, .58), (.98, .96, .92)), (9.5, 19, (.2, .62, .5), (.98, .96, .92))): parasol(x, y, c1, c2, 1.05)
    # 灯塔 + 礁石 + 帆船 + 海鸥
    lx, ly = -9.5, 44; rk = mat('rock', (.34, .31, .32), rough=.95)
    for i in range(16): z = r.uniform(.8, 1.9); obj(lathe([(0, z * .7), (z * .6, z * .5), (z, 0), (z * 1.1, -.6)], rk, 7), (lx + r.uniform(-3, 3), ly + r.uniform(-1.5, 1.5), -1), r.uniform(0, 6))
    for i in range(6): k0, k1 = i / 6, (i + 1) / 6; obj(lathe([(1.0 - .4 * k0, 7 * k0), (1.0 - .4 * k1, 7 * k1)], rc if i % 2 else w_, 28), (lx, ly, 0))
    obj(lathe([(.85, 7), (.85, 7.15), (0, 7.15)], w_, 28), (lx, ly, 0)); obj(lathe([(.42, 7.1), (.42, 8.0)], mat('lhl', (1, .9, .6), emit=7 if dusk else 2), 24), (lx, ly, 0)); obj(lathe([(.62, 8.0), (.3, 8.45), (0, 8.7)], rc, 24), (lx, ly, 0))
    for x, y, s_ in ((-3.6, 40, 1.), (-15, 52, 1.2), (-6.5, 30, .7), (3., 58, 1.2)): obj(lathe([(0, -.15), (.5, -.1), (.62, .28), (0, .28)], w_, 20), (x, y, -.8), 0, (1.7 * s_, .6 * s_, s_)); box(pm, (x, y, .9 * s_), (.05, .05, 3.6 * s_)); Mesh('sail', [A(x + .1, y, -.2), A(x + 1.05 * s_, y, -.1), A(x + .1, y, 2.6 * s_)], [(0, 1, 2)], w_); Mesh('sail', [A(x - .1, y, -.2), A(x - .7 * s_, y, -.1), A(x - .1, y, 2.2 * s_)], [(0, 1, 2)], FL[1])
    for x, y, z, s_ in ((-1.0, 16, 4.2, .5), (-2.2, 18, 4.8, .42), (.5, 21, 5.6, .5), (-3.2, 15, 3.6, .4)): Mesh('gull', [A(x, y, z), A(x - .5 * s_, y, z + .30 * s_), A(x - 1.1 * s_, y, z + .1 * s_), A(x - .5 * s_, y, z + .17 * s_), A(x + .5 * s_, y, z + .30 * s_), A(x + 1.1 * s_, y, z + .1 * s_), A(x + .5 * s_, y, z + .17 * s_), A(x, y, z - .12 * s_)], [(0, 1, 2), (0, 2, 3), (0, 3, 7), (0, 5, 4), (0, 6, 5), (0, 7, 6)], w_)
for n_ in ('seawalk', 'seadrink', 'seafan', 'seaphoto', 'seacrowd'): sets.SETS[n_] = shore
sets.SETS['seadusk'] = lambda: shore(True)
