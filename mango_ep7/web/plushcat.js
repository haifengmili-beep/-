// 毛绒小猫 (和澳大利亚小狗表情包同一种毛发): 尖耳朵、短嘴、粉鼻子、胡须、长尾巴
import { THREE, V, clamp, smooth, lerp, std, mesh, group, rbox, ball, fur, fball, taper, ribbonGeo, canvasTex } from './furlib.js';
import { makePup, santaHat } from './pup.js';
const C = c => new THREE.Color(c), mix = (a, b, k) => C(a).lerp(C(b), clamp(k));
const patch = (p, s = 0) => Math.sin(p.x * 6.3 + 1 + s) * Math.sin(p.y * 5.7 + 2 + s) * Math.sin(p.z * 6 + 0.6) + 0.4 * Math.sin(p.x * 11 + s) * Math.sin(p.z * 10 + p.y * 9);
// 水汪汪的大眼睛: 大瞳孔 + 三颗高光 + 下眼睑一圈亮边
const catEye = (iris, deep) => canvasTex(320, 320, g => { g.fillStyle = '#2a171c'; g.fillRect(0, 0, 320, 320); const r = g.createRadialGradient(160, 215, 20, 160, 175, 150); r.addColorStop(0, '#ffffff'); r.addColorStop(0.22, iris); r.addColorStop(0.72, deep); r.addColorStop(1, '#2a171c'); g.fillStyle = r; g.beginPath(); g.ellipse(160, 164, 146, 150, 0, 0, 7); g.fill(); g.fillStyle = '#160c10'; g.beginPath(); g.ellipse(160, 156, 102, 110, 0, 0, 7); g.fill(); const b = g.createLinearGradient(0, 200, 0, 300); b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(1, 'rgba(255,255,255,.5)'); g.fillStyle = b; g.beginPath(); g.ellipse(160, 236, 92, 56, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; const d = (x, y, a, c) => { g.beginPath(); g.ellipse(x, y, a, c, 0, 0, 7); g.fill(); }; d(116, 98, 46, 48); d(212, 204, 24, 25); d(100, 206, 13, 13); d(206, 88, 11, 11); });
const nz = (p, s = 0) => Math.sin(p.x * 5.1 + 1.3 + s) * Math.sin(p.y * 4.9 + 2.1 + s) + 0.6 * Math.sin(p.z * 5.3 + s * 2 + p.x * 3.1);
export const COATS = {
  // 三花: 白底, 左橘右黑
  calico: { base: '#fffaf2', white: '#fffaf2', ear: k => k < 0 ? '#f0a050' : '#4a4048', col: p => { const n = nz(p, 0.7); return n > 0.5 ? '#f0a050' : n < -0.55 ? '#4a4048' : '#fffaf2'; }, face: p => { const k = Math.abs(p.x) + 0.25 * Math.sin(p.y * 7); if (p.y > 0.02 - 0.1 * Math.sin(p.x * 9) && k > 0.14) return p.x < 0 ? '#f0a050' : '#4a4048'; return '#fffaf2'; }, tip: '#4a4048', tail: '#f0a050', iris: '#b6d96a', deep: '#5d8a2c' },
  // 奶牛猫: 黑白中分
  cow: { base: '#fffcf7', white: '#fffcf7', ear: '#37333d', col: p => nz(p, 2.2) > 0.3 ? '#37333d' : '#fffcf7', face: p => Math.abs(p.x) > 0.09 + Math.max(0, 0.33 - p.y) * 1.7 ? '#37333d' : '#fffcf7', tip: '#37333d', tail: '#37333d', iris: '#ffd75a', deep: '#c08a14' },
  // 英短蓝猫: 圆脸小耳朵, 橙眼睛
  british: { base: '#93a2bb', white: '#aab7cc', ear: '#8291ab', earS: 0.86, earX: 0.56, earY: 0.27, col: () => '#93a2bb', face: () => '#93a2bb', tip: '#8291ab', iris: '#ffb347', deep: '#cc6a10', sock: '#93a2bb', cheekFur: '#a3b1c8' },
  // 暹罗: 奶油身 + 巧克力脸
  siamese: { base: '#f8ead6', white: '#fdf4e6', ear: '#6b4a40', muz: '#8a6455', lip: '#3d2220', nose: '#4a2c2a', sock: '#7a5648', cheekFur: '#f8ead6', col: () => '#f8ead6', face: p => mix('#f8ead6', '#7d594b', smooth(1.45 - Math.hypot(p.x / 0.44, (p.y + 0.16) / 0.36))), tip: '#6b4a40', tail: '#7a5648', iris: '#7cc4ff', deep: '#1f66c8' },
  // 布偶: 浅棕面罩 + 白色倒 V, 蓝眼睛
  ragdoll: { base: '#fff6ea', white: '#ffffff', ear: '#a98468', col: p => p.y > 1 || p.z < -0.1 ? '#dcbfa4' : '#fff6ea', face: p => { const v = smooth((Math.abs(p.x) - 0.1 - Math.max(0, 0.2 - p.y) * 0.62) / 0.12); return mix('#ffffff', '#cfac90', v * smooth((p.y + 0.3) / 0.3)); }, tip: '#a98468', tail: '#b8937a', iris: '#8fd6ff', deep: '#2b7fe0', fluff: 1.3 },
  black: { base: '#5b5570', white: '#6c6582', ear: '#4e4862', col: () => '#5b5570', face: () => '#5b5570', lip: '#ffb0bf', tip: '#4e4862', iris: '#ffe066', deep: '#d79a10', sock: '#5b5570', cheekFur: '#645d7a', blush: '#d06f92', ink: '#ffe6ec' },
  snow: { base: '#fffdfa', white: '#ffffff', ear: '#fff4ee', col: () => '#fffdfa', face: () => '#fffdfa', tip: '#fff4ee', iris: '#7fcfff', deep: '#2f86d8', iris2: ['#ffd45a', '#d08a10'] },
  merle: { base: '#98a7ba', white: '#fffaf2', ear: '#5a667a', cheek: '#e29a5c', col: p => { const n = Math.sin(p.x * 13 + 1) * Math.sin(p.y * 11 + 2) * Math.sin(p.z * 12 + 0.6) + 0.5 * Math.sin(p.x * 23) * Math.sin(p.z * 21 + p.y * 17); return n > 0.3 ? '#4a5464' : n < -0.42 ? '#e3e9ef' : '#98a7ba'; }, tip: '#4a5464', iris: '#8fd0ff', deep: '#3a7fc0' },
  pink: { base: '#f7bccb', white: '#fffaf5', ear: '#ee9db3', cheek: null, col: p => { const s = Math.abs(((p.y * 4.2 + 0.25 * Math.sin(p.x * 7)) % 1 + 1) % 1 - 0.5); return s < 0.12 ? '#ec9bb1' : '#f7bccb'; }, tip: '#ec9bb1', iris: '#7cc79a', deep: '#2f7a55' },
  bald: { base: '#eebfae', white: '#f7d3c6', ear: '#e8a898', cheek: null, col: p => Math.abs(((p.y * 7 + 0.2 * Math.sin(p.x * 9)) % 1 + 1) % 1 - 0.5) < 0.05 ? '#dca193' : '#eebfae', tip: '#e8a898', iris: '#8fd0ff', deep: '#3a7fc0' },
  ginger: { base: '#f3ad62', white: '#fffaf0', ear: '#e08f42', cheek: null, col: p => { const s = Math.abs(((p.y * 4.2 + 0.3 * Math.sin(p.x * 7)) % 1 + 1) % 1 - 0.5); return s < 0.13 ? '#d97f35' : '#f3ad62'; }, tip: '#d97f35', iris: '#e8b83a', deep: '#8a5a14' },
};
export const shades = () => { const g = group(), m = std('#1b1d2b', { roughness: 0.12, metalness: 0.3 }), f = std('#ff5c86', { roughness: 0.4 }); for (const k of [-1, 1]) { const l = ball(m, k * 0.27, 0, 0, 0.215, 0.17, 0.05); l.rotation.y = k * 0.3; const r = mesh(new THREE.TorusGeometry(0.2, 0.028, 10, 32), f, k * 0.27, 0, 0); r.scale.set(1.08, 0.86, 1); r.rotation.y = k * 0.3; const h = rbox(0.05, 0.16, 0.01, new THREE.MeshBasicMaterial({ color: '#cfe8ff' }), k * 0.27 - 0.07, 0.035, 0.062, 0.02); h.rotation.set(0, k * 0.3, -0.5); g.add(l, r, h); } g.add(rbox(0.16, 0.035, 0.04, f, 0, 0.04, 0.05)); return g; };
export function makePlushCat(kind = 'merle', o = {}) {
  const c = COATS[kind], fl = o.fluff ?? c.fluff ?? 1, thin = fl < 0.5 ? 0.5 : 1, muzC = c.muz ?? c.white, hat = o.hat === false ? null : () => { const g = group(), h = santaHat(0.66, 1); g.add(h); g.position.set(-0.02, 0.62, 0.02); h.rotation.z = -0.06; g.userData.pom = h.userData.pom; return g; };
  const pup = makePup({ seed: 5, base: c.base, belly: c.white, sock: c.sock ?? c.white, muz: muzC, ear: 'up', earCol: c.ear, earIn: '#ffb3bd', earS: c.earS ?? 1.1, earX: c.earX ?? 0.52, earY: c.earY ?? 0.32, earR: 0.46, len: 0.088 * fl, furO: { bend: [0, -0.65, 0], dark: 0.72 }, tail: 'none', brow: null, muzS: 0.6, muzL: 0.62, muzY: -0.235, muzZ: 0.53, nose: c.nose ?? '#f0839a', lip: c.lip ?? '#8e3f52', lipT: 0.0125, eye: 1.22, eyeX: 0.3, eyeY: -0.075, lipZ: 0.045, eyeTex: catEye, blush: c.blush ?? '#ff8fa6', blX: 0.53, blY: -0.27, blR: 0.12, iris: c.iris, deep: c.deep, toe: '#f2a9b4', hat, ink: c.ink, coat: o.coat, neck: o.neck,
    body: p => (p.z > 0.2 && Math.abs(p.x) < 0.22 + 0.04 * Math.sin(p.y * 20)) ? C(c.white) : C(c.col(p)),
    face: (p, u) => { if (c.face && u.z > -0.25) return C(c.face(p, u)); const f = u.z > 0, b = C(c.col(p)); if (!f) return b; const w = Math.max(smooth((0.075 - Math.abs(p.x) - Math.max(0, p.y) * 0.12) / 0.06), smooth(1.25 - Math.hypot(p.x / 0.33, (p.y + 0.31) / 0.2))); if (c.cheek) { const t = smooth(1.3 - Math.hypot((Math.abs(p.x) - 0.53) / 0.16, (p.y + 0.27) / 0.12)); b.lerp(C(c.cheek), t); } return b.lerp(C(c.white), w); } });
  // 鼻头改成小三角形
  pup.nose.scale.set(0.05, 0.034, 0.034); pup.neck.scale.setScalar(1.12); pup.neck.position.y -= 0.03;
  // 嘴套两小团 + 胡须
  const wm = std('#ffffff', { roughness: 0.6 });
  for (const k of [-1, 1]) { pup.muz.add(fball(muzC, k * 0.08, -0.03, -0.02, 0.1, 0.08, 0.09, { len: 0.03, n: 6, d: 7 })); for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.16; const w = mesh(ribbonGeo([[k * 0.17, 0.02 - i * 0.035, 0.06], [k * 0.42, 0.03 + a * -0.25, 0.1], [k * 0.66, -0.02 - a * 0.7, 0.02]], 0.0065, 16), wm); w.castShadow = false; pup.muz.add(w); } }
  // 脸颊绒毛
  for (const k of [-1, 1]) { const f = fball(c.cheekFur ?? (c.cheek ? mix(c.base, c.white, 0.4) : c.white), k * 0.6, -0.27, 0.06, 0.17 * thin, 0.16 * thin, 0.18 * thin, { len: 0.075 * fl, n: 12, d: 8, freq: 70, bend: [0, -0.3, 0], dark: 0.78 }); pup.head.add(f); }
  // 长尾巴: 从身后绕到身侧, 尾尖会摆
  const tl = fur(taper([[0, 0, 0], [0.34, -0.1, -0.12], [0.66, 0.06, -0.02], [0.8, 0.4, 0.06], [0.72, 0.68, 0.1], [0.86, 0.86, 0.1]], [0.1, 0.125, 0.13, 0.13, 0.12, 0.05], 28), (p, u) => [Math.abs(((p.y * 5.5) % 1 + 1) % 1 - 0.5) < 0.18 || p.y > 0.7 ? C(c.tip) : C(c.tail ?? c.base), 1], { len: 0.08 * fl, n: 14, freq: 74, bend: [0, -0.65, 0], dark: 0.72 });
  pup.tail.clear(); pup.tail.add(tl); if (o.shades) { const g = shades(); g.position.set(0, -0.06, 0.7); pup.head.add(g); pup.shades = g; }
  if (c.iris2) { let n = 0; pup.head.traverse(q => { if (q.isMesh && q.material.map && q.material.isMeshBasicMaterial && n++ === 1) q.material = new THREE.MeshBasicMaterial({ map: catEye(...c.iris2) }); }); }   // 鸳鸯眼
  pup.root.traverse(q => { if (q.isMesh) q.frustumCulled = false; });
  const up = pup.update; pup.update = (t, a = {}) => { up(t, a); pup.tail.rotation.set(0, 0.12 * Math.sin(t * 2.2), 0.1 * Math.sin(t * 2.2 + 1)); }; return pup;
}
