// 人睡的大床 + 会随身体起伏的被子 + 床头柜 / 皇冠 / 扫描仪 / 旧衣服
import * as THREE from 'three';
import { std, mesh, canvasTex, rng } from './lib.js';
import { bx, cyl, sph, G, glow } from './props.js';
export const TOP = 0.98, BW = 3.3;   // 床垫顶高, 床宽
const star = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
export const quiltTex = () => canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#8fb4ee'; c.fillRect(0, 0, w, h); const r = rng(12); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = (i + (j % 2) * 0.5) * 128 + 40, y = j * 128 + 60; if ((i + j) % 2) star(c, x, y, 24, '#ffe68a'); else { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y + 8, 17, 14, 0, 0, 7); c.fill(); for (const [a, b] of [[-19, -8], [-7, -18], [7, -18], [19, -8]]) { c.beginPath(); c.ellipse(x + a, y + b, 6.5, 8, 0, 0, 7); c.fill(); } } } c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, 120); c.fillStyle = '#ffc2d3'; c.fillRect(0, 104, w, 16); });
export function makeBigBed() {
  const g = G(), Z0 = -3.62, Z1 = -0.3, L = Z1 - Z0, zc = (Z0 + Z1) / 2;
  g.add(bx(BW + 0.16, 0.36, L + 0.1, '#d9a066', 0, 0.36, zc, 0.08), bx(BW, 0.44, L, '#fffaf2', 0, 0.76, zc, 0.16));
  for (const x of [-1, 1]) g.add(bx(0.2, 0.22, 0.2, '#b57845', x * 1.5, 0.11, Z1 - 0.1, 0.05));
  g.add(bx(BW + 0.3, 1.75, 0.2, '#f4a9bd', 0, 1.02, Z0 - 0.04, 0.09)); for (const x of [-1.1, 0, 1.1]) g.add(bx(1.04, 1.0, 0.16, '#fbc4d2', x, 1.28, Z0 + 0.03, 0.075));
  const pil = [-1, 1].map(k => { const p = bx(1.42, 0.34, 0.86, k < 0 ? '#ffffff' : '#fff0c9', k * 0.8, TOP + 0.16, Z0 + 0.56, 0.16); p.rotation.x = 0.28; g.add(p); return p; });
  const NX = 60, NZ = 44, geo = new THREE.PlaneGeometry(1, 1, NX, NZ), q = mesh(geo, std('#ffffff', { map: quiltTex(), side: THREE.DoubleSide, roughness: 0.95 })); q.frustumCulled = false; g.add(q);
  const P = geo.attributes.position, HX = BW / 2 + 0.03;
  // m: [[x, 高, 宽, z起, z止]] 隆起; zt: 被头位置; sag: 压痕 [[x, z, 半径, 深]]
  const quilt = (t, m = [], zt = -2.3, sag = []) => { const Sz = Z1 + 0.04 - zt, full = Sz + 0.62; let i = 0;
    for (let b = 0; b <= NZ; b++) for (let a = 0; a <= NX; a++, i++) { const u = (a / NX - 0.5) * 2 * (HX + 0.5), s = b / NZ * full, ox = Math.max(0, Math.abs(u) - HX), oz = Math.max(0, s - Sz), sg = Math.sign(u), x = sg * Math.min(Math.abs(u), HX), z = zt + Math.min(s, Sz);
      let h = 0.07 + 0.018 * Math.sin(x * 5 + z * 3) + 0.014 * Math.sin(z * 7 - x * 2.3); for (const [mx, mh, mw, z0, z1] of m) h += mh * Math.exp(-(Math.abs((x - mx) / mw) ** 3) * 1.1) * Math.min(1, Math.max(0, (z - z0) / 0.3 + 1)) * Math.min(1, Math.max(0, (z1 - z) / 0.35)); for (const [sx, sz, r, d] of sag) h -= d * Math.exp(-((x - sx) ** 2 + (z - sz) ** 2) / r / r);
      const ed = Math.min(1, (HX - Math.abs(x)) / 0.18 + 0.35) ; h *= ed; P.setXYZ(i, x + sg * (Math.min(ox, 0.08) + 0.03 * Math.sin(z * 8) * ox * 2), TOP + h - ox - oz, z + Math.min(oz, 0.08) + 0.06 * Math.sin(x * 7) * oz * 2); }
    P.needsUpdate = true; geo.computeVertexNormals(); };
  quilt(0); return { g, quilt, q, pil };
}
// 开场用: 镜头趴在床上看床沿
export function makeEdge() { const g = G(bx(9, 0.9, 1.7, std('#ffffff', { map: (() => { const t = quiltTex(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(1.9, 0.36); t.offset.y = 0.2; return t; })() }), 0, 0.45, 0, 0.2)); return g; }
export const makePaws = () => { const g = G(); g.userData.p = [-1, 1].map(k => { const p = G(bx(0.36, 0.24, 0.42, '#fffaf2', 0, 0, 0, 0.11), ...[-0.09, 0.0, 0.09].map(x => bx(0.018, 0.1, 0.02, '#d9b79a', x, 0.0, 0.21, 0.008))); p.position.x = k * 0.52; g.add(p); return p; }); return g; };
export function makeStand() { const g = G(bx(0.8, 0.8, 0.7, '#e9bd88', 0, 0.42, 0, 0.07), bx(0.66, 0.28, 0.04, '#f6d3a6', 0, 0.58, 0.35, 0.03), sph(0.045, '#ffcf4a', 0, 0.58, 0.4), cyl(0.13, 0.16, 0.08, '#b57845', 0, 0.86), sph(0.27, glow('#ffe39a', 1.0), 0, 1.13, 0)); const l = new THREE.PointLight('#ffc98a', 7, 7, 1.6); l.position.set(0, 1.4, 0.5); g.add(l); g.userData.l = l; return g; }
export function makeCrown() { const m = std('#ffcf3f', { metalness: 0.35, roughness: 0.3, side: THREE.DoubleSide }), g = G(cyl(0.34, 0.31, 0.16, m, 0, 0.08)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, c = mesh(new THREE.ConeGeometry(0.14, 0.3, 4), m); c.position.set(Math.sin(a) * 0.27, 0.28, Math.cos(a) * 0.27); c.rotation.y = a + Math.PI / 4; g.add(c, sph(0.05, ['#ff6f8f', '#6fc0fa'][i % 2], Math.sin(a) * 0.27, 0.45, Math.cos(a) * 0.27), sph(0.045, '#ff6f8f', Math.sin(a) * 0.33, 0.09, Math.cos(a) * 0.33)); } return g; }
export function makeScanner() { const g = G(), w = std('#f7f9fd', { roughness: 0.35 }), r = mesh(new THREE.TorusGeometry(1.42, 0.42, 28, 72), w); r.scale.z = 1.5; r.position.y = 1.85; const l = mesh(new THREE.TorusGeometry(1.1, 0.05, 12, 72), glow('#7fd8f0', 1.1), false, false); l.position.set(0, 1.85, 0.52); g.add(r, l, bx(2.6, 0.5, 1.3, w, 0, 0.25, 0, 0.1), bx(1.7, 0.16, 3.2, '#bfe3f2', 0, 0.94, 0.6, 0.07), bx(1.1, 0.8, 0.8, '#e6edf5', 0, 0.45, 1.5, 0.08)); g.userData.l = l; return g; }
export function makeShirt() { const s = std('#c3a6f2'), g = G(bx(1.0, 0.13, 0.62, s, 0, 0.07, 0, 0.06), bx(0.92, 0.12, 0.56, s, 0.02, 0.17, 0, 0.055), bx(0.34, 0.05, 0.16, '#fff6ea', 0, 0.23, -0.18, 0.02)); for (const [x, z] of [[-0.3, 0.1], [0.05, 0.14], [0.34, 0.02]]) g.add(bx(0.09, 0.03, 0.09, '#ffe27a', x, 0.23, z, 0.012)); return g; }
