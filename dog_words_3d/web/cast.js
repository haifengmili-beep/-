// 角色表: 主角 = 奶油白长毛小狗 (垂耳, 浅蓝领巾); 配角 = 边牧 Chaser / 金毛 / 柴犬 / 泰迪 / 田园犬 (都不系领巾)
import { THREE, V, smooth, lerp, rng, std, mesh, group, ball, fball, fur, ringGeo, blob } from './lib.js';
import { makePup, mix } from './dog.js';
// 三角领巾: 一圈布 + 胸前一块贴着身体的三角, 纯色没有图案
const bandana = (c = '#7cc4f2', R = 0.43) => () => {
  const g = group(), m = std(c, { roughness: 0.85, side: THREE.DoubleSide }), r = mesh(ringGeo(R - 0.03, 0.062, 1.25), m); g.add(r);
  const P = [], I = [], N = 16, M = 12; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const v = j / M, u = i / N * 2 - 1, a = u * (1 - v * 0.96) * 1.05, q = R + 0.03 + 0.24 * Math.sin(v * 1.5) + 0.012 * Math.sin(u * 9) * (1 - v); P.push(Math.sin(a) * q, -0.02 - 0.44 * v + 0.02 * u * u, Math.cos(a) * q); if (i < N && j < M) { const k = j * (N + 1) + i; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); g.add(mesh(q, m)); return g;
};
const CR = '#fffaf1', CB = '#ffffff', tuft = [[0, 0.5, 0.3, 0.17], [-0.17, 0.48, 0.27, 0.15], [0.17, 0.48, 0.27, 0.15]].map(q => [...q, '#fffdf8']);
const HERO = { seed: 6, base: CR, belly: CB, muz: '#ffffff', dark: 0.86, lift: 0.27, eyeFur: 0.08, ear: 'flop', earS: 1.25, earOut: 0.07, earW: 0.26, earCol: '#fbecd2', len: 0.15, curl: 0.7, freq: 88, tail: 'fluff', tailTip: '#ffffff', brow: null, lid: '#ead6b8', iris: '#6b4630', deep: '#2c1a14', eye: 1.08, puffs: tuft, toe: '#e3c6a8', neck: bandana() };
const st = o => makePup({ pose: 'stand', ...o }), H4 = { ...HERO, L: 0.56, leg: 0.24, bw: 0.35, bh: 0.33, neck: bandana('#7cc4f2', 0.41) };
// 软软的毛线帽, 上面几个彩色小圆点 (脑电帽)
const dotCap = () => { const g = group(), H = { len: 0.02, n: 5, freq: 110, bend: [0, 0, 0], dark: 0.85, lift: 0.18 }, R = [0.82, 0.62, 0.74]; g.add(fur(blob((u, o) => o.set(u.x * R[0], 0.12 + Math.max(u.y, 0.05) * R[1], u.z * R[2] - 0.03), 26), '#c4e6ff', H)); const b = fur(ringGeo(1, 0.09), '#a9d2ee', H); b.scale.set(0.8, 0.85, 0.72); b.position.set(0, 0.17, -0.03); g.add(b); const cs = ['#ff7f7a', '#ffc94a', '#5ecb94', '#6fa8f5', '#c08af0']; let k = 0; for (const [n, e] of [[5, 0.62], [4, 1.0], [1, 1.57]]) for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2.4, d = ball(std(cs[k++ % 5], { roughness: 0.4 }), Math.sin(a) * Math.cos(e) * R[0] * 1.03, 0.12 + Math.sin(e) * R[1] * 1.04, Math.cos(a) * Math.cos(e) * R[2] * 1.03, 0.07, 0.07, 0.07); g.add(d); } g.rotation.x = -0.12; return g; };
const muffs = h => { const c = std('#7cc4f2', { roughness: 0.6 }), w = std('#ffffff', { roughness: 0.5 }); const a = mesh(new THREE.TorusGeometry(0.83, 0.05, 10, 40, Math.PI), w); a.scale.y = 0.98; h.add(a); for (const k of [-1, 1]) h.add(ball(c, k * 0.84, -0.02, 0.02, 0.13, 0.25, 0.25), ball(w, k * 0.93, -0.02, 0.02, 0.07, 0.16, 0.16)); };
const blaze = (c, w = '#fffaf2', a = 0.11, b = 0.16) => (p, u) => u.z > 0 ? mix(c, w, smooth((a - Math.abs(p.x) + (p.y < -0.05 ? b : 0)) / 0.07)) : null;
const shiba = (p, u) => u.z < 0 ? null : mix('#e0873f', '#fff6ea', smooth((-0.09 - p.y + Math.max(0, Math.abs(p.x) - 0.22) * 0.45) / 0.09));
const BC = { seed: 15, base: '#3d3a45', belly: '#ffffff', ear: 'tip', earK: 1.25, blush: '#b8636f', earCol: '#4a4654', len: 0.11, tail: 'fluff', tailTip: '#fff', brow: null, lid: '#5a4f58', iris: '#c07a3a', deep: '#5a2e18', freq: 90, face: blaze('#3d3a45', '#fff', 0.12, 0.2) };
const GOLD = { seed: 3, brow: null, base: '#efbd74', belly: '#ffe9c6', ear: 'flop', earS: 1.3, earOut: 0.085, earW: 0.25, earCol: '#cf8a3c', len: 0.1, freq: 90, tail: 'fluff', tailTip: '#ffe0b0' };
export const PUPS = {
  hero: () => st(H4), heroSit: () => makePup(HERO), heroCap: () => makePup({ ...HERO, puffs: [], hat: dotCap }),
  collie: () => st({ ...BC, L: 0.62, leg: 0.32 }), collieSit: () => makePup(BC),
  gold: () => makePup(GOLD), goldScan: () => st({ ...GOLD, L: 0.62, leg: 0.28, earS: 1.0, extra: muffs }),
  shiba: () => makePup({ seed: 7, base: '#e0873f', belly: '#fff6ea', ear: 'up', earS: 0.86, len: 0.06, freq: 90, tail: 'curl', tailTip: '#fff6ea', brow: '#fff6ea', face: shiba }),
  teddy: () => makePup({ seed: 37, base: '#a5673f', belly: '#a5673f', muz: '#bd8257', sock: '#a5673f', ear: 'flop', earS: 1.1, earW: 0.27, earOut: 0.05, earCol: '#8f5532', len: 0.075, curl: 1.6, freq: 58, tail: 'pom', brow: null, puffs: [[0, 0.6, 0.12, 0.25], [-0.25, 0.54, 0.08, 0.22], [0.25, 0.54, 0.08, 0.22], [0, 0.6, -0.2, 0.26]].map(q => [...q, '#a5673f']) }),
  village: () => makePup({ seed: 47, base: '#e2b566', belly: '#fff0d2', ear: 'tip', earCol: '#c8933f', len: 0.05, freq: 90, tail: 'curl', tailTip: '#fff0d2', brow: '#fff0d2', sock: '#fff0d2' }),
};
