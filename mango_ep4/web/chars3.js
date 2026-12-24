// 第四集角色: 六个室友 (合并网格的方块猫 + 各自的衣服) / 负鼠 / 罐头 / 鸡胸肉
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, rng, canvasTex, std, rbox, mesh, box } from './util.js';

const vcMat = std('#ffffff', { vertexColors: true });
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
// 一个上色的零件: [几何, 颜色, 位置, 旋转, 缩放]
function part(geo, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M4.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s)));
  const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
const join = parts => mesh(mergeGeometries(parts), vcMat);
const cone4 = (r, h) => new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4);

// ------------------------------------------------------------------ 猫群
export const CATS = [
  { fur: '#f2a24e', dark: '#d2752a', belly: '#fff0dc', shirt: '#4f8fd6', pat: 'tabby', iris: '#8fd05a' },
  { fur: '#8d93a3', dark: '#5f6576', belly: '#e9ebf1', shirt: '#ffd23a', pat: 'tabby', iris: '#ffd23a', acc: 'glasses' },
  { fur: '#3b3644', dark: '#2a2632', belly: '#ffffff', shirt: '#e2574c', pat: 'tux', iris: '#ffe14a' },
  { fur: '#fdf8f2', dark: '#f2a24e', belly: '#ffffff', shirt: '#5bbfa5', pat: 'calico', iris: '#7ec8f2', acc: 'bow' },
  { fur: '#f4e6d2', dark: '#6d4c40', belly: '#f4e6d2', shirt: '#b58cf2', pat: 'point', iris: '#58b8ff' },
  { fur: '#c79a6b', dark: '#8a5f3a', belly: '#f3dfc4', shirt: '#f2748c', pat: 'tabby', iris: '#9be07a', acc: 'cap' },
  { fur: '#ffffff', dark: '#f3dfe2', belly: '#ffffff', shirt: '#ff9a4c', pat: 'solid', iris: '#58b8ff', acc: 'scarf' },
  { fur: '#5a5463', dark: '#3b3644', belly: '#5a5463', shirt: '#8fe0c0', pat: 'solid', iris: '#ffb02e' },
  { fur: '#f7cf8e', dark: '#e3a552', belly: '#fff6e4', shirt: '#6f7fe0', pat: 'tabby', iris: '#6fd6a0', acc: 'beanie' },
  { fur: '#d9d4de', dark: '#8d8798', belly: '#ffffff', shirt: '#ef6fa0', pat: 'calico', iris: '#b6e05a', acc: 'glasses' },
];
// 六个室友. pj = 睡衣色 (镜头 1 / 封面)
export const MATES = {
  coon: { id: 'coon', fur: '#a9794f', dark: '#5f3d26', belly: '#f0dcc0', shirt: '#7f9e62', pj: '#5f86c9', pat: 'tabby', iris: '#ffc53a', earK: 1.12, coon: true, acc: 'glasses', name: '二房东', size: 1.18 },
  sph: { id: 'sph', fur: '#f2b9ab', dark: '#d88f80', belly: '#f8cfc3', shirt: '#ff7a3c', pj: '#58b58f', pat: 'solid', iris: '#62c4ee', earK: 1.75, wrinkle: true, tank: true, name: '无毛猫', size: 1.06 },
  phd: { id: 'phd', fur: '#3b3644', dark: '#2a2632', belly: '#4b4556', shirt: '#7a68c8', pj: '#d9596c', pat: 'solid', iris: '#cfe04a', bags: true, hood: true, name: '博士', size: 0.98 },
  nurse: { id: 'nurse', fur: '#fdf8f2', dark: '#f2a24e', belly: '#ffffff', shirt: '#28a7a4', pj: '#f0a23a', pat: 'calico', iris: '#8fd05a', scrubs: true, mask: true, name: '护士', size: 1 },
  siaA: { id: 'siaA', fur: '#f4e6d2', dark: '#6d4c40', belly: '#6d4c40', shirt: '#a3a9b8', pj: '#9a7fd6', pat: 'point', iris: '#4fb0ff', hood: true, name: '暹罗 A', size: 1 },
  siaB: { id: 'siaB', fur: '#f4e6d2', dark: '#6d4c40', belly: '#6d4c40', shirt: '#a3a9b8', pj: '#9a7fd6', pat: 'point', iris: '#4fb0ff', hood: true, name: '暹罗 B', size: 1 },
};

// 表情: idle(细瞳孔) mid big(瞳孔放大) blink sleep happy smug talk
function drawCatFace(g, c, e) {
  const w = 230, h = 195, ink = '#231a26'; g.clearRect(0, 0, w, h);
  if (c.pat === 'point') { const gr = g.createRadialGradient(115, 118, 14, 115, 112, 92); gr.addColorStop(0, c.dark); gr.addColorStop(0.55, c.dark + '99'); gr.addColorStop(1, c.dark + '00'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  if (c.pat === 'calico') { g.fillStyle = c.dark; g.beginPath(); g.roundRect(-10, -10, 104, 104, 20); g.fill(); g.fillStyle = '#5a4a52'; g.beginPath(); g.roundRect(176, -10, 80, 66, 18); g.fill(); }
  if (c.pat === 'tabby') { g.fillStyle = c.dark; for (const x of [84, 109, 134]) { g.beginPath(); g.roundRect(x, -8, 12, x === 109 ? 44 : 32, 6); g.fill(); } for (const s of [0, 1]) for (const y of [104, 126]) { g.beginPath(); g.roundRect(s ? 208 : -8, y, 30, 9, 4); g.fill(); } }
  g.fillStyle = 'rgba(255,120,150,0.45)'; for (const x of [18, 180]) { g.beginPath(); g.roundRect(x, 124, 32, 14, 5); g.fill(); }
  const eyeO = c.pat === 'point' || c.fur === '#3b3644' || c.fur === '#5a5463' ? '#ffffff' : ink;
  for (const sx of [-1, 1]) { const x = 115 + sx * 52, y = 82; g.lineCap = 'round';
    if (e === 'blink' || e === 'sleep' || e === 'yawn' || e === 'drink') { g.strokeStyle = eyeO; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 22, y + 2); g.quadraticCurveTo(x, y + (e === 'sleep' ? 16 : 6), x + 22, y + 2); g.stroke(); continue; }
    if (e === 'happy') { g.strokeStyle = eyeO; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 22, y + 12); g.lineTo(x, y - 8); g.lineTo(x + 22, y + 12); g.stroke(); continue; }
    if (c.bags) { g.fillStyle = '#8a6fb0'; g.beginPath(); g.ellipse(x, y + 32, 30, 15, 0, 0, 7); g.fill(); }
    g.fillStyle = ink; g.beginPath(); g.roundRect(x - 28, y - 32, 56, 64, 12); g.fill(); g.fillStyle = c.iris; g.beginPath(); g.roundRect(x - 23, y - 27, 46, 54, 9); g.fill();
    const pw = e === 'big' ? 40 : e === 'mid' ? 24 : e === 'smug' || e === 'talk' ? 20 : 11; g.fillStyle = ink; g.beginPath(); g.roundRect(x - pw / 2, y - 24, pw, 48, Math.min(8, pw / 2)); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x - 14, y - 19, 13, 13); if (e === 'big') g.fillRect(x + 6, y + 8, 8, 8);
    if (e === 'hiss') { g.strokeStyle = c.fur === '#3b3644' ? '#cfc6dc' : ink; g.lineWidth = 9; g.beginPath(); g.moveTo(x + sx * 28, y - 48); g.lineTo(x - sx * 24, y - 30); g.stroke(); }
    if (e === 'half') { g.fillStyle = c.fur; g.beginPath(); g.roundRect(x - 29, y - 33, 58, 35, [12, 12, 0, 0]); g.fill(); g.fillStyle = eyeO; g.fillRect(x - 30, y, 60, 6); }
    if (c.chubby || e === 'smug') { g.fillStyle = c.pat === 'point' ? '#cdb59c' : c.fur; g.beginPath(); g.roundRect(x - 29, y - 33, 58, 23, [12, 12, 0, 0]); g.fill(); g.fillStyle = ink; g.fillRect(x - 30, y - 12, 60, 6); }
    if (c.lash) { g.strokeStyle = ink; g.lineWidth = 5; for (const k of [0, 1]) { g.beginPath(); g.moveTo(x + sx * 24, y - 26 + k * 12); g.lineTo(x + sx * 38, y - 36 + k * 14); g.stroke(); } } }
  if (c.wrinkle) { g.strokeStyle = c.dark; g.lineWidth = 5; for (const [y, k] of [[14, 34], [28, 46], [42, 26]]) { g.beginPath(); g.moveTo(115 - k, y + 5); g.quadraticCurveTo(115, y - 6, 115 + k, y + 5); g.stroke(); } for (const q of [-1, 1]) for (const y of [150, 162]) { g.beginPath(); g.moveTo(115 + q * 60, y); g.lineTo(115 + q * 88, y - 6); g.stroke(); } }
  g.fillStyle = c.pat === 'point' ? '#fff3e6' : c.fur === '#3b3644' ? '#6a6278' : c.belly; g.beginPath(); g.roundRect(85, 116, 60, 40, 14); g.fill(); g.fillStyle = '#ea6e93'; g.beginPath(); g.roundRect(103, 112, 24, 14, 5); g.fill();
  g.strokeStyle = '#7a3a50'; g.lineWidth = 4.5; g.fillStyle = '#7a3a50';
  if (e === 'hiss') { g.fillStyle = '#7a2a44'; g.beginPath(); g.roundRect(82, 126, 66, 60, 16); g.fill(); g.fillStyle = '#ef8f9a'; g.beginPath(); g.roundRect(98, 164, 34, 18, 8); g.fill(); g.fillStyle = '#fff'; for (const x of [88, 124]) { g.beginPath(); g.moveTo(x, 126); g.lineTo(x + 18, 126); g.lineTo(x + 9, 150); g.fill(); } }
  else if (e === 'yawn') { g.beginPath(); g.roundRect(92, 126, 46, 60, 20); g.fill(); g.fillStyle = '#ef8f9a'; g.beginPath(); g.roundRect(100, 162, 30, 20, 9); g.fill(); }
  else if (e === 'drink') { g.beginPath(); g.arc(115, 140, 9, 0, 7); g.fill(); }
  else if (e === 'talk') { g.beginPath(); g.roundRect(104, 132, 22, 16, 7); g.fill(); }
  else if (e === 'smug') { g.beginPath(); g.moveTo(98, 138); g.quadraticCurveTo(116, 148, 138, 130); g.stroke(); }
  else { g.beginPath(); g.moveTo(97, 134); g.lineTo(106, 141); g.lineTo(115, 133); g.lineTo(124, 141); g.lineTo(133, 134); g.stroke(); }
}
function outfitParts(c, B, H) {
  if (c.stripe) for (let i = 0; i < 4; i++) B.push(part(rbox(0.9, 0.07, 0.68, 0.02, 1), c.stripe, [0, 0.5 + i * 0.18, 0]));
  if (c.coon) { const m = '#e9cfa8', M = '#c39a6c';
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; for (const [r, y, col, h] of [[0.42, 1.12, m, 0.5], [0.5, 1.2, M, 0.42]]) B.push(part(new THREE.ConeGeometry(0.15, h, 5), col, [Math.sin(a) * r, y - 0.12, Math.cos(a) * r * 0.85], [Math.cos(a) * 2.5, 0, -Math.sin(a) * 2.5])); }
    for (const sx of [-1, 1]) { H.push(part(new THREE.ConeGeometry(0.045, 0.26, 4), c.dark, [sx * 0.37, 1.3, 0.02], [0, 0, -sx * 0.18])); for (let i = 0; i < 3; i++) H.push(part(new THREE.ConeGeometry(0.1, 0.34, 5), i % 2 ? c.fur : m, [sx * (0.55 + 0.02 * i), 0.36 - i * 0.12, 0.1], [0, 0, -sx * (1.9 + i * 0.25)])); }
    if (!c.stripe) { B.push(part(rbox(0.12, 0.8, 0.05, 0.02, 1), '#5f7d46', [0, 0.74, 0.33])); for (let i = 0; i < 3; i++) B.push(part(rbox(0.08, 0.08, 0.04, 0.03, 1), '#f3e2b8', [0, 0.5 + i * 0.18, 0.37])); for (let i = 0; i < 6; i++) B.push(part(rbox(0.03, 0.78, 0.02, 0.008, 1), '#93b375', [-0.36 + (i > 2 ? i + 0.4 : i - 0.4) * 0.135, 0.76, 0.325])); for (const sx of [-1, 1]) B.push(part(rbox(0.24, 0.18, 0.04, 0.02, 1), '#6b8a50', [sx * 0.25, 0.52, 0.335])); } }
  if (c.hood && !c.stripe) { const d = c.fur === '#3b3644' ? '#6353ac' : '#8b91a2'; B.push(part(rbox(0.8, 0.34, 0.3, 0.13, 2), d, [0, 1.14, -0.32])); B.push(part(rbox(0.88, 0.14, 0.7, 0.06, 2), d, [0, 1.15, 0.02])); B.push(part(rbox(0.52, 0.24, 0.05, 0.03, 1), d, [0, 0.56, 0.32])); for (const sx of [-1, 1]) B.push(part(rbox(0.03, 0.26, 0.03, 0.01, 1), '#ffffff', [sx * 0.12, 0.98, 0.35])); }
  if (c.tank && !c.stripe) { B.push(part(rbox(0.9, 0.16, 0.7, 0.05, 2), c.fur, [0, 1.15, 0])); B.push(part(rbox(0.9, 0.13, 0.78, 0.06, 2), '#ffffff', [0, 1.14, -0.02])); for (const sx of [-1, 1]) { B.push(part(rbox(0.2, 0.5, 0.09, 0.03, 2), '#ffffff', [sx * 0.29, 0.93, 0.35])); B.push(part(rbox(0.2, 0.05, 0.1, 0.01, 1), '#5ab0ee', [sx * 0.29, 0.75, 0.352])); } }
  if (c.scrubs && !c.stripe) { for (const sx of [-1, 1]) B.push(part(rbox(0.09, 0.34, 0.04, 0.02, 1), '#ffffff', [sx * 0.09, 1.02, 0.325], [0, 0, -sx * 0.5])); B.push(part(rbox(0.24, 0.2, 0.03, 0.02, 1), '#1f8a88', [0.22, 0.7, 0.33])); B.push(part(rbox(0.1, 0.03, 0.02, 0.005, 1), '#ffffff', [0.22, 0.7, 0.35])); B.push(part(rbox(0.03, 0.1, 0.02, 0.005, 1), '#ffffff', [0.22, 0.7, 0.35])); }
  if (c.mask) { H.push(part(rbox(0.86, 0.2, 0.09, 0.05, 2), '#8a6fd0', [0, 0.77, 0.41], [-0.22, 0, 0])); H.push(part(rbox(1.08, 0.07, 0.84, 0.03, 1), '#6f55b8', [0, 0.78, 0])); }
}
const geoCache = new Map(), texCache = new Map();
export function makeCat(c, seed = 0) {
  const root = new THREE.Group(), key = (c.id || '') + c.fur + c.shirt + (c.acc || '') + (c.stripe || '');
  if (!geoCache.has(key)) {
    const wide = c.chubby ? 1.32 : 1, B = [], H = [], A = [], T = [];
    for (const sx of [-1, 1]) { B.push(part(rbox(0.26, 0.4, 0.3, 0.07, 2), c.fur, [sx * 0.21 * wide, 0.22, 0])); B.push(part(rbox(0.29, 0.13, 0.38, 0.05, 2), c.pat === 'point' ? c.dark : c.belly, [sx * 0.21 * wide, 0.07, 0.05])); }
    B.push(part(rbox(0.86 * wide, 0.84, 0.64 * wide, 0.16, 2), c.shirt, [0, 0.78, 0])); if (c.chubby) B.push(part(rbox(0.8, 0.66, 0.12, 0.06, 2), c.belly, [0, 0.72, 0.41]));
    if (c.acc === 'scarf') { B.push(part(rbox(0.84, 0.16, 0.74, 0.06, 2), '#e2574c', [0, 1.16, 0])); B.push(part(rbox(0.2, 0.44, 0.08, 0.03, 2), '#e2574c', [0.2, 0.94, 0.36])); }
    H.push(part(rbox(1.04 * (c.chubby ? 1.16 : 1), 0.84, 0.8, 0.13, 2), c.fur, [0, 0.41, 0])); if (c.chubby) for (const sx of [-1, 1]) H.push(part(rbox(0.34, 0.36, 0.56, 0.14, 2), c.fur, [sx * 0.56, 0.2, 0.08]));
    for (const sx of [-1, 1]) { const ec = c.pat === 'calico' ? (sx < 0 ? c.dark : '#5a4a52') : c.pat === 'solid' ? c.fur : c.dark; const k = c.earK || 1; H.push(part(cone4(0.23 * k, 0.42 * k), ec, [sx * 0.33, 0.8 + 0.17 * k, 0.02], [0, 0, -sx * 0.1])); H.push(part(cone4(0.13 * k, 0.27 * k), '#ffc2d0', [sx * 0.33, 0.8 + 0.12 * k, 0.12], [0, 0, -sx * 0.1])); }
    if (c.pat === 'tabby') for (const x of [-0.13, 0, 0.13]) H.push(part(rbox(0.06, 0.03, 0.6, 0.012, 1), c.dark, [x, 0.835, -0.05]));
    if (c.pat === 'calico') { H.push(part(rbox(0.46, 0.4, 0.6, 0.1, 2), c.dark, [-0.3, 0.63, -0.08])); H.push(part(rbox(0.34, 0.3, 0.5, 0.1, 2), '#5a4a52', [0.36, 0.69, -0.12])); }
    if (c.acc === 'cap') { H.push(part(rbox(0.9, 0.2, 0.76, 0.09, 2), '#4f8fd6', [0, 0.86, -0.02])); H.push(part(rbox(0.6, 0.05, 0.34, 0.02, 1), '#3f78bd', [0, 0.8, 0.5])); }
    if (c.acc === 'beanie') { H.push(part(rbox(0.8, 0.28, 0.72, 0.12, 2), '#e8588a', [0, 0.9, -0.02])); H.push(part(new THREE.SphereGeometry(0.12, 12, 8), '#ffffff', [0, 1.1, 0])); }
    if (c.acc === 'glasses') for (const sx of [-1, 1]) H.push(part(new THREE.TorusGeometry(0.17, 0.02, 6, 20), '#4a2f3a', [sx * 0.208, 0.475, 0.44]));
    if (c.acc === 'bow') for (const sx of [-1, 1]) H.push(part(cone4(0.14, 0.24), '#ff6f9e', [sx * 0.12, 0.92, 0.2], [0, 0, sx * Math.PI / 2]));
    A.push(part(rbox(0.21, 0.36, 0.24, 0.07, 2), c.tank ? c.fur : c.shirt, [0, -0.12, 0])); if (c.tank) A.push(part(rbox(0.33, 0.28, 0.32, 0.12, 2), c.fur, [0, -0.12, 0.02]));
    outfitParts(c, B, H, A); A.push(part(rbox(0.19, 0.3, 0.21, 0.06, 2), c.fur, [0, -0.34, 0])); A.push(part(rbox(0.22, 0.15, 0.24, 0.06, 2), c.pat === 'point' ? c.dark : c.belly, [0, -0.5, 0]));
    for (let i = 0; i < 5; i++) T.push(part(rbox(0.15, 0.24, 0.15, 0.05, 2), i > 2 || (c.pat === 'tabby' && i % 2) ? c.dark : c.fur, [0, 0.1 + i * 0.17, -0.05 * i * i * 0.35]));
    geoCache.set(key, [B, H, A, T].map(p => mergeGeometries(p)));
  }
  const [gB, gH, gA, gT] = geoCache.get(key), mk = g => mesh(g, vcMat);
  const bodyG = new THREE.Group(); root.add(bodyG); bodyG.add(mk(gB));
  const wide = c.chubby ? 1.32 : 1, arms = []; for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.5 * wide, 1.08, 0); p.add(mk(gA)); bodyG.add(p); arms.push(p); }
  const tail = new THREE.Group(); tail.position.set(0, 0.5, -0.3 * wide); tail.add(mk(gT)); bodyG.add(tail);
  const headG = new THREE.Group(); headG.position.y = 1.2; bodyG.add(headG); headG.add(mk(gH));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.94 * (c.chubby ? 1.1 : 1), 0.797), new THREE.MeshLambertMaterial({ transparent: true })); face.position.set(0, 0.4, 0.407); face.receiveShadow = true; headG.add(face);
  const setExpr = e => { const k = key + e; if (!texCache.has(k)) texCache.set(k, canvasTex(230, 195, g => drawCatFace(g, c, e))); const m = texCache.get(k); if (face.material.map !== m) { const first = !face.material.map; face.material.map = m; if (first) face.material.needsUpdate = true; } };
  const ph = seed * 1.37;
  return { root, bodyG, headG, arms, tail, cfg: c,
    update(t, o = {}) {
      root.visible = true; const u = t + ph; bodyG.scale.y = 1 + 0.013 * Math.sin(u * 2.3); bodyG.position.y = o.hop ? o.hop * 0.18 * Math.abs(Math.sin(u * 8)) : 0;
      headG.rotation.set(o.pitch || 0, (o.yaw || 0) + (o.still ? 0 : 0.06 * Math.sin(u * 0.9)), (o.tilt || 0) + (o.still ? 0 : 0.04 * Math.sin(u * 1.4)));
      arms.forEach((a, i) => { const d = o.arm?.[i]; a.rotation.set(d ? d.x : o.run ? 0.9 * Math.sin(u * 16 + i * Math.PI) : 0.06 * Math.sin(u * 2), 0, (i ? 1 : -1) * (d ? d.z ?? 0.1 : 0.12)); });
      tail.rotation.set(-0.5, 0, 0.35 * Math.sin(u * (o.wag || 2)));
      const e = o.expr || 'idle'; setExpr(o.talk ? (Math.sin(t * 15) > 0 ? 'talk' : 'smug') : (e === 'idle' && u % 3.3 < 0.13) ? 'blink' : e);
    } };
}


export function makeMate(id, pj) { const c = MATES[id], cfg = pj ? { ...c, id: c.id + 'pj', shirt: c.pj, stripe: '#ffffff', tank: false } : c; const k = makeCat(cfg, id.length * 3 + id.charCodeAt(0)); k.size = c.size; k.name = c.name; if (id.startsWith('sia')) k.sync = true; return k; }

// ------------------------------------------------------------------ 负鼠: 四脚走, 不穿衣服, 灰毛 + 黑色大尾巴 + 圆溜溜的眼睛
export function makePossum() {
  const root = new THREE.Group(), g1 = '#9a9aa6', g2 = '#83838f', cream = '#efe6dc';
  const bodyG = new THREE.Group(); root.add(bodyG);
  bodyG.add(join([part(rbox(0.78, 0.7, 1.2, 0.28, 4), g1, [0, 0.72, -0.1]), part(rbox(0.6, 0.4, 1.0, 0.18, 3), cream, [0, 0.5, -0.02]), part(rbox(0.6, 0.3, 0.9, 0.14, 3), g2, [0, 1.0, -0.15])]));
  const legs = []; for (const [x, z] of [[-0.24, 0.36], [0.24, 0.36], [-0.26, -0.5], [0.26, -0.5]]) { const p = new THREE.Group(); p.position.set(x, 0.56, z); p.add(join([part(rbox(0.22, 0.46, 0.24, 0.09, 2), g2, [0, -0.22, 0]), part(rbox(0.24, 0.14, 0.32, 0.06, 2), '#e9a9ae', [0, -0.48, 0.06])])); bodyG.add(p); legs.push(p); }
  const headG = new THREE.Group(); headG.position.set(0, 1.0, 0.5); bodyG.add(headG);
  headG.add(join([part(rbox(0.86, 0.72, 0.7, 0.26, 4), g1, [0, 0.12, 0.08]), part(rbox(0.56, 0.34, 0.3, 0.14, 3), cream, [0, -0.06, 0.4]), part(rbox(0.36, 0.26, 0.34, 0.12, 3), cream, [0, -0.02, 0.52]), part(rbox(0.17, 0.12, 0.1, 0.05, 3), '#f08aa0', [0, 0.05, 0.7])]));
  const ears = []; for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.34, 0.44, 0.02); p.add(join([part(new THREE.SphereGeometry(0.22, 18, 12), g2, [0, 0.16, 0], [0, 0, 0], [0.85, 1.15, 0.35]), part(new THREE.SphereGeometry(0.15, 16, 10), '#f4b3bd', [0, 0.16, 0.05], [0, 0, 0], [0.85, 1.15, 0.35])])); headG.add(p); ears.push(p); }
  const eyeM = std('#17121c'), glowM = new THREE.MeshBasicMaterial({ color: '#fff6c0' }), hiM = new THREE.MeshBasicMaterial({ color: '#ffffff' }), eyes = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.235, 0.2, 0.42); const w = mesh(new THREE.SphereGeometry(0.155, 20, 14), std('#ffffff'), false); w.scale.z = 0.5; const e = mesh(new THREE.SphereGeometry(0.145, 20, 14), eyeM, false); e.scale.z = 0.7; e.position.z = 0.02; const h = mesh(new THREE.SphereGeometry(0.045, 10, 8), hiM, false, false); h.position.set(-0.045, 0.055, 0.115); p.add(w, e, h); headG.add(p); eyes.push({ p, w, e, h }); }
  const mouth = box(0.12, 0.1, 0.05, '#7a3a4a', 0.04); mouth.position.set(0, -0.14, 0.69); headG.add(mouth);
  const wk = std('#f5f2ee'); for (const sx of [-1, 1]) for (const a of [-0.2, 0.1]) { const w = box(0.4, 0.012, 0.012, wk, 0.004); w.position.set(sx * 0.36, -0.03 + a * 0.2, 0.55); w.rotation.set(0, sx * 0.5, sx * a); headG.add(w); }
  const tail = []; { let par = bodyG; for (let i = 0; i < 7; i++) { const s = new THREE.Group(); s.position.set(0, i ? 0 : 0.82, i ? -0.24 : -0.62); const k = 0.2 + 0.16 * Math.sin((i + 1) / 7 * Math.PI * 0.8); s.add(join([part(rbox(k, k, 0.34, 0.09, 2), i ? '#26222c' : g2, [0, 0, -0.13])])); par.add(s); par = s; tail.push(s); } }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, headG, bodyG, legs,
    // walk, eye (眼睛大小 1..1.6), glow (夜里反光), paws 0..1 (前爪扒在玻璃上), gasp
    update(t, o = {}) {
      root.visible = true; const w = o.walk || 0, bl = (t % 2.7) < 0.12 && !o.gasp && !o.awake ? 0.12 : 1; bodyG.position.y = 0.05 * w * Math.abs(Math.sin(t * 9)); bodyG.scale.y = 1 + 0.015 * Math.sin(t * 3); bodyG.rotation.x = -0.5 * (o.paws || 0);
      legs.forEach((l, i) => l.rotation.x = i < 2 && o.paws ? -0.95 * o.paws + 0.05 * Math.sin(t * 3 + i) : w * 0.6 * Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)));
      headG.rotation.set((o.pitch || 0) + 0.5 * (o.paws || 0), (o.yaw || 0) + (o.gasp ? 0 : 0.08 * Math.sin(t * 1.4)), (o.tilt || 0) + (o.gasp ? 0.03 * Math.sin(t * 50) : 0.05 * Math.sin(t * 1.1)));
      const k = o.eye || 1; eyes.forEach(({ p, w: wh, e, h }) => { p.scale.set(k, k * bl, 1); e.material = o.glow ? glowM : eyeM; h.visible = !o.glow; wh.visible = k > 1.15; const q = k > 1.15 ? 0.62 : 1; e.scale.set(q, q, 0.7); });
      ears.forEach((e, i) => { const sx = i ? 1 : -1; e.rotation.set(0, 0, -sx * (0.25 + (o.gasp ? 0.5 : 0) + 0.2 * Math.max(0, Math.sin(t * 2.3 + i * 2)) ** 12)); }); mouth.visible = !!o.gasp;
      tail.forEach((s, i) => { s.rotation.x = i ? 0.22 : 0.5; s.rotation.y = 0.22 * Math.sin(t * 2.2 - i * 0.6); });
    } };
}

// ------------------------------------------------------------------ 罐头 (r 0.22, h 0.5). notes: [[文字, 底色], ...] 贴一圈便利贴
const zhf = (g, s, x, y, size, col) => { g.font = `bold ${size}px "WenQuanYi Zen Hei"`; g.textAlign = 'center'; g.fillStyle = col; g.fillText(s, x, y); };
const noteTex = new Map();
export function makeNote(text, col, size = 0.3) {
  const k = text + col; if (!noteTex.has(k)) noteTex.set(k, canvasTex(128, 128, g => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, 128, 22); g.fillStyle = 'rgba(120,80,60,0.18)'; g.beginPath(); g.moveTo(128, 100); g.lineTo(100, 128); g.lineTo(128, 128); g.fill(); const L = text.split('\n'); L.forEach((s, i) => zhf(g, s, 64, 64 + 18 + (i - (L.length - 1) / 2) * 40 - (L.length > 1 ? 2 : 0), L.length > 1 ? 34 : s.length > 2 ? 38 : 54, '#42263f')); }));
  const m = mesh(new THREE.PlaneGeometry(size, size), std('#ffffff', { map: noteTex.get(k), side: THREE.DoubleSide })); return m;
}
const canLabel = canvasTex(768, 256, g => { g.fillStyle = '#3f86d8'; g.fillRect(0, 0, 768, 256); g.fillStyle = '#ffd23a'; g.fillRect(0, 26, 768, 14); g.fillRect(0, 216, 768, 14); for (const x of [192, 576]) { g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x, 128, 130, 78, 0, 0, 7); g.fill(); zhf(g, 'TUNA', x, 124, 56, '#e8455f'); zhf(g, '金枪鱼', x, 172, 42, '#42263f'); } });
export function makeCan(notes = [], open = false) {
  const root = new THREE.Group(), st = std('#d5dae3', { metalness: 0.45, roughness: 0.4 });
  const b = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 36, 1, open), std('#ffffff', { map: canLabel, side: open ? THREE.DoubleSide : THREE.FrontSide })); b.rotation.y = -Math.PI / 2; root.add(b);
  for (const y of [-0.235, 0.235]) { const r = mesh(new THREE.TorusGeometry(0.215, 0.018, 8, 36), st); r.rotation.x = Math.PI / 2; r.position.y = y; root.add(r); if (!open || y < 0) { const c = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 36), st); c.position.y = y; root.add(c); } }
  if (open) { const l = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.015, 30), st); l.position.set(0, 0.42, -0.16); l.rotation.x = 1.25; root.add(l); }
  else { const tb = mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 16), st); tb.rotation.x = Math.PI / 2; tb.position.set(0, 0.258, 0.07); root.add(tb); }
  notes.forEach(([s, c, a, y, rz, z = 0, q = 0.2], i) => { const n = makeNote(s, c, q), h = new THREE.Group(); h.rotation.y = a; n.position.set(0, y, 0.232 + z); n.rotation.z = rz; h.add(n); root.add(h); });
  return root;
}
export const NOTE7 = [['我的', '#ffe14a', -0.68, 0.11, 0.1], ['我的', '#ff9fc2', 0, 0.115, -0.08, 0.014], ['我的', '#9be3b4', 0.68, 0.11, 0.09], ['我的', '#9fd2ff', -1.02, -0.09, -0.08], ['我的', '#ffb86a', -0.34, -0.085, 0.07, 0.014], ['我的', '#cdb5ff', 0.34, -0.09, -0.09, 0.002], ['我的', '#ffffff', 1.02, -0.09, 0.06, 0.014]].map(n => [...n.slice(0, 5), n[5] || 0, 0.168]);
export function makeChicken() {   // 鸡胸肉 (贴着 "150g")
  const root = new THREE.Group(), m = std('#f6c9a4'), a = mesh(new THREE.SphereGeometry(0.26, 22, 16), m); a.scale.set(1.25, 0.62, 0.72); root.add(a); const b = mesh(new THREE.SphereGeometry(0.18, 18, 12), m); b.scale.set(1.3, 0.62, 0.7); b.position.set(0.26, -0.03, 0); root.add(b);
  for (let i = 0; i < 3; i++) { const l = box(0.025, 0.02, 0.24, '#b9713c', 0.008); l.position.set(-0.14 + i * 0.13, 0.15 - Math.abs(i - 1) * 0.012, 0.02); l.rotation.y = 0.5; root.add(l); } return root;
}
