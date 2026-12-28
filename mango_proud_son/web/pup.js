// 毛茸茸幼犬: 大圆头 + 小圆身子 + 短腿. makePup(spec) -> { root, head, update(t, s) }
import { THREE, V, clamp, smooth, lerp, std, glow, mesh, group, rbox, ball, cyl, canvasTex, blob, ell, fur, fball, taper, ringGeo } from './furlib.js';

const eyeTex = (iris, deep) => canvasTex(256, 256, (g) => {
  g.fillStyle = '#1c1013'; g.fillRect(0, 0, 256, 256);
  const r = g.createRadialGradient(128, 150, 20, 128, 140, 118); r.addColorStop(0, iris); r.addColorStop(0.75, deep); r.addColorStop(1, '#1c1013'); g.fillStyle = r; g.beginPath(); g.ellipse(128, 136, 104, 112, 0, 0, 7); g.fill();
  g.fillStyle = '#120a0c'; g.beginPath(); g.ellipse(128, 124, 66, 74, 0, 0, 7); g.fill();
  const b = g.createLinearGradient(0, 160, 0, 250); b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(1, 'rgba(255,235,215,.35)'); g.fillStyle = b; g.fillRect(0, 150, 256, 106);
  g.fillStyle = '#fff'; const d = (x, y, a, c) => { g.beginPath(); g.ellipse(x, y, a, c, 0, 0, 7); g.fill(); }; d(92, 78, 35, 38); d(168, 170, 17, 18); d(82, 168, 9, 9);
});
const EYEG = (() => { const g = new THREE.SphereGeometry(1, 32, 24), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) * 0.5, 0.5 + p.getY(i) * 0.5); return g; })();
const INK = std('#241417', { roughness: 0.35 });
const arc = (r, tube, a0, a1) => { const g = new THREE.TorusGeometry(r, tube, 8, 24, a1 - a0); g.rotateZ(a0); return g; };
const C = c => new THREE.Color(c);
const mix = (a, b, k) => C(a).lerp(C(b), clamp(k));

export function santaHat(s = 1, tilt = 1) {
  const g = group(), red = '#e23a3f';
  g.add(fur(taper([[0, -0.02, 0], [0, 0.22, 0], [0.1 * tilt, 0.42, 0], [0.34 * tilt, 0.5, 0.02], [0.52 * tilt, 0.36, 0.05]], [0.42, 0.36, 0.25, 0.14, 0.05]), red, { len: 0.02, n: 5, freq: 110, bend: [0, 0, 0] }));
  const br = fur(ringGeo(0.42, 0.095), '#fffaf2', { len: 0.05, n: 9, freq: 60 }); g.add(br);
  const pom = fball('#fffaf2', 0.55 * tilt, 0.27, 0.06, 0.11, 0.11, 0.11, { len: 0.05, n: 8 }); g.add(pom);
  g.scale.setScalar(s); g.userData.pom = pom; return g;
}
export function beanie(c1, c2) {
  const g = group(), t = blob((u, o) => o.set(u.x * 0.6, Math.max(u.y, -0.1) * 0.5, u.z * 0.58), 24);
  g.add(fur(t, p => [Math.floor((p.y + 1) * 9) % 2 ? c1 : c2, 1], { len: 0.025, n: 5, freq: 110, bend: [0, 0, 0] })); const b = fur(ringGeo(0.57, 0.085, 1.3), c1, { len: 0.03, n: 6, freq: 95 }); b.position.y = -0.03; g.add(b);
  g.add(fball(c2, 0, 0.54, 0, 0.14, 0.14, 0.14, { len: 0.07, n: 9 })); return g;
}
export function bow(c, s = 1) {
  const g = group(), m = std(c, { roughness: 0.5 }); for (const k of [-1, 1]) { const w = mesh(blob((u, o) => { const t = Math.abs(u.x); o.set(k * (0.2 + u.x * 0.2 * k), u.y * (0.08 + 0.13 * clamp((u.x * k + 1) / 2)), u.z * 0.09); }, 8), m); w.rotation.z = k * 0.18; g.add(w); }
  g.add(ball(m, 0, 0, 0.03, 0.075, 0.085, 0.08)); g.scale.setScalar(s); return g;
}
export function scarf(c, R = 0.36, side = 0.2) {
  const g = group(); g.add(fur(ringGeo(R, 0.105), c, { len: 0.025, n: 5, freq: 100, bend: [0, 0, 0] }));
  const t = fur(taper([[0, 0, 0], [0.02, -0.16, 0.05], [0.04, -0.38, 0.04]], [0.09, 0.1, 0.11]), c, { len: 0.025, n: 5, freq: 100, bend: [0, 0, 0] }); t.scale.z = 0.55; t.position.set(side, -0.04, R + 0.03); g.add(t); return g;
}

/** spec: base, belly(白), muz, earIn, ear: up|bat|flop|tip, earCol, len(毛长), curl, face(p,u)->color|null, body(p)->color|null,
 *  pose: sit|stand, L(站姿身长), leg, tail: curl|fluff|whip|stub, iris/deep, hat, neck, coat(颜色函数: 毛衣), eye(大小) */
export function makePup(sp) {
  const s = { belly: '#fff6e8', earIn: '#ffb9b4', len: 0.075, curl: 0, pose: 'sit', L: 0.62, leg: 0.3, tail: 'fluff', iris: '#b5713a', deep: '#5a2e18', eye: 1, earS: 1, muzS: 1, freq: 74, ...sp };
  s.muz ??= s.belly; s.earCol ??= s.base; const F = { len: s.len, curl: s.curl, freq: s.freq, n: 14, ...(s.furO ?? {}) }, Fs = { ...F, len: s.len * 0.6, n: 8 };
  const root = group(), hop = group(); root.add(hop); const sit = s.pose === 'sit';
  // ---- 身体
  const bodyG = group(); hop.add(bodyG); const coat = s.coat;
  const bcol = (p, chest) => { const c = s.body && s.body(p); return c || (chest ? mix(s.base, s.belly, smooth((chest - 0.35) / 0.25)) : C(s.base)); };
  let neckY, neckZ;
  if (sit) {
    const g = blob((u, o) => { const k = (u.y + 1) / 2, r = lerp(0.56, 0.38, smooth(k * 1.05)); o.set(u.x * r, 0.5 + u.y * 0.52, u.z * r * 0.92 + 0.03); });
    bodyG.add(fur(g, (p, u) => [bcol(p, u.z * 1.05 - Math.abs(u.x) * 0.75), coat && p.y > 0.22 ? 0.12 : 1], F)); neckY = 0.98; neckZ = 0.04;
    if (coat) { const c = blob((u, o) => { const y = lerp(0.2, 1.0, (u.y + 1) / 2), k = (y - 0.0) / 1.04, r = lerp(0.56, 0.38, smooth(k * 1.05)) + 0.055, e = Math.sqrt(Math.max(0, 1 - ((y - 0.5) / 0.6) ** 2)); o.set(u.x * r, y, u.z * r * 0.92 + 0.03); }, 30); bodyG.add(fur(c, (p, u) => [coat(p, u), 1], { len: 0.022, n: 5, freq: 110, bend: [0, 0, 0] })); }
  } else if (s.pose === 'walk') {
    const Wd = s.W ?? 1, y0 = s.leg - 0.12, y1 = s.leg + 0.86;
    const g = blob((u, o) => { const f = clamp((u.z + 1) / 2), k = (u.y + 1) / 2, r = (0.56 - 0.13 * smooth(k * 1.1 - 0.1)) * Wd; o.set(u.x * r, lerp(y0, lerp(y1 - 0.3, y1, smooth(f * 1.6 - 0.4)), k), u.z * (u.z > 0 ? 0.5 : 1.05)); }, 20);
    bodyG.add(fur(g, (p, u) => [bcol(p, u.z * 1.05 - Math.abs(u.x) * 0.75), 1], F)); neckY = y1 - 0.02; neckZ = 0.16;
} else {
    const H = s.leg + 0.3, g = blob((u, o) => { const w = 0.36 + 0.03 * Math.cos(u.z * 5); const e = Math.sign(u.z) * Math.pow(Math.abs(u.z), 0.8); o.set(u.x * w, H + u.y * 0.34, e * s.L); });
    bodyG.add(fur(g, (p, u) => [bcol(p, u.y < -0.2 || (u.z > 0.6 && u.y < 0.4) ? 0.35 + clamp(Math.max(-u.y - 0.2, u.z - 0.6)) : 0), coat && Math.abs(u.z) < 0.62 ? 0.1 : 1], F)); neckY = H + 0.26; neckZ = s.L * 0.86;
    if (coat) { const c = blob((u, o) => { const z = u.z * s.L * 0.72, w = 0.405; const q = Math.min(1, Math.sqrt(1 - u.z * u.z) * 2.2) / Math.max(1e-3, Math.hypot(u.x, u.y)); o.set(u.x * q * w, H + u.y * q * 0.385, z + 0.06); }, 30); bodyG.add(fur(c, (p, u) => [coat(p, u), 1], { len: 0.022, n: 5, freq: 110, bend: [0, 0, 0] })); }
  }
  // ---- 腿 / 爪: 手臂可抬
  const sock = s.sock ?? s.belly, sleeve = coat && (p => coat(p, V(0, 0, 0)));
  const limb = (len, r, x, y, z) => { const pv = group(); pv.position.set(x, y, z); const g = blob((u, o) => { const k = (1 - u.y) / 2; o.set(u.x * r * lerp(1, 0.92, k), -len / 2 + u.y * (len / 2 + r * 0.5), u.z * r * lerp(1, 0.95, k)); }, 8); pv.add(fur(g, p => [mix(sleeve && p.y > -len * 0.6 ? sleeve(p) : s.base, sock, sleeve && p.y > -len * 0.6 ? 0 : (-p.y / len - 0.45) * 5), 1], Fs)); pv.add(fball(sock, 0, -len, r * 0.35, r * 1.18, r * 0.82, r * 1.35, { ...Fs, d: 7 })); for (const k of [-1, 1]) { const d = ball(std(s.toe ?? '#d9b3a2'), k * r * 0.38, -len - r * 0.05, r * 1.72, 0.011, r * 0.36, 0.012); d.castShadow = false; pv.add(d); } return pv; };
  let arms, legs = [];
  if (sit) {
    arms = [-1, 1].map(k => limb(0.46, 0.125, k * 0.25, 0.6, 0.33)); hop.add(...arms);
    for (const k of [-1, 1]) { hop.add(fball(s.base, k * 0.4, 0.2, 0.12, 0.2, 0.22, 0.3, { ...Fs, d: 7 })); const f = fball(sock, k * 0.44, 0.085, 0.42, 0.13, 0.1, 0.2, { ...Fs, d: 7 }); f.rotation.y = k * 0.3; hop.add(f); }
  } else if (s.pose === 'walk') { const Wd = s.W ?? 1, Lg = s.leg - 0.05; arms = [-1, 1].map(k => limb(Lg, 0.19 * Wd, k * 0.27 * Wd, s.leg + 0.09, 0.2)); legs = [-1, 1].map(k => limb(Lg, 0.18 * Wd, k * 0.3 * Wd, s.leg + 0.09, -0.72)); hop.add(...arms, ...legs);
  } else { const Lg = s.leg + 0.06; arms = [-1, 1].map(k => limb(Lg, 0.12, k * 0.2, Lg + 0.09, s.L * 0.62)); legs = [-1, 1].map(k => limb(Lg, 0.125, k * 0.2, Lg + 0.09, -s.L * 0.62)); hop.add(...arms, ...legs); }
  // ---- 尾巴
  const tail = group(); tail.position.set(0, sit ? 0.28 : s.leg + 0.45, sit ? -0.42 : -s.L * 0.88); hop.add(tail);
  { const tc = s.tailCol ?? s.base, tip = s.tailTip ?? tc, tf = pts => fur(taper(...pts), (p) => [mix(tc, tip, (p.y - 0.28) * 5), 1], { ...F, len: s.len * (s.tail === 'whip' ? 0.6 : 1.5) });
    if (s.tail === 'curl') tail.add(tf([[[0, 0, 0], [0, 0.26, -0.16], [0.03, 0.46, 0], [0.08, 0.36, 0.17], [0.11, 0.2, 0.1]], [0.1, 0.15, 0.15, 0.12, 0.05]]));
    else if (s.tail === 'fluff') tail.add(tf([[[0, 0, 0], [0, 0.14, -0.22], [0, 0.4, -0.34], [0, 0.62, -0.28]], [0.07, 0.13, 0.15, 0.05]]));
    else if (s.tail === 'whip') tail.add(tf([[[0, 0, 0], [0, 0.12, -0.2], [0, 0.34, -0.32], [0, 0.54, -0.3]], [0.07, 0.065, 0.05, 0.03]]));
    else if (s.tail === 'pom') { tail.add(tf([[[0, 0, 0], [0, 0.2, -0.1], [0, 0.34, -0.14]], [0.05, 0.05, 0.05]])); tail.add(fball(tc, 0, 0.44, -0.16, 0.17, 0.17, 0.17, F)); }
    else tail.add(fball(tc, 0, 0.05, -0.04, 0.13, 0.13, 0.13, F)); }
  // ---- 头
  const neck = group(); neck.position.set(0, neckY, neckZ); hop.add(neck); if (s.neck) { const n = s.neck(); n.position.set(0, sit ? -0.06 : -0.08, sit ? 0.0 : -0.02); if (!sit) n.rotation.x = 0.5; if (sit) n.position.y = -0.09; neck.add(n); }
  const head = group(); head.position.set(0, 0.49, sit ? 0.06 : 0.16); neck.add(head);
  const RX = 0.76, RY = 0.665, RZ = 0.655;
  const hg = blob((u, o) => { const ch = 1 + 0.07 * Math.exp(-((u.y + 0.35) ** 2) * 6) * Math.abs(u.x); o.set(u.x * RX * ch, u.y * RY, u.z * RZ); }, 20);
  head.add(fur(hg, (p, u) => {
    let c = (s.face && s.face(p, u)) || C(s.base); const f = u.z > 0 ? 1 : 0;
    const bl = f * Math.exp(-(((Math.abs(p.x) - (s.blX ?? 0.5)) / (s.blR ?? 0.125)) ** 2 + ((p.y - (s.blY ?? -0.17)) / (s.blR ? s.blR * 0.72 : 0.085)) ** 2)); c = C(c).lerp(C(s.blush ?? '#ff7f8e'), 0.72 * bl);
    const e = f * Math.exp(-(((Math.abs(p.x) - (s.eyeX ?? 0.3)) / 0.27) ** 2 + ((p.y - (s.eyeY ?? 0)) / 0.29) ** 2)); return [c, lerp(1, 0.12, Math.max(e, f * smooth((u.z - 0.75) / 0.2)))];
  }, F));
  // 卷毛 / 刘海团
  for (const q of s.puffs ?? []) head.add(fball(q[4] ?? s.base, q[0], q[1], q[2], q[3], q[3], q[3], { ...F, d: 8 }));
  // 嘴套
  const M = s.muzS, muz = group(); muz.position.set(0, s.muzY ?? -0.2, s.muzZ ?? 0.52); head.add(muz);
  muz.add(fur(blob((u, o) => o.set(u.x * 0.255 * M * (1 - 0.1 * u.y), u.y * 0.165 * M, u.z * 0.225 * (s.muzL ?? 1)), 10), s.muz, { ...Fs, len: s.len * 0.32, n: 6 }));
  const mz = 0.225 * (s.muzL ?? 1), nose = ball(std(s.nose ?? '#2a1a1d', { roughness: 0.22 }), 0, 0.095 * M, mz * 0.93, 0.082, 0.06, 0.055); muz.add(nose); const nh = ball(new THREE.MeshBasicMaterial({ color: '#fff' }), -0.024, 0.122 * M, mz * 0.93 + 0.046, 0.02, 0.011, 0.008); nh.castShadow = false; muz.add(nh);
  const lip = std(s.lip ?? '#5a3230', { roughness: 0.6 }), my = -0.005 * M, zf = mz + 0.012 + (s.lipZ ?? 0);
  const mt = s.lipT ?? 0.0095, line = mesh(new THREE.CapsuleGeometry(0.0085, 0.035, 4, 8), lip, 0, my + 0.018, zf); const w1 = mesh(arc(0.052, mt, Math.PI * 1.05, Math.PI * 2), lip, -0.052, my, zf - 0.004), w2 = mesh(arc(0.052, mt, Math.PI, Math.PI * 1.95), lip, 0.052, my, zf - 0.004); w1.rotation.y = -0.18; w2.rotation.y = 0.18; muz.add(line, w1, w2);
  const mouth = group(); mouth.position.set(0, my - 0.038, zf - 0.022); muz.add(mouth);
  const mo = ball(std('#8e2c42', { roughness: 0.6 }), 0, -0.5, 0, 1, 1, 1), tg = ball(std('#ff8fa3', { roughness: 0.4 }), 0, -0.72, 0.35, 0.68, 0.42, 0.8); mouth.add(mo, tg);
  const jaw = fball(s.muz, 0, 0, 0, 0.135 * M, 0.07, 0.13, { ...Fs, len: s.len * 0.3, n: 5, d: 7 }); muz.add(jaw);
  // 眼睛
  const INK2 = s.ink ? std(s.ink, { roughness: 0.6 }) : INK, em = new THREE.MeshBasicMaterial({ map: (s.eyeTex ?? eyeTex)(s.iris, s.deep) }), E = s.eye, eyes = [-1, 1].map(k => {
    const g = group(), x = (s.eyeX ?? 0.3) * k; g.position.set(x, s.eyeY ?? 0.015, RZ * Math.sqrt(1 - (x / RX) ** 2) - 0.0); g.rotation.set(-0.02, k * 0.36, 0);
    const o = new THREE.Mesh(EYEG, em); o.scale.set(0.132 * E, 0.158 * E, 0.065); const hp = mesh(arc(0.1, 0.02, 0.14 * Math.PI, 0.86 * Math.PI), INK2, 0, -0.05, 0.045), sl = mesh(arc(0.1, 0.018, 1.16 * Math.PI, 1.84 * Math.PI), INK2, 0, 0.06, 0.045); g.add(o, hp, sl);
    head.add(g); return { g, o, hp, sl, k };
  });
  const brows = [-1, 1].map(k => { const b = fball(s.brow ?? mix(s.base, '#fff', 0.35), k * 0.24, 0.27, 0.555, 0.055, 0.03, 0.03, { len: 0.02, n: 4, d: 5 }); b.rotation.z = -k * 0.15; b.visible = s.brow !== null; head.add(b); return b; });
  // 耳朵
  const ears = [-1, 1].map(k => {
    const pv = group(), S = s.earS, col = typeof s.earCol === 'function' ? s.earCol(k) : s.earCol; let rz, base;
    const tri = (w, h, d, inn) => blob((u, o) => { const q = (u.y + 1) / 2, ww = w * (1 - Math.pow(q, 1.6) * 0.72); o.set(u.x * ww, q * h, u.z * d - (inn ? 0 : 0.0) + 0.02 * q); }, 9);
    if (s.ear === 'round') { const w = 0.3 * S; pv.position.set(k * (s.earX ?? 0.68), s.earY ?? 0.38, -0.02); base = 0; pv.add(fball(col, 0, 0, 0, w, w, w * 0.55, { ...F, len: s.len * 1.3, d: 9 })); const i = fball(s.earIn, 0, -0.03, w * 0.62, w * 0.6, w * 0.6, w * 0.3, { ...Fs, len: 0.05, d: 7 }); pv.add(i); pv.rotation.y = k * 0.25; }
    else if (s.ear === 'long') { pv.position.set(k * 0.26, 0.5, -0.02); base = -k * 0.14; const h = 0.95 * S; pv.add(fur(blob((u, o) => o.set(u.x * 0.15, h / 2 + u.y * h / 2, u.z * 0.08), 9), col, Fs)); const i = fur(blob((u, o) => o.set(u.x * 0.085, h / 2 + u.y * h * 0.38, u.z * 0.05), 8), s.earIn, { ...Fs, len: 0.02, n: 4 }); i.position.z = 0.085; pv.add(i); }
    else if (s.ear === 'up' || s.ear === 'bat') { const bat = s.ear === 'bat', w = (bat ? 0.29 : 0.23) * S, h = (bat ? 0.68 : 0.46) * S; pv.position.set(k * (s.earX ?? (bat ? 0.52 : 0.43)), s.earY ?? (bat ? 0.3 : 0.4), -0.02); base = -k * (s.earR ?? (bat ? 0.72 : 0.34)); pv.add(fur(tri(w, h, 0.1), p => [mix(col, s.earTip ?? col, (p.y / h - 0.5) * 2.5), 1], Fs)); const i = fur(tri(w * 0.62, h * 0.74, 0.07, 1), s.earIn, { ...Fs, len: 0.02, n: 4 }); i.position.set(0, 0.03, 0.062 + s.len * 0.55); pv.add(i); pv.rotation.y = k * 0.25; }
    else if (s.ear === 'flop') { pv.position.set(k * 0.6, 0.3, 0.03); base = k * 0.16; const g = blob((u, o) => { const q = (1 - u.y) / 2; o.set(u.x * 0.085 + k * 0.05, -q * 0.62 * S + 0.05, u.z * lerp(0.11, 0.2, smooth(q * 1.2)) * S); }, 9); const m = fur(g, col, { ...F, len: s.len * 0.9 }); m.rotation.y = -k * 0.35; pv.add(m); }
    else { pv.position.set(k * 0.47, 0.45, 0.05); base = -k * 0.55; const g = blob((u, o) => { const q = (u.y + 1) / 2, f = smooth((q - 0.45) / 0.55); o.set(u.x * 0.2 * (1 - 0.55 * q), q * 0.36 - f * 0.26, u.z * 0.085 + f * 0.26); }, 9); pv.add(fur(g, col, F)); }
    pv.rotation.z = base; head.add(pv); return { pv, base, k };
  });
  if (s.hat) { const h = s.hat(); head.add(h); s.hatObj = h; }
  if (s.extra) s.extra(head, hop);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });

  const seed = sp.seed ?? 1;
  function update(t, a = {}) {
    const m = clamp(a.mouth ?? 0), wag = a.wag ?? 0.6, per = 2.7 + (seed * 0.37) % 1.3, bt = (t + seed * 1.7) % per, bl = a.eyes ? 1 : 1 - clamp(1 - Math.abs(bt - 0.09) / 0.09);
    const br = Math.sin(t * 2.6 + seed); bodyG.scale.set(1 + 0.012 * br, 1 + 0.01 * br, 1 + 0.012 * br);
    const sq = a.squash ?? 0; hop.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5); hop.position.y = a.hop ?? 0; hop.rotation.z = a.lean ?? 0; hop.rotation.y = a.twist ?? 0;
    neck.rotation.set(a.pitch ?? 0, a.yaw ?? 0, (a.tilt ?? 0)); head.scale.set(1 - 0.015 * m, 1 + 0.025 * m, 1);
    const ey = a.eyes ?? 'open'; for (const e of eyes) { e.o.visible = ey === 'open' && bl > 0.12; e.o.scale.y = 0.158 * E * Math.max(bl, 0.12) * (1 + 0.06 * (a.wide ?? 0)); e.hp.visible = ey === 'happy'; e.sl.visible = ey === 'shut' || (ey === 'open' && bl <= 0.12); }
    for (const b of brows) b.position.y = 0.27 + 0.05 * m + (a.browUp ?? 0) * 0.05;
    const oo = a.round ?? 0, mw = lerp(lerp(0.03, 0.075, m), 0.055, oo), mh = lerp(0.0, lerp(0.078, 0.085, oo), m); mouth.visible = m > 0.04; mouth.scale.set(mw, Math.max(mh, 1e-3), 0.05); tg.visible = oo < 0.5; w1.visible = w2.visible = oo < 0.5 || m < 0.3; jaw.position.set(0, -0.105 * M - mh * 1.25, mz * 0.42);
    const fl = Math.max(0, Math.sin(t * 1.3 + seed * 2)) ** 16 * Math.sin(t * 40) * 0.16; for (const e of ears) { const q = 0.05 * Math.sin(t * 2.3 + e.k + seed) + (e.k > 0 ? fl : 0) + 0.1 * m; e.pv.rotation.z = e.base + e.k * ((s.ear === 'flop' ? 1 : -1) * q) + (a.earBack ? e.k * -0.5 * a.earBack : 0) + (a.perk ? e.k * 0.2 * a.perk : 0); }
    tail.rotation.z = Math.sin(t * 13 + seed) * 0.55 * wag; tail.rotation.y = Math.sin(t * 13 + seed) * 0.3 * wag;
    const A = a.arms ?? [0, 0]; arms.forEach((p, i) => { const q = A[i]; if (Array.isArray(q)) p.rotation.set(...q); else p.rotation.set(-q, 0, 0); });
    if (a.steps != null) { const w = a.steps; [arms[0], arms[1], legs[0], legs[1]].forEach((p, i) => { if (p) p.userData.y ??= p.position.y; const ph = w * Math.PI + (i === 0 || i === 3 ? 0 : Math.PI), up = i < 2 && Array.isArray(A[i]) ? a.reach ?? 1 : 0; const rx = 0.42 * Math.sin(ph); if (up) { p.rotation.set(lerp(rx, A[i][0], up), A[i][1] * up, A[i][2] * up); p.position.y = p.userData.y + (a.armY ?? 0.24) * up; p.scale.y = 1 + (a.armS ?? 0.35) * up; } else { p.rotation.set(rx, 0, 0); p.position.y = p.userData.y + 0.1 * Math.max(0, -Math.cos(ph)); p.scale.y = 1; } }); }
    if (s.hatObj?.userData.pom) s.hatObj.rotation.z = (s.hatZ ?? 0) + 0.05 * Math.sin(t * 5 + seed) + (a.hatSlip ?? 0);
  }
  update(0); return { em, root, hop, bodyG, eyes, ears, neck, head, muz, nose, legs, tail, arms, update, spec: s };
}

// ------------------------------------------------------------------ 角色表
const hatOn = (x = 0, y = 0.55, z = -0.02, rz = 0, s = 1, tilt = 1) => () => { const g = group(), h = santaHat(s, tilt); g.add(h); g.position.set(x, y, z); h.rotation.z = rz; g.userData.pom = h.userData.pom; return g; };
const top = (f, y, z = 0, rx = 0) => () => { const g = f(); g.position.set(0, y, z); g.rotation.x = rx; return g; };
const collar = (c = '#e2363c') => () => { const g = group(); g.add(mesh(ringGeo(0.375, 0.055, 1.2), std(c, { roughness: 0.5 }))); const b = ball(std('#ffcf4a', { roughness: 0.25, metalness: 0.3 }), 0, -0.13, 0.46, 0.095); g.add(b); return g; };
const knit = (a, b, c) => (p) => { const y = Math.floor((p.y + 5) * 9) % 4; if (y === 1 && Math.sin(p.x * 34) * Math.cos(p.z * 34) > 0) return c; return y === 1 ? b : y === 3 ? b : a; };
export const PUPS = {
  lead: () => makePup({ seed: 1, base: '#dba56a', belly: '#fff8ec', ear: 'up', earCol: '#cf9355', len: 0.05, tail: 'whip', tailTip: '#fff8ec', iris: '#e0953a', deep: '#7a4313', neck: collar(), hat: hatOn(0.04, 0.53, -0.04, -0.12, 0.92), muzL: 1.15, face: (p, u) => u.z > 0 ? mix('#dba56a', '#fff8ec', smooth((0.2 - Math.abs(p.x) - (p.y > -0.05 ? p.y * 0.55 : 0)) / 0.09) * (p.y < 0.35 ? 1 : 0)) : null }),
  cn: () => makePup({ seed: 2, base: '#ecb75c', belly: '#fffaf0', ear: 'tip', earCol: '#d99a3e', len: 0.06, tail: 'curl', tailTip: '#fffaf0', neck: () => scarf('#ff6a3d', 0.39, -0.2), coat: (p) => { const d = Math.abs(p.x) < 0.028 ? '#ffd35c' : ((Math.floor((p.x + 9) * 5.5) + Math.floor((p.y + 9) * 5.5)) % 3 === 0 && Math.sin(p.x * 35) * Math.sin(p.y * 35) > 0.35) ? '#ffd35c' : '#d92f36'; return d; }, face: (p, u) => u.z > 0 ? mix('#ecb75c', '#fffaf0', smooth((0.13 - Math.abs(p.x) + (p.y < 0 ? 0.18 : 0)) / 0.09)) : null }),
  jp: () => makePup({ seed: 3, base: '#d9803f', belly: '#fff3e0', ear: 'up', earS: 0.9, earX: 0.63, earY: 0.17, earR: 1.0, len: 0.075, tail: 'curl', tailTip: '#fff3e0', brow: '#fff3e0', hat: top(() => { const b = beanie('#e2363c', '#fff8ee'); b.scale.setScalar(1.1); return b; }, 0.35, -0.05, -0.1), face: (p, u) => u.z > 0 ? mix('#d9803f', '#fff3e0', Math.max(smooth((-0.02 - p.y + Math.abs(p.x) * 0.25) / 0.12), 0)) : mix('#d9803f', '#fff3e0', smooth((-0.25 - p.y) / 0.15)) }),
  gb: () => makePup({ seed: 4, base: '#e29a4e', belly: '#fffaf2', pose: 'stand', L: 0.66, leg: 0.17, ear: 'up', earS: 1.08, len: 0.075, tail: 'stub', tailCol: '#fffaf2', coat: knit('#d5333b', '#fff6e6', '#2f9a58'), body: p => p.z < -0.42 ? mix('#e29a4e', '#fffaf2', smooth((0.17 - Math.abs(p.x)) / 0.1 + (0.35 - p.y))) : null, face: (p, u) => u.z > 0 ? mix('#e29a4e', '#fffaf2', smooth((0.11 - Math.abs(p.x) + (p.y < -0.05 ? 0.16 : 0)) / 0.07)) : null }),
  fr: () => { const B = '#fffaf5'; return makePup({ seed: 5, base: B, belly: B, earIn: '#ffd0cc', ear: 'flop', earS: 0.95, len: 0.1, curl: 1, freq: 30, brow: null, tail: 'pom', blush: '#ff9fae', puffs: [[0, 0.62, 0, 0.3], [-0.28, 0.54, 0.04, 0.24], [0.28, 0.54, 0.04, 0.24], [0, 0.56, 0.28, 0.2], [-0.62, -0.02, 0, 0.2], [0.62, -0.02, 0, 0.2]], hat: () => { const g = bow('#ff7fae', 1.45); g.position.set(0, 0.86, 0.24); return g; } }); },
  de: () => makePup({ seed: 6, base: '#a4552c', belly: '#dd9a5e', pose: 'stand', L: 1.2, leg: 0.13, ear: 'flop', earS: 1.12, earCol: '#7d3d1e', len: 0.045, tail: 'whip', muzL: 1.25, sock: '#dd9a5e', brow: '#dd9a5e', neck: collar('#2f9a58') }),
  us: (i = 0) => makePup({ seed: 7 + i * 3, base: ['#f0c27a', '#e9b264', '#f7d596'][i], belly: '#fff3da', ear: 'flop', earS: 0.95, earCol: ['#dca557', '#d2973f', '#e8bd72'][i], len: 0.1, tail: 'fluff', neck: () => scarf('#df3138', 0.39, [0.2, -0.2, 0.18][i]) }),
  mx: () => makePup({ seed: 14, base: '#e8c9a0', belly: '#fff5e6', ear: 'bat', len: 0.04, tail: 'whip', eye: 1.2, muzS: 0.82, hat: hatOn(0.02, 0.66, 0.05, -0.1, 0.42), face: (p, u) => u.z > 0 ? mix('#e8c9a0', '#fff5e6', smooth((0.08 - Math.abs(p.x)) / 0.06) * (p.y > 0 ? 0.8 : 1)) : null }),
  au: () => { const mer = p => { const n = Math.sin(p.x * 13 + 1) * Math.sin(p.y * 11 + 2) * Math.sin(p.z * 12 + 0.6) + 0.5 * Math.sin(p.x * 23) * Math.sin(p.z * 21 + p.y * 17); return n > 0.3 ? '#46505f' : n < -0.42 ? '#dfe5ec' : '#98a7ba'; };
    return makePup({ seed: 15, base: '#98a7ba', belly: '#fffaf2', body: (p) => (p.z > 0.2 && Math.abs(p.x) < 0.24) ? C('#fffaf2') : C(mer(p)), ear: 'tip', earCol: '#4d5868', len: 0.09, tail: 'fluff', brow: '#d98b4c', hat: hatOn(0.03, 0.55, -0.04, -0.12, 0.88), face: (p, u) => { const w = smooth((0.1 - Math.abs(p.x)) / 0.07); const tan = smooth(1 - Math.hypot((Math.abs(p.x) - 0.44) / 0.17, (p.y + 0.26) / 0.13)); return u.z > 0 ? C(mer(p)).lerp(C('#d98b4c'), tan * 1.5 > 1 ? 1 : tan * 1.5).lerp(C('#fffaf2'), w) : C(mer(p)); },
      extra: (head) => { const g = group(), m = std('#1b1d2b', { roughness: 0.12, metalness: 0.3 }), f = std('#ff5c86', { roughness: 0.4 }); for (const k of [-1, 1]) { const l = ball(m, k * 0.27, 0, 0, 0.215, 0.17, 0.05); l.rotation.y = k * 0.3; const r = mesh(new THREE.TorusGeometry(0.2, 0.028, 10, 32), f, k * 0.27, 0, 0); r.scale.set(1.08, 0.86, 1); r.rotation.y = k * 0.3; const h = rbox(0.05, 0.16, 0.01, new THREE.MeshBasicMaterial({ color: '#cfe8ff' }), k * 0.27 - 0.07, 0.035, 0.062, 0.02); h.rotation.set(0, k * 0.3, -0.5); g.add(l, r, h); } g.add(rbox(0.16, 0.035, 0.04, f, 0, 0.04, 0.05)); g.position.set(0, 0.02, 0.665); head.add(g); head.userData.shades = g; } }); },
  fi: () => { const G = '#7f8b9e', W = '#ffffff'; return makePup({ seed: 16, base: G, belly: W, ear: 'up', earCol: '#5d687c', earS: 0.95, len: 0.1, tail: 'fluff', tailTip: W, iris: '#8fdcff', deep: '#2f86c9', brow: W, face: (p, u) => { if (u.z < 0.05) return mix(G, W, smooth((-0.3 - p.y) / 0.12)); const ax = Math.abs(p.x), eye = smooth(1.25 - Math.hypot((ax - 0.29) / 0.24, (p.y - 0.06) / 0.24)), low = smooth((-0.02 - p.y + ax * 0.32) / 0.1); const wid = smooth((0.33 - p.y - 0.9 * Math.max(0, 0.11 - ax)) / 0.08) * smooth((0.62 - ax) / 0.1); return mix(G, W, Math.max(low, eye * 0.95, wid * 0.0)); } }); },
};
