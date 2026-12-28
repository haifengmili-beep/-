// 小道具, 全部程序建模, 无 logo 无文字
import * as THREE from 'three';
import { std, mesh, box } from './lib.js';
export const glow = (c, k = 0.3) => std(c, { emissive: new THREE.Color(c), emissiveIntensity: k });
export const sph = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const s = mesh(new THREE.SphereGeometry(r, 24, 16), typeof m === 'string' ? std(m) : m); s.position.set(x, y, z); s.scale.set(sx, sy, sz); return s; };
export const cyl = (a, b, h, m, x = 0, y = 0, z = 0, n = 32) => { const c = mesh(new THREE.CylinderGeometry(a, b, h, n), typeof m === 'string' ? std(m) : m); c.position.set(x, y, z); return c; };
export const bx = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.04) => { const b = box(w, h, d, c, r); b.position.set(x, y, z); return b; };
export const G = (...kids) => { const g = new THREE.Group(); if (kids.length) g.add(...kids.flat()); return g; };
const torus = (R, r, m, y = 0) => { const t = mesh(new THREE.TorusGeometry(R, r, 16, 48), typeof m === 'string' ? std(m) : m); t.rotation.x = Math.PI / 2; t.position.y = y; return t; };
export function makeBed(c = '#f58fae', c2 = '#fff0dc') { const g = G(cyl(1.4, 1.45, 0.16, c, 0, 0.08), cyl(1.25, 1.25, 0.12, c2, 0, 0.17), torus(1.32, 0.2, c, 0.24)); g.children[2].scale.z = 1.1; return g; }
export function makePumpkin() {   // 南瓜灯小桶
  const o = '#ff9a2e', g = G(cyl(0.34, 0.26, 0.5, o, 0, 0.28)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.add(sph(0.17, i % 2 ? o : '#ffab49', Math.cos(a) * 0.22, 0.29, Math.sin(a) * 0.22, 0.95, 1.55, 0.95)); }
  g.add(torus(0.31, 0.035, '#e87e18', 0.55), cyl(0.28, 0.28, 0.02, '#8a4a1a', 0, 0.54)); const ink = '#4a2510'; for (const s of [-1, 1]) { const e = bx(0.11, 0.11, 0.05, ink, s * 0.13, 0.38, 0.37, 0.02); e.rotation.z = Math.PI / 4; g.add(e); } g.add(bx(0.26, 0.06, 0.05, ink, 0, 0.21, 0.375, 0.02), bx(0.06, 0.06, 0.05, '#ffab49', 0.04, 0.235, 0.385, 0.01));
  const h = mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 32, Math.PI), std('#4a3a48')); h.position.y = 0.54; g.add(h); return g;
}
export function makeBook() {   // 打开的立体书: 弹出小房子和树
  const g = G(); for (const s of [-1, 1]) { const p = bx(0.52, 0.05, 0.62, '#ff7f9f', s * 0.255, 0, 0, 0.015), q = bx(0.48, 0.05, 0.57, '#fffaf0', s * 0.24, 0.03, 0, 0.012); const w = G(p, q); w.rotation.z = s * 0.16; g.add(w); }
  const pop = G(bx(0.26, 0.24, 0.1, '#ffe08a', 0, 0.2, -0.04, 0.02), bx(0.08, 0.12, 0.11, '#c98a56', 0, 0.14, -0.035, 0.01), sph(0.12, '#6fcf7a', 0.27, 0.3, -0.05, 1, 1.2, 0.4), bx(0.04, 0.16, 0.04, '#b57845', 0.27, 0.13, -0.05, 0.01), sph(0.09, '#ffd34d', -0.26, 0.42, -0.05, 1, 1, 0.3), bx(0.02, 0.32, 0.02, '#ffffff', -0.26, 0.2, -0.05, 0.005)); const r = mesh(new THREE.ConeGeometry(0.22, 0.16, 4), std('#f0607f')); r.rotation.y = Math.PI / 4; r.scale.z = 0.5; r.position.set(0, 0.39, -0.04); pop.add(r); g.add(pop); g.userData.pop = pop; return g;
}
export function makeCar() { const g = G(bx(0.9, 0.22, 0.42, '#f04a55', 0, 0.2, 0, 0.08), bx(0.5, 0.22, 0.36, '#f04a55', -0.04, 0.4, 0, 0.08), bx(0.42, 0.13, 0.38, '#c5ebff', -0.04, 0.41, 0, 0.03), bx(0.06, 0.08, 0.3, '#ffe27a', 0.44, 0.22, 0, 0.02)); g.userData.w = []; for (const x of [-0.27, 0.27]) for (const z of [-0.2, 0.2]) { const w = cyl(0.12, 0.12, 0.08, '#3a3444', x, 0.12, z, 20); w.rotation.x = Math.PI / 2; g.add(w, bx(0.08, 0.08, 0.1, '#ffffff', x, 0.12, z, 0.02)); } return g; }
export const makeBall = () => G(sph(0.17, '#f0444f'), torus(0.168, 0.018, '#ffffff'));
export const makeTreat = () => G(bx(0.2, 0.09, 0.09, '#d08a4a', 0, 0, 0, 0.03), ...[-1, 1].flatMap(x => [-1, 1].map(y => sph(0.06, '#d08a4a', x * 0.1, y * 0.045, 0))));
export const makeClip = () => G(bx(0.46, 0.6, 0.04, '#c98a56', 0, 0, 0, 0.03), bx(0.38, 0.5, 0.03, '#ffffff', 0, -0.02, 0.02, 0.01), bx(0.18, 0.08, 0.06, '#8a94a8', 0, 0.28, 0.02, 0.02), ...[0.12, 0.02, -0.08, -0.18].map((y, i) => bx(0.26 - (i % 2) * 0.08, 0.025, 0.01, '#b9c2d2', -(i % 2) * 0.04, y, 0.04, 0.004)));
export function makeFence() { const g = G(); for (let i = 0; i < 8; i++) g.add(bx(0.09, 1.0, 0.09, '#ffffff', 0, 0.5, -1.4 + i * 0.4, 0.035)); g.add(bx(0.07, 0.1, 3.0, '#ffffff', 0, 0.24, 0, 0.03), bx(0.07, 0.1, 3.0, '#ffffff', 0, 0.84, 0, 0.03)); return g; }
export const makeBowl = () => { const g = G(cyl(0.3, 0.36, 0.2, '#7cb8f0', 0, 0.1), cyl(0.25, 0.25, 0.02, '#5a9ad8', 0, 0.2)); for (let i = 0; i < 9; i++) g.add(bx(0.1, 0.09, 0.1, i % 2 ? '#d99a5b' : '#c07a3e', 0.13 * Math.cos(i * 0.8), 0.23, 0.13 * Math.sin(i * 0.8), 0.03)); return g; };
export function makeLemon() { const m = std('#ffdf3a', { roughness: 0.5 }); const g = G(sph(0.36, m, 0, 0, 0, 1.25, 0.95, 0.95), sph(0.1, m, 0.45, 0, 0, 1.3, 0.9, 0.9), sph(0.09, m, -0.45, 0, 0, 1, 1, 1)); const l = sph(0.16, '#6cc25a', -0.42, 0.2, 0, 1.4, 0.4, 0.7); l.rotation.z = 0.5; g.add(l); return g; }
