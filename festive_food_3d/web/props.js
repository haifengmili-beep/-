// 食物和小道具 (全部程序建模; 礼盒是无品牌的城堡造型, 不画任何 logo 和包装文字)
import * as THREE from 'three';
import { std, mesh, box, rng } from './lib.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const glossy = (c, r = 0.45, o = {}) => std(c, { roughness: r, ...o });
const glow = (c, k = 0.3) => std(c, { emissive: new THREE.Color(c), emissiveIntensity: k });
const sph = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const s = mesh(new THREE.SphereGeometry(r, 24, 16), m); s.position.set(x, y, z); s.scale.set(sx, sy, sz); return s; };
const cyl = (a, b, h, m, x = 0, y = 0, z = 0, n = 28) => { const c = mesh(new THREE.CylinderGeometry(a, b, h, n), m); c.position.set(x, y, z); return c; };
const cone = (r, h, m, x = 0, y = 0, z = 0, n = 24) => { const c = mesh(new THREE.ConeGeometry(r, h, n), m); c.position.set(x, y, z); return c; };
const bx = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.04) => { const b = box(w, h, d, c, r); b.position.set(x, y, z); return b; };
const G = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat()); return g; };
const plate = (r = 0.62, c = '#ffffff', rim = '#f2b8c6') => { const t = mesh(new THREE.TorusGeometry(r, 0.03, 8, 40), std(rim)); t.rotation.x = Math.PI / 2; t.position.y = 0.075; return G(cyl(r, r * 0.72, 0.07, glossy(c, 0.35), 0, 0.035), t); };

export const make = {
  dumplings() {
    const g = G(plate(0.66)), m = glossy('#fff3dd', 0.5), e = glossy('#ffe7c2', 0.5);
    const put = (x, y, z, a) => { const d = G(sph(0.17, m, 0, 0, 0, 1.15, 0.72, 0.72)); for (let i = -2; i <= 2; i++) d.add(sph(0.05, e, i * 0.07, 0.115 - Math.abs(i) * 0.018, 0, 1, 1, 0.8)); d.position.set(x, y, z); d.rotation.y = a; g.add(d); };
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; put(Math.cos(a) * 0.38, 0.18, Math.sin(a) * 0.38, -a + 1.2); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.4; put(Math.cos(a) * 0.17, 0.38, Math.sin(a) * 0.17, a); }
    return g;
  },
  chicken() {
    const m = glossy('#d98a3d', 0.35), dk = glossy('#c47430', 0.35), w = std('#fff6ea'), g = G(plate(0.8, '#ffffff', '#ffd76a'), sph(0.42, m, 0, 0.4, 0, 1.25, 0.85, 1));
    g.add(sph(0.24, m, -0.42, 0.42, 0, 1, 0.9, 1.2));
    for (const s of [-1, 1]) {
      const l = G(sph(0.19, dk, 0, 0, 0, 1.5, 1, 1), cyl(0.04, 0.05, 0.26, w, 0.36, 0.02), sph(0.06, w, 0.5, 0.06, 0), sph(0.06, w, 0.5, -0.03, 0));
      l.children[1].rotation.z = Math.PI / 2; l.position.set(0.32, 0.42, s * 0.34); l.rotation.y = -s * 0.25; l.rotation.z = 0.25; g.add(l);
      g.add(sph(0.14, dk, -0.12, 0.42, s * 0.42, 1.5, 0.8, 0.6));
    }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.add(sph(0.075, std(i % 2 ? '#74c464' : '#ef5b6b'), Math.cos(a) * 0.66, 0.12, Math.sin(a) * 0.66, 1.2, 0.8, 1)); }
    return g;
  },
  grapes() {
    const g = new THREE.Group(), ms = ['#8a4fc0', '#7a3fb0', '#9c63d0'].map(c => glossy(c, 0.25)); let k = 0;
    [[-0.34, 1], [-0.2, 3], [-0.05, 4], [0.1, 4], [0.25, 3]].forEach(([x, n]) => { for (let l = 0; l < (n > 2 ? 2 : 1); l++) for (let i = 0; i < n - l; i++) g.add(sph(0.105, ms[k++ % 3], x + l * 0.05, 0.1 + l * 0.15, (i - (n - l - 1) / 2) * 0.17)); });
    const st = cyl(0.02, 0.025, 0.26, std('#8a6a3c'), 0.44, 0.24); st.rotation.z = -0.9; g.add(st, bx(0.2, 0.02, 0.16, '#74c464', 0.4, 0.33, 0.06, 0.01));
    return g;
  },
  fruit() {   // 果盘: 葡萄 + 苹果 + 橙子
    const gr = make.grapes(); gr.scale.setScalar(1.2); gr.position.set(-0.12, 0.1, 0.16);
    return G(plate(0.8, '#fff6ea', '#ffd76a'), gr, sph(0.2, glossy('#ef5b6b', 0.3), -0.3, 0.27, -0.36), cyl(0.015, 0.015, 0.12, std('#8a6a3c'), -0.3, 0.5, -0.36), sph(0.2, glossy('#ff9d3c', 0.5), 0.2, 0.27, -0.36));
  },
  fruitcake() {   // 切开的水果蛋糕, 切面上有葡萄干
    const g = G(plate(0.62)), c = std('#c98647'), top = std('#a8683a'), r = rng(8);
    g.add(bx(0.86, 0.44, 0.42, c, -0.05, 0.31, -0.08, 0.06), bx(0.88, 0.1, 0.44, top, -0.05, 0.54, -0.08, 0.05), bx(0.88, 0.05, 0.46, '#ffffff', -0.05, 0.6, -0.08, 0.02));
    for (let i = 0; i < 16; i++) g.add(sph(0.036, std(['#4a2540', '#5a2d3a', '#d9435a'][i % 5 === 4 ? 2 : i % 2]), -0.43 + r() * 0.76, 0.16 + r() * 0.3, 0.135, 1.2, 0.9, 0.7));
    const sl = G(bx(0.12, 0.44, 0.42, c, 0, 0, 0, 0.04)); for (let i = 0; i < 6; i++) sl.add(sph(0.036, std('#4a2540'), 0.065, -0.14 + r() * 0.3, -0.15 + r() * 0.3));
    sl.position.set(0.48, 0.15, 0.1); sl.rotation.z = 1.35; g.add(sl); return g;
  },
  cookies() {
    const g = G(plate(0.5)), r = rng(4);
    [[-0.18, 0.1, 0.1], [0.2, 0.1, 0.12], [0, 0.1, -0.2], [0.02, 0.2, 0.02]].forEach(([x, y, z]) => { const c = G(cyl(0.2, 0.2, 0.08, std('#8a5638'))); for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = r() * 0.14; c.add(sph(0.03, std('#3d2018'), Math.cos(a) * d, 0.045, Math.sin(a) * d)); } c.position.set(x, y, z); g.add(c); }); return g;
  },
  xmascake() {   // 圣诞树根蛋糕
    const ch = std('#6b3d28'), g = G(plate(0.7)); const l = cyl(0.24, 0.24, 0.95, ch, 0, 0.32); l.rotation.z = Math.PI / 2; g.add(l);
    for (const s of [-1, 1]) { const e = cyl(0.21, 0.21, 0.02, std('#f3d5a4'), s * 0.48, 0.32); e.rotation.z = Math.PI / 2; const e2 = cyl(0.1, 0.1, 0.03, ch, s * 0.485, 0.32); e2.rotation.z = Math.PI / 2; g.add(e, e2); }
    g.add(bx(0.7, 0.05, 0.2, '#ffffff', 0, 0.56, 0, 0.025), sph(0.06, glossy('#e2445c'), -0.1, 0.62, 0.02), sph(0.06, glossy('#e2445c'), 0.03, 0.62, -0.02), bx(0.16, 0.03, 0.08, '#4fae62', -0.22, 0.61, 0, 0.01), bx(0.16, 0.03, 0.08, '#4fae62', 0.16, 0.61, 0, 0.01)); return g;
  },
  castle() {   // 圣诞城堡礼盒 (通用造型, 无品牌)
    const red = std('#d9364f'), dk = std('#b92a43'), gold = std('#ffd76a', { metalness: 0.3, roughness: 0.4 }), w = std('#fff6ea');
    const g = G(bx(1.3, 0.72, 0.6, red, 0, 0.36, 0, 0.05), bx(1.36, 0.08, 0.66, gold, 0, 0.04, 0, 0.03), bx(1.34, 0.06, 0.64, gold, 0, 0.72, 0, 0.02));
    for (let i = 0; i < 6; i++) g.add(bx(0.13, 0.12, 0.6, red, -0.475 + i * 0.19, 0.8, 0, 0.02));
    for (const [x, h, r] of [[-0.62, 1.05, 0.19], [0.62, 1.05, 0.19], [0, 1.25, 0.24]]) { const z = x ? 0.12 : -0.05; g.add(cyl(r, r, h, x ? dk : red, x, h / 2, z), cyl(r + 0.03, r + 0.03, 0.06, gold, x, h, z), cone(r + 0.05, 0.4, std('#3f9a6a'), x, h + 0.23, z), sph(0.05, gold, x, h + 0.46, z), sph(r + 0.02, w, x, h + 0.05, z, 1, 0.25, 1)); }
    const arch = cyl(0.17, 0.17, 0.05, gold, 0, 0.36, 0.3); arch.rotation.x = Math.PI / 2; const door = cyl(0.13, 0.13, 0.06, w, 0, 0.36, 0.31); door.rotation.x = Math.PI / 2; g.add(arch, bx(0.34, 0.34, 0.05, gold, 0, 0.21, 0.3, 0.01), door, bx(0.26, 0.32, 0.06, w, 0, 0.2, 0.31, 0.01));
    for (const x of [-0.38, 0.38]) g.add(bx(0.13, 0.17, 0.03, glow('#ffe9a0', 0.6), x, 0.42, 0.3, 0.01), sph(0.05, gold, x, 0.2, 0.3));
    return g;
  },
  cocoa() { const m = std('#3b1d14', { roughness: 1 }), g = G(plate(0.6), cone(0.44, 0.42, m, 0, 0.27)), r = rng(6); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 0.2 + r() * 0.28; g.add(sph(0.05 + r() * 0.05, m, Math.cos(a) * d, 0.09 + (0.48 - d) * 0.5, Math.sin(a) * d, 1.2, 0.7, 1.2)); } return g; },
  choco(c = '#4a2418', hi = '#5e3122') { const m = glossy(c, 0.3), h = glossy(hi, 0.3), g = G(bx(1.0, 0.12, 0.7, m, 0, 0.06, 0, 0.03)); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.add(bx(0.21, 0.07, 0.19, h, -0.36 + i * 0.24, 0.14, -0.22 + j * 0.22, 0.03)); return g; },
  milkchoco() { return make.choco('#b57a4c', '#c98d5e'); },
  candy(c = '#ff8fb1', c2 = '#ffffff') { const m = glossy(c, 0.3), g = G(sph(0.14, m, 0, 0.14)); const s = mesh(new THREE.TorusGeometry(0.135, 0.025, 8, 24), std(c2)); s.position.y = 0.14; s.rotation.y = 0.5; g.add(s); for (const x of [-1, 1]) { const w = cone(0.1, 0.15, m, x * 0.2, 0.14, 0, 8); w.rotation.z = x * Math.PI / 2; g.add(w); } return g; },
  candies() { const g = new THREE.Group(); [[-0.5, 0.1, '#ff8fb1'], [-0.12, 0.34, '#7cc4f0'], [0.28, 0.12, '#ffd34d'], [0.55, -0.2, '#8fd27a'], [-0.3, -0.24, '#b28cff'], [0.1, -0.12, '#ff9d5c']].forEach(([x, z, c], i) => { const d = make.candy(c); d.position.set(x, 0, z); d.rotation.y = i * 1.1; g.add(d); }); return g; },
  gum() { const g = new THREE.Group(), w = glossy('#ffffff', 0.35), m = glossy('#c8f0de', 0.35); [[-0.2, 0.1], [0.05, 0.22], [0.16, -0.06], [-0.05, -0.12], [0.32, 0.14]].forEach(([x, z], i) => { const b = bx(0.18, 0.08, 0.12, i % 2 ? w : m, x, 0.04, z, 0.035); b.rotation.y = i * 0.9; g.add(b); }); return g; },
  pack() { return G(bx(0.46, 0.62, 0.12, '#5fc4a0', 0, 0, 0, 0.04), bx(0.47, 0.08, 0.13, '#ffffff', 0, 0.26, 0, 0.02), bx(0.47, 0.08, 0.13, '#ffffff', 0, -0.26, 0, 0.02), sph(0.12, std('#ffffff'), 0, 0, 0.05, 1, 1, 0.3)); },
  onion() { const m = glossy('#b5507e', 0.35), g = G(sph(0.3, m, 0, 0.27, 0, 1, 0.9, 1), cone(0.09, 0.22, m, 0, 0.6), cyl(0.05, 0.02, 0.05, std('#e9d9b0'), 0, 0.01)); for (let i = 0; i < 8; i++) { const t = mesh(new THREE.TorusGeometry(0.295, 0.008, 6, 40), std('#d98ab0')); t.position.y = 0.27; t.scale.y = 0.9; t.rotation.y = i * Math.PI / 8; g.add(t); } return g; },
  garlic() { const m = std('#fff8ee'), g = G(cone(0.08, 0.26, m, 0, 0.42)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.add(sph(0.13, m, Math.cos(a) * 0.1, 0.17, Math.sin(a) * 0.1, 0.9, 1.25, 0.9)); } return g; },
  scallion() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = G(cyl(0.035, 0.04, 0.4, std('#fbfff0'), 0, 0), cyl(0.03, 0.035, 0.75, std('#5fb35a'), 0, 0.55), sph(0.05, std('#fff8ee'), 0, -0.2)); s.rotation.z = -Math.PI / 2; s.rotation.y = (i - 1.5) * 0.09; s.position.set(-0.4, 0.05 + (i % 2) * 0.05, (i - 1.5) * 0.1); g.add(s); } return g; },
  board() { return G(bx(1.7, 0.08, 0.95, '#d9a066', 0, 0.04, 0, 0.04)); },
  soup() {
    const b = cyl(0.5, 0.3, 0.34, glossy('#ffffff', 0.3), 0, 0.19), s = cyl(0.45, 0.45, 0.03, glossy('#c9803f', 0.25), 0, 0.35), rim = mesh(new THREE.TorusGeometry(0.49, 0.03, 8, 40), std('#86bdf0')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.36; const g = G(b, s, rim), r = rng(3);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.add(bx(0.15, 0.1, 0.13, i % 2 ? '#8a4a2c' : '#ff9d3c', Math.cos(a) * 0.24, 0.38, Math.sin(a) * 0.24, 0.03)); }
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * 0.38; g.add(cyl(0.03, 0.03, 0.02, std('#5fb35a'), Math.cos(a) * d, 0.375, Math.sin(a) * d, 10)); } return g;
  },
  dogbowl() { const g = G(cyl(0.34, 0.44, 0.24, glossy('#7cc4f0', 0.4), 0, 0.12), cyl(0.29, 0.29, 0.03, std('#a8724e'), 0, 0.235)), r = rng(2); for (let i = 0; i < 22; i++) { const a = r() * 6.28, d = r() * 0.23; g.add(sph(0.05, std('#b9804f'), Math.cos(a) * d, 0.26, Math.sin(a) * d, 1, 0.8, 1)); } return g; },
  bone(m = std('#f5e6cc')) { const g = new THREE.Group(), c = cyl(0.055, 0.055, 0.6, m); c.rotation.z = Math.PI / 2; g.add(c); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(sph(0.085, m, x * 0.32, 0, z * 0.06)); return g; },
  ribs() { const g = new THREE.Group(), m = glossy('#a8552f', 0.4), w = std('#f5e6cc'); for (let i = 0; i < 3; i++) { const b = cyl(0.045, 0.045, 0.72, w, 0, 0.1, i * 0.19); b.rotation.z = Math.PI / 2; g.add(b, sph(0.12, m, -0.05, 0.1, i * 0.19, 1.6, 0.75, 0.8)); } return g; },
  broken(side = 1) {   // 半截骨头, 断口带尖刺
    const m = std('#f5e6cc'), in_ = std('#e8b9a0'), g = new THREE.Group(), c = cyl(0.1, 0.1, 0.62, m, -side * 0.31, 0); c.rotation.z = Math.PI / 2; g.add(c);
    for (const z of [-1, 1]) g.add(sph(0.15, m, -side * 0.66, 0, z * 0.1));
    const core = cyl(0.055, 0.055, 0.02, in_, side * 0.005, 0); core.rotation.z = Math.PI / 2; g.add(core);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, h = 0.12 + ((i * 37) % 5) * 0.045; const s = cone(0.042, h, m, side * h * 0.42, Math.cos(a) * 0.066, Math.sin(a) * 0.066, 6); s.rotation.z = -side * Math.PI / 2; g.add(s); } return g;
  },
  shard() { const s = cone(0.035, 0.24, std('#fff0d8'), 0, 0, 0, 5); return G(s); },
  meats() {
    const g = G(plate(0.86, '#ffffff', '#ffd76a')), pk = glossy('#f28a94', 0.4), fat = std('#fff0e6'), sa = glossy('#c43f45', 0.4);
    for (let i = 0; i < 5; i++) { const s = G(cyl(0.26, 0.26, 0.04, fat), cyl(0.235, 0.235, 0.05, pk), sph(0.05, fat, 0.06, 0.02, 0.03, 1.4, 0.3, 1)); s.position.set(-0.42 + i * 0.14, 0.13 + i * 0.03, -0.28); s.rotation.z = -0.25; g.add(s); }
    for (let i = 0; i < 7; i++) { const s = G(cyl(0.13, 0.13, 0.05, sa)); for (let k = 0; k < 5; k++) s.add(sph(0.025, fat, Math.cos(k * 1.9) * 0.07, 0.022, Math.sin(k * 1.9) * 0.07, 1, 0.4, 1)); s.position.set(-0.56 + i * 0.16, 0.12 + (i % 2) * 0.03, 0.42 - Math.abs(i - 3) * 0.05); s.rotation.x = 0.25; g.add(s); }
    for (let i = 0; i < 4; i++) { const s = new THREE.Group(); ['#e0697a', '#fff0e6', '#e0697a', '#fff0e6'].forEach((c, k) => s.add(bx(0.4, 0.05, 0.075, c, 0, 0, k * 0.075 - 0.11, 0.01))); s.position.set(-0.36 + i * 0.24, 0.13 + (i % 2) * 0.04, 0.08); s.rotation.set(0.1, 0.5, 0.1); g.add(s); }
    return g;
  },
  macadamia() { const m = glossy('#9a5f38', 0.3), g = G(sph(0.13, m, 0, 0.13)); const s = mesh(new THREE.TorusGeometry(0.128, 0.009, 6, 24, 2.2), std('#f8e6c4')); s.position.y = 0.135; s.rotation.z = 0.5; g.add(s); return g; },
  walnut(open) {
    const m = std(open ? '#d9a86c' : '#c08a52'), g = new THREE.Group(), r = rng(open ? 5 : 9);
    if (open) { const sh = mesh(new THREE.SphereGeometry(0.17, 20, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), std('#a8733f', { side: THREE.DoubleSide })); sh.position.y = 0.17; g.add(sh); for (let i = 0; i < 12; i++) g.add(sph(0.05, m, (i % 2 ? 1 : -1) * (0.03 + r() * 0.06), 0.15 + r() * 0.05, -0.11 + i * 0.02)); }
    else { g.add(sph(0.17, m, 0, 0.17, 0, 1, 0.95, 1.1)); const s = mesh(new THREE.TorusGeometry(0.172, 0.016, 6, 28), std('#a8733f')); s.position.y = 0.17; g.add(s); for (let i = 0; i < 22; i++) { const a = r() * 6.28, b = Math.acos(2 * r() - 1); g.add(sph(0.03, std('#b57f48'), Math.sin(b) * Math.cos(a) * 0.155, 0.17 + Math.cos(b) * 0.148, Math.sin(b) * Math.sin(a) * 0.17)); } }
    return g;
  },
  nuts() {
    const g = G(plate(0.8, '#fff6ea', '#a98fdc')); [[-0.42, 0.2], [-0.25, 0.42], [-0.5, -0.1], [-0.2, 0.12], [-0.3, -0.25], [-0.02, 0.32], [-0.05, -0.05]].forEach(([x, z], i) => { const n = make.macadamia(); n.position.set(x, 0.07, z); n.rotation.y = i * 1.3; g.add(n); });
    const t = make.macadamia(); t.position.set(-0.24, 0.27, 0.12); g.add(t);
    [[0.3, 0.28, 1], [0.5, -0.05, 0], [0.22, -0.22, 0], [0.12, -0.5, 1]].forEach(([x, z, o], i) => { const n = make.walnut(o); n.position.set(x, 0.07, z); n.rotation.y = i * 1.7; g.add(n); }); return g;
  },
  wine() { const gl = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false }); const g = G(cyl(0.2, 0.2, 0.025, gl, 0, 0.012), cyl(0.02, 0.02, 0.34, gl, 0, 0.19), sph(0.16, glossy('#a3173a', 0.2, { emissive: new THREE.Color('#8a1030'), emissiveIntensity: 0.4 }), 0, 0.53, 0, 1.05, 0.9, 1.05)); const b = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 28, 1, true), gl); b.position.y = 0.6; g.add(b); return g; },
  date() { const m = glossy('#8f2a26', 0.35), w = std('#d9a86c'), g = G(sph(0.13, m, 0, 0.12, 0, 1.55, 1, 1)); for (let i = 0; i < 7; i++) g.add(sph(0.05, w, -0.12 + i * 0.04, 0.215, (i % 2 ? 1 : -1) * 0.025)); return g; },
  dates() { const g = G(plate(0.7)); [[-0.32, 0.22, 0], [0.08, 0.34, 0], [0.42, 0.12, 0], [-0.38, -0.14, 0], [0, -0.02, 0], [0.3, -0.26, 0], [-0.1, -0.38, 0], [-0.14, 0.12, 1], [0.18, -0.08, 1]].forEach(([x, z, l], i) => { const d = make.date(); d.position.set(x, 0.06 + l * 0.19, z); d.rotation.y = i * 0.8; g.add(d); }); return g; },
  wrapper() { const m = std('#d9364f', { side: THREE.DoubleSide, flatShading: true, roughness: 0.4, metalness: 0.2 }), r = rng(14), mk = (w, d) => { const p = new THREE.PlaneGeometry(w, d, 9, 7), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, r() * 0.14); p.computeVertexNormals(); const s = mesh(p, m); s.rotation.x = -Math.PI / 2; return s; }; const a = mk(1.1, 0.8), b = mk(0.6, 0.5); b.material = std('#ffd76a', { side: THREE.DoubleSide, flatShading: true, metalness: 0.4, roughness: 0.35 }); a.position.y = 0.03; b.position.set(0.55, 0.05, 0.35); b.rotation.z = 0.6; const g = G(a, b); for (let i = 0; i < 6; i++) g.add(bx(0.06, 0.03, 0.05, '#5e3122', -0.3 + r() * 1.1, 0.02, 0.35 + r() * 0.3, 0.01)); return g; },
  phone() { return G(bx(0.16, 0.34, 0.04, '#42263f', 0, 0, 0, 0.03), bx(0.13, 0.28, 0.02, glow('#9fd0f5', 0.5), 0, 0, 0.015, 0.01)); },
  biscuit() { const b = make.bone(std('#dba05c')); b.scale.set(0.8, 1, 1); return b; },
  chopmeat() { const c = std('#a8552f'), g = new THREE.Group(); for (const x of [-0.035, 0.035]) { const s = cyl(0.014, 0.02, 0.85, std('#8a4a2c'), x, 0, 0.42, 8); s.rotation.x = Math.PI / 2; g.add(s); } g.add(bx(0.24, 0.16, 0.2, c, 0, 0, 0.86, 0.05), bx(0.24, 0.05, 0.2, '#fff0e6', 0, 0.06, 0.86, 0.02)); return g; },
  clock() { const f = cyl(0.42, 0.42, 0.12, std('#ffffff')), r = mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 40), std('#ffb03a')); f.rotation.x = Math.PI / 2; const g = G(f, r); for (let i = 0; i < 12; i++) g.add(bx(0.03, i % 3 ? 0.05 : 0.1, 0.02, '#8464c4', Math.sin(i * Math.PI / 6) * 0.33, Math.cos(i * Math.PI / 6) * 0.33, 0.065, 0.005)); for (const [l, c] of [[0.2, '#42263f'], [0.29, '#e2445c']]) { const h = new THREE.Group(); h.add(bx(0.035, l, 0.02, c, 0, l / 2, 0.08, 0.008)); g.add(h); } g.userData.hands = g.children.slice(-2); return g; },
  scale() { return G(bx(0.9, 0.2, 0.6, '#7cc4f0', 0, 0.1, 0, 0.06), bx(0.36, 0.13, 0.02, glow('#fff0b8', 0.4), 0, 0.1, 0.3, 0.01), cyl(0.05, 0.05, 0.14, std('#ffffff'), 0, 0.26), cyl(0.42, 0.34, 0.06, std('#ffffff'), 0, 0.35)); },
  bottle() { return G(cyl(0.3, 0.3, 0.66, glossy('#c98a4a', 0.3), 0, 0.33), cyl(0.16, 0.28, 0.14, glossy('#c98a4a', 0.3), 0, 0.72), cyl(0.17, 0.17, 0.16, std('#ffffff'), 0, 0.86), cyl(0.31, 0.31, 0.34, std('#fff6ea'), 0, 0.32)); },
  hospital() { const g = G(bx(1.7, 1.15, 1.0, '#ffffff', 0, 0.575, 0, 0.06), bx(1.85, 0.16, 1.15, '#5fc4a0', 0, 1.2, 0, 0.05), bx(0.4, 0.62, 0.05, '#7cc4f0', 0, 0.32, 0.5, 0.02), bx(0.7, 0.62, 0.3, '#fff6ea', 0, 1.55, 0.2, 0.05), bx(0.4, 0.13, 0.05, glow('#e2445c'), 0, 1.55, 0.37, 0.01), bx(0.13, 0.4, 0.05, glow('#e2445c'), 0, 1.55, 0.37, 0.01), bx(0.8, 0.08, 0.35, '#5fc4a0', 0, 0.74, 0.62, 0.02)); for (const x of [-0.56, 0.56]) g.add(bx(0.34, 0.34, 0.05, glow('#ffe9a0', 0.5), x, 0.62, 0.5, 0.03)); return g; },
  coffeeTable() { const g = G(bx(3.0, 0.14, 1.4, '#c98a56', 0, 0.75, 0, 0.06), bx(2.7, 0.06, 1.15, '#b57845', 0, 0.3, 0, 0.03)); for (const x of [-1.3, 1.3]) for (const z of [-0.52, 0.52]) g.add(bx(0.14, 0.7, 0.14, '#b57845', x, 0.35, z, 0.04)); return g; },   // 桌面 y = 0.82
  diningTable() { const g = G(bx(4.4, 0.14, 1.7, '#c98a56', 0, 1.0, 0, 0.06), bx(1.1, 0.02, 1.74, '#d9364f', 0, 1.075, 0, 0.005), bx(1.1, 0.4, 0.02, '#d9364f', 0, 0.88, 0.87, 0.005)); for (const x of [-0.45, 0.45]) g.add(bx(0.05, 0.022, 1.75, '#ffd76a', x, 1.076, 0, 0.005)); for (const x of [-2, 2]) for (const z of [-0.68, 0.68]) g.add(bx(0.17, 0.95, 0.17, '#b57845', x, 0.47, z, 0.04)); return g; },   // 桌面 y = 1.08
  pedestal() { return G(cyl(0.72, 0.8, 0.3, std('#fff6ea'), 0, 0.15), cyl(0.74, 0.74, 0.05, std('#ffb9c8'), 0, 0.3)); },
  disc() { return G(cyl(0.62, 0.62, 0.08, std('#ffffff'), 0, -0.04)); },
};
export { V, sph, cyl, bx, G, glow };
