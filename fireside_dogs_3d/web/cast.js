// 毛绒小狗 (奶油白长毛 + 浅蓝领巾) 和三色柯基弟弟. 都用坐姿骨架, 趴下 / 伸爪 / 捧东西用下面的 flop() 和 aim()
import { THREE, V, clamp, smooth, lerp, std, mesh, group, ringGeo } from './lib.js';
import { makePup, mix } from './dog.js';
const bandana = (c = '#7cc4f2', R = 0.43) => () => {
  const g = group(), m = std(c, { roughness: 0.9, side: THREE.DoubleSide }), r = mesh(ringGeo(R - 0.03, 0.062, 1.25), m); g.add(r);
  const P = [], I = [], N = 16, M = 12; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const v = j / M, u = i / N * 2 - 1, a = u * (1 - v * 0.96) * 1.05, q = R + 0.03 + 0.24 * Math.sin(v * 1.5) + 0.012 * Math.sin(u * 9) * (1 - v); P.push(Math.sin(a) * q, -0.02 - 0.44 * v + 0.02 * u * u, Math.cos(a) * q); if (i < N && j < M) { const k = j * (N + 1) + i; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); g.add(mesh(q, m)); return g;
};
const BK = '#38333b', TAN = '#d98c48', WH = '#fffaf2';
const tri = (p, u) => {   // 黑头顶 + 棕脸颊棕眉 + 白鼻梁
  if (u.z < 0.05) return mix(BK, TAN, smooth((-p.y - 0.25) / 0.15)); const ax = Math.abs(p.x);
  let c = mix(BK, TAN, smooth((0.02 - p.y + Math.max(0, ax - 0.3) * 0.5) / 0.1)); const b = Math.exp(-(((ax - 0.27) / 0.1) ** 2 + ((p.y - 0.29) / 0.065) ** 2)); c = c.lerp(new THREE.Color(TAN), clamp(b * 1.6));
  return c.lerp(new THREE.Color(WH), smooth((0.075 - ax + (p.y < -0.02 ? Math.min(0.2, (-p.y - 0.02) * 0.9) : 0)) / 0.06));
};
export const CAST = {
  hero: () => makePup({ seed: 6, base: '#fffaf1', belly: '#ffffff', muz: '#ffffff', dark: 0.86, lift: 0.27, eyeFur: 0.08, ear: 'flop', earS: 1.25, earOut: 0.07, earW: 0.26, earCol: '#fbecd2', len: 0.15, curl: 0.7, freq: 88, tail: 'fluff', tailTip: '#ffffff', brow: null, lid: '#ead6b8', iris: '#6b4630', deep: '#2c1a14', eye: 1.08, toe: '#e3c6a8', neck: bandana() }),
  corgi: () => makePup({ seed: 15, base: BK, belly: WH, muz: '#ffffff', sock: WH, dark: 0.74, lift: 0.12, ear: 'up', earS: 1.32, earCol: BK, earIn: '#ffb9b4', earR: 0.3, len: 0.075, freq: 88, tail: 'fluff', tailTip: WH, brow: null, lid: '#8a5a36', iris: '#8a5532', deep: '#3a2016', eye: 1.05, face: tri, blush: '#ff8f86', leg: 0.2 }),
};
const D = V(0, -1, 0), q0 = new THREE.Quaternion(), w = V(0, 0, 0);
export function reset(p) { p.arms.forEach(a => { a.scale.set(1, 1, 1); a.position.y = 0.6; a.position.z = 0.33; }); p.neck.position.set(0, 0.98, 0.04); p.bodyG.position.y = 0; p.head.visible = true; }
// 前爪够到世界坐标点 T (胳膊会略微伸长)
export function aim(p, i, T, max = 1.75) { const a = p.arms[i]; p.root.updateMatrixWorld(true); w.copy(T); p.hop.worldToLocal(w); w.sub(a.position); const L = w.length(); q0.setFromUnitVectors(D, w.normalize()); a.quaternion.copy(q0); a.scale.y = clamp(L / 0.5, 0.75, max); }
export const pawAt = (p, i) => { p.root.updateMatrixWorld(true); return p.arms[i].localToWorld(V(0, -0.5, 0.08)); };
// k: 0 坐着 -> 1 趴下, 下巴搁在前爪上
export function flop(p, k) { p.neck.position.y = lerp(0.98, 0.3, k); p.neck.position.z = lerp(0.04, 0.42, k); p.bodyG.scale.y *= lerp(1, 0.68, k); p.arms.forEach((a, i) => { a.position.y = lerp(0.6, 0.14, k); a.position.z = lerp(0.33, 0.55, k); if (k > 0) { a.rotation.x = lerp(a.rotation.x, -1.5, k); a.rotation.z = lerp(a.rotation.z, (i ? 1 : -1) * 0.16, k); } }); }
