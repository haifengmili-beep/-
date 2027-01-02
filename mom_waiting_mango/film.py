"""时间线 (web/scene.js 里有同一份)"""
import numpy as np
FPS = 24
SHOTS = [('hook', 3.4), ('morning', 4.0), ('noon', 3.4), ('dusk', 3.8), ('night', 3.6), ('sick', 2.4), ('rain', 2.4), ('alone', 2.4), ('car', 2.0), ('panic', 4.6), ('city', 5.6), ('type', 10.4), ('read', 5.6), ('memory', 7.6), ('call', 6.0), ('end', 5.4)]
CUT = {}; _t = 0.
for _n, _d in SHOTS: CUT[_n] = round(_t, 3); _t += _d
TOTAL = round(_t, 3); DUR = dict(SHOTS)
def ease(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def kf(t, *k):
    v = k[0][1]
    for (a, x), (b, y) in zip(k, k[1:]): v = v + (np.asarray(y) - np.asarray(x)) * ease(a, b, t)
    return v
def shotof(t):
    for n, d in SHOTS:
        if t < CUT[n] + d - 1e-6: return n, t - CUT[n]
    return 'end', t - CUT['end']
