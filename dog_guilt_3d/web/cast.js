// 角色表: 主角 = 浅棕色短毛立耳狗 (白胸口、白嘴套、琥珀色眼睛、红色项圈)
import { smooth, std, mesh, group, ball, ringGeo } from './lib.js';
import { makePup, mix } from './dog.js';
// 红色项圈 + 小金牌
const collar = (R = 0.4) => () => { const g = group(), m = std('#e23b3f', { roughness: 0.55 }); g.add(mesh(ringGeo(R, 0.076, 1.4), m)); const t = ball(std('#ffc93c', { roughness: 0.3, metalness: 0.25 }), 0, -0.13, R + 0.075, 0.085, 0.085, 0.03); g.add(t); return g; };
const TAN = '#e4b078', WH = '#fffaf0';
// 白嘴套往上连一小条白鼻梁, 脸颊下半也白
const face = (p, u) => u.z > 0 ? mix(TAN, WH, smooth((0.1 - Math.abs(p.x) + (p.y < -0.08 ? 0.3 + (-0.08 - p.y) * 0.8 : 0) - Math.max(0, p.y - 0.1) * 0.35) / 0.08)) : null;
const HERO = { seed: 6, base: TAN, belly: WH, muz: '#fffdf8', dark: 0.88, lift: 0.2, ear: 'up', earS: 1.18, earIn: '#ffc2b4', earTip: '#c98a4c', len: 0.055, freq: 92, tail: 'whip', tailTip: WH, brow: '#f7dcb4', lid: '#c98f55', iris: '#f0a63a', deep: '#a85f1c', eye: 1.05, muzL: 1.62, muzS: 1.04, toe: '#d9b08c', face, blush: '#ff8f8a', neck: collar(0.445), neckDY: -0.09 };
export const PUPS = {
  hero: () => makePup({ pose: 'stand', ...HERO, L: 0.6, leg: 0.34, bw: 0.33, bh: 0.31, neck: collar(0.41), neckDY: 0 }), heroSit: () => makePup(HERO),
};
