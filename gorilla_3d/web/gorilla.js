// 毛绒大猩猩: 宽肩桶胸、长臂短腿、光胸口、马鞍银背. 手脚用两节 IK, 手掌可以摊平 / 拱成空心 / 握拳.
// makeGorilla(spec) -> { root, head, torso, hands, update(t, a) }, 面朝 +z, 角色自己的左边是 +x
import { THREE, V, clamp, smooth, lerp, std, mesh, group, ball, canvasTex, blob, ell, fur, fball, taper, ringGeo, EYEG, arc } from './lib.js';
const C = c => new THREE.Color(c), mix = (a, b, k) => C(a).lerp(C(b), clamp(k));
// 眼睛: 棕色大眼 + 一圈暖白, gaze (-1..1) 左右看, lid 0..1 上眼皮
const eyeT = (() => { const M = {}; return (gx, gy, lid, skin) => { const k = [gx, gy, lid, skin].join(); return M[k] ??= new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, g => {
  const e = (c, x, y, a, b) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }; g.fillStyle = '#fff4e6'; g.fillRect(0, 0, 256, 256); const x = 128 + gx * 40, y = 132 - gy * 34;
  e('#2a1510', x, y, 96, 104); const r = g.createRadialGradient(x, y + 34, 12, x, y, 92); r.addColorStop(0, '#d98a48'); r.addColorStop(0.6, '#8a4a26'); r.addColorStop(1, '#4a2414'); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, 88, 96, 0, 0, 7); g.fill();
  e('#150a0a', x, y - 4, 52, 60); e('#fff', x - 32, y - 38, 28, 31); e('#fff', x + 34, y + 36, 14, 15);
  if (lid > 0) { g.fillStyle = skin; g.fillRect(0, 0, 256, 256 * lid * 0.62 + 10); g.fillStyle = '#171014'; g.fillRect(0, 256 * lid * 0.62, 256, 20); }
}) }); }; })();
const cap = (r, l, m) => { const q = mesh(new THREE.CapsuleGeometry(r, l, 6, 12), m); return q; };
const DN = V(0, -1, 0), _a = V(), _b = V(), _c = V(), _m = new THREE.Matrix4();
function basis(o, n, f) { const y = _a.set(...f).normalize().negate(), z = _b.set(...n); z.addScaledVector(y, -z.dot(y)).normalize(); const x = _c.crossVectors(y, z); _m.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(_m); }
// 两节 IK: S 肩, T 腕目标, pole 肘朝向
function ik(up, lo, S, T, l1, l2, pole) {
  const d = T.clone().sub(S); let L = d.length(); const mx = (l1 + l2) * 0.995; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } L = Math.max(L, Math.abs(l1 - l2) + 0.02); const n = d.clone().normalize(), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1);
  const p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), E = S.clone().addScaledVector(n, l1 * c).addScaledVector(p, l1 * Math.sqrt(1 - c * c)), W = S.clone().addScaledVector(n, L);
  up.position.copy(S); up.quaternion.setFromUnitVectors(DN, E.clone().sub(S).normalize()); lo.position.copy(E); lo.quaternion.setFromUnitVectors(DN, W.clone().sub(E).normalize()); return W;
}
export function makeGorilla(sp = {}) {
  const s = { fur: '#3b3640', furHi: '#4a4450', skin: '#5b4d56', skinD: '#41363e', silver: '#c9ccd6', saddle: 1, crest: 1, chest: 1, headS: 1, bulk: 1, armK: 1, len: 0.088, muzS: 1, eye: 1, seed: 1, ...sp };
  const F = { len: s.len, freq: 46, n: 20, dark: 0.6, lift: 0.17, bend: [0, -0.6, 0] }, Fs = { ...F, len: s.len * 0.8, n: 16 };
  const sk = std(mix(s.skin, '#c9a8a4', 0.12), { roughness: 0.42 }), skD = std(s.skinD, { roughness: 0.4 }), skL = std(mix(s.skin, '#d8a6a0', 0.3), { roughness: 0.5 });
  const root = group(), hop = group(), torso = group(); root.add(hop); hop.add(torso); const B = s.bulk;
  // ---- 躯干
  const P = (a, k) => { const x = clamp(k) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); return lerp(a[i], a[i + 1], smooth(x - i)); };
  const WX = s.chest ? [0.42, 0.6, 0.66, 0.74, 0.62] : [0.44, 0.6, 0.6, 0.56, 0.46], WZ = s.chest ? [0.42, 0.56, 0.56, 0.54, 0.42] : [0.44, 0.56, 0.52, 0.44, 0.36];
  const shape = (u, o) => { const k = (u.y + 1) / 2, h = Math.max(1e-4, Math.hypot(u.x, u.z)), e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u.y), 2.8)), 0.5); const f = u.z > 0 ? 1 : 0.94; o.set(u.x / h * e * P(WX, k) * B, -0.32 + k * 1.72, u.z / h * e * P(WZ, k) * B * f + 0.05 * Math.sin(k * 3.1)); };
  const chestZ = y => { const o = V(), k = (y + 0.32) / 1.72, uy = 2 * k - 1; shape(V(0, uy, Math.sqrt(1 - uy * uy)), o); return o.z; };
  torso.add(fur(blob(shape, 26), (p, u) => {
    let c = mix(s.fur, s.furHi, 0.5 + 0.5 * Math.sin(p.x * 7 + p.y * 5)), l = 1;
    if (s.saddle) { const w = s.saddle, back = smooth((0.12 * w - p.z + (w > 0.8 ? 0.06 : -0.1)) / 0.22), v = smooth((p.y + 0.34) / 0.14) * smooth(((w > 0.8 ? 1.02 : 0.62) - p.y) / 0.22) * (w < 0.8 ? smooth((0.42 - Math.abs(p.x)) / 0.12) : 1); c = c.lerp(C(s.silver), back * v * 0.95); }
    if (u.z > 0) { const q = ((p.x / (0.42 * B)) ** 2 + ((p.y - 0.84) / 0.36) ** 2), k = smooth((1.12 - q) / 0.35) * (s.bare ?? 1); c = c.lerp(mix(s.skin, '#c9a8a4', 0.3), k); l = 1 - 0.95 * k; } return [c, l];
  }, { ...F, n: 21 }));
  // ---- 手臂 (在 torso 坐标里)
  const l1 = 0.66 * s.armK, l2 = 0.62 * s.armK, ax = (s.chest ? 0.66 : 0.5) * B, R0 = (s.chest ? 1 : 0.84) * B;
  const seg2 = (L, r0, r1, r2, o = Fs, wr = 0) => fur(taper([[0, 0.1, 0], [0, -L * 0.45, 0], [0, -L - 0.03, 0]], [r0, r1, r2], 14, 22), p => [mix(s.fur, s.furHi, 0.5 + 0.5 * Math.sin(p.y * 9)), wr ? 1 - 0.75 * smooth((-p.y / L - 0.72) / 0.25) : 1], o);
  const makeHand = k => {
    const h = group(), fs = []; h.add(ball(skD, 0, -0.13, -0.012, 0.15, 0.16, 0.066), ball(sk, 0, -0.14, 0.03, 0.118, 0.125, 0.04), ball(sk, k * 0.085, -0.075, 0.045, 0.055, 0.075, 0.04));
    for (let i = 0; i < 4; i++) { const L = [0.12, 0.14, 0.135, 0.105][i], a = group(), b = group(); a.position.set(k * (0.108 - i * 0.072), -0.25 + 0.012 * Math.abs(i - 1.4), 0); const m1 = cap(0.041, L * 0.75, skD), m2 = cap(0.038, L * 0.6, skD), pad = ball(sk, 0, -L * 0.45, 0.02, 0.031, 0.05, 0.026), pd2 = ball(sk, 0, -L * 0.55, 0.016, 0.029, 0.044, 0.026), nl = ball(std('#2c2329', { roughness: 0.25 }), 0, -L * 0.72, -0.032, 0.022, 0.027, 0.012); m1.position.y = -L * 0.45; m2.position.y = -L * 0.42; b.position.y = -L * 0.95; a.add(m1, pad, b); b.add(m2, pd2, nl); a.rotation.z = k * (1.5 - i) * 0.03; h.add(a); fs.push([a, b]); }
    const th = group(), t2 = cap(0.042, 0.1, skD), t3 = ball(sk, 0, -0.08, 0.018, 0.03, 0.05, 0.025); t2.position.y = -0.06; th.add(t2, t3); th.position.set(k * 0.13, -0.09, 0.015); h.add(th); h.scale.setScalar((s.chest ? 1.12 : 0.95));
    return { h, set(c) { for (const [a, b] of fs) { a.rotation.x = -c * 1.45; b.rotation.x = -c * 1.6; } th.rotation.set(-0.25 - c * 0.7, 0, k * (0.75 - 0.75 * c)); } };
  };
  const arms = [-1, 1].map(k => { const u = seg2(l1, 0.235 * R0, 0.205 * R0, 0.165 * R0), l = seg2(l2, 0.165 * R0, 0.175 * R0, 0.12 * R0, { ...Fs, len: s.len * 1.05 }, 1), H = makeHand(k); u.add(fball(s.fur, 0, -0.01, 0, 0.27 * R0, 0.27 * R0, 0.27 * R0, { ...Fs, d: 9 })); torso.add(u, l, H.h); return { u, l, H, k }; });
  // ---- 腿 (在 hop 坐标里)
  const g1 = 0.46, g2 = 0.42, legs = [-1, 1].map(k => { const u = seg2(g1, 0.27 * R0, 0.24 * R0, 0.18 * R0), l = seg2(g2, 0.18 * R0, 0.165 * R0, 0.12 * R0), f = group(ball(skD, 0, 0.03, 0.1, 0.135, 0.075, 0.24), ball(sk, 0, 0.0, 0.1, 0.125, 0.05, 0.23)); for (let i = 0; i < 4; i++) f.add(ball(skD, k * (0.085 - i * 0.055), 0.025, 0.33 - 0.012 * i * i, 0.036, 0.036, 0.05)); f.add(ball(skD, -k * 0.13, 0.025, 0.2, 0.042, 0.04, 0.08)); hop.add(u, l, f); return { u, l, f, k }; });
  // ---- 头
  const neck = group(), head = group(); neck.position.set(0, 1.2, 0.14); torso.add(neck); neck.add(head); head.position.set(0, 0.36, 0.13); head.scale.setScalar(s.headS); torso.add(fball(s.fur, 0, 1.2, 0.02, 0.42 * R0, 0.32, 0.36 * R0, { ...Fs, d: 9 }));
  head.add(fur(blob((u, o) => { const up = Math.max(0, u.y); o.set(u.x * 0.45 * (1 - 0.24 * s.crest * up * up), u.y * (u.y > 0 ? 0.43 + 0.17 * s.crest : 0.42), u.z * 0.42 - 0.12 * s.crest * up * up); }, 20), (p, u) => {
    const q = (p.x / 0.33) ** 2 + ((p.y + 0.06) / 0.33) ** 2, k = u.z > 0 ? smooth((1.15 - q) / 0.3) : 0; return [mix(mix(s.fur, s.furHi, 0.5 + 0.5 * Math.sin(p.x * 9)), s.skin, k), lerp(1, 0.06, k)];
  }, { ...Fs, n: 14, bend: [0, -0.35, -0.5] }));
  // 眉骨 / 眼窝 / 嘴套 / 鼻子
  const brow = group(); head.add(brow); for (const k of [-1, 1]) { const b = ball(sk, k * 0.135, 0, 0, 0.165, 0.052, 0.075); b.rotation.set(0, k * 0.3, -k * 0.1); brow.add(b); } for (const k of [-1, 1]) head.add(ball(skL, k * 0.155, -0.02, 0.335, 0.135, 0.135, 0.06));
  const M = s.muzS, muz = group(); muz.position.set(0, -0.23, 0.33); head.add(muz); const mb = mesh(blob((u, o) => o.set(u.x * 0.225 * M * (1 - 0.12 * u.y), u.y * 0.17 * M, u.z * 0.19), 10), skL); muz.add(mb);
  const cheeks = [-1, 1].map(k => { const b = ball(skL, k * 0.17, -0.02, 0.05, 0.1, 0.1, 0.1); muz.add(b); return b; });
  const br = ball(sk, 0, 0.15, 0.1, 0.06, 0.1, 0.06); muz.add(br); for (const k of [-1, 1]) { muz.add(ball(skD, k * 0.058, 0.095, 0.165, 0.062, 0.048, 0.045)); const h = ball(std('#120c10'), k * 0.05, 0.083, 0.203, 0.021, 0.015, 0.012); h.castShadow = false; muz.add(h); } const nh = ball(new THREE.MeshBasicMaterial({ color: '#e9dfe4' }), -0.062, 0.123, 0.197, 0.017, 0.007, 0.006); nh.castShadow = false; muz.add(nh);
  const lip = std('#22171c', { roughness: 0.6 }), smile = mesh(arc(0.12, 0.0095, Math.PI * 1.22, Math.PI * 1.78), lip, 0, 0.065, 0.186), flat = group(), oo = ball(lip, 0, -0.045, 0.185, 0.036, 0.034, 0.02), open = group(ball(std('#6d2436', { roughness: 0.6 }), 0, 0, 0, 1), ball(std('#f08a9c', { roughness: 0.45 }), 0, -0.42, 0.3, 0.66, 0.42, 0.8)); flat.add(mesh(arc(0.1, 0.0095, Math.PI * 0.3, Math.PI * 0.7), lip, 0, -0.14, 0.184)); open.position.set(0, -0.055, 0.155); muz.add(smile, flat, oo, open);
  const bm = std('#ff8f9e', { transparent: true, opacity: s.blush ?? 0.32 }); for (const k of [-1, 1]) { const b = ball(bm, k * 0.265, -0.13, 0.335, 0.062, 0.038, 0.022); b.rotation.y = k * 0.6; b.castShadow = false; head.add(b); }
  const E = s.eye, skHex = '#' + mix(s.skin, '#d8a6a0', 0.12).getHexString(), hpM = std('#1a1115', { roughness: 0.5 }), eyes = [-1, 1].map(k => { const g = group(); g.position.set(k * 0.15, -0.015, 0.375); g.rotation.y = k * 0.26; const o = new THREE.Mesh(EYEG, eyeT(0, 0, 0, skHex)); o.scale.set(0.085 * E, 0.094 * E, 0.038); const hp = mesh(arc(0.062 * E, 0.014, 0.12 * Math.PI, 0.88 * Math.PI), hpM, 0, -0.03, 0.03), sl = mesh(arc(0.062 * E, 0.013, 1.16 * Math.PI, 1.84 * Math.PI), hpM, 0, 0.03, 0.03); g.add(o, hp, sl); head.add(g); return { g, o, hp, sl, k }; });
  const ears = [-1, 1].map(k => { const g = group(); g.position.set(k * 0.435, 0.0, -0.02); g.add(ball(sk, k * 0.03, 0, 0, 0.05, 0.1, 0.075), ball(skD, k * 0.055, -0.005, 0.02, 0.025, 0.062, 0.045)); if (s.notch && k < 0) g.add(ball(s.fur, -0.075, 0.075, 0.0, 0.045, 0.035, 0.09)); head.add(g); return g; });
  if (s.extra) s.extra({ head, torso, hop });
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); const seed = s.seed;
  const sitH = 0.4, stH = 0.88, _v = V();
  /** a: sit 0..1, pitch(躯干前倾), quad 0..1, hp/ht/hy (头 俯仰/歪/转), hands:[{p,n,f,c,root,pole}], feet, eyes, gaze, gy, lid, mouth, browUp, puff ... */
  function update(t, a = {}) {
    const sit = a.sit ?? 0, qd = a.quad ?? 0, br_ = Math.sin(t * 2.1 + seed), jolt = a.jolt ?? 0; hop.position.set(a.ox ?? 0, (a.y ?? 0), 0); hop.rotation.set(a.lie ?? 0, a.twist ?? 0, a.lean ?? 0); const sq = a.squash ?? 0; hop.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    const py = lerp(lerp(stH, sitH, sit), 0.8, qd), pz = lerp(0, -0.12, sit); torso.position.set(a.px ?? 0, py, pz - 0.35 * qd); torso.rotation.set((a.pitch ?? 0) + 1.12 * qd + 0.05 * sit, a.tw ?? 0, a.roll ?? 0); torso.scale.set(1 + 0.012 * br_, 1 + 0.008 * br_, 1 + 0.02 * br_ - 0.05 * jolt);
    neck.rotation.set((a.hp ?? 0) - 0.95 * qd - (a.pitch ?? 0) * 0.6, a.hy ?? 0, a.ht ?? 0); neck.position.y = 1.2 + (a.neckUp ?? 0); torso.updateMatrix(); const inv = torso.matrix.clone().invert();
    arms.forEach((q, i) => { const H = a.hands?.[i] ?? REST(q.k, sit, t, seed); const T = V(...H.p); let n = V(...(H.n ?? [0, 0, -1])), f = V(...(H.f ?? [0, -1, 0])); if (H.root) { T.applyMatrix4(inv); n.transformDirection(inv); f.transformDirection(inv); } const po = V(...(H.pole ?? [q.k * 1, -0.5, -0.5])); const W = ik(q.u, q.l, V(q.k * ax, 1.0, 0.0), T, l1, l2, po); q.H.h.position.copy(W); basis(q.H.h, n.toArray(), f.toArray()); q.H.set(H.c ?? 0.3); });
    legs.forEach((q, i) => { const F0 = a.feet?.[i] ?? [q.k * lerp(0.34, 0.5, sit) * B, 0.05, lerp(lerp(0.0, 0.62, sit), -0.35, qd)], S = V(q.k * 0.27 * B + (a.px ?? 0), py - 0.02, pz - 0.35 * qd), A = V(F0[0], F0[1] + 0.07, F0[2]); const W = ik(q.u, q.l, S, A, g1, g2, V(q.k * 0.5, 0.25 * sit, 1)); q.f.position.set(W.x, W.y - 0.07, W.z); q.f.rotation.set(-(a.toe ?? 0.35 * sit), q.k * 0.22, 0); });
    // 表情
    const per = 3.1 + (seed * 0.37) % 1.2, bt = (t + seed * 1.7) % per, bl = a.eyes ? 1 : 1 - clamp(1 - Math.abs(bt - 0.09) / 0.09), ey = a.eyes ?? 'open', gx = Math.round((a.gaze ?? 0) * 3) / 3, gy = Math.round((a.gy ?? 0) * 3) / 3, ld = Math.round((a.lid ?? 0) * 4) / 4;
    for (const e of eyes) { e.o.material = eyeT(gx, gy, ld, skHex); e.o.visible = ey === 'open' && bl > 0.15; e.o.scale.set(0.085 * E * (1 + 0.1 * (a.wide ?? 0)), 0.094 * E * Math.max(bl, 0.12) * (1 + 0.14 * (a.wide ?? 0)), 0.038); e.hp.visible = ey === 'happy'; e.sl.visible = ey === 'shut' || (ey === 'open' && bl <= 0.15); }
    brow.position.set(0, 0.115 + 0.035 * (a.browUp ?? 0) + 0.004 * br_, 0.375); brow.children.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (0.34 * (a.browIn ?? 0) - 0.07); });
    const m = clamp(a.mouth ?? 0), pf = a.puff ?? 0; open.visible = m > 0.05 && !a.oo; oo.visible = !!a.oo; open.scale.set(0.055 + 0.035 * m, 0.012 + 0.058 * m, 0.045); smile.visible = !open.visible && !oo.visible && !a.sad; flat.visible = !open.visible && !oo.visible && !!a.sad; cheeks.forEach(c => c.scale.set(0.1 + 0.08 * pf, 0.1 + 0.05 * pf, 0.1 + 0.07 * pf)); if (a.chew) { muz.rotation.z = 0.05 * Math.sin(t * 9); mb.scale.y = 1 + 0.05 * Math.sin(t * 9 + 1); } else { muz.rotation.z = 0; mb.scale.y = 1; }
    ears.forEach((e, i) => { const k = i ? 1 : -1; e.rotation.set(0.05 * Math.sin(t * 2 + i), 0, k * (0.06 * Math.sin(t * 1.7 + i + seed) + (a.ear ?? 0) * 0.45 * Math.abs(Math.sin(t * 9)))); });
  }
  update(0); return { root, hop, torso, neck, head, muz, arms, legs, update, chestZ, spec: s };
}
export const REST = (k, sit, t = 0, seed = 1) => { const A = [k * 0.92, -0.12 + 0.02 * Math.sin(t * 2 + seed), 0.18], S = [k * 0.56, 0.24, 0.86], m = (x, y) => x.map((v, i) => lerp(v, y[i], sit)); return { p: m(A, S), n: m([-k, 0, 0], [0, -1, 0.1]), f: m([0, -1, 0.1], [0, -0.45, 1]), c: 0.38 }; };
/** 捶胸: hits = 命中时间 (左右手轮流). 返回 {hands, jolt, last}. 空心掌 c=0.42, 掌心朝胸 */
export function beat(g, t, hits, o = {}) {
  const { c = 0.42, w = 0.15, y = 0.74, amp = 1, lead = 0.3, rest, x = 0.2 } = o, z = g.chestZ(y), H = [0, 1].map(i => { const k = i ? 1 : -1, my = hits.filter((_, j) => j % 2 === i); let u = 1e9; for (const h of my) u = Math.min(u, Math.abs(t - h)); const n = smooth(clamp(u / w)); const out = [k * lerp(0.5, 0.78, amp), y + 0.02, z + 0.42 * amp + 0.1], on = [k * (x + 0.26), y - 0.02, z + 0.11];   // 手腕位置; 手掌落在胸肌上
    const p = on.map((v, j) => lerp(v, out[j], n)); return { p, n: [-k * lerp(0.12, 0.55, n), 0, -1], f: [-k, lerp(0.18, 0.3, n), lerp(-0.12, 0.25, n)], c, pole: [k * 1, -0.35, -0.1] }; });
  const a = hits[0] - lead, b = hits.at(-1) + 0.12, e = smooth((t - a) / lead) * (1 - smooth((t - b) / 0.4)); const R = rest ?? [-1, 1].map(k => REST(k, 0, t, 1)); let d = 1e9; for (const h of hits) if (t >= h) d = Math.min(d, t - h);
  const M = (p, q) => (p ?? [0, 0, -1]).map((v, j) => lerp(v, q[j], e)); return { on: e, jolt: d < 0.2 ? 1 - d / 0.2 : 0, last: d, hands: H.map((h, i) => ({ p: M(R[i].p, h.p), n: M(R[i].n, h.n), f: M(R[i].f, h.f), c: lerp(R[i].c ?? 0.3, c, e), pole: h.pole })) };
}
// ---- 角色表
const fernLeaf = () => { const g = group(), m = std('#5cc85a', { side: THREE.DoubleSide, roughness: 0.6 }), st = mesh(taper([[0, 0, 0], [0.02, 0.14, 0.02], [0.07, 0.27, 0.05]], [0.011, 0.009, 0.004], 10, 8), m); g.add(st); for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { const y = 0.06 + i * 0.03, w = 0.085 * (1 - i * 0.11); const l = ball(m, 0.02 + i * 0.007 + k * w * 0.55, y + 0.012, 0.02 + i * 0.005, w * 0.55, 0.016, 0.008); l.rotation.z = k * 0.45; g.add(l); } return g; };
export const CAST = {
  yin: () => makeGorilla({ seed: 3, extra({ head }) { const f = fernLeaf(); f.position.set(-0.12, 0.5, -0.02); f.rotation.set(0.1, 0.2, 0.35); f.scale.setScalar(1.15); head.add(f); const w = fball('#f1f3fa', 0.175, 0.19, 0.36, 0.06, 0.018, 0.02, { len: 0.05, freq: 64, n: 14, bend: [0.4, 0.5, 0.2], d: 6, lift: 0.25, dark: 0.8 }); w.rotation.z = 0.3; head.add(w); } }),
  rock: () => makeGorilla({ seed: 5, saddle: 0.6, silver: '#9fa3b0', crest: 0.7, bulk: 0.9, notch: 1, fur: '#463a38', furHi: '#58483f', skin: '#64534f', skinD: '#483a38', headS: 1.06 }),
  zhu: () => makeGorilla({ seed: 8, saddle: 0, crest: 0.15, chest: 0, bulk: 0.94, armK: 0.92, bare: 0.0, fur: '#4a3b42', furHi: '#5d4a50', skin: '#6d5860', skinD: '#4c3c44', headS: 1.06, eye: 1.08, muzS: 0.92, blush: 0.5, extra({ torso }) { const v = std('#7a5a34'), l = std('#5cbf52', { roughness: 0.6 }), g = group(mesh(ringGeo(0.43, 0.026), v)); for (let i = 0; i < 16; i++) { const a = i * 0.3927, q = ball(l, Math.sin(a) * 0.46, -0.03 + 0.02 * (i % 2), Math.cos(a) * 0.46, 0.055, 0.085, 0.018); q.rotation.set(0.35, a, i % 2 ? 0.5 : -0.5, 'YXZ'); g.add(q); } g.position.set(0, 1.12, 0.07); g.rotation.x = 0.28; torso.add(g); } }),
  baby: () => makeGorilla({ seed: 11, saddle: 0, crest: 0, chest: 0, bulk: 0.95, armK: 0.86, bare: 0, fur: '#4a4048', furHi: '#5e505a', skin: '#7a636a', skinD: '#574650', headS: 1.5, eye: 1.2, muzS: 0.84, len: 0.15, blush: 0.6, extra({ head }) { for (const [x, r, h] of [[-0.03, 0.25, 0.22], [0.03, -0.2, 0.26], [0, 0, 0.3]]) { const f = fur(taper([[0, 0, 0], [0, h * 0.6, 0.03], [r * -0.2, h, 0.09]], [0.05, 0.04, 0.008], 10, 12), '#5e505a', { len: 0.05, n: 8, freq: 60, bend: [0, 0.5, 0], lift: 0.1 }); f.position.set(x, 0.38, 0.12); f.rotation.z = r; head.add(f); } } }),
};
