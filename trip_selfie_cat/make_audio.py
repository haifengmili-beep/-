"""配乐 + 音效 (程序合成): 轻快尤克里里, 快门声, 海浪、海鸥、猫叫"""
import wave, numpy as np; from film import CUT
SR, TOTAL = 44100, CUT['END']; N = int(TOTAL * SR); music, sfx = np.zeros(N + 2 * SR), np.zeros(N + 2 * SR); rng = np.random.default_rng(8)
tt = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(b, s, t0, v=1.):
    i = int(t0 * SR); e = min(len(b), i + len(s))
    if e > i: b[i:e] += s[:e - i] * v
def pluck(m, d=.5): t, f = tt(d), mtof(m); return sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (7 + 4 * n)) / n ** 1.1 for n in range(1, 7)) * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .03)
def box(m, d=1.2): t, f = tt(d), mtof(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.6) + .35 * np.sin(6.02 * np.pi * f * t) * np.exp(-t * 9)) * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .05)
def lp(x, n): c = np.cumsum(np.insert(x, 0, 0)); return np.r_[(c[n:] - c[:-n]) / n, np.zeros(n - 1)]
def noise(d): return rng.standard_normal(int(d * SR))
B = .5; CH = [(48, 64, 67, 72), (45, 64, 69, 72), (41, 65, 69, 72), (43, 62, 67, 71)]; MEL = [[76, 0, 79, 76, 72, 0, 74, 76], [76, 0, 72, 0, 69, 72, 76, 0], [77, 0, 76, 74, 0, 72, 69, 0], [74, 0, 79, 0, 77, 74, 71, 0]]
def rest(t): return CUT['C'] + .2 <= t < CUT['P1'] - .02 or CUT['D'] + 1.3 <= t < CUT['P2'] - .02   # 倒数时音乐收住
def mus(s, t, v): 
    if t < TOTAL - .1: add(music, s, t, v * (.22 if rest(t) else 1))
for k in range(9):
    q = k * 4 * B; ch = CH[k % 4]; mus(pluck(ch[0], .9), q, .30); mus(pluck(ch[0] + 7, .9), q + 2 * B, .24)
    for u in (0, 1, 1.5, 2.5, 3, 3.5): [mus(pluck(n, .35), q + u * B + j * .012, .08) for j, n in enumerate(ch[1:])]
    for i, m in enumerate(MEL[k % 4]):
        if m: mus(box(m + 12, .8), q + i * B / 2, .075); mus(pluck(m, .5), q + i * B / 2, .13)
    for i in range(8): x = tt(.05); mus(rng.standard_normal(len(x)) * np.exp(-x * 90), q + i * B / 2, .022 if i % 2 else .010)
def meow(t, f0, f1, f2, d, v):
    k = tt(d); x = k / d; f = np.where(x < .35, f0 + (f1 - f0) * x / .35, f1 + (f2 - f1) * (x - .35) / .65) * (1 + .012 * np.sin(2 * np.pi * 6.5 * k)); ph = 2 * np.pi * np.cumsum(f) / SR; br = .25 + .75 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)); add(sfx, sum(np.sin(n * ph) * a * br ** (n * .5) for n, a in ((1, 1), (2, .6), (3, .35), (4, .15))) * np.sin(np.pi * x) ** .6, t, v)
def pop(t, v=.09): k = tt(.09); add(sfx, np.sin(2 * np.pi * np.cumsum(420 + 700 * k / .09) / SR) * np.exp(-k * 30), t, v)
def beep(t, f, d, v): k = tt(d); add(sfx, (np.sin(2 * np.pi * f * k) + .25 * np.sin(6 * np.pi * f * k)) * np.minimum(1, k / .004) * np.minimum(1, (d - k) / .01), t, v)
def thump(t, v=.3): k = tt(.2); add(sfx, np.sin(2 * np.pi * np.cumsum(60 + 120 * np.exp(-k * 40)) / SR) * np.exp(-k * 18), t, v)
def whoosh(t, d=.4, v=.2): k = tt(d); add(sfx, lp(noise(d), 11)[:len(k)] * np.sin(np.pi * k / d) ** 2, t, v * 2)
def shutter(t): [add(sfx, noise(.035) * np.exp(-tt(.035) * 130), t + o, .42) for o in (0, .075)]
def boing(t, v): k = tt(.55); add(sfx, np.sin(2 * np.pi * np.cumsum(230 + 170 * np.sin(2 * np.pi * 9 * k) * np.exp(-k * 5) + 160 * k) / SR) * np.exp(-k * 5.5), t, v)
def ding(t, v=.05): [add(sfx, box(m, 1.4), t + i * .05, v) for i, m in enumerate((84, 88, 91, 96))]
x = np.arange(len(sfx)) / SR; w = lp(noise(len(sfx) / SR), 9)[:len(sfx)] - lp(noise(len(sfx) / SR), 60)[:len(sfx)] * .5; sfx[:len(w)] += w * (.04 + .06 * np.sin(np.pi * x[:len(w)] / 4.1) ** 4)   # 海水轻拍
[meow(t + i * .22, 1500, 1750, 1250, .18, .010) for t in (.9, 4.4, 15.2) for i in range(3)]   # 海鸥
pop(.22); meow(.28, 620, 900, 760, .5, .07); meow(.85, 700, 880, 640, .45, .05); pop(2.); meow(2.03, 330, 300, 220, .32, .09); whoosh(1.6, .4, .10)
b = CUT['B']; [(whoosh(b + a, .26, .12), thump(b + a + .23, .26)) for a in (.08, .50)]; pop(b + 1.02); meow(b + 1.06, 640, 940, 700, .8, .065); meow(b + 2.12, 300, 260, 180, .5, .075)
k = tt(1.3); add(sfx, lp(noise(1.3), 24)[:len(k)] * (.5 + .5 * np.sign(np.sin(2 * np.pi * 25 * k))) * np.sin(np.pi * k / 1.3), b + 1., .30)   # 呼噜
c = CUT['C']; [beep(c + a, 1050, .09, .07) for a in (.25, 1.0, 1.75)]; beep(c + 2.45, 1500, .14, .07); k = .25; boing(c + 1.97, .05); shutter(CUT['P1']); whoosh(CUT['P1'] + .03, .3, .12)
d = CUT['D']; pop(d + .08); meow(d + .1, 680, 980, 820, .5, .065); boing(d + 1.42, .13); meow(d + 1.5, 420, 640, 360, .45, .07); shutter(CUT['P2']); whoosh(CUT['P2'] + .03, .3, .12)
e = CUT['E']; pop(e + .25); [meow(e + .28 + i * .185, 900 - 30 * i, 1060 - 30 * i, 820 - 30 * i, .15, .055) for i in range(7)]; f = CUT['F']; whoosh(f - .05, .35, .12); ding(f + .1, .07); pop(f + .38)
r = np.zeros(len(music))
for dl, g in ((.031, .30), (.047, .24), (.071, .19), (.113, .13)): n = int(dl * SR); r[n:] += music[:-n] * g
music += lp(r, 5) * .8; mix = (music * .95 + sfx)[:N]; q = int(.7 * SR); mix[-q:] *= np.linspace(1, 0, q) ** .8; mix = np.tanh(mix * 1.2); mix *= .8 / np.abs(mix).max()
with wave.open('out/audio.wav', 'wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype(np.int16).tobytes())
