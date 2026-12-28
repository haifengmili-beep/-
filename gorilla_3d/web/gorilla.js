// 毛绒大猩猩: 宽肩桶胸、长臂短腿、光胸口、马鞍银背. 手脚用两节 IK, 手掌可以摊平 / 拱成空心 / 握拳.
// makeGorilla(spec) -> { root, head, torso, hands, update(t, a) }, 面朝 +z, 角色自己的左边是 +x
import { hair } from './hair.js';
import { skinMat, makeHandMesh, makeFootMesh, headGeo, FACE } from './sculpt.js';
import { THREE, V, clamp, smooth, lerp, std, mesh, group, ball, canvasTex, blob, ell, fur, fball, taper, ringGeo, EYEG, arc } from './lib.js';
const C = c => new THREE.Color(c), mix = (a, b, k) => C(a).lerp(C(b), clamp(k));
// 真猩猩的眼睛: 深棕虹膜, 眼白很暗, 湿润反光. gaze (-1..1)
const IRIS = canvasTex(512, 512, g => { const e = (c, a) => { g.fillStyle = c; g.beginPath(); g.arc(256, 256, a, 0, 7); g.fill(); }; g.fillStyle = '#4a3730'; g.fillRect(0, 0, 512, 512); const w = g.createRadialGradient(256, 256, 130, 256, 256, 250); w.addColorStop(0, '#6d564a'); w.addColorStop(1, '#2a1d1a'); g.fillStyle = w; g.fillRect(0, 0, 512, 512); e('#160b08', 150); const r = g.createRadialGradient(256, 256, 50, 256, 256, 140); r.addColorStop(0, '#4a2814'); r.addColorStop(0.65, '#2c150b'); r.addColorStop(1, '#1c0d08'); g.fillStyle = r; g.beginPath(); g.arc(256, 256, 140, 0, 7); g.fill(); for (let i = 0; i < 90; i++) { const a = i * 0.0698, l = 95 + 35 * Math.sin(i * 7.3); g.strokeStyle = i % 2 ? 'rgba(180,110,60,.22)' : 'rgba(30,12,6,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(256 + Math.cos(a) * 60, 256 + Math.sin(a) * 60); g.lineTo(256 + Math.cos(a) * l, 256 + Math.sin(a) * l); g.stroke(); } e('#050303', 62); });
const EYM = new THREE.MeshStandardMaterial({ map: IRIS, roughness: 0.12 }), GL = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const DN = V(0, -1, 0), _a = V(), _b = V(), _c = V(), _m = new THREE.Matrix4();
function basis(o, n, f) { const y = _a.set(...f).normalize().negate(), z = _b.set(...n); z.addScaledVector(y, -z.dot(y)).normalize(); const x = _c.crossVectors(y, z); _m.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(_m); }
// 两节 IK: S 肩, T 腕目标, pole 肘朝向
function ik(up, lo, S, T, l1, l2, pole) {
  const d = T.clone().sub(S); let L = d.length(); const mx = (l1 + l2) * 0.995; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } L = Math.max(L, Math.abs(l1 - l2) + 0.02); const n = d.clone().normalize(), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1);
  const p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), E = S.clone().addScaledVector(n, l1 * c).addScaledVector(p, l1 * Math.sqrt(1 - c * c)), W = S.clone().addScaledVector(n, L);
  up.position.copy(S); up.quaternion.setFromUnitVectors(DN, E.clone().sub(S).normalize()); lo.position.copy(E); lo.quaternion.setFromUnitVectors(DN, W.clone().sub(E).normalize()); return W;
}
export function makeGorilla(sp = {}) {
  const s = { jaw: 1, fur: '#17181b', furHi: '#292a2e', skin: '#4b4a4e', skinD: '#232226', nose: '#6f7076', chestC: '#5e5d63', silver: '#84868f', saddle: 1, crest: 1, chest: 1, headS: 1, bulk: 1, armK: 1, hair: 0.2, muzS: 1, eye: 1, seed: 1, ...sp };
  const HL = s.hair, F = { len: HL, seed: s.seed }, Fs = { ...F, len: HL * 0.92, up: 0.36 }, FL = { ...F, len: HL * 0.6 }, hball = (c, x, y, z, rx, ry, rz, o) => { const g = hair(ell(rx, ry, rz, 9), c, o); g.position.set(x, y, z); return g; };
  const sM = skinMat({ rough: 0.4, scale: 6 }), sH = skinMat({ rough: 0.5, bump: 1.15, scale: 7 }), sC = skinMat({ rough: 0.55, scale: 3 }), nailM = std('#1d181a', { roughness: 0.28 }), skD = std(s.skinD, { roughness: 0.5 }), sk = std(s.skin, { roughness: 0.5 }), pal = '#' + mix(s.skin, '#85705f', 0.6).getHexString();
  const root = group(), hop = group(), torso = group(); root.add(hop); hop.add(torso); const B = s.bulk;
  // ---- 躯干
  const P = (a, k) => { const x = clamp(k) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); return lerp(a[i], a[i + 1], smooth(x - i)); };
  const WX = s.chest ? [0.5, 0.75, 0.74, 0.76, 0.62] : [0.46, 0.66, 0.64, 0.58, 0.48], WZ = s.chest ? [0.52, 0.78, 0.74, 0.58, 0.42] : [0.46, 0.64, 0.6, 0.47, 0.38];
  const shape = (u, o) => { const k = (u.y + 1) / 2, h = Math.max(1e-4, Math.hypot(u.x, u.z)), e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u.y), 2.8)), 0.5); const f = u.z > 0 ? 1 : 0.94; o.set(u.x / h * e * P(WX, k) * B, -0.32 + k * 1.72, u.z / h * e * P(WZ, k) * B * f + 0.05 * Math.sin(k * 3.1)); };
  const chestZ = y => { const o = V(), k = (y + 0.32) / 1.72, uy = 2 * k - 1; shape(V(0, uy, Math.sqrt(1 - uy * uy)), o); return o.z; };
  torso.add(hair(blob(shape, 26), (p, u) => {
    let c = mix(s.fur, s.furHi, 0.5 + 0.5 * Math.sin(p.x * 7 + p.y * 5)), l = (u.z > 0 ? lerp(0.66, 0.38, smooth(u.z * 1.6)) : 0.66) + 0.3 * smooth((p.y - 1.05) / 0.2);
    if (s.saddle) { const w = s.saddle, back = smooth((0.12 * w - p.z + (w > 0.8 ? 0.08 : -0.08) + 0.05 * Math.sin(p.y * 27)) / 0.36), v = smooth((p.y + 0.34) / 0.14) * smooth(((w > 0.8 ? 1.08 : 0.66) - p.y + 0.07 * Math.sin(p.x * 31) * Math.sin(p.x * 13 + 2)) / 0.45) * (w < 0.8 ? smooth((0.42 - Math.abs(p.x)) / 0.12) : 1); c = c.lerp(C(s.silver), back * v * 0.95); }
    if (u.z > 0) { const q = ((p.x / (0.5 * B)) ** 2 + ((p.y - 0.9) / 0.36) ** 2), k = smooth((1.25 - q + 0.16 * Math.sin(p.x * 23) * Math.sin(p.y * 19 + 1)) / 0.75) * (s.bare ?? 1); l *= 1 - 0.97 * k; return [c, l, c.clone().lerp(C(s.chestC ?? s.skin), smooth(k * 1.5))]; } return [c, l];
  }, { ...F, mat: sC }));
  // ---- 手臂 (在 torso 坐标里)
  const l1 = 0.66 * s.armK, l2 = 0.62 * s.armK, ax = (s.chest ? 0.66 : 0.5) * B, R0 = (s.chest ? 1 : 0.84) * B;
  const seg2 = (L, r0, r1, r2, o = Fs, wr = 0) => hair(taper([[0, 0.1, 0], [0, -L * 0.45, 0], [0, -L - 0.03, 0]], [r0, r1, r2], 14, 22), p => [mix(s.fur, s.furHi, 0.5 + 0.5 * Math.sin(p.y * 9)), wr ? 1 - 0.35 * smooth((-p.y / L - 0.75) / 0.25) : 1], o);
  const makeHand = k => { const q = makeHandMesh(k, s.skinD, pal, sH, nailM), h = q.h; h.add(hair(q.g, (p, u) => [s.fur, p.y > -0.215 && p.z < 0.012 ? lerp(0.95, 0.28, smooth((-0.03 - p.y) / 0.18)) : 0], { len: HL * 0.75, den: 15000, up: 0.2, w: 0.0023, seed: s.seed + k, noBase: true })); h.scale.setScalar(s.chest ? 1.1 : 0.95); return { h, set: q.set }; };
  const arms = [-1, 1].map(k => { const u = seg2(l1, 0.27 * R0, 0.25 * R0, 0.2 * R0), l = seg2(l2, 0.2 * R0, 0.21 * R0, 0.125 * R0, { ...Fs, len: HL * 1.3 }, 1), H = makeHand(k); u.add(hball(s.fur, 0, -0.01, 0, 0.3 * R0, 0.3 * R0, 0.3 * R0, Fs)); torso.add(u, l, H.h); return { u, l, H, k }; });
  // ---- 腿 (在 hop 坐标里)
  const g1 = 0.46, g2 = 0.42, legs = [-1, 1].map(k => { const u = seg2(g1, 0.32 * R0, 0.29 * R0, 0.2 * R0, FL), l = seg2(g2, 0.2 * R0, 0.18 * R0, 0.13 * R0, FL), f = makeFootMesh(k, s.skinD, sH, nailM); hop.add(u, l, f); return { u, l, f, k }; });
  // ---- 头
  const neck = group(), head = group(); neck.position.set(0, 1.2, 0.14); torso.add(neck); neck.add(head); head.position.set(0, 0.3, 0.15); head.scale.setScalar(s.headS); torso.add(hball(s.fur, 0, 1.2, 0.02, 0.5 * R0, 0.34, 0.42 * R0, Fs));
  const fq = (x, y) => Math.min((x / 0.112) ** 2 + ((y + 0.135) / 0.132) ** 2, ((Math.abs(x) - 0.095) / 0.082) ** 2 + ((y - 0.004) / 0.066) ** 2);
  const HGm = headGeo({ crest: s.crest, muz: s.muzS, eye: Math.sqrt(s.eye), skin: s.skin, dark: s.skinD, brow: s.browK ?? 1.2, nose: s.nose, jaw: s.jaw }), hh = hair(HGm, (p, u) => {
    const q = fq(p.x, p.y), k = p.z > 0.12 ? smooth((1.3 - q) / 0.3) : 0, r = p.z > 0 ? smooth((Math.hypot(p.x / 0.3, (p.y + 0.03) / 0.27) - 0.55) / 0.6) : 1, low = smooth((-0.02 - p.y) / 0.25), chin = p.z > 0 ? smooth((-0.262 - p.y) / 0.05) : 0; return [mix(mix(s.fur, s.furHi, 0.5 + 0.5 * Math.sin(p.x * 9)), s.crown ?? s.fur, smooth((p.y - 0.2) / 0.2)), (1 - k) * Math.max(lerp(0.17, 0.62 + 0.55 * low * s.jaw, r), 0.75 * chin * s.jaw)];
  }, { ...F, len: HL * 0.66, den: 26000, w: 0.0018, flow: p => { const l = smooth((0.1 - p.y) / 0.3); return [p.x * 2.4 * (p.z > 0 ? 1 : 0.2), lerp(0.55, -0.75, l) - 0.4 * smooth((-0.2 - p.y) / 0.1), lerp(-1, -0.45, l)]; }, up: 0.34, grav: 0.4, mat: sM }); head.add(hh);
  { const c = HGm.userData.skinCol, a = HGm.attributes.color, p = HGm.attributes.position; for (let i = 0; i < p.count; i++) { const q = fq(p.getX(i), p.getY(i)), k = p.getZ(i) > 0.02 ? smooth((1.5 - q) / 0.4) : 0; a.setXYZ(i, lerp(a.getX(i), c[i * 3], k), lerp(a.getY(i), c[i * 3 + 1], k), lerp(a.getZ(i), c[i * 3 + 2], k)); } for (const m of HGm.userData.morph.color) for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0.12 || fq(p.getX(i), p.getY(i)) > 1.1) m.setXYZ(i, a.getX(i), a.getY(i), a.getZ(i)); }
  Object.assign(HGm.morphAttributes, HGm.userData.morph); const face = hh.children[0]; face.updateMorphTargets(); const muz = group(); head.add(muz); const FI = face.morphTargetInfluences;
  const lidG = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lashM = std('#0c090a', { roughness: 0.9 }), lashG = new THREE.TorusGeometry(1.0, 0.045, 8, 40), lidM = std(mix(s.skin, s.skinD, 0.55), { roughness: 0.85, side: THREE.DoubleSide }), er = 0.056 * Math.sqrt(s.eye), eyes = [-1, 1].map(k => { const [ex, ey] = HGm.userData.eye, g = group(); g.position.set(k * ex, ey, HGm.userData.surf(ex, ey) - er * 0.93); g.rotation.y = k * 0.16; const o = new THREE.Mesh(EYEG, EYM); o.scale.setScalar(er); const up = mesh(lidG, lidM), lo = mesh(lidG, lidM); up.scale.setScalar(er * 1.09); lo.scale.setScalar(er * 1.07); const ls = mesh(lashG, lashM); ls.rotation.x = Math.PI / 2; up.add(ls); const g1 = new THREE.Mesh(EYEG, GL), g2 = new THREE.Mesh(EYEG, GL); g1.scale.set(er * 0.12, er * 0.13, er * 0.05); g1.position.set(-er * 0.3, er * 0.34, er * 0.9); g2.scale.set(er * 0.05, er * 0.05, er * 0.04); g2.position.set(er * 0.28, -er * 0.22, er * 0.95); g.add(o, up, lo, g1, g2); head.add(g); return { g, o, up, lo, gl: [g1, g2], k }; });
  const ears = [-1, 1].map(k => { const g = group(); g.position.set(k * 0.375, 0.03, -0.06); g.scale.setScalar(0.82); const rim = mesh(new THREE.TorusGeometry(0.052, 0.016, 10, 28), sk, k * 0.035, 0, 0); rim.scale.set(0.8, 1.2, 1); rim.rotation.y = k * 0.75; const c = ball(skD, k * 0.022, -0.004, 0, 0.018, 0.055, 0.04); c.rotation.y = k * 0.75 - k * 1.57; rim.material = c.material = skD; g.add(rim, c, ball(skD, k * 0.03, -0.055, 0.016, 0.016, 0.022, 0.018)); if (s.notch && k < 0) g.add(ball(skD, k * 0.045, 0.058, 0.0, 0.016, 0.014, 0.024)); head.add(g); return g; });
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
    const wd = a.wide ?? 0, cl = ey === 'shut' ? 1 : ey === 'happy' ? 0.62 : 1 - bl; for (const e of eyes) { e.o.rotation.set(-gy * 0.32, gx * 0.42 - e.k * 0.1, 0); e.o.scale.setScalar(er * (1 + 0.05 * wd)); e.up.rotation.x = lerp(-0.5 - 0.3 * wd + ld * 0.4, 0.32, cl); e.lo.rotation.x = Math.PI + (ey === 'happy' ? 0.02 : lerp(0.62, -0.26, ey === 'shut' ? 1 : (1 - bl))); for (const q of e.gl) q.visible = cl < 0.45; e.g.visible = cl < 0.98 && ey !== 'happy'; }
    const m = clamp(a.mouth ?? 0), pf = a.puff ?? 0, op = a.oo ? 0 : m, ch = a.chew ? 0.5 + 0.5 * Math.sin(t * 9) : 0; const X = { open: op, smile: a.oo || a.sad ? 0 : (a.smile ?? 0.75) * (1 - op), sad: a.sad ? 1 - op : 0, oo: a.oo ? 1 : 0, puff: clamp(pf + 0.35 * ch), up: clamp((a.browUp ?? 0) + 0.03 * br_, -0.4, 1.3), angry: clamp(a.browIn ?? 0, -0.6, 1), shut: ey === 'happy' ? 1 : smooth((cl - 0.55) / 0.45) }; FACE.forEach((k, i) => { FI[i] = X[k]; });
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
const tuft = (c, x, y, z, rx, ry, rz, o) => { const g = hair(ell(rx, ry, rz, 6), c, { den: 16000, w: 0.003, noBase: true, ...o }); g.position.set(x, y, z); return g; };
export const CAST = {
  yin: () => makeGorilla({ seed: 3, crest: 0.72, eye: 0.84, headS: 1.1, crest: 0.8 }),
  rock: () => makeGorilla({ seed: 5, saddle: 0.6, silver: '#6d6a6c', crest: 0.55, bulk: 0.9, notch: 1, eye: 0.88, fur: '#1f1b1b', furHi: '#322a27', crown: '#46291d', skin: '#504744', skinD: '#2c2624', nose: '#665f5c', chestC: '#5a5350', headS: 1.12 }),
  zhu: () => makeGorilla({ seed: 8, saddle: 0, crest: 0.2, chest: 0, bulk: 0.94, armK: 0.92, bare: 0.0, fur: '#241d1e', furHi: '#3a2d2b', crown: '#5a3626', skin: '#5a5152', skinD: '#332c2e', nose: '#6f6667', headS: 1.04, eye: 0.95, muzS: 0.93, browK: 0.95, jaw: 0.9,  }),
  baby: () => makeGorilla({ seed: 11, saddle: 0, crest: 0, chest: 0, bulk: 0.95, armK: 0.86, bare: 0, fur: '#211d20', furHi: '#352e31', skin: '#6a5d5d', skinD: '#3f3537', nose: '#7f7374', headS: 1.4, eye: 1.2, muzS: 0.84, browK: 0.7, jaw: 0.8, hair: 0.26, extra({ head }) { head.add(tuft('#352e31', 0, 0.4, 0.04, 0.09, 0.05, 0.08, { len: 0.13, flow: [0.1, 0.6, -0.5], up: 0.8, grav: 0.3 })); } }),
};
