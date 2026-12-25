// 角色表: 主角小腊肠 (表情包里那只, 棕色短毛 + 红项圈) 和各品种配角
import { THREE, V, clamp, smooth, lerp, std, mesh, group, ball, fball, ringGeo } from './lib.js';
import { makePup, mix } from './dog.js';
const collar = (c = '#e2363c', r = 0.375) => () => { const g = group(mesh(ringGeo(r, 0.055, 1.2), std(c, { roughness: 0.5 }))); g.add(ball(std('#ffcf4a', { roughness: 0.25, metalness: 0.3 }), 0, -0.13, r + 0.085, 0.09)); return g; };
// 针织毛衣: 纯色细罗纹, 没有图案和标志
export const knit = (a, b) => p => mix(a, b, 0.5 + 0.5 * Math.sin((p.y * 6 + p.z * 40)));
const puffer = (a, b) => p => Math.abs(((p.z * 5 + 50) % 1) - 0.5) > 0.4 ? b : a;   // 小棉袄: 一格一格的绗缝
const GREEN = knit('#1f6b4d', '#2b805e'), GREY = knit('#cfd3da', '#dfe2e8');
const HERO = { seed: 6, base: '#a4552c', belly: '#dd9a5e', ear: 'flop', earS: 1.35, earOut: 0.09, earW: 0.24, earCol: '#5e2b14', len: 0.045, tail: 'whip', muzL: 1.25, sock: '#dd9a5e', brow: '#dd9a5e', neck: collar() };
const H4 = { ...HERO, pose: 'stand', L: 1.1, leg: 0.15 }, st = o => makePup({ pose: 'stand', ...o });
const G = '#7f8b9e', W = '#ffffff', GH = { RX: 0.52, RY: 0.5, RZ: 0.56, bw: 0.25, bh: 0.33, tuck: 0.45, lr: 0.085, muzL: 1.75, muzS: 0.82, muzW: 0.85, eye: 0.86, ear: 'tip', earK: 0.8, len: 0.022, tail: 'whip', nk: 0.58, nz: 0.18, neckR: 0.15 };
const wolf = (g, lo = 0) => (p, u) => { if (u.z < 0.05) return mix(g, W, smooth((-0.3 - p.y) / 0.12)); const ax = Math.abs(p.x), eye = smooth(1.25 - Math.hypot((ax - 0.29) / 0.24, (p.y - 0.06) / 0.24)), low = smooth((-0.02 - p.y + ax * 0.32) / 0.1); return mix(g, W, Math.max(low, eye * 0.95)); };
export const PUPS = {
  hero: () => st(H4), heroCoat: () => st({ ...H4, coat: GREEN, vest: 1 }), heroThin: () => st({ ...H4, coat: GREY, vest: 1 }), heroBoot: () => st({ ...H4, coat: GREEN, vest: 1, leg: 0.24, boot: '#59606f' }),
  heroSit: () => makePup(HERO), heroSitCoat: () => makePup({ ...HERO, coat: GREEN, vest: 1 }),
  husky: () => st({ seed: 16, base: G, belly: W, ear: 'up', earCol: '#5d687c', earS: 0.95, len: 0.1, tail: 'fluff', tailTip: W, iris: '#8fdcff', deep: '#2f86c9', brow: W, L: 0.66, leg: 0.32, face: wolf(G) }),
  huskySit: () => makePup({ seed: 16, base: G, belly: W, ear: 'up', earCol: '#5d687c', earS: 0.95, len: 0.1, tail: 'fluff', tailTip: W, iris: '#8fdcff', deep: '#2f86c9', brow: W, face: wolf(G) }),
  mala: () => st({ seed: 21, base: '#565b66', belly: W, ear: 'up', earCol: '#41454f', earS: 0.82, len: 0.13, tail: 'curl', tailTip: W, iris: '#a5672f', deep: '#4a2814', brow: W, L: 0.76, leg: 0.36, bw: 0.42, bh: 0.4, face: wolf('#565b66') }),
  aussie: () => { const mer = p => { const n = Math.sin(p.x * 13 + 1) * Math.sin(p.y * 11 + 2) * Math.sin(p.z * 12 + 0.6) + 0.5 * Math.sin(p.x * 23) * Math.sin(p.z * 21 + p.y * 17); return n > 0.3 ? '#46505f' : n < -0.42 ? '#dfe5ec' : '#98a7ba'; }; return st({ seed: 15, base: '#8d9cb0', belly: W, ear: 'tip', earCol: '#46505f', len: 0.11, tail: 'fluff', tailTip: W, brow: '#c9763d', sock: W, iris: '#7cc4f0', deep: '#2f6fa8', L: 0.62, leg: 0.3, body: p => p.y > 0.55 ? mer(p) : null, face: (p, u) => { if (u.z < 0) return mer(p); const w = smooth((0.11 - Math.abs(p.x) + (p.y < -0.05 ? 0.14 : 0)) / 0.06); return mix(mer(p), W, w); } }); },
  bern: () => { const K = '#2d2a30', T = '#b8622c'; return st({ seed: 24, base: K, belly: W, ear: 'flop', earS: 1.0, earCol: '#242127', len: 0.12, tail: 'fluff', tailTip: W, brow: T, sock: W, lid: '#4a3a3a', iris: '#9a5a2c', deep: '#4a2814', L: 0.76, leg: 0.34, bw: 0.42, bh: 0.39, face: (p, u) => { if (u.z < 0) return null; const ax = Math.abs(p.x), w = smooth((0.12 - ax + (p.y < -0.05 ? 0.1 : 0)) / 0.06), t = smooth((-0.1 - p.y) / 0.08) * smooth((0.62 - ax) / 0.1); return mix(mix(K, T, t), W, w); } }); },
  chi: () => st({ seed: 14, base: '#e8c9a0', belly: '#fff5e6', ear: 'bat', len: 0.03, tail: 'whip', eye: 1.18, muzS: 0.82, sock: '#e8c9a0', L: 0.46, leg: 0.26, bw: 0.29, bh: 0.28, lr: 0.09, face: (p, u) => u.z > 0 ? mix('#e8c9a0', '#fff5e6', smooth((0.08 - Math.abs(p.x)) / 0.06) * (p.y > 0 ? 0.8 : 1)) : null }),
  grey: () => st({ seed: 31, ...GH, base: '#9a9fae', belly: '#eceef4', earCol: '#7d8294', L: 0.72, leg: 0.68 }),
  whip: () => st({ seed: 33, ...GH, base: '#e3b67e', belly: '#fff6ea', earCol: '#c9955a', L: 0.6, leg: 0.52, face: (p, u) => u.z > 0 ? mix('#e3b67e', '#fff6ea', smooth((0.09 - Math.abs(p.x)) / 0.05)) : null }),
  crest: () => { const w = '#fffaf2', puffs = []; for (let i = 0; i < 9; i++) { const a = i * 0.7 - 2.8; puffs.push([Math.sin(a) * 0.26, 0.5 + 0.08 * Math.cos(i * 2), -0.1 + Math.cos(a) * 0.17, 0.2, w]); } for (const k of [-1, 1]) puffs.push([k * 0.44, 0.22, -0.28, 0.2, w], [k * 0.4, -0.08, -0.34, 0.19, w]); return st({ seed: 35, base: '#e9b5a4', belly: '#f3c8b8', sock: w, ear: 'up', earS: 1.0, earCol: '#e9b5a4', RX: 0.62, RY: 0.57, RZ: 0.58, bw: 0.27, bh: 0.28, lr: 0.095, L: 0.52, leg: 0.36, len: 0.012, tail: 'pom', neckR: 0.16, tailCol: w, puffs, brow: null, extra: (head) => {} }); },
  poodle: () => st({ seed: 37, base: '#a5673f', belly: '#a5673f', muz: '#b57a50', sock: '#a5673f', ear: 'flop', earS: 0.95, earCol: '#8f5532', len: 0.03, curl: 1.6, freq: 44, tail: 'pom', L: 0.5, leg: 0.34, bw: 0.29, bh: 0.29, lr: 0.1, muzL: 1.15 }),
  corgi: () => st({ seed: 4, base: '#e29a4e', belly: '#fffaf2', ear: 'up', earS: 1.08, len: 0.075, tail: 'stub', tailCol: '#fffaf2', L: 0.86, leg: 0.16, face: (p, u) => u.z > 0 ? mix('#e29a4e', '#fffaf2', smooth((0.11 - Math.abs(p.x) + (p.y < -0.05 ? 0.16 : 0)) / 0.07)) : null }),
  // 街上穿小棉袄的三只
  coatA: () => st({ seed: 41, base: '#f3d9ae', belly: '#fff6e8', ear: 'flop', earCol: '#dcb377', L: 0.52, leg: 0.24, coat: puffer('#e2454b', '#b92f38') }),
  coatB: () => st({ seed: 43, base: '#fffaf4', belly: '#ffffff', ear: 'flop', earS: 0.85, curl: 1.4, freq: 46, len: 0.09, L: 0.46, leg: 0.22, tail: 'pom', brow: null, lid: '#ead9cc', coat: puffer('#ffc93a', '#e3a31f') }),
  coatC: () => st({ seed: 45, base: '#4a4148', belly: '#e9c39a', brow: '#e9c39a', ear: 'up', L: 0.5, leg: 0.24, coat: puffer('#4a90e0', '#2f6fc0') }),
  // 衣服不合身的棕白小狗 / 年龄和身体那一镜
  loose: () => st({ seed: 47, base: '#b9804e', belly: '#fffaf2', ear: 'flop', earCol: '#8f5a32', L: 0.52, leg: 0.24, coat: knit('#e88a4a', '#d87434'), loose: 0.17, face: (p, u) => u.z > 0 ? mix('#b9804e', '#fffaf2', smooth((0.13 - Math.abs(p.x)) / 0.07)) : null }),
  puppy: () => makePup({ seed: 51, base: '#f7dcae', belly: '#fff8ea', ear: 'flop', earS: 0.7, earCol: '#e6bd80', len: 0.09, tail: 'stub', eye: 1.12, muzS: 0.86 }),
  old: () => makePup({ seed: 53, base: '#b3a594', belly: '#ffffff', muz: '#ffffff', brow: '#ffffff', ear: 'flop', earCol: '#91836f', len: 0.08, tail: 'whip', lid: '#cfc4b5', extra: h => { for (const k of [-1, 1]) h.add(fball('#ffffff', k * 0.25, 0.25, 0.56, 0.12, 0.055, 0.05, { len: 0.06, n: 8, d: 6 })); h.add(fball('#ffffff', 0, -0.44, 0.52, 0.14, 0.14, 0.1, { len: 0.08, n: 9, d: 7 })); } }),
  thin: () => st({ seed: 55, base: '#d8b48a', belly: '#f7e8d2', ear: 'flop', earS: 0.8, earCol: '#b98f62', RX: 0.6, RY: 0.56, RZ: 0.58, bw: 0.2, bh: 0.25, neckR: 0.13, tuck: 0.4, lr: 0.075, L: 0.5, leg: 0.44, len: 0.03, tail: 'whip' }),
  joint: () => st({ seed: 57, base: '#8d6a55', belly: '#f3e0cc', ear: 'tip', L: 0.5, leg: 0.42, len: 0.05, tail: 'whip', lr: 0.12 }),
};
