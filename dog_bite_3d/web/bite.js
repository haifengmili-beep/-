// 这一集的新东西: 沙发、绳结玩具、小橘猫、洗手池、泡泡手、立体纱布
import * as THREE from 'three';
import { std, mesh, rng } from './lib.js';
import { bx, cyl, sph, G } from './props.js';
export { makeCouch, SEAT, makeCookie, makeDuck, makeBear } from './bury.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tube = (pts, r, m, n = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 12), typeof m === 'string' ? std(m) : m);
// 彩色绳结玩具 (沿 x 轴)
export function makeRope() {
  const g = G(), C = ['#ff7f9f', '#5fb8f0', '#ffd23c'];
  C.forEach((c, k) => { const p = []; for (let i = 0; i <= 24; i++) { const a = i * 0.85 + k * 2.094; p.push([-0.42 + i * 0.035, Math.cos(a) * 0.05, Math.sin(a) * 0.05]); } g.add(tube(p, 0.05, c, 90)); });
  for (const s of [-1, 1]) { g.add(sph(0.125, C[s > 0 ? 0 : 1], s * 0.44, 0, 0, 0.9, 1, 1)); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(tube([[s * 0.48, 0, 0], [s * 0.6, Math.cos(a) * 0.07, Math.sin(a) * 0.07], [s * 0.7, Math.cos(a) * 0.12, Math.sin(a) * 0.12]], 0.028, C[i % 3], 8)); } }
  return g;
}
export function makeCat() {   // 蹲坐的小橘猫 (方块)
  const f = std('#ff9f4a'), w = std('#fff6e6'), d = std('#e67f2c'), k = '#2b1c1c', g = G(bx(0.5, 0.62, 0.5, f, 0, 0.33, 0, 0.17), bx(0.3, 0.4, 0.08, w, 0, 0.32, 0.23, 0.035), ...[-0.13, 0.13].map(x => bx(0.17, 0.14, 0.24, w, x, 0.07, 0.24, 0.06)));
  const h = G(bx(0.68, 0.56, 0.52, f, 0, 0.26, 0, 0.16), bx(0.28, 0.16, 0.1, w, 0, 0.14, 0.24, 0.045), bx(0.07, 0.05, 0.05, '#ff7f9a', 0, 0.2, 0.295, 0.02), ...[-0.14, 0, 0.14].map(x => bx(0.06, 0.17, 0.05, d, x, 0.5, 0.2, 0.02)), ...[-1, 1].flatMap(s => { const e = mesh(new THREE.ConeGeometry(0.15, 0.24, 4), f); e.position.set(s * 0.22, 0.6, 0); e.rotation.y = Math.PI / 4; return [e, sph(0.062, k, s * 0.18, 0.28, 0.25, 1, 1.25, 0.4), sph(0.02, '#fff', s * 0.18 - 0.015, 0.31, 0.275)]; })); h.position.y = 0.6; g.add(h);
  const t = G(tube([[0, 0, 0], [0.25, 0.05, -0.05], [0.42, 0.25, -0.05], [0.4, 0.5, -0.05]], 0.07, d, 20)); t.position.set(0.15, 0.1, -0.15); g.add(t); g.userData = { h, t }; return g;
}
// 前爪纱布: 挂到方块狗的腿上
export function makeGauze() { const g = G(bx(0.33, 0.26, 0.35, '#ffffff', 0, -0.17, 0, 0.08)); for (let i = 0; i < 3; i++) { const l = bx(0.342, 0.018, 0.362, '#cfdcec', 0, -0.25 + i * 0.075, 0, 0.008); l.rotation.z = 0.1; g.add(l); } g.add(bx(0.1, 0.05, 0.02, '#ff9fb8', 0.02, -0.13, 0.18, 0.008), bx(0.05, 0.1, 0.02, '#ff9fb8', 0.02, -0.13, 0.181, 0.008)); return g; }
// 洗手池 + 水龙头 + 冲洗的手 (只有泡泡, 没有伤口)
export function makeSink() {
  const g = G(), BZ = -1.6, tile = std('#c9ecf3', { roughness: 0.35 });
  const wall = mesh(new THREE.PlaneGeometry(30, 14), std('#ffffff'), false, true); wall.position.set(0, 3, BZ - 0.06); g.add(wall);
  for (let i = -9; i < 10; i++) for (let j = 0; j < 7; j++) { const b = bx(0.86, 0.86, 0.06, (i * 5 + j * 3) % 11 === 0 ? '#ffd9e2' : tile, i * 0.92, j * 0.92 - 0.3, BZ, 0.03); b.castShadow = false; g.add(b); }
  g.add(bx(16, 0.3, 2.9, '#fff4e4', 0, -0.17, 0, 0.08));
  const wh = std('#ffffff', { roughness: 0.25 }), ch = std('#c3cddb', { metalness: 0.55, roughness: 0.22 }), X = 1.25;
  const ring = mesh(new THREE.TorusGeometry(1.25, 0.15, 18, 60), wh); ring.rotation.x = Math.PI / 2; ring.position.set(X, 0.04, 0.15); ring.scale.set(1.15, 0.85, 1); g.add(ring); const inn = cyl(1.2, 1.2, 0.03, '#dff0f7', X, 0.0, 0.15, 48); inn.scale.set(1.15, 1, 0.85); g.add(inn, cyl(0.12, 0.12, 0.03, ch, X, 0.02, 0.15));
  g.add(cyl(0.2, 0.24, 0.12, ch, X, 0.08, -1.12), tube([[X, 0.1, -1.12], [X, 1.5, -1.12], [X, 2.05, -0.8], [X, 2.1, -0.3], [X, 1.9, 0.08]], 0.12, ch), cyl(0.15, 0.15, 0.16, ch, X, 1.84, 0.12)); for (const s of [-1, 1]) g.add(cyl(0.07, 0.07, 0.3, ch, X + s * 0.62, 0.2, -1.1), sph(0.15, s < 0 ? '#ff8fa3' : '#6fb8f0', X + s * 0.62, 0.38, -1.1));
  const soap = G(bx(0.7, 0.07, 0.48, '#8fd0b0', 0, 0.04, 0, 0.03), bx(0.5, 0.17, 0.32, '#ffb0c8', 0, 0.15, 0, 0.08)); soap.position.set(3.35, 0, 0.1); g.add(soap);
  const wm = new THREE.MeshStandardMaterial({ color: '#a9defa', emissive: '#7cc8f5', emissiveIntensity: 0.25, transparent: true, opacity: 0.72, roughness: 0.1 }), up = cyl(0.1, 0.1, 1, wm, X, 1.3, 0.12), dn = [-0.18, 0, 0.2].map(x => cyl(0.05, 0.035, 1, wm, X + x, 0.5, 0.2)); g.add(up, ...dn); const drops = [...Array(16)].map(() => { const s = sph(0.045, wm); s.castShadow = false; g.add(s); return s; });
  // 手: 从左前方伸进来, 紫色袖口. 掌心朝下
  const sk = std('#ffe0c8', { roughness: 0.6, emissive: '#ffe0c8', emissiveIntensity: 0.1 }), H = G(sph(0.36, sk, 0, 0, 0, 1.1, 0.5, 0.95), ...[-0.24, -0.08, 0.08, 0.24].map((z, i) => { const f = mesh(new THREE.CapsuleGeometry(0.088, 0.34, 8, 16), sk); f.rotation.z = Math.PI / 2 - 0.12; f.position.set(0.47 - Math.abs(i - 1.4) * 0.045, -0.02, z); return f; }), (() => { const f = mesh(new THREE.CapsuleGeometry(0.095, 0.26, 8, 16), sk); f.rotation.set(0.9, 0, Math.PI / 2 - 0.3); f.position.set(0.14, -0.02, 0.38); return f; })()); const arm = mesh(new THREE.CapsuleGeometry(0.2, 0.7, 8, 20), sk); arm.rotation.z = Math.PI / 2; arm.position.set(-0.6, 0.02, 0); const sl = mesh(new THREE.CapsuleGeometry(0.34, 6, 8, 24), std('#c3a6f2')); sl.rotation.z = Math.PI / 2; sl.position.set(-4.1, 0, 0); const cu = mesh(new THREE.TorusGeometry(0.29, 0.085, 12, 30), std('#fff6ea')); cu.rotation.y = Math.PI / 2; cu.position.set(-0.86, 0, 0); H.add(arm, sl, cu); H.position.set(X - 0.05, 0.98, 0.14); g.add(H);
  const r = rng(14), foam = [...Array(46)].map((_, i) => { const a = r() * 6.283, q = Math.sqrt(r()), x = -0.05 + Math.cos(a) * q * 0.42, z = Math.sin(a) * q * 0.33, s = sph(0.07 + r() * 0.075, new THREE.MeshStandardMaterial({ color: i % 6 ? '#ffffff' : '#e3f3ff', roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.12 }), x, 0.17 * Math.sqrt(1 - q * q * 0.8) + 0.02, z); H.add(s); s.userData = { x, z, y: s.position.y, a: r() * 6 }; return s; });
  // foam: 泡沫量 0..1; water: 水流 0..1
  return { g, H, update(t, fo, wa) { H.position.y = 0.98 + 0.02 * Math.sin(t * 3); H.rotation.set(0.12 * Math.sin(t * 2.6), 0, 0.03 * Math.sin(t * 2)); foam.forEach((s, i) => { const u = s.userData, k = Math.max(0.001, Math.min(1, fo * 1.7 - (i / 46) * 0.7)); s.scale.setScalar(k * (1 + 0.1 * Math.sin(t * 5 + u.a))); s.position.set(u.x + 0.035 * Math.sin(t * 6 + u.a) + (1 - k) * u.x, u.y - (1 - k) * 0.22, u.z * (1.6 - 0.6 * k)); }); up.visible = wa > 0.02; up.position.y = 1.76 - 0.3; up.scale.set(wa, 0.62, wa); dn.forEach((d, i) => { d.visible = wa > 0.02; d.scale.set(wa * (1 + 0.2 * Math.sin(t * 17 + i)), 0.85, wa); d.position.y = 0.46; }); drops.forEach((d, i) => { const q = (t * 1.7 + i / 16) % 1, a = i * 2.4; d.visible = wa > 0.3; d.position.set(X + Math.cos(a) * (0.2 + q * 0.55), 1.15 + 0.9 * q * (0.9 - q * 1.5), 0.25 + Math.sin(a) * (0.1 + q * 0.35)); d.scale.setScalar(1 - 0.6 * q); }); } };
}
