// 小道具和配角 (兔子 / 老鼠), 全部程序建模, 无 logo 无文字
import * as THREE from 'three';
import { std, mesh, box, rng } from './lib.js';

export const glow = (c, k = 0.3) => std(c, { emissive: new THREE.Color(c), emissiveIntensity: k });
export const sph = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const s = mesh(new THREE.SphereGeometry(r, 24, 16), typeof m === 'string' ? std(m) : m); s.position.set(x, y, z); s.scale.set(sx, sy, sz); return s; };
export const cyl = (a, b, h, m, x = 0, y = 0, z = 0, n = 32) => { const c = mesh(new THREE.CylinderGeometry(a, b, h, n), typeof m === 'string' ? std(m) : m); c.position.set(x, y, z); return c; };
export const bx = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.04) => { const b = box(w, h, d, c, r); b.position.set(x, y, z); return b; };
export const G = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat()); return g; };
const torus = (R, r, m, y = 0) => { const t = mesh(new THREE.TorusGeometry(R, r, 16, 64), typeof m === 'string' ? std(m) : m); t.rotation.x = Math.PI / 2; t.position.y = y; return t; };

// 圆形狗窝 (灰色软边 + 浅色垫子), 半径 1.45
export function makeBed(c = '#a7abc0', c2 = '#e9e4ee') {
  const g = G(cyl(1.4, 1.45, 0.16, c, 0, 0.08), cyl(1.25, 1.25, 0.12, c2, 0, 0.17), torus(1.32, 0.2, c, 0.24));
  g.children[2].scale.z = 1.1; const r = rng(3);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.9; g.add(sph(0.05, '#ffffff', Math.cos(a) * d, 0.225, Math.sin(a) * d, 1, 0.25, 1)); }
  return g;
}
// 三角小窝: 开口朝 +z, 没有门. 里面有软垫 + 格纹毯子 + 玩具, 门口一串小灯
export function makeTent(tex) {
  const g = new THREE.Group(), A = Math.atan2(1.75, 2.9), LEN = Math.hypot(1.75, 2.9) + 0.35, cl = std('#fff0dc'), bk = std('#f3dcc6', { side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const p = bx(0.09, LEN, 2.3, cl, s * 0.86, 1.5, 0, 0.03); p.rotation.z = s * A; g.add(p); for (const z of [-1.12, 1.12]) { const q = cyl(0.05, 0.05, LEN + 0.5, '#c98a56', s * 0.8, 1.68, z); q.rotation.z = s * A; g.add(q); } }
  const sh = new THREE.Shape(); sh.moveTo(-1.75, 0); sh.lineTo(1.75, 0); sh.lineTo(0, 2.95); const b = mesh(new THREE.ShapeGeometry(sh), bk); b.position.z = -1.05; g.add(b);
  g.add(bx(3.0, 0.24, 2.5, '#c9b3ee', 0, 0.12, 0.15, 0.11)); const m = std('#ffffff', { map: tex }); g.add(bx(2.3, 0.08, 1.9, m, 0, 0.26, 0.35, 0.03)); const f = bx(2.3, 0.05, 0.4, m, 0, 0.13, 1.45, 0.02); f.rotation.x = 0.9; g.add(f);
  const lights = []; for (let i = 0; i <= 12; i++) { const u = i / 12, s = u < 0.5 ? -1 : 1, v = Math.abs(u - 0.5) * 2, o = sph(0.07, glow(['#ffd34d', '#ff9fb8', '#bfe2ff'][i % 3], 0.9), s * (0.06 + v * 1.68), 2.86 - v * 2.55, 1.24); o.castShadow = false; g.add(o); lights.push(o); }
  g.userData.lights = lights; return g;
}
export function makeBone(c = '#fff1dc') { return G(cyl(0.075, 0.075, 0.5, c, 0, 0), ...[-1, 1].flatMap(y => [-1, 1].map(x => sph(0.105, c, x * 0.08, y * 0.27, 0)))); }
// 浴室: 瓷砖墙 + 白浴缸 (朝镜头的一边低一点, 看得见狗)
export function makeBath() {
  const g = new THREE.Group(), r = rng(9); g.add(bx(30, 0.1, 14, '#e8dff5', 0, -0.05, 0, 0.01)); const w = mesh(new THREE.PlaneGeometry(30, 12), std('#a9c4e6'), false, true); w.position.set(0, 5, -2.6); g.add(w);
  for (let i = 0; i < 18; i++) for (let j = 0; j < 8; j++) { const t = bx(0.8, 0.8, 0.05, ['#c3d8f2', '#b8d0ee', '#cde0f6', '#d7cdf2'][Math.floor(r() * 3.3)], -7.4 + i * 0.86, 0.45 + j * 0.86, -2.57, 0.03); t.castShadow = false; g.add(t); }
  const m = std('#ffffff', { roughness: 0.35 }), T = new THREE.Group(); T.position.set(1.7, 0, 0); g.add(T);
  T.add(bx(4.3, 0.3, 2.2, m, 0, 0.35, 0, 0.14), bx(4.3, 0.95, 0.26, m, 0, 0.72, 1.05, 0.12), bx(4.3, 1.35, 0.26, m, 0, 0.95, -1.05, 0.12), bx(0.28, 1.35, 2.3, m, -2.1, 0.95, 0, 0.12), bx(0.28, 1.35, 2.3, m, 2.1, 0.95, 0, 0.12), bx(4.55, 0.14, 0.4, m, 0, 1.2, 1.05, 0.07));
  for (const x of [-1.7, 1.7]) for (const z of [-0.8, 0.8]) T.add(sph(0.17, '#ffd76a', x, 0.15, z));
  const mt = std('#d5dbe8', { metalness: 0.4, roughness: 0.3 }); T.add(cyl(0.06, 0.06, 1.0, mt, 1.7, 2.0, -1.1), bx(0.12, 0.12, 0.7, mt, 1.7, 2.45, -0.8, 0.05), sph(0.09, '#ff8fab', 1.45, 1.85, -1.05), sph(0.09, '#7cc4f0', 1.95, 1.85, -1.05));
  const duck = G(sph(0.2, '#ffd93b', 0, 0.12, 0, 1.2, 0.85, 1), sph(0.14, '#ffd93b', 0.13, 0.34, 0), bx(0.12, 0.05, 0.1, '#ff9d2e', 0.28, 0.32, 0, 0.02), sph(0.025, '#2b1c1c', 0.21, 0.38, 0.1)); duck.position.set(-1.75, 1.26, 1.05); T.add(duck); g.userData.duck = duck;
  return g;
}
// 大床: 只露出床沿和垂下来的被子, 床底够高, 小狗躲得进去
export function makeBigBed(tex) {
  const g = new THREE.Group(), m = std('#ffffff', { map: tex }); g.add(bx(6.4, 0.26, 3.4, '#c98a56', 0, 1.86, 0, 0.06), bx(6.3, 0.6, 3.3, '#fff6ea', 0, 2.25, 0, 0.16), bx(6.5, 0.24, 3.5, m, 0, 2.6, 0.02, 0.1)); for (let i = 0; i < 10; i++) { const h = 0.98 + 0.06 * (i % 2); g.add(bx(0.66, h, 0.08, m, -2.95 + i * 0.655, 2.6 - h / 2, 1.78 + (i % 2) * 0.03, 0.03)); }
  for (const x of [-3.0, 3.0]) for (const z of [-1.5, 1.5]) g.add(bx(0.26, 1.8, 0.26, '#b57845', x, 0.9, z, 0.05)); return g;
}

export const make = {
  phone() { return G(bx(0.2, 0.38, 0.05, '#42263f', 0, 0, 0, 0.03), bx(0.17, 0.32, 0.02, glow('#9fd0f5', 0.6), 0, 0, 0.02, 0.01), sph(0.022, glow('#ff4050', 1), 0.05, 0.12, 0.03)); },
  table() { const g = G(cyl(0.62, 0.62, 0.1, '#c98a56', 0, 0.82), cyl(0.07, 0.07, 0.8, '#b57845', 0, 0.42), cyl(0.36, 0.4, 0.06, '#b57845', 0, 0.03), cyl(0.12, 0.1, 0.22, '#ffb9c8', 0.18, 0.98, 0.1)); const h = torus(0.07, 0.022, '#ffb9c8', 0.98); h.rotation.x = 0; h.position.set(0.31, 0.98, 0.1); g.add(h, bx(0.36, 0.08, 0.26, '#7cc4f0', -0.2, 0.91, 0, 0.02), bx(0.32, 0.07, 0.24, '#ffd36a', -0.19, 0.985, 0.01, 0.02)); return g; },
  hospital() { const red = glow('#e2445c', 0.4), g = G(bx(1.7, 1.15, 1.0, '#ffffff', 0, 0.575, 0, 0.06), bx(1.85, 0.16, 1.15, '#5fc4a0', 0, 1.2, 0, 0.05), bx(0.4, 0.62, 0.05, '#7cc4f0', 0, 0.32, 0.5, 0.02), bx(0.7, 0.62, 0.3, '#fff6ea', 0, 1.55, 0.2, 0.05), bx(0.4, 0.13, 0.05, red, 0, 1.55, 0.37, 0.01), bx(0.13, 0.4, 0.05, red, 0, 1.55, 0.37, 0.01), bx(0.8, 0.08, 0.35, '#5fc4a0', 0, 0.74, 0.62, 0.02)); for (const x of [-0.56, 0.56]) g.add(bx(0.34, 0.34, 0.05, glow('#ffe9a0', 0.5), x, 0.62, 0.5, 0.03)); return g; },
  ball() { return G(sph(0.24, '#ff8fab'), torus(0.24, 0.03, '#ffffff')); },
  bone: () => makeBone(), toyBone: () => makeBone('#ffd76a'),
  coffee() { return G(bx(1.9, 0.12, 1.0, '#c98a56', 0, 0.72, 0, 0.05), ...[-0.78, 0.78].flatMap(x => [-0.36, 0.36].map(z => bx(0.11, 0.68, 0.11, '#b57845', x, 0.34, z, 0.03)))); },
  bowl() { const g = G(cyl(0.3, 0.22, 0.18, '#ff9fb8', 0, 0.09)); for (let i = 0; i < 7; i++) g.add(bx(0.11, 0.09, 0.11, i % 2 ? '#d99a5b' : '#c7834a', 0.14 * Math.cos(i * 0.9), 0.2, 0.14 * Math.sin(i * 0.9), 0.03)); return g; },
  treat: () => bx(0.13, 0.1, 0.13, '#c7834a', 0, 0, 0, 0.04),
  remote: () => G(bx(0.13, 0.05, 0.36, '#5a4f7c', 0, 0, 0, 0.02), sph(0.03, glow('#ff6b81', 0.8), 0, 0.03, -0.1)),
};
