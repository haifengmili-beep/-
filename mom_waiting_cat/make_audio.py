"""配乐 + 音效 (全部程序合成): 钢琴 / 弦乐 / 八音盒 / 心跳 / 雨 / 打字。python make_audio.py"""
import wave, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from film import CUT, TOTAL, DUR
from comp import TYPED, SEND
SR = 44100; N = int(TOTAL * SR); rng = np.random.default_rng(8); mus, sfx = np.zeros((N + 6 * SR, 2)), np.zeros((N + 6 * SR, 2)); dry = np.zeros((N + 6 * SR, 2))
tt = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(b, s, t, v=1., pan=0.):
    i = int(t * SR); e = min(len(b), i + len(s))
    if e > i >= 0: b[i:e, 0] += s[:e - i] * v * np.cos((pan + 1) * np.pi / 4) * 1.41; b[i:e, 1] += s[:e - i] * v * np.sin((pan + 1) * np.pi / 4) * 1.41
def filt(x, f, k='low'): return sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def piano(m, d=3., vel=.6):
    f = hz(m); t = tt(d); o = np.zeros(len(t)); B = 4e-4
    for n in range(1, 11):
        fn = f * n * np.sqrt(1 + B * n * n)
        if fn > 9000: break
        a = (1 / n ** (1.9 - .7 * vel)) * (1 - .55 * (n % 7 == 0)); k = .55 + .0045 * f ** .9 * .4 + .42 * n
        for dt in (-.35, .4): o += a * .5 * np.sin(2 * np.pi * (fn + dt * f / 900) * t + n) * (.72 * np.exp(-t * k * 1.7) + .28 * np.exp(-t * k * .45))
    h = filt(rng.standard_normal(len(t)), 1800) * np.exp(-t * 90) * .10; return (o + h) * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .25) * vel
def strings(ms, d, v=1., bright=1500):
    t = tt(d); o = np.zeros(len(t))
    for m in ms:
        for dt in (-.10, -.04, .05, .11): p = hz(m + dt) * t + .0025 * hz(m) / 5 * np.sin(2 * np.pi * (5.1 + dt) * t + m) / 6; o += 2 * ((p + rng.random()) % 1) - 1
    return filt(filt(o, bright), 160, 'high') * np.minimum(1, t / min(1.1, d * .3)) * np.minimum(1, (d - t) / min(1.2, d * .35)) * .05 * v
def mbox(m, d=2.): t, f = tt(d), hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.6) + .3 * np.sin(2 * np.pi * 4.07 * f * t) * np.exp(-t * 9) + .2 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4)) * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .1)
P = lambda m, t, v=.5, d=3.2: add(mus, piano(m, d, v), t, .30, (m - 64) / 40)
def phrase(t0, beat, chords, mel, v=.45, arp=(0, 1, 2, 3, 2, 1)):
    """左手分解和弦 + 右手旋律 [(拍, 音)]"""
    for j, c in enumerate(chords):
        for k, a in enumerate(arp): P(c[a % len(c)], t0 + (j * 3 + k * .5) * beat, v * (.72 if k else .9) * .75)
    for b, m in mel: P(m, t0 + b * beat, v * 1.25, 3.6)
Am, F, C, Gx, Dm, E, Em = (45, 52, 57, 60), (41, 48, 57, 60), (48, 55, 60, 64), (43, 50, 59, 62), (50, 57, 62, 65), (40, 52, 56, 59), (40, 52, 55, 59)
def meow(t, f0, f1, f2, d, v, pan=0.):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .014 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR; br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); add(sfx, sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .6), (3, .35), (4, .15))) * np.sin(np.pi * x) ** .6, t, v, pan)
def ppop(t, v=.10): k = tt(.09); add(dry, np.sin(2 * np.pi * np.cumsum(520 + 620 * k / .09) / SR) * np.exp(-k * 32), t, v)
def key(t, v=.12, f=2600): k = tt(.03); add(dry, filt(rng.standard_normal(len(k)), f) * np.exp(-k * 170), t, v * 2.2, rng.uniform(-.2, .2))
def tick(t, v=.06, hi=True): k = tt(.05); add(sfx, np.sin(2 * np.pi * (2300 if hi else 1700) * k) * np.exp(-k * 140), t, v)
def beat_(t, v=.5):
    for o, a in ((0, 1), (.20, .7)): k = tt(.28); add(dry, np.sin(2 * np.pi * np.cumsum(44 + 46 * np.exp(-k * 32)) / SR) * np.exp(-k * 13), t + o, v * a)
def boom(t, v=.5): k = tt(1.6); add(sfx, np.sin(2 * np.pi * np.cumsum(36 + 50 * np.exp(-k * 9)) / SR) * np.exp(-k * 2.8), t, v)
def whoosh(t, d=.4, v=.2): k = tt(d); add(sfx, filt(rng.standard_normal(len(k)), 1800) * np.sin(np.pi * k / d) ** 2, t, v)
def ding(t, v=.09): [add(sfx, mbox(m, 1.3), t + i * .08, v) for i, m in enumerate((88, 93))]
def ring(t, v=.05): k = tt(.9); add(dry, np.sin(2 * np.pi * 450 * k) * np.minimum(1, k / .02) * np.minimum(1, (.9 - k) / .02), t, v)
def buzz(t, v=.10): k = tt(.32); add(dry, filt(np.sign(np.sin(2 * np.pi * 165 * k)), 500) * np.minimum(1, k / .02) * np.minimum(1, (.32 - k) / .03), t, v)
c = CUT
# 开场: 几颗孤单的音
for b, m in ((.0, 76), (.55, 72), (1.1, 71), (1.65, 69), (2.5, 64)): P(m, .02 + b, .55, 4.)
for m in (45, 52, 57): P(m, .02, .42, 4.)
add(mus, strings((57, 64), 3.8), 0, .5); meow(1.2, 520, 600, 380, .75, .045)
# 早上到中午: 明亮的小步子
phrase(c['morning'], .60, [C, Gx, Am, F], [(0, 76), (1, 79), (2, 76), (3, 74), (4, 71), (5, 74), (6, 72), (7, 76), (8, 72), (9, 69), (10.5, 72)], .46)
for a in (.75, 2.05): ppop(c['morning'] + a)
for a in (.7, .95, 1.2, 1.5, 1.8): key(c['morning'] + a)
meow(c['morning'] + 2.55, 620, 840, 700, .6, .055); ppop(c['noon'] + .25)
# 傍晚到夜里: 转小调, 钟在走, 电话没人接
phrase(c['dusk'], .66, [Dm, Am, E, Am], [(0, 77), (1.5, 76), (2.5, 74), (3, 72), (5, 69), (6, 71), (7.5, 68), (9, 69)], .44); add(mus, strings((50, 57, 62), 3.9, .8), c['dusk'], .6); add(mus, strings((45, 52, 60), 3.9), c['night'], .7)
for a in (.25, 1.25): ppop(c['dusk'] + a)
k = tt(1.3); add(sfx, filt(rng.standard_normal(len(k)), 900) * np.sin(np.pi * k / 1.3) ** 1.5, c['dusk'] + 1.9, .10)   # 叹气
for j in range(int((c['sick'] - c['noon']) / .5)): tick(c['noon'] + j * .5, .018 + .035 * j / 22, j % 2 == 0)
for a in (.15, 1.15): ppop(c['night'] + a)
ring(c['night'] + .5); ring(c['night'] + 2.0); [key(c['night'] + a, .14) for a in (.45, 1.25, 2., 2.3, 2.6, 2.9)]; meow(c['night'] + .72, 560, 760, 420, .6, .05); meow(c['night'] + 2.15, 600, 860, 430, .8, .06)
# 脑补: 心跳越来越快, 弦乐越挤越紧
t, g = c['sick'], .95
while t < c['car'] + 1.7: beat_(t, .30 + .30 * (t - c['sick']) / 9); t += g; g = max(.42, g * .93)
for n, ch in (('sick', (45, 46, 57)), ('rain', (46, 47, 58)), ('alone', (47, 48, 59)), ('car', (49, 50, 61, 62))): boom(c[n], .42); whoosh(c[n] - .15, .35, .22); add(mus, strings(ch, DUR[n] + .3, 1., 1100), c[n], .9)
k = tt(2.6); rn = filt(rng.standard_normal(len(k)), 6000) * np.minimum(1, k / .15) * np.minimum(1, (2.6 - k) / .3); add(dry, rn, c['rain'] - .1, .07, -.3); add(dry, filt(rng.standard_normal(len(k)), 5000) * np.minimum(1, k / .15) * np.minimum(1, (2.6 - k) / .3), c['rain'] - .1, .07, .3)
for a in (.1, .9, 1.7): meow(c['sick'] + a, 300, 290, 210, .5, .035)
for a in (.05, .8, 1.55): meow(c['alone'] + a, 430, 520, 300, .6, .05)
k = tt(1.5); add(sfx, (np.sin(2 * np.pi * 392 * k) + np.sin(2 * np.pi * 494 * k) + .5 * np.sin(2 * np.pi * 784 * k)) * np.minimum(1, k / .03) * np.minimum(1, (1.5 - k) / .02) * (.3 + .7 * (k / 1.5) ** 2), c['car'] + .34, .075); add(sfx, filt(rng.standard_normal(len(k)), 3000) * (k / 1.5) ** 2.5, c['car'] + .34, .26)   # 车喇叭 + 越来越近, 然后突然全静
# 抓狂: 急促的断奏, 呸呸呸之后骤停
p = c['panic']
for j in range(19): a = p + .03 + j * .125; m = (57, 58, 60, 58, 63, 61, 60, 58)[j % 8] + 12 * (j % 2) + j // 8; P(m, a, .55, .5); P(m - 24 + (j % 3 == 0), a, .5, .4)
for j in range(6): beat_(p + j * .40, .42)
for j, a in enumerate((.25, .47, .69)): kk = tt(.11); add(dry, filt(rng.standard_normal(len(kk)), 2600) * np.exp(-kk * 34), p + a, .34)   # 呸 呸 呸
meow(p + .9, 640, 980, 520, .55, .075); meow(p + 1.55, 680, 1040, 500, .6, .075); boom(p + 2.42, .4)
for m, a in ((69, 3.0), (64, 3.5), (60, 4.0)): P(m, p + a, .42, 4.)
# 现实: 轻轻的, 有点空
q = c['city']; phrase(q, .62, [F, C, Gx], [(0, 72), (2, 74), (3, 76), (5, 72), (6, 71), (7.5, 67)], .36); k = tt(DUR['city']); add(sfx, filt(rng.standard_normal(len(k)), 260) * np.minimum(1, k) * np.minimum(1, (DUR['city'] - k)), q, .16)
meow(q + .3, 300, 380, 190, 1., .05); [buzz(q + 2.3 + a) for a in (0, .42)]; [key(q + 3.75 + j * .07) for j in range(7)]; ppop(q + 4.25, .12)
# 主题: 打了又删
q = c['type']; B = .74; ding(q + .2, .08); meow(q + .55, 560, 820, 660, .5, .06)
phrase(q + .1, B, [Am, F, C, Gx, Am], [(0, 69), (1, 71), (2, 72), (3, 72), (4.5, 69), (5.5, 65), (6, 67), (7.5, 64), (8.5, 67), (9, 71), (10.5, 74), (11.5, 71), (12, 72)], .46); add(mus, strings((57, 60, 64), 4.6, .7), q + 1.8, .5); add(mus, strings((55, 60, 64), 4.6, .8), q + 5.4, .6)
for s, a, b, cc, d in TYPED:
    [key(q + x, .15) for x in np.linspace(a, b, len(s) + 1)[:-1]]
    if cc < 50: [key(q + x, .10, 1100) for x in np.linspace(cc, d, len(s) + 1)[:-1]]
whoosh(q + SEND - .05, .25, .16); ppop(q + SEND, .13)
# 儿子往上翻
q = c['read']; phrase(q, .78, [Dm, F, E], [(0, 74), (1.5, 72), (2.5, 69), (3, 72), (4.5, 69), (6, 71)], .46); add(mus, strings((50, 57, 65, 69), 4.4), q, .8); add(mus, strings((52, 56, 64, 71), 2.6), q + 3.6, .9); ppop(q + 1.2, .12); [tick(q + 2.4 + j * .24, .022) for j in range(12)]; meow(q + 4.2, 330, 360, 230, .8, .04)
# 小时候: 八音盒 + 弦乐, 一声妈妈一声哎
q = c['memory']; B = .475; MEL = [76, 79, 84, 83, 79, 76, 77, 81, 84, 81, 79, 77, 76, 79, 72, 74, 76]
for j, m in enumerate(MEL): add(mus, mbox(m), q + .1 + j * B, .15, .2 * (-1) ** j)
for j, ch in enumerate((C, F, C, Gx, C)):
    for i, m in enumerate(ch): P(m, q + .1 + j * 3 * B + i * .05, .36)
for j, ch in enumerate(((60, 64, 67), (60, 65, 69), (59, 62, 67))): add(mus, strings(ch, 3.1, .9, 2200), q + j * 2.45, .7)
for j, a in enumerate((.25, 1.25, 2.25, 2.75, 3.25, 3.7, 4.1)): meow(q + a, 880 + 20 * j, 1240 + 25 * j, 980, .30, .060, .35)
for a in (.72, 1.72, 2.55, 3.05, 3.5, 3.95, 4.35): meow(q + a, 520, 640, 470, .30, .060, -.25)
k = tt(2.6); add(sfx, filt(rng.standard_normal(len(k)), 420) * (.5 + .5 * np.sin(2 * np.pi * 24 * k)) ** 2 * np.sin(np.pi * k / 2.6), q + 4.9, .30)   # 呼噜
# 哎!
q = c['call']; ding(q + .42, .11); ppop(q + 1.9, .13); meow(q + .3, 540, 780, 620, .4, .045); phrase(q + .1, .70, [F, Gx, C, Am, F, Gx], [(0, 81), (1, 79), (2, 77), (3, 79), (4, 83), (5, 86), (6, 84), (7.5, 79), (9, 84), (10, 83), (11, 81), (12, 81), (13.5, 84), (15, 83), (16.5, 86)], .58)
for j, ch in enumerate(((53, 60, 65, 69), (55, 59, 67, 74), (48, 64, 67, 72), (45, 60, 64, 72), (53, 60, 65, 69), (55, 62, 67, 71))): add(mus, strings(ch, 2.7, 1.15, 2600), q + .1 + j * 2.1, .95 if j < 4 else .7)
meow(q + 3.12, 600, 920, 700, .75, .085)
q = c['end']; [key(q + 1.9 + j * .21, .15) for j in range(6)]; ding(q + 3.3, .07)
for i, m in enumerate((48, 55, 60, 64, 67, 72)): P(m, TOTAL - 1.5 + i * .05, .5, 3.)
add(mus, strings((48, 60, 64, 67), 1.6, .8), TOTAL - 1.55, .6)
# 混响 + 收尾
L = tt(2.4); ir = np.stack([filt(np.random.default_rng(s).standard_normal(len(L)) * np.exp(-L * 2.9), 4200) for s in (1, 2)], 1); ir /= np.sqrt((ir ** 2).sum(0)); wet = np.stack([fftconvolve((mus + sfx * .6)[:, j], ir[:, j])[:len(mus)] for j in (0, 1)], 1); mix = mus + sfx + dry + .34 * wet
s0 = int((c['car'] + 1.84) * SR); s1 = int(c['panic'] * SR); mix[s0:s1] *= np.linspace(1, 0, s1 - s0)[:, None] ** 6 * .25   # 黑屏: 全静
mix = mix[:N]; e = int(1. * SR); mix[-e:] *= np.linspace(1, 0, e)[:, None]; f = int(.01 * SR); mix[:f] *= np.linspace(0, 1, f)[:, None]; mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * .75); mix *= .88 / np.abs(mix).max()
with wave.open('out/audio.wav', 'wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype('<i2').tobytes())
for n in CUT: a = int(CUT[n] * SR); print(n, round(20 * np.log10(np.sqrt((mix[a:a + int(DUR[n] * SR)] ** 2).mean()) + 1e-9), 1))
