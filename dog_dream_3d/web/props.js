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
export function makeRabbit() {   // 圆滚滚小白兔, 面朝 +z
  const w = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.12 }), pk = std('#ffb9c8'), dk = std('#2b1c1c');
  const b = G(bx(0.62, 0.56, 0.74, w, 0, 0.42, -0.1, 0.22), sph(0.15, w, 0, 0.46, -0.52)); const root = G(b);
  const h = new THREE.Group(); h.position.set(0, 0.7, 0.26); b.add(h); h.add(bx(0.54, 0.46, 0.46, w, 0, 0.16, 0.02, 0.18), bx(0.09, 0.06, 0.05, pk, 0, 0.14, 0.26, 0.02));
  for (const s of [-1, 1]) h.add(bx(0.09, 0.14, 0.03, dk, s * 0.15, 0.22, 0.25, 0.03), bx(0.035, 0.035, 0.02, '#ffffff', s * 0.15 - 0.015, 0.255, 0.27, 0.01), bx(0.1, 0.05, 0.02, '#ffc2d0', s * 0.2, 0.11, 0.245, 0.02));
  const ears = [-1, 1].map(s => { const e = G(bx(0.15, 0.56, 0.1, w, 0, 0.28, 0, 0.06), bx(0.08, 0.4, 0.03, pk, 0, 0.27, 0.045, 0.02)); e.position.set(s * 0.13, 0.34, 0); h.add(e); return e; });
  const legs = [[-0.18, 0.2, 0.2], [0.18, 0.2, 0.2], [-0.2, 0.2, -0.3], [0.2, 0.2, -0.3]].map(([x, y, z], i) => { const l = G(bx(0.17, 0.2, i > 1 ? 0.34 : 0.2, w, 0, -0.1, 0.03, 0.07)); l.position.set(x, y, z); b.add(l); return l; });
  return { root, update(t) { const u = (t * 1.9) % 1, j = Math.sin(Math.PI * u); b.position.y = 0.75 * j; b.rotation.x = -0.35 * Math.cos(Math.PI * u); ears.forEach((e, i) => { e.rotation.x = -0.45 - 0.5 * Math.cos(Math.PI * u); e.rotation.z = (i ? -1 : 1) * 0.12; }); legs.forEach((l, i) => { l.rotation.x = (i > 1 ? 1 : -1) * 0.8 * j; }); } };
}
export function makeMouse(c = '#ffffff', c2 = '#ffb9c8') {   // 圆耳小鼠, 面朝 +z
  const m = std(c), pk = std(c2), dk = std('#2b1c1c'), b = G(bx(0.4, 0.34, 0.6, m, 0, 0.22, -0.1, 0.15)), root = G(b), h = new THREE.Group(); h.position.set(0, 0.3, 0.2); b.add(h);
  h.add(bx(0.36, 0.3, 0.34, m, 0, 0.04, 0.06, 0.13), bx(0.18, 0.14, 0.16, m, 0, -0.02, 0.25, 0.06), sph(0.04, pk, 0, 0.0, 0.34));
  for (const s of [-1, 1]) { const e = cyl(0.14, 0.14, 0.05, m, s * 0.17, 0.24, 0.02), i = cyl(0.09, 0.09, 0.06, pk, s * 0.17, 0.24, 0.03); e.rotation.x = i.rotation.x = Math.PI / 2; h.add(e, i); }
  const open = [-1, 1].map(s => { const e = G(bx(0.06, 0.09, 0.02, dk, 0, 0, 0, 0.02), bx(0.022, 0.022, 0.01, '#ffffff', -0.01, 0.022, 0.012, 0.004)); e.position.set(s * 0.1, 0.09, 0.235); h.add(e); return e; });
  const shut = [-1, 1].map(s => { const e = bx(0.09, 0.02, 0.02, dk, s * 0.1, 0.07, 0.235, 0.006); h.add(e); return e; });
  const tail = []; let p = b; for (let i = 0; i < 6; i++) { const s = new THREE.Group(); s.position.set(0, i ? 0 : 0.14, i ? -0.11 : -0.38); s.add(bx(0.05, 0.05, 0.14, pk, 0, 0, -0.06, 0.02)); p.add(s); p = s; tail.push(s); }
  const legs = [[-0.13, 0.22], [0.13, 0.22], [-0.14, -0.28], [0.14, -0.28]].map(([x, z]) => { const l = G(bx(0.1, 0.12, 0.14, pk, 0, -0.05, 0.02, 0.04)); l.position.set(x, 0.1, z); b.add(l); return l; });
  return { root, update(t, o = {}) { const run = o.sleep ? 0 : 1; open.forEach(e => e.visible = !o.sleep); shut.forEach(e => e.visible = !!o.sleep); b.position.y = run * 0.03 * Math.abs(Math.sin(t * 18)) - (o.sleep ? 0.03 : 0); b.scale.y = 1 + (o.sleep ? 0.05 * Math.sin(t * 2.4) : 0); h.rotation.set(o.sleep ? 0.25 : 0, 0, o.sleep ? 0.12 : 0.05 * Math.sin(t * 9)); legs.forEach((l, i) => { l.rotation.x = run ? 0.8 * Math.sin(t * 24 + (i % 3 ? Math.PI : 0)) : 0.25 * (o.tw || 0) * Math.sin(t * 20 + i); }); tail.forEach((s, i) => { s.rotation.y = (o.sleep ? 0.35 : 0.22) * Math.sin(t * (o.sleep ? 1.2 : 10) - i * 0.7) + (o.sleep ? 0.3 : 0); }); } };
}
// 迷宫: 9x7 字符图, S 起点 E 终点; 路线用 BFS 求出, 三维迷宫和梦泡里的平面图共用
export const MAZE = ['###########', '#S..#.....#', '###.#.###.#', '#...#.#...#', '#.###.#.###', '#.....#..E#', '###########'];
export const PATH = (() => {
  const R = MAZE.length, C = MAZE[0].length, at = (r, c) => MAZE[r][c]; let s; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (at(r, c) === 'S') s = [r, c];
  const q = [s], prev = { [s]: null }; while (q.length) { const [r, c] = q.shift(); if (at(r, c) === 'E') { const out = []; let k = [r, c]; while (k) { out.unshift(k); k = prev[k]; } return out; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [r + a, c + b]; if (at(...n) !== '#' && !(n in prev)) { prev[n] = [r, c]; q.push(n); } } }
})();
export const pathAt = u => { const n = PATH.length - 1, x = Math.max(0, Math.min(0.9999, u)) * n, i = Math.floor(x), f = x - i, a = PATH[i], b = PATH[i + 1]; return { r: a[0] + (b[0] - a[0]) * f, c: a[1] + (b[1] - a[1]) * f, dr: b[0] - a[0], dc: b[1] - a[1] }; };
const CELL = 0.62; export const cellPos = (r, c) => [(c - 5) * CELL, (r - 3) * CELL];

export const make = {
  maze() {
    const g = G(bx(11 * CELL + 0.2, 0.12, 7 * CELL + 0.2, '#fff6ea', 0, -0.06, 0, 0.05)), m = std('#a9c8f5'), m2 = std('#8fb4ee');
    MAZE.forEach((row, r) => [...row].forEach((ch, c) => { const [x, z] = cellPos(r, c); if (ch === '#') g.add(bx(CELL, 0.34, CELL, (r + c) % 2 ? m : m2, x, 0.17, z, 0.05)); }));
    const [ex, ez] = cellPos(...PATH[PATH.length - 1]); const ch = G(bx(0.34, 0.2, 0.28, '#ffd34d', 0, 0.1, 0, 0.04), sph(0.05, '#e8b020', 0.08, 0.17, 0.12), sph(0.04, '#e8b020', -0.08, 0.1, 0.14)); ch.position.set(ex, 0, ez); g.add(ch);
    g.userData.dots = []; for (let i = 0; i <= 60; i++) { const p = pathAt(i / 60), [x, z] = cellPos(p.r, p.c), d = sph(0.075, glow('#ffb020', 0.9), x, 0.03, z, 1, 0.4, 1); d.castShadow = false; d.visible = false; g.add(d); g.userData.dots.push(d); }
    return g;
  },
  ball() { const g = G(sph(0.3, glow('#e8343f', 0.12)), torus(0.3, 0.025, '#ffffff')); return g; },
  phone() { return G(bx(0.2, 0.38, 0.05, '#42263f', 0, 0, 0, 0.03), bx(0.17, 0.32, 0.02, glow('#9fd0f5', 0.6), 0, 0, 0.02, 0.01), sph(0.022, glow('#ff4050', 1), 0.05, 0.12, 0.03)); },
  table() { const g = G(cyl(0.62, 0.62, 0.1, '#c98a56', 0, 0.82), cyl(0.07, 0.07, 0.8, '#b57845', 0, 0.42), cyl(0.36, 0.4, 0.06, '#b57845', 0, 0.03), cyl(0.12, 0.1, 0.22, '#ffb9c8', 0.18, 0.98, 0.1)); const h = torus(0.07, 0.022, '#ffb9c8', 0.98); h.rotation.x = 0; h.position.set(0.31, 0.98, 0.1); g.add(h, bx(0.36, 0.08, 0.26, '#7cc4f0', -0.2, 0.91, 0, 0.02), bx(0.32, 0.07, 0.24, '#ffd36a', -0.19, 0.985, 0.01, 0.02)); return g; },
  hospital() { const red = glow('#e2445c', 0.4), g = G(bx(1.7, 1.15, 1.0, '#ffffff', 0, 0.575, 0, 0.06), bx(1.85, 0.16, 1.15, '#5fc4a0', 0, 1.2, 0, 0.05), bx(0.4, 0.62, 0.05, '#7cc4f0', 0, 0.32, 0.5, 0.02), bx(0.7, 0.62, 0.3, '#fff6ea', 0, 1.55, 0.2, 0.05), bx(0.4, 0.13, 0.05, red, 0, 1.55, 0.37, 0.01), bx(0.13, 0.4, 0.05, red, 0, 1.55, 0.37, 0.01), bx(0.8, 0.08, 0.35, '#5fc4a0', 0, 0.74, 0.62, 0.02)); for (const x of [-0.56, 0.56]) g.add(bx(0.34, 0.34, 0.05, glow('#ffe9a0', 0.5), x, 0.62, 0.5, 0.03)); return g; },
  calendar() { const g = G(bx(1.5, 1.6, 0.14, '#ffffff', 0, 0.8, 0, 0.07), bx(1.5, 0.36, 0.16, '#8464c4', 0, 1.46, 0.0, 0.07)); for (const x of [-0.45, 0.45]) g.add(cyl(0.05, 0.05, 0.3, '#ffd76a', x, 1.68, 0)); g.userData.bolts = [-0.34, 0.34].map(x => { const s = new THREE.Shape(); [[0.1, 0.34], [-0.2, -0.04], [-0.02, -0.04], [-0.1, -0.34], [0.2, 0.06], [0.02, 0.06]].forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelSize: 0.015, bevelThickness: 0.015 }), glow('#ffb400', 0.6)); m.position.set(x, 0.66, 0.1); g.add(m); return m; }); return g; },
  siren() { const m = glow('#f0304a', 0.6), g = G(cyl(0.55, 0.62, 0.22, '#ffffff', 0, 0.11), sph(0.44, m, 0, 0.22, 0, 1, 1.25, 1), bx(0.34, 0.1, 0.06, '#ffffff', 0, 0.46, 0.43, 0.02), bx(0.1, 0.34, 0.06, '#ffffff', 0, 0.46, 0.43, 0.02)); g.userData.m = m; return g; },
  clock() { const g = new THREE.Group(), f = cyl(1.0, 1.0, 0.2, '#ffffff'); f.rotation.x = Math.PI / 2; const r = mesh(new THREE.TorusGeometry(1.02, 0.12, 14, 60), std('#8464c4')); g.add(f, r); for (let i = 0; i < 12; i++) g.add(bx(0.06, i % 3 ? 0.1 : 0.2, 0.03, i <= 4 ? '#ee7a3c' : '#b9a6dd', Math.sin(i * Math.PI / 6) * 0.8, Math.cos(i * Math.PI / 6) * 0.8, 0.11, 0.01)); const h = G(bx(0.08, 0.74, 0.04, '#e2445c', 0, 0.32, 0.17, 0.02)); g.add(h, sph(0.08, '#42263f', 0, 0, 0.18)); for (const s of [-1, 1]) { g.add(sph(0.24, '#ffd34d', s * 0.62, 1.02, 0, 1, 0.8, 0.8), bx(0.13, 0.36, 0.13, '#8464c4', s * 0.6, -1.08, 0, 0.05)); } const sec = new THREE.Mesh(new THREE.CircleGeometry(0.72, 60, 0, 0.001), new THREE.MeshBasicMaterial({ color: '#ffc98a', transparent: true, opacity: 0.75 })); sec.position.z = 0.108; g.add(sec); g.userData = { h, sec }; return g; },
  stairs() { return G(['#a9d3f5', '#4a7fd8', '#8f62d8'].map((c, i) => bx(1.6, 1.75 - i * 0.55, 1.7, c, -3.15 + i * 1.6, (1.75 - i * 0.55) / 2, 0, 0.1))); },
  cushion() { return G(bx(2.3, 0.3, 2.1, '#ffe3c2', 0, 0.15, 0, 0.14), bx(2.0, 0.06, 1.8, '#fff3e2', 0, 0.3, 0, 0.03)); },
  amp() { return G(bx(1.0, 1.0, 0.8, '#8464c4', 0, 0.62, 0, 0.12), bx(0.7, 0.36, 0.05, glow('#bff0d6', 0.5), 0, 0.72, 0.4, 0.03), ...['#ff6b81', '#ffd34d', '#4fc08d', '#5b9be6'].map((c, i) => sph(0.06, glow(c, 0.5), -0.27 + i * 0.18, 0.35, 0.4))); },
};
