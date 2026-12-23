// 第三集新角色: 看房猫群 (合并网格, 80 只也画得动) / 布偶猫 / 戴金链子的英短 / 凤头鹦鹉中介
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
export const RAGDOLL = { fur: '#fbf1e2', dark: '#7d5a4a', belly: '#ffffff', shirt: '#d8bc8e', pat: 'point', iris: '#3f9dff', lash: true };
export const SHORTHAIR = { fur: '#8f9bb0', dark: '#8f9bb0', belly: '#9fabc0', shirt: '#8f9bb0', pat: 'solid', iris: '#f08a2c', chubby: true };

// 表情: idle(细瞳孔) mid big(瞳孔放大) blink sleep happy smug talk
function drawCatFace(g, c, e) {
  const w = 230, h = 195, ink = '#231a26'; g.clearRect(0, 0, w, h);
  if (c.pat === 'point') { const gr = g.createRadialGradient(115, 118, 14, 115, 112, 92); gr.addColorStop(0, c.dark); gr.addColorStop(0.55, c.dark + '99'); gr.addColorStop(1, c.dark + '00'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  if (c.pat === 'calico') { g.fillStyle = c.dark; g.beginPath(); g.roundRect(-10, -10, 104, 104, 20); g.fill(); g.fillStyle = '#5a4a52'; g.beginPath(); g.roundRect(176, -10, 80, 66, 18); g.fill(); }
  if (c.pat === 'tabby') { g.fillStyle = c.dark; for (const x of [84, 109, 134]) { g.beginPath(); g.roundRect(x, -8, 12, x === 109 ? 44 : 32, 6); g.fill(); } for (const s of [0, 1]) for (const y of [104, 126]) { g.beginPath(); g.roundRect(s ? 208 : -8, y, 30, 9, 4); g.fill(); } }
  g.fillStyle = 'rgba(255,120,150,0.45)'; for (const x of [18, 180]) { g.beginPath(); g.roundRect(x, 124, 32, 14, 5); g.fill(); }
  const eyeO = c.pat === 'point' || c.fur === '#3b3644' || c.fur === '#5a5463' ? '#ffffff' : ink;
  for (const sx of [-1, 1]) { const x = 115 + sx * 52, y = 82; g.lineCap = 'round';
    if (e === 'blink' || e === 'sleep') { g.strokeStyle = eyeO; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 22, y + 2); g.quadraticCurveTo(x, y + (e === 'sleep' ? 16 : 6), x + 22, y + 2); g.stroke(); continue; }
    if (e === 'happy') { g.strokeStyle = eyeO; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 22, y + 12); g.lineTo(x, y - 8); g.lineTo(x + 22, y + 12); g.stroke(); continue; }
    g.fillStyle = ink; g.beginPath(); g.roundRect(x - 28, y - 32, 56, 64, 12); g.fill(); g.fillStyle = c.iris; g.beginPath(); g.roundRect(x - 23, y - 27, 46, 54, 9); g.fill();
    const pw = e === 'big' ? 40 : e === 'mid' ? 24 : e === 'smug' || e === 'talk' ? 20 : 11; g.fillStyle = ink; g.beginPath(); g.roundRect(x - pw / 2, y - 24, pw, 48, Math.min(8, pw / 2)); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x - 14, y - 19, 13, 13); if (e === 'big') g.fillRect(x + 6, y + 8, 8, 8);
    if (c.chubby || e === 'smug') { g.fillStyle = c.fur; g.fillRect(x - 32, y - 38, 64, 28); g.fillStyle = ink; g.fillRect(x - 30, y - 12, 60, 6); }
    if (c.lash) { g.strokeStyle = ink; g.lineWidth = 5; for (const k of [0, 1]) { g.beginPath(); g.moveTo(x + sx * 24, y - 26 + k * 12); g.lineTo(x + sx * 38, y - 36 + k * 14); g.stroke(); } } }
  g.fillStyle = c.pat === 'point' ? '#fff3e6' : c.belly; g.beginPath(); g.roundRect(85, 116, 60, 40, 14); g.fill(); g.fillStyle = '#ea6e93'; g.beginPath(); g.roundRect(103, 112, 24, 14, 5); g.fill();
  g.strokeStyle = '#7a3a50'; g.lineWidth = 4.5; g.fillStyle = '#7a3a50';
  if (e === 'talk') { g.beginPath(); g.roundRect(104, 132, 22, 16, 7); g.fill(); }
  else if (e === 'smug') { g.beginPath(); g.moveTo(98, 138); g.quadraticCurveTo(116, 148, 138, 130); g.stroke(); }
  else { g.beginPath(); g.moveTo(97, 134); g.lineTo(106, 141); g.lineTo(115, 133); g.lineTo(124, 141); g.lineTo(133, 134); g.stroke(); }
}
const geoCache = new Map(), texCache = new Map();
export function makeCat(c, seed = 0) {
  const root = new THREE.Group(), key = c.fur + c.shirt + (c.acc || '');
  if (!geoCache.has(key)) {
    const wide = c.chubby ? 1.32 : 1, B = [], H = [], A = [], T = [];
    for (const sx of [-1, 1]) { B.push(part(rbox(0.26, 0.4, 0.3, 0.07, 2), c.fur, [sx * 0.21 * wide, 0.22, 0])); B.push(part(rbox(0.29, 0.13, 0.38, 0.05, 2), c.pat === 'point' ? c.dark : c.belly, [sx * 0.21 * wide, 0.07, 0.05])); }
    B.push(part(rbox(0.86 * wide, 0.84, 0.64 * wide, 0.16, 2), c.shirt, [0, 0.78, 0])); if (c.chubby) B.push(part(rbox(0.8, 0.66, 0.12, 0.06, 2), c.belly, [0, 0.72, 0.41]));
    if (c.acc === 'scarf') { B.push(part(rbox(0.84, 0.16, 0.74, 0.06, 2), '#e2574c', [0, 1.16, 0])); B.push(part(rbox(0.2, 0.44, 0.08, 0.03, 2), '#e2574c', [0.2, 0.94, 0.36])); }
    H.push(part(rbox(1.04 * (c.chubby ? 1.16 : 1), 0.84, 0.8, 0.13, 2), c.fur, [0, 0.41, 0])); if (c.chubby) for (const sx of [-1, 1]) H.push(part(rbox(0.34, 0.36, 0.56, 0.14, 2), c.fur, [sx * 0.56, 0.2, 0.08]));
    for (const sx of [-1, 1]) { const ec = c.pat === 'calico' ? (sx < 0 ? c.dark : '#5a4a52') : c.pat === 'solid' ? c.fur : c.dark; const k = c.chubby ? 0.75 : 1; H.push(part(cone4(0.23 * k, 0.42 * k), ec, [sx * 0.33, 0.8 + 0.17 * k, 0.02], [0, 0, -sx * 0.1])); H.push(part(cone4(0.13 * k, 0.27 * k), '#ffc2d0', [sx * 0.33, 0.8 + 0.12 * k, 0.12], [0, 0, -sx * 0.1])); }
    if (c.pat === 'tabby') for (const x of [-0.13, 0, 0.13]) H.push(part(rbox(0.06, 0.03, 0.6, 0.012, 1), c.dark, [x, 0.835, -0.05]));
    if (c.pat === 'calico') { H.push(part(rbox(0.46, 0.4, 0.6, 0.1, 2), c.dark, [-0.3, 0.63, -0.08])); H.push(part(rbox(0.34, 0.3, 0.5, 0.1, 2), '#5a4a52', [0.36, 0.69, -0.12])); }
    if (c.acc === 'cap') { H.push(part(rbox(0.9, 0.2, 0.76, 0.09, 2), '#4f8fd6', [0, 0.86, -0.02])); H.push(part(rbox(0.6, 0.05, 0.34, 0.02, 1), '#3f78bd', [0, 0.8, 0.5])); }
    if (c.acc === 'beanie') { H.push(part(rbox(0.8, 0.28, 0.72, 0.12, 2), '#e8588a', [0, 0.9, -0.02])); H.push(part(new THREE.SphereGeometry(0.12, 12, 8), '#ffffff', [0, 1.1, 0])); }
    if (c.acc === 'glasses') for (const sx of [-1, 1]) H.push(part(new THREE.TorusGeometry(0.17, 0.02, 6, 20), '#4a2f3a', [sx * 0.208, 0.475, 0.44]));
    if (c.acc === 'bow') for (const sx of [-1, 1]) H.push(part(cone4(0.14, 0.24), '#ff6f9e', [sx * 0.12, 0.92, 0.2], [0, 0, sx * Math.PI / 2]));
    A.push(part(rbox(0.21, 0.36, 0.24, 0.07, 2), c.shirt, [0, -0.12, 0])); A.push(part(rbox(0.19, 0.3, 0.21, 0.06, 2), c.fur, [0, -0.34, 0])); A.push(part(rbox(0.22, 0.15, 0.24, 0.06, 2), c.pat === 'point' ? c.dark : c.belly, [0, -0.5, 0]));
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

// 布偶猫: 米色风衣 + 带彩色分页的厚文件夹
export function makeRagdoll() {
  const k = makeCat(RAGDOLL, 3), cream = '#fff7ec', P = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) P.push(part(new THREE.ConeGeometry(0.1, 0.3, 5), cream, [sx * (0.5 + 0.03 * i), 0.36 - i * 0.1, 0.12 - i * 0.05], [0, 0, -sx * (1.9 + i * 0.2)]));
  k.headG.add(join(P));
  const coat = [part(rbox(0.94, 0.3, 0.7, 0.05, 2), '#d8bc8e', [0, 0.36, 0]), part(rbox(0.92, 0.09, 0.71, 0.03, 2), '#a8814e', [0, 0.72, 0]), part(rbox(0.16, 0.14, 0.05, 0.02, 1), '#f2c230', [0, 0.72, 0.36])];
  for (const sx of [-1, 1]) coat.push(part(rbox(0.2, 0.4, 0.05, 0.02, 1), '#c9a873', [sx * 0.16, 1.0, 0.33], [0, 0, sx * 0.42]), part(rbox(0.05, 0.05, 0.04, 0.02, 1), '#7a5a34', [sx * 0.14, 0.58, 0.35]));
  k.bodyG.add(join(coat));
  // 文件夹: 合页在书脊, open 0..1
  const binder = new THREE.Group(); k.bodyG.add(binder); const halves = [];
  for (const sx of [-1, 1]) { const h = new THREE.Group(); binder.add(h); const cv = box(0.62, 0.8, 0.05, '#3f6fd0', 0.02); cv.position.x = sx * 0.31; h.add(cv); const pg = box(0.56, 0.74, 0.12, '#ffffff', 0.02); pg.position.set(sx * 0.3, 0, 0.07); h.add(pg);
    if (sx > 0) ['#ff5a6a', '#ffb02e', '#ffe14a', '#6fd06a', '#5ec8f2', '#b58cf2'].forEach((c, i) => { const tb = box(0.13, 0.1, 0.03, c, 0.01); tb.position.set(0.62, 0.3 - i * 0.12, 0.05 + 0.015 * i); h.add(tb); });
    halves.push(h); }
  const pgT = canvasTex(180, 236, g => { g.fillStyle = '#fffdf8'; g.fillRect(0, 0, 180, 236); g.fillStyle = '#42263f'; g.font = 'bold 34px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('目 录', 90, 42); g.font = '17px "WenQuanYi Zen Hei"'; g.textAlign = 'left'; ['1 自我介绍', '2 推荐信 ×12', '3 收入证明', '4 睡姿合影', '5 前房东感谢信', '6 附录'].forEach((s, i) => { g.fillStyle = ['#ff5a6a', '#ffb02e', '#e0b800', '#4fae4a', '#3fa8d8', '#8464c4'][i]; g.fillRect(14, 62 + i * 28, 10, 18); g.fillStyle = '#42263f'; g.fillText(s, 32, 77 + i * 28); }); });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.71), std('#ffffff', { map: pgT })); pl.position.set(-0.3, 0, 0.133); halves[0].add(pl);
  binder.traverse(o => { if (o.isMesh) o.castShadow = true; });
  k.binder = binder; k.setBinder = o => { halves[0].rotation.y = lerp(1.5, 0.22, o); halves[1].rotation.y = lerp(-1.5, -0.22, o); };
  return k;
}
// 金链子英短: 墨镜推在头上
export function makeShorthair() {
  const k = makeCat(SHORTHAIR, 5), gold = std('#ffc928', { metalness: 0.55, roughness: 0.28, emissive: new THREE.Color('#c98a00'), emissiveIntensity: 0.25 });
  for (let i = 0; i < 19; i++) { const a = -1.75 + i * 3.5 / 18, l = mesh(new THREE.TorusGeometry(0.075, 0.03, 8, 14), gold); l.position.set(Math.sin(a) * 0.56, 1.14 - 0.3 * Math.cos(a) ** 2, 0.1 + Math.cos(a) * 0.42); l.rotation.set(0.4, a, i % 2 ? 0.8 : -0.8); k.bodyG.add(l); }
  const pd = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24), gold); pd.rotation.x = Math.PI / 2; pd.position.set(0, 0.68, 0.56); k.bodyG.add(pd);
  for (const sx of [-1, 1]) { const b = box(0.36, 0.2, 0.06, std('#1b1620', { roughness: 0.15 }), 0.07); b.position.set(sx * 0.22, 0.86, 0.36); b.rotation.x = -0.5; k.headG.add(b); } const br = box(0.12, 0.04, 0.05, '#1b1620', 0.01); br.position.set(0, 0.88, 0.36); k.headG.add(br);
  return k;
}

// ------------------------------------------------------------------ 凤头鹦鹉中介: 藏蓝西装 + 工牌 + 登记板, 冠毛会竖
function drawBirdFace(g, s) {
  const w = 300, h = 260; g.clearRect(0, 0, w, h);
  for (const sx of [-1, 1]) { const x = 150 + sx * 82, y = 104;
    g.fillStyle = 'rgba(255,214,90,0.75)'; g.beginPath(); g.ellipse(x + sx * 6, 178, 30, 20, 0, 0, 7); g.fill();
    g.fillStyle = '#cfe0f2'; g.beginPath(); g.arc(x, y, 42, 0, 7); g.fill();
    if (s.blink) { g.strokeStyle = '#231a26'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 24, y); g.lineTo(x + 24, y); g.stroke(); continue; }
    if (s.scared) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill(); g.strokeStyle = '#231a26'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#231a26'; g.beginPath(); g.arc(x + s.look * 14, y, 11, 0, 7); g.fill(); }
    else { g.fillStyle = '#231a26'; g.beginPath(); g.arc(x, y, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 15, y - 17, 15, 15); g.fillRect(x + 5, y + 5, 7, 7); }
    g.strokeStyle = '#9aa6b8'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 28, 44 - (s.scared ? (sx < 0 ? -4 : 12) : sx * 0)); g.lineTo(x + 28, 44 - (s.scared ? (sx < 0 ? 12 : -4) : 0)); g.stroke(); }
  if (s.sweat) { g.fillStyle = '#6fc0ff'; for (const [x, y] of [[20, 40 + (s.t * 70) % 60], [282, 60 + (s.t * 60 + 30) % 60]]) { g.beginPath(); g.moveTo(x, y - 20); g.quadraticCurveTo(x + 14, y + 6, x, y + 10); g.quadraticCurveTo(x - 14, y + 6, x, y - 20); g.fill(); } }
}
export function makeCockatoo() {
  const root = new THREE.Group(), W_ = '#fdfdff', navy = '#2f4a86';
  const L_ = []; for (const sx of [-1, 1]) { L_.push(part(rbox(0.14, 0.3, 0.14, 0.04, 2), '#6b7080', [sx * 0.2, 0.16, 0])); for (const d of [-0.1, 0, 0.1]) L_.push(part(rbox(0.07, 0.07, 0.3, 0.03, 2), '#6b7080', [sx * 0.2 + d, 0.04, 0.1], [0, d * 3, 0])); } root.add(join(L_));
  const bodyG = new THREE.Group(); bodyG.position.y = 0.28; root.add(bodyG); const B = [part(rbox(0.94, 1.14, 0.76, 0.26, 3), W_, [0, 0.56, 0]), part(rbox(1.0, 0.9, 0.8, 0.2, 3), navy, [0, 0.66, -0.02]), part(rbox(0.4, 0.74, 0.1, 0.05, 2), '#ffffff', [0, 0.78, 0.36]), part(cone4(0.09, 0.44).rotateX(Math.PI), '#e8455f', [0, 0.74, 0.42])];
  for (const sx of [-1, 1]) { B.push(part(rbox(0.2, 0.6, 0.06, 0.02, 2), '#3f5da3', [sx * 0.24, 0.84, 0.4], [0, 0, sx * 0.28])); B.push(part(rbox(0.05, 0.5, 0.03, 0.01, 1), '#2ec4a0', [sx * 0.13, 0.86, 0.44], [0, 0, sx * 0.24])); }
  for (let i = -1; i <= 1; i++) B.push(part(rbox(0.22, 0.7, 0.07, 0.03, 2), W_, [i * 0.18, 0.1, -0.44], [0.5, 0, i * 0.2])); bodyG.add(join(B));
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), std('#ffffff', { map: canvasTex(170, 120, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 170, 120); g.fillStyle = '#2ec4a0'; g.fillRect(0, 0, 170, 34); g.fillStyle = '#fff'; g.font = 'bold 26px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('AGENT', 85, 26); g.fillStyle = '#2f4a86'; g.font = 'bold 46px "WenQuanYi Zen Hei"'; g.fillText('中介', 85, 90); }) })); badge.position.set(0, 0.52, 0.49); bodyG.add(badge);
  const arms = [], hands = []; for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.54, 1.02, 0); bodyG.add(p); const st = new THREE.Group(); p.add(st); const A = [part(rbox(0.22, 0.56, 0.36, 0.08, 2), navy, [0, -0.24, 0])]; for (let i = -1; i <= 1; i++) A.push(part(rbox(0.12, 0.34, 0.14, 0.05, 2), W_, [0, -0.6, i * 0.12], [i * 0.18, 0, 0])); st.add(join(A)); const h = new THREE.Group(); p.add(h); arms.push(p); hands.push(h); p.userData.st = st; }
  const headG = new THREE.Group(); headG.position.set(0, 1.12, 0); bodyG.add(headG);
  const bk = '#4a4854'; headG.add(join([part(rbox(0.94, 0.86, 0.82, 0.26, 3), W_, [0, 0.42, 0]), part(rbox(0.3, 0.3, 0.3, 0.12, 3), bk, [0, 0.4, 0.5]), part(cone4(0.17, 0.3).rotateX(Math.PI), bk, [0, 0.19, 0.58], [-0.15, 0, 0])]));
  const jaw = box(0.2, 0.1, 0.2, '#38363f', 0.04); headG.add(jaw);
  const faceTex = canvasTex(300, 260, () => {}); const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.78), new THREE.MeshLambertMaterial({ map: faceTex, transparent: true })); face.position.set(0, 0.44, 0.418); headG.add(face);
  const crest = []; for (let i = 0; i < 6; i++) { const p = new THREE.Group(); p.position.set(0, 0.8, 0.24 - i * 0.09); headG.add(p); const L1 = 0.62 + 0.1 * Math.sin(i * 0.6); const f = join([part(rbox(0.17, L1, 0.08, 0.035, 2), '#ffd21f', [0, L1 / 2, 0]), part(cone4(0.11, 0.36), '#ffe14a', [0, L1 + 0.13, -0.05], [-0.35, 0, 0])]); p.add(f); crest.push(p); }
  // 登记板
  const clip = new THREE.Group(); const cb = box(0.72, 0.94, 0.05, '#b9783f', 0.03); clip.add(cb); const cp = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), std('#ffffff', { map: canvasTex(186, 240, g => { g.fillStyle = '#fffef8'; g.fillRect(0, 0, 186, 240); g.fillStyle = '#42263f'; g.textAlign = 'center'; g.font = 'bold 32px "WenQuanYi Zen Hei"'; g.fillText('看房登记', 93, 46); g.font = '18px "WenQuanYi Zen Hei"'; g.textAlign = 'left'; for (let i = 0; i < 6; i++) { g.fillStyle = '#8a7a8a'; g.fillText(`${i + 1}. 猫`, 16, 82 + i * 27); g.fillRect(70, 84 + i * 27, 98, 3); } }) })); cp.position.set(0, -0.03, 0.03); clip.add(cp); const cl = box(0.3, 0.1, 0.08, '#cfd5de', 0.03); cl.position.set(0, 0.44, 0.02); clip.add(cl); hands[1].add(clip);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; }); face.castShadow = false;
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  return { root, headG, bodyG, arms, clip,
    // crest 0..1, lift 0..1 举登记板 (越举越高), point 指向身侧墙上, shake 摇头, scared, talk
    update(t, o = {}) {
      root.visible = true; const cr = o.crest || 0, lf = o.lift || 0; bodyG.scale.y = 1 + 0.012 * Math.sin(t * 2.4); bodyG.position.x = (o.tremble || 0) * 0.014 * Math.sin(t * 57);
      headG.rotation.set((o.pitch || 0), (o.yaw || 0) + (o.shake ? 0.55 * Math.sin(t * 8) * o.shake : 0.06 * Math.sin(t * 1.3)), (o.tilt || 0) + 0.05 * Math.sin(t * 1.7));
      crest.forEach((p, i) => { p.rotation.x = lerp(-1.5 - i * 0.03, 0.35 - i * 0.2, cr) + (0.03 + 0.05 * cr) * Math.sin(t * (4 + cr * 14) + i * 0.7); p.rotation.z = cr * [0, 0.38, -0.38, 0.72, -0.72, 0][i]; });
      const len = 1 + 0.75 * lf; arms[1].userData.st.scale.y = len; arms[1].rotation.set(lerp(-1.15, -Math.PI + 0.12, lf), 0, lerp(-0.28, 0.05, lf));
      arms[0].rotation.set(o.point ? 0 : lerp(0.1, -0.5, lf), 0, o.point ? lerp(-0.1, -1.75 + 0.08 * Math.sin(t * 7), o.point) : o.wave ? -2.5 + 0.3 * Math.sin(t * 8) : -0.12); arms[0].userData.st.scale.y = o.point ? 1 + 0.25 * o.point : 1;
      hands[1].position.set(0, -0.62 * len - 0.1 * lf, lerp(0.12, -0.34, lf)); clip.visible = o.clip !== false; root.updateWorldMatrix(true, true); hands[1].getWorldQuaternion(q); root.getWorldQuaternion(clip.quaternion); clip.quaternion.premultiply(q.invert()); clip.rotateX(-0.12); clip.rotateY(0.1);
      jaw.position.set(0, 0.17 - (o.talk ? 0.05 + 0.05 * Math.sin(t * 17) : 0), 0.44);
      drawBirdFace(faceTex.userData.g, { blink: !o.scared && t % 2.9 < 0.12, scared: o.scared, sweat: o.sweat, look: o.look || 0, t }); faceTex.needsUpdate = true;
    } };
}
