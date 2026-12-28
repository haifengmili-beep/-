// 正常比例的 3D 人物 (不是方块): 圆润的身体 + 立体五官 + 一缕一缕的头发 + 有手指的手.
//   makeHuman(spec) -> { root, update(t, pose, face), hands[], head, ... }
// 骨架: root(脚底) > hips > spine > chest > neck > head;  chest > shoulder > elbow > wrist;  hips > hip > knee > ankle
// 尺寸单位是米, 成年人约 1.64 (spec.scale 缩放).
import * as THREE from 'three';
import { clamp, lerp, smooth, canvasTex, rng } from './util.js';

const PI = Math.PI;
const M = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const G = () => new THREE.Group();
const mats = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }));
  return mats.get(k);
}
const sph = (r, ws = 28, hs = 20, ...a) => new THREE.SphereGeometry(r, ws, hs, ...a);
const cap = (r, l, s = 10) => new THREE.CapsuleGeometry(r, l, 6, s * 2);
function lathe(prof, seg = 40) { return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); }

// ------------------------------------------------------------------ 贴图
const hairTexCache = new Map();
function hairTex(color) {   // 发丝: 竖向细条纹 + 光泽带
  if (hairTexCache.has(color)) return hairTexCache.get(color);
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 260; i++) {
      const x = r() * w; g.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.08)';
      g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + r() * 8 - 4, h); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1);
  hairTexCache.set(color, t); return t;
}
function stripeTex(a, b) {
  const t = canvasTex(256, 64, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 8, 0, 11, h); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t;
}
const printCache = new Map();
function printTex(bg, c1, c2, rep = 2) {   // 小碎花布
  const k = [bg, c1, c2, rep].join(); if (printCache.has(k)) return printCache.get(k);
  const t = canvasTex(512, 512, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 512); const r = rng(12);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = i * 85.3 + 42 + (j % 2) * 42 - 20, y = j * 85.3 + 42, a0 = r() * 6; for (const [X, Y] of [[x, y], [x - 512, y], [x + 512, y]]) {
      g.fillStyle = '#9cc19a'; g.beginPath(); g.ellipse(X + 20, Y + 14, 11, 5, 0.7, 0, 7); g.fill();
      g.fillStyle = (i + j) % 2 ? c1 : c2; for (let q = 0; q < 5; q++) { const a = a0 + q * 1.257; g.beginPath(); g.arc(X + 9 * Math.cos(a), Y + 9 * Math.sin(a), 7.5, 0, 7); g.fill(); } g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(X, Y, 5, 0, 7); g.fill(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep * 0.6); printCache.set(k, t); return t;
}
function knitTex(c) { const t = canvasTex(256, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.strokeStyle = 'rgba(90,40,20,0.13)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(i * 16, j * 16); g.lineTo(i * 16 + 8, j * 16 + 9); g.lineTo(i * 16 + 16, j * 16); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2.4); return t; }
function eyeTex(iris, cute) {   // 眼球: 白眼珠 + 虹膜 (+z 方向在 u=0.25) + 瞳孔 + 高光
  return canvasTex(512, 256, (g) => {
    g.fillStyle = '#fbf8f4'; g.fillRect(0, 0, 512, 256);
    const cx = 128, cy = 128, R = cute ? 70 : 50;
    const gr = g.createRadialGradient(cx, cy, 6, cx, cy, R);
    gr.addColorStop(0, '#120a08'); gr.addColorStop(0.36, '#120a08'); gr.addColorStop(0.4, iris);
    gr.addColorStop(0.8, iris); gr.addColorStop(0.97, '#1e120c'); gr.addColorStop(1, 'rgba(30,18,12,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    if (cute) { const w = g.createRadialGradient(cx, cy + 34, 4, cx, cy + 34, 40); w.addColorStop(0, 'rgba(255,190,120,0.55)'); w.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = w; g.beginPath(); g.arc(cx, cy, R - 4, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx - 20, cy - 24, 19, 17, 0, 0, 7); g.fill(); g.beginPath(); g.arc(cx + 24, cy + 24, 8, 0, 7); g.fill(); return; }
    g.strokeStyle = 'rgba(255,220,170,0.25)'; g.lineWidth = 2;
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; g.beginPath(); g.moveTo(cx + 21 * Math.cos(a), cy + 21 * Math.sin(a)); g.lineTo(cx + 44 * Math.cos(a), cy + 44 * Math.sin(a)); g.stroke(); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx - 15, cy - 17, 12, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(cx + 17, cy + 16, 5, 0, 7); g.fill();
  });
}

// 一缕头发: 从根 (原点) 往 -y 长出去的水滴形, 末端尖; 压扁成片状
const clumpCache = new Map();
// 一缕连续的波浪发: 宽度一直保持到发尾才收尖, 沿 z 方向做正弦波浪, 发尾往外翻
function waveGeo(len, wid, thick, amp, waves, flip) {
  const k = ['w', len, wid, thick, amp, waves, flip].map(v => typeof v === 'number' ? v.toFixed(3) : v).join();
  if (clumpCache.has(k)) return clumpCache.get(k);
  const prof = []; const n = 28;
  for (let i = 0; i <= n; i++) { const u = i / n; prof.push([Math.max(0.0005, wid * Math.min(1, Math.sin(PI * Math.min(1, u * 3)) + (u > 0.33 ? 1 : 0)) * (1 - Math.pow(u, 4)) * (0.75 + 0.25 * Math.cos(u * PI * 2 * waves))), -len * u]); }
  prof[0][0] = 0.0005; prof[n][0] = 0.0005;
  const g = lathe(prof, 14); g.scale(1, 1, thick / wid);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = -p.getY(i) / len; p.setZ(i, p.getZ(i) + amp * Math.sin(u * PI * 2 * waves) * Math.min(1, u * 4) + flip * len * Math.pow(u, 5)); }
  g.computeVertexNormals(); clumpCache.set(k, g); return g;
}

function clumpGeo(len, wid, thick, curl = 0) {
  const k = [len, wid, thick, curl].map(v => v.toFixed(3)).join();
  if (clumpCache.has(k)) return clumpCache.get(k);
  const prof = []; const n = 14;
  for (let i = 0; i <= n; i++) { const u = i / n; prof.push([Math.max(0.0005, wid * Math.sin(PI * Math.pow(u, 0.55)) * Math.pow(1 - u, 0.35)), -len * u]); }
  prof[0][0] = 0.0005; prof[n][0] = 0.0005;
  const g = lathe(prof, 14); g.scale(1, 1, thick / wid);
  if (curl) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), u = -y / len; p.setZ(i, p.getZ(i) + curl * len * u * u); } g.computeVertexNormals(); }
  clumpCache.set(k, g); return g;
}

// 嘴: s = 笑 (-1 撇嘴 .. 1 笑), o = 张开 (0..1), w = 半宽. 顶点按脸的弧度往后弯.
const mouthCache = new Map();
function mouthGeos(s, o, w) {
  s = Math.round(s * 10) / 10; o = Math.round(o * 20) / 20;
  const k = `${s},${o},${w}`; if (mouthCache.has(k)) return mouthCache.get(k);
  const N = 18, up = [], lo = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N * 2 - 1, x = u * w, e = 1 - u * u;
    const yu = s * 0.0085 * u * u - s * 0.0035 + o * 0.005 * e;
    const yl = yu - (0.0014 + o * 0.024) * Math.pow(e, 0.7) - Math.max(0, s) * 0.0045 * e * (0.4 + o);
    up.push([x, yu]); lo.push([x, yl]);
  }
  const shape = (a, b) => { const sh = new THREE.Shape(); sh.moveTo(...a[0]); a.forEach(p => sh.lineTo(...p)); [...b].reverse().forEach(p => sh.lineTo(...p)); return sh; };
  const bend = (g, dz = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, dz - x * x * 5.5); } return g; };
  const res = { mouth: bend(new THREE.ShapeGeometry(shape(up, lo))) };
  if (o > 0.12) {   // 上排牙 + 舌头
    const tl = up.map(([x, y], i) => [x * 0.86, Math.max(lo[i][1], y - 0.0055 * (0.6 + o * 0.4))]);
    res.teeth = bend(new THREE.ShapeGeometry(shape(up.map(([x, y]) => [x * 0.86, y - 0.0006]), tl)), 0.0016);
    const ty = lo[N / 2][1], th = Math.min(0.009, (up[N / 2][1] - ty) * 0.45);
    const tg = new THREE.Shape(); tg.absellipse(0, ty + th * 0.7, w * 0.55, th, 0, PI * 2);
    res.tongue = bend(new THREE.ShapeGeometry(tg), 0.0003);
  }
  mouthCache.set(k, res); return res;
}

// ------------------------------------------------------------------ 表情
export const FACE = {
  neutral: { lid: 1, brow: [0, 0], mouth: [0.15, 0], blush: 0.15 },
  smile:   { lid: 0.95, low: 0.35, brow: [0.25, 0.45], mouth: [0.9, 0.12], blush: 0.35 },
  grin:    { lid: 0.85, low: 0.55, brow: [0.35, 0.45], mouth: [1, 0.4], blush: 0.4 },
  polite:  { lid: 0.95, low: 0.3, brow: [0.1, 0.05], mouth: [0.7, 0], blush: 0.2 },
  cold:    { lid: 0.7, brow: [-0.15, -0.5], mouth: [-0.35, 0], blush: 0 },
  annoyed: { lid: 0.62, brow: [-0.3, -0.85], mouth: [-0.6, 0], blush: 0 },
  angry:   { lid: 0.9, brow: [-0.4, -1], mouth: [-0.7, 0.05], blush: 0.1 },
  shout:   { lid: 1.05, brow: [-0.45, -1], mouth: [-0.4, 0.95], blush: 0.25 },
  sad:     { lid: 0.72, brow: [0.15, 0.9], mouth: [-0.5, 0], blush: 0.1, look: [0, -0.35] },
  hurt:    { lid: 0.85, brow: [0.25, 1], mouth: [-0.35, 0.08], blush: 0.15 },
  cry:     { lid: 0.45, brow: [0.2, 1], mouth: [-0.8, 0.55], blush: 0.5, red: 0.8, tears: 1 },
  teary:   { lid: 0.75, brow: [0.2, 0.85], mouth: [-0.6, 0], blush: 0.3, red: 0.7, tears: 0.6 },
  shocked: { lid: 1.25, brow: [0.6, 0.2], mouth: [0, 0.45], blush: 0.1 },
  soft:    { lid: 0.92, low: 0.2, brow: [0.2, 0.65], mouth: [0.5, 0], blush: 0.3 },
  tired:   { lid: 0.55, brow: [-0.05, 0.4], mouth: [-0.2, 0], blush: 0 },
  worried: { lid: 0.95, brow: [0.25, 0.9], mouth: [-0.3, 0], blush: 0.1 },
  clench:  { lid: 0.75, brow: [-0.3, -0.6], mouth: [-0.75, 0], blush: 0.2 },
  call:    { lid: 0.9, low: 0.2, brow: [0.15, 0.5], mouth: [0.3, 0.32], blush: 0.35 },
  closed:  { lid: 0, brow: [0, 0.2], mouth: [0.1, 0], blush: 0.2 },
};
export function mixFace(a, b, k) {
  a = typeof a === 'string' ? FACE[a] : a; b = typeof b === 'string' ? FACE[b] : b; k = clamp(k);
  const L = (x, y, d) => lerp(x ?? d, y ?? d, k);
  return { lid: L(a.lid, b.lid, 1), low: L(a.low, b.low, 0), brow: [L(a.brow?.[0], b.brow?.[0], 0), L(a.brow?.[1], b.brow?.[1], 0)],
    mouth: [L(a.mouth?.[0], b.mouth?.[0], 0), L(a.mouth?.[1], b.mouth?.[1], 0)], blush: L(a.blush, b.blush, 0), red: L(a.red, b.red, 0), tears: L(a.tears, b.tears, 0),
    look: [L(a.look?.[0], b.look?.[0], 0), L(a.look?.[1], b.look?.[1], 0)] };
}

// ------------------------------------------------------------------ 姿势
// arm: [前抬, 外展, 扭转, 肘弯]  leg: [前抬, 外展, 膝弯]  spine: [前倾, 扭, 侧弯]  head: [低头, 转头, 歪头]
export const POSE = {
  stand: { arm: [[0.05, 0.12, 0, 0.15], [0.05, 0.12, 0, 0.15]], leg: [[0, 0.03, 0], [0, 0.03, 0]] },
};
export function mixPose(a, b, k) {
  k = clamp(k); const out = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const x = a[key], y = b[key];
    // 一边缺这个键: 用站立姿势的默认值去插值 (之前直接取另一边的值, 会让 “蹲下” 的 drop 在 k=0 时也生效, 腿陷进地里)
    const dflt = (v) => POSE.stand[key] ?? (key === 'curl' ? [0.35, 0.35] : typeof v === 'number' ? 0 : Array.isArray(v) ? v.map(e => Array.isArray(e) ? e.map(() => 0) : 0) : v);
    if (x === undefined && y === undefined) continue;
    if (x === undefined) { out[key] = mixPose({ [key]: dflt(y) }, { [key]: y }, k)[key]; continue; }
    if (y === undefined) { out[key] = mixPose({ [key]: x }, { [key]: dflt(x) }, k)[key]; continue; }
    if (typeof x === 'number') out[key] = lerp(x, y, k);
    else if (Array.isArray(x)) out[key] = x.map((v, i) => Array.isArray(v) ? v.map((w, j) => lerp(w, y[i][j], k)) : lerp(v, y[i], k));
    else out[key] = k < 0.5 ? x : y;
  }
  return out;
}
export function walkPose(ph, amt = 1, base = {}) {   // ph: 步伐相位 (弧度)
  const s = Math.sin(ph), c = Math.cos(ph);
  return {
    ...base,
    arm: [[-0.35 * s * amt + 0.05, 0.1, 0, 0.25 + 0.2 * Math.max(0, -s) * amt], [0.35 * s * amt + 0.05, 0.1, 0, 0.25 + 0.2 * Math.max(0, s) * amt]],
    leg: [[0.42 * s * amt, 0.02, (0.15 + 0.55 * Math.max(0, c)) * amt * (s > -0.2 ? 1 : 0.4)], [-0.42 * s * amt, 0.02, (0.15 + 0.55 * Math.max(0, -c)) * amt * (s < 0.2 ? 1 : 0.4)]],
    foot: [-0.25 * s * amt, 0.25 * s * amt],
    bob: Math.abs(c) * 0.025 * amt, sway: s * 0.03 * amt, spine: [0.04 * amt, -0.12 * s * amt, 0],
  };
}

// ------------------------------------------------------------------ 人物
// spec: { scale, head (头的相对大小), female, skin, hair, hairStyle, gray, iris, lips,
//         top, topKind ('track'|'cardigan'|'tee'|'hoodie'|'shirt'|'polo'|'vest'), accent, inner, pants, stripe, skirt, shoes, apron, glasses, cap, seed }
export function makeHuman(spec = {}) {
  const S = { scale: 1, head: 1, female: false, skin: '#f4d2bd', hair: '#2a1d19', hairStyle: 'boy', gray: 0, iris: '#6b4227',
    top: '#3a64b8', topKind: 'tee', accent: '#ffffff', inner: '#fbf3e6', pants: '#33405e', stripe: null, shoes: '#f2f2f2', apron: null, seed: 1, ...spec };
  const F = S.female;
  const skinM = new THREE.MeshStandardMaterial({ color: S.skin, roughness: 0.62, emissive: new THREE.Color(S.skin), emissiveIntensity: 0.07 });
  const printM = S.print ? new THREE.MeshStandardMaterial({ map: printTex(...S.print), roughness: 0.9 }) : null;
  const topM = S.topKind === 'knit' ? new THREE.MeshStandardMaterial({ map: knitTex(S.top), roughness: 0.95 }) : S.topKind === 'print' ? printM : S.stripes ? new THREE.MeshStandardMaterial({ map: stripeTex(S.top, S.stripes), roughness: 0.9 }) : mat(S.top, { roughness: 0.85 }), accM = mat(S.accent, { roughness: 0.8 }), pantsM = mat(S.pants, { roughness: 0.85 });
  const shoeM = mat(S.shoes, { roughness: 0.6 }), soleM = mat('#fafafa');
  const hairM = new THREE.MeshStandardMaterial({ color: '#ffffff', map: hairTex(S.hair), roughness: 0.48 });
  const grayM = new THREE.MeshStandardMaterial({ color: '#ffffff', map: hairTex('#b9b4b2'), roughness: 0.5 });
  if (S.gray > 0.7) for (const m of [hairM, grayM]) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.28; }
  const root = G(); root.scale.setScalar(S.scale);
  const body = G(); root.add(body);              // 整体前后倾 / 躺下用
  const LK = S.leg ?? 1, HIPY = 0.855 - 0.76 * (1 - LK);
  const hips = G(); hips.position.y = HIPY; body.add(hips);
  const spine = G(); spine.position.y = 0.06; hips.add(spine);
  const chest = G(); spine.add(chest);

  // 躯干 (车床旋转体, 前后压扁)
  const wF = F ? 0.92 : 1;
  const torsoProf = F
    ? [[0.001, -0.105], [0.14, -0.105], [0.132, -0.04], [0.108, 0.07], [0.112, 0.16], [0.135, 0.26], [0.138, 0.33], [0.142, 0.39], [0.118, 0.44], [0.06, 0.47], [0.001, 0.475]]
    : [[0.001, -0.105], [0.142, -0.105], [0.136, -0.04], [0.122, 0.08], [0.13, 0.18], [0.148, 0.28], [0.155, 0.36], [0.152, 0.41], [0.12, 0.45], [0.06, 0.475], [0.001, 0.48]];
  const torso = M(lathe(torsoProf), topM); torso.scale.set(1, 1, 0.64); chest.add(torso);
  const pelvis = M(lathe(F ? [[0.001, -0.1], [0.08, -0.09], [0.125, -0.05], [0.135, 0.0], [0.122, 0.05], [0.11, 0.1], [0.001, 0.1]]
                         : [[0.001, -0.1], [0.08, -0.09], [0.12, -0.05], [0.13, 0.0], [0.125, 0.05], [0.12, 0.1], [0.001, 0.1]]), pantsM);
  pelvis.scale.set(S.cute ? 0.9 : 1, 1, S.cute ? 0.58 : 0.68); hips.add(pelvis);
  if (S.skirt) { const sk = M(new THREE.CylinderGeometry(0.15, 0.25, 0.42, 32, 1, true), mat(S.skirt, { side: THREE.DoubleSide })); sk.position.y = -0.17; sk.scale.z = 0.8; hips.add(sk); }

  // 衣服细节
  const neckM = M(new THREE.CylinderGeometry(0.043, 0.048, 0.09, 20), skinM); neckM.position.y = 0.465; chest.add(neckM);
  const collar = (color, r = 0.06, tube = 0.016) => { const c = M(new THREE.TorusGeometry(r, tube, 10, 32), mat(color)); c.rotation.x = PI / 2; c.position.y = 0.458; c.scale.set(1, 0.75, 1); chest.add(c); return c; };
  const frontPanel = (color, y0, y1, w0, w1, z = 0.0) => {   // 贴在胸前的一块 (按躯干弧度弯)
    const g = new THREE.PlaneGeometry(2, 1, 14, 14); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5; p.setXY(i, p.getX(i) * lerp(w0, w1, v), lerp(y0, y1, v)); }
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const R = torsoR(y) ; p.setZ(i, 0.64 * Math.sqrt(Math.max(0, R * R - x * x)) + 0.003 + z); }
    g.computeVertexNormals(); const m = M(g, mat(color, { side: THREE.DoubleSide }), false); chest.add(m); return m;
  };
  function torsoR(y) { for (let i = 1; i < torsoProf.length; i++) if (y <= torsoProf[i][1]) { const [r0, y0] = torsoProf[i - 1], [r1, y1] = torsoProf[i]; return lerp(r0, r1, (y - y0) / (y1 - y0)); } return 0.06; }
  const kind = S.topKind;
  if (kind === 'knit') {   // 针织马甲: 里面碎花衬衫 (V 领露出来) + 圆扣
    const v = frontPanel(S.inner, 0.27, 0.45, 0.004, 0.08, 0.007); v.material = new THREE.MeshStandardMaterial({ color: S.inner, roughness: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) { const y = 0.03 + i * 0.06, b = M(sph(0.0085, 12, 10), mat('#a8643c')); b.scale.z = 0.5; b.position.set(0, y, 0.64 * torsoR(y) + 0.003); chest.add(b); }
    for (const sx of [-1, 1]) { const c = M(sph(0.034, 18, 12), mat(S.inner)); c.scale.set(1, 0.3, 0.75); c.position.set(sx * 0.038, 0.45, 0.043); c.rotation.set(0.75, 0, -sx * 0.5); chest.add(c); }
  } else if (kind === 'track') {   // 校服运动外套: 白领子 + 拉链 + 胸口白色拼条
    collar(S.accent, 0.062, 0.02);
    frontPanel('#e9eef8', 0.0, 0.44, 0.006, 0.006, 0.001);
    frontPanel(S.accent, 0.3, 0.37, 0.15, 0.15, -0.001);
    const zp = M(sph(0.008, 10, 8), mat('#c9ced8', { metalness: 0.6, roughness: 0.3 })); zp.position.set(0, 0.38, 0.098); chest.add(zp);
  } else if (kind === 'cardigan') {   // 开衫: 里面是浅色上衣 (V 领), 一排扣子
    const v = frontPanel(S.inner, 0.02, 0.45, 0.035, 0.085, 0.001);
    for (let i = 0; i < 4; i++) { const b = M(sph(0.007, 10, 8), mat('#f6e8d2')); b.position.set(0.045, 0.05 + i * 0.075, 0.64 * torsoR(0.05 + i * 0.075) + 0.004); chest.add(b); }
    collar(S.top, 0.06, 0.012);
  } else if (kind === 'hoodie') {
    const hood = M(new THREE.TorusGeometry(0.075, 0.035, 12, 24), topM); hood.rotation.x = PI / 2 - 0.5; hood.position.set(0, 0.46, -0.03); chest.add(hood);
    frontPanel(S.accent, 0.06, 0.15, 0.09, 0.075, 0.001);
    for (const sx of [-1, 1]) { const st = M(cap(0.003, 0.08, 4), mat('#ffffff')); st.position.set(sx * 0.025, 0.38, 0.1); chest.add(st); }
  } else if (kind === 'shirt' || kind === 'polo') {
    collar(S.accent, 0.058, 0.018);
    frontPanel(S.accent, 0.25, 0.44, 0.006, 0.006, 0.001);
    if (kind === 'polo') { const lg = frontPanel('#ffd34d', 0.33, 0.36, 0.025, 0.025, 0.002); lg.position.x = 0.065; }
  } else if (kind === 'vest') {   // 快递员: 工装马甲 + 反光条
    collar(S.accent, 0.058, 0.016);
    frontPanel('#e8f0f0', 0.18, 0.2, 0.16, 0.16, 0.0015);
    frontPanel(S.accent, 0.03, 0.44, 0.006, 0.006, 0.0015);
  } else { collar(S.top, 0.056, 0.012); }
  if (S.cute) { const w = S.hem || 1, hm = M(lathe([[0.157 * w, -0.125], [0.163 * w, -0.12], [0.16 * w, -0.05], [0.145 * w, 0.02], [0.112 * w, 0.1]]), topM); hm.scale.z = 0.74; hips.add(hm); }
  let apronSk = null;
  if (S.apron) {   // 围裙 (挂在胸前 + 腰下): 胸片 + 裙片 + 口袋 + 系带
    const ap = mat(S.apron, { side: THREE.DoubleSide, roughness: 0.9 });
    frontPanel(S.apron, -0.05, 0.36, 0.1, 0.075, 0.012).material = ap;
    const sk = M(new THREE.CylinderGeometry(S.cute ? 0.158 : 0.145, 0.19, 0.42, 24, 1, true, -1.0, 2.0), ap); sk.position.set(0, S.cute ? -0.1 : -0.12, 0.012); sk.scale.z = 0.76; hips.add(sk); apronSk = sk;
    const band = M(new THREE.TorusGeometry(0.128, 0.008, 6, 32), ap); band.rotation.x = PI / 2; band.scale.set(1, 0.66, 1); band.position.y = 0.08; chest.add(band); band.visible = false;
    const loop = M(new THREE.TorusGeometry(0.07, 0.006, 6, 30), ap); loop.position.set(0, 0.43, 0.02); loop.rotation.x = PI / 2 - 0.55; chest.add(loop);
    const pk = M(new THREE.PlaneGeometry(0.09, 0.06), mat('#ffffff', { transparent: true, opacity: 0.6, side: THREE.DoubleSide })); pk.position.set(0, -0.1, 0.13); hips.add(pk);
  }

  // 头
  const neck = G(); neck.position.y = 0.455; chest.add(neck);
  const headG = G(); headG.position.y = 0.075; neck.add(headG);
  const head = G(); head.position.y = 0.092; head.scale.setScalar(S.head * 1.1); headG.add(head);
  const skull = M(sph(0.115, 40, 30), skinM); skull.scale.set(0.93, 1.04, 1.0); head.add(skull);
  const jaw = M(sph(0.095, 36, 26), skinM); jaw.position.set(0, -0.04, 0.012); jaw.scale.set(F ? 0.78 : 0.84, 0.74, 0.9); head.add(jaw);
  if (S.cute) { }
  if (S.cute) {   // 一整张圆脸: 头骨 + 下巴 + 两腮 的平滑并集, 没有接缝
    const els = [[0, 0, 0, 0.107, 0.1196, 0.115], [0, -0.04, 0.012, 0.093, 0.0741, 0.0903], ...[-1, 1].map(x => [x * 0.044, -0.05, 0.0475, 0.05, 0.045, 0.047])];
    const g = sph(1, 72, 54), p = g.attributes.position, K = 260;
    for (let i = 0; i < p.count; i++) { const d = [p.getX(i), p.getY(i), p.getZ(i)]; let sum = 0;
      for (const [cx, cy, cz, a, b, c] of els) { const D = [d[0] / a, d[1] / b, d[2] / c], C = [cx / a, cy / b, cz / c], A = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, B = D[0] * C[0] + D[1] * C[1] + D[2] * C[2], q = B * B - A * (C[0] ** 2 + C[1] ** 2 + C[2] ** 2 - 1); if (q >= 0) sum += Math.exp(K * (B + Math.sqrt(q)) / A); }
      const R = Math.log(sum) / K - 0.0008; p.setXYZ(i, d[0] * R, d[1] * R, d[2] * R); }
    g.computeVertexNormals(); { const n = g.attributes.normal, w = 73; for (let j = 0; j <= 54; j++) { const a = j * w, b = a + 72; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z); n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
    head.add(M(g, skinM)); skull.visible = jaw.visible = false;
  }
  const ears = [-1, 1].map(sx => { const e = M(sph(0.03, 18, 14), skinM); e.scale.set(0.42, 1, 0.72); e.position.set(sx * 0.104, -0.012, -0.004); e.rotation.y = sx * 0.3; head.add(e); return e; });
  const nose = M(sph(0.0135, 20, 16), skinM); nose.scale.set(F ? 0.85 : 1, 0.8, 1.0); nose.position.set(0, -0.034, 0.109);
  if (!S.cute) for (const sx of [-1, 1]) { const nl = M(sph(0.0065, 12, 10), skinM); nl.position.set(sx * 0.0095, -0.037, 0.103); head.add(nl); } head.add(nose);

  // 眼睛: 眼球 (贴图) + 上下眼皮 (半球壳, 绕 x 转) + 睫毛
  const eyeM = new THREE.MeshStandardMaterial({ map: eyeTex(S.iris, S.cute), roughness: 0.25 });
  const lidUM = new THREE.MeshStandardMaterial({ color: S.skin, roughness: 0.62, emissive: new THREE.Color(S.skin), emissiveIntensity: 0.07 });
  const lidLM = lidUM.clone();
  const lashM = mat(F ? '#1a1010' : '#2a1a16');
  const eyes = [-1, 1].map(sx => {
    const g = G(); g.position.set(sx * (S.cute ? 0.045 : 0.043), -0.008, S.cute ? 0.082 : 0.086); head.add(g); g.scale.setScalar(S.cute ? 1.28 : 1.1);
    const ball = M(sph(0.0245, 32, 20), eyeM, false); g.add(ball);
    const up = G(), lo = G(); g.add(up, lo);
    const uL = M(sph(0.0262, 28, 12, 0, PI * 2, 0, PI / 2), lidUM, false); up.add(uL);
    const lL = M(sph(0.0252, 28, 12, 0, PI * 2, PI / 2, PI / 2), lidLM, false); lo.add(lL);
    const lash = M(new THREE.TorusGeometry(0.0263, F ? 0.0024 : 0.0015, 6, 28, PI), lashM, false); lash.rotation.x = PI / 2; up.add(lash);
    if (F) { const wing = M(cap(0.0018, 0.008, 4), lashM, false); wing.position.set(sx * 0.024, 0.002, 0.009); wing.rotation.z = -sx * 0.9; up.add(wing); }
    g.rotation.y = sx * 0.16;
    return { g, ball, up, lo };
  });
  // 眉毛
  const browM = mat(S.gray > 0.7 ? '#9a928c' : S.hair === '#2a1d19' ? '#2a1d19' : S.hair);
  const brows = [-1, 1].map(sx => { const b = G(); b.position.set(sx * 0.045, S.cute ? 0.044 : 0.036, S.cute ? 0.099 : 0.101); b.rotation.y = sx * 0.4; head.add(b);
    const m = M(new THREE.TorusGeometry(0.032, F ? 0.0026 : 0.0036, 6, 18, 0.95), browM, false); m.position.y = -0.03; const w = G(); w.add(m); m.rotation.z = PI / 2 - 0.475; b.add(w); return b; });
  // 嘴
  const mouthG = G(); mouthG.position.set(0, -0.068, 0.0975); head.add(mouthG);
  const mouthMat = new THREE.MeshStandardMaterial({ color: '#5a2228', roughness: 0.7, side: THREE.DoubleSide });
  const mouthM = M(mouthGeos(0, 0, 0.02).mouth, mouthMat, false); mouthG.add(mouthM);
  const teethM = M(new THREE.BufferGeometry(), mat('#fbfbf6', { side: THREE.DoubleSide }), false); mouthG.add(teethM);
  const tongueM = M(new THREE.BufferGeometry(), mat('#d9687a', { side: THREE.DoubleSide }), false); mouthG.add(tongueM);
  const lipM = M(new THREE.SphereGeometry(0.018, 20, 10), mat(S.lips || (F ? '#de7f86' : '#d79a8c'), { roughness: 0.5 }), false);
  lipM.scale.set(1.05, 0.22, 0.4); lipM.position.set(0, -0.0105, -0.006); mouthG.add(lipM);
  // 腮红 + 眼泪
  const blushM = new THREE.MeshBasicMaterial({ color: '#ff8a9a', transparent: true, opacity: 0.3, depthWrite: false });
  const blushes = [-1, 1].map(sx => { const b = new THREE.Mesh(new THREE.CircleGeometry(0.019, 24), blushM); b.position.set(sx * (S.cute ? 0.069 : 0.058), -0.046, S.cute ? 0.0935 : 0.099); b.rotation.y = sx * (S.cute ? 0.5 : 0.6); b.scale.y = 0.7; head.add(b); return b; });
  if (S.cute) blushes.forEach((b, i) => { b.visible = false; const sx = i ? 1 : -1, g = G(); g.position.set(sx * 0.044, -0.05, 0.0475); g.scale.set(0.0508, 0.0456, 0.0478); head.add(g);   // 腮红: 贴着脸颊的弧面
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, PI * 2, 0, 0.4), blushM); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(sx * 0.5, 0.12, 0.86).normalize()); g.add(c); });
  const tearM = new THREE.MeshStandardMaterial({ color: '#dff1ff', emissive: '#a8d8ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.85, roughness: 0.05 });
  const tears = [-1, 1].flatMap(sx => [0, 1].map(k => { const d = M(sph(0.0052, 12, 10), tearM, false); d.scale.set(1, 1.4, 1); head.add(d); return { d, sx, k }; }));
  const streakM = new THREE.MeshBasicMaterial({ color: '#d8efff', transparent: true, opacity: 0.0, depthWrite: false });
  const streaks = [-1, 1].map(sx => { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.006, 0.06), streakM); s.position.set(sx * 0.05, -0.058, 0.1); s.rotation.y = sx * 0.5; head.add(s); return s; });

  if (S.old && S.cute) {
    const wm = new THREE.MeshStandardMaterial({ color: new THREE.Color(S.skin).multiplyScalar(0.86), roughness: 0.8 });
    for (const sx of [-1, 1]) for (const [y0, y1] of [[-0.002, 0.006], [-0.011, -0.012]]) { const f = (x, y) => new THREE.Vector3(sx * x, y, 0.116 * Math.sqrt(Math.max(0.02, 1 - (x / 0.107) ** 2 - (y / 0.12) ** 2))); head.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([f(0.083, y0), f(0.09, (y0 + y1) / 2), f(0.096, y1)]), 8, 0.0009, 5), wm, false)); }
  } else if (S.old) {   // 皱纹: 贴着脸的细弧线 (额头 / 眼角 / 眼袋 / 法令纹 / 嘴角)
    const wm = new THREE.MeshStandardMaterial({ color: new THREE.Color(S.skin).multiplyScalar(0.88), roughness: 0.8 });
    const line = (pts, r = 0.0011) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); const m = M(new THREE.TubeGeometry(c, 16, r * (0.45 + 0.4 * S.old), 5), wm, false); head.add(m); };
    const on = (x, y, k = 1) => { const a = x / (0.107 * k), b = y / (0.1196 * k); return [x, y, 0.115 * k * Math.sqrt(Math.max(0.02, 1 - a * a - b * b)) - 0.0003]; };   // 头骨椭球表面
    if (S.old > 0.5) for (const [y, w] of [[0.062, 0.036], [0.05, 0.042]]) line([on(-w, y - 0.003), on(-w / 2, y + 0.001), on(0, y - 0.001), on(w / 2, y + 0.001), on(w, y - 0.003)]);
    for (const sx of [-1, 1]) {
      if (S.old > 0.5) line([on(sx * 0.02, -0.038), on(sx * 0.03, -0.05), on(sx * 0.035, -0.064)], 0.0013);
      line([on(sx * 0.022, -0.034), on(sx * 0.04, -0.041), on(sx * 0.058, -0.035)], 0.0012);
    }
  }

  // 眼镜 / 帽子
  if (S.glasses) {
    const gm = mat('#3a2e2a', { roughness: 0.4 });
    for (const sx of [-1, 1]) { const r = M(new THREE.TorusGeometry(0.026, 0.0026, 8, 30), gm, false); r.position.set(sx * 0.042, -0.004, 0.122); r.rotation.y = sx * 0.12; head.add(r);
      const arm = M(cap(0.002, 0.1, 4), gm, false); arm.rotation.x = PI / 2; arm.position.set(sx * 0.096, 0.0, 0.07); head.add(arm); }
    const br = M(cap(0.0022, 0.02, 4), gm, false); br.rotation.z = PI / 2; br.position.set(0, 0.002, 0.124); head.add(br);
  }

  // 头发
  const hairG = G(); head.add(hairG);
  const H = (geo, m = hairM) => { const x = M(geo, m); hairG.add(x); return x; };
  function scalp(theta, alpha, r = 0.1215, m = hairM) {   // 头皮那层: 球冠, 往后倾 alpha (前额发际线高, 后脑勺低)
    const p = G(); p.rotation.x = -alpha; hairG.add(p);
    const s = M(sph(r, 40, 24, 0, PI * 2, 0, theta), m); p.add(s); p.scale.set(0.955, 1.05, 1.025); return p;
  }
  function clump(x, y, z, rx, ry, rz, len, wid, thick, curl = 0, m = hairM) {
    const c = M(clumpGeo(len, wid, thick, curl), m); c.position.set(x, y, z); c.rotation.set(rx, ry, rz, 'YXZ'); hairG.add(c); return c;
  }
  function strand(x, y, z, rx, ry, rz, segs, m = hairM) {   // 一缕带波浪的头发: 几段 clump 首尾相接, 每段末端顺着弯曲方向接下一段
    let g = G(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz, 'YXZ'); hairG.add(g);
    for (const [len, wid, thick, curl, bend = 0] of segs) {
      g.add(M(clumpGeo(len, wid, thick, curl), m));
      const n = G(); n.position.set(0, -len * 0.96, curl * len * 0.92); n.rotation.x = -Math.atan(2 * curl) + bend; g.add(n); g = n;
    }
  }
  const r = rng(S.seed * 7 + 3);
  const hs = S.hairStyle;
  function hairCap(th, part, vol = 0.014) {   // 一整片光滑的头发: 发际线是 th(phi), part = 分缝角度
    const NU = 120, NV = 36, pos = [], uv = [], idx = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const ph = i / NU * PI * 2 - PI, T = th(ph), k = j / NV, a = k * T;
      const d = Math.atan2(Math.sin(ph - part), Math.cos(ph - part)), groove = Math.exp(-((d / 0.1) ** 2)) * smooth(k * 3) * 0.007;
      const R = 0.1165 + vol * Math.sqrt(Math.max(0, 1 - Math.pow(k, 7))) - groove + 0.0011 * Math.sin(ph * 30 + 2 * Math.sin(a * 3)) * smooth(k * 2) - (j === NV ? 0.004 : 0);
      pos.push(Math.sin(a) * Math.sin(ph) * R * 0.96, Math.cos(a) * R * 1.06, Math.sin(a) * Math.cos(ph) * R * 1.02); uv.push(i / NU * 2, k);
      if (j < NV && i < NU) { const q = j * (NU + 1) + i; idx.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    hairM.side = THREE.DoubleSide; return H(g);
  }
  const lineF = (part, lo, temple, side, back) => (ph) => {   // 分缝处最高, 往两鬓斜着落下来
    const d = Math.abs(Math.atan2(Math.sin(ph - part), Math.cos(ph - part))), a = Math.abs(ph);
    const f = lerp(lo, temple, smooth(d / 0.95)); return a < 1.05 ? f : a < 1.5 ? lerp(f, side, smooth((a - 1.05) / 0.45)) : lerp(side, back, smooth((a - 1.5) / 0.8));
  };
  const flower = (x, y, z, ry, c = '#ffffff', s = 1) => { const f = G(); f.position.set(x, y, z); f.rotation.y = ry; f.scale.setScalar(s); for (let i = 0; i < 5; i++) { const p = M(sph(0.009, 14, 10), mat(c)); p.scale.set(1, 1, 0.45); p.position.set(0.011 * Math.cos(i * 1.257), 0.011 * Math.sin(i * 1.257), 0); f.add(p); } const m = M(sph(0.007, 12, 10), mat('#ffc83d')); m.position.z = 0.004; f.add(m); hairG.add(f); };
  if (hs === 'granny') {   // 银发蓬松盘发 + 头顶后侧圆发髻 + 小花
    hairCap(lineF(0.45, 0.74, 1.12, 1.62, 2.15), 0.45, 0.019);
    const bun = H(sph(0.058, 32, 24)); bun.position.set(0, 0.125, -0.075); bun.scale.set(1.12, 0.92, 1);
    const tie = M(new THREE.TorusGeometry(0.042, 0.008, 10, 30), mat(S.tie || '#e58a8a')); tie.position.set(0, 0.098, -0.06); tie.rotation.x = PI / 2 - 0.55; hairG.add(tie);
    flower(-0.098, 0.066, 0.06, -1.0, S.flower || '#ffffff', 1.15);
  } else if (hs === 'grannyshort') {   // 花白短发: 蓬松侧分, 发尾到耳垂, 深浅两色的发缕
    hairCap(lineF(0.45, 0.72, 1.15, 1.72, 2.12), 0.45, 0.024);
    const dk = new THREE.MeshStandardMaterial({ color: '#ffffff', map: hairTex('#aaa3a1'), roughness: 0.55 });
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 1.32 + i * 0.27; clump(sx * Math.sin(a) * 0.121, 0.045 - i * 0.004, Math.cos(a) * 0.118, -0.1, sx * a, sx * 0.05, 0.1 + 0.008 * (i % 2), 0.034, 0.02, -0.18, i % 3 === 1 ? dk : hairM); }
    for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; clump(u * 0.08, 0.02, -0.112 + Math.abs(u) * 0.015, 0.12, PI + u * 0.75, 0, 0.1, 0.036, 0.02, -0.2, i % 3 === 1 ? dk : hairM); }
    for (const [ph, a0, a1] of [[-0.1, 0.35, 0.8], [-0.55, 0.35, 0.95], [0.95, 0.4, 1.0], [-1.0, 0.4, 1.05]]) { const c = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(u => { const a = lerp(a0, a1, u), R = 0.141, q = ph + 0.12 * Math.sin(u * 3); return new THREE.Vector3(Math.sin(a) * Math.sin(q) * R * 0.96, Math.cos(a) * R * 1.05, Math.sin(a) * Math.cos(q) * R * 1.01); })); hairG.add(M(new THREE.TubeGeometry(c, 20, 0.0021, 6), dk, false)); }
  } else if (hs === 'guy') {   // 年轻男生: 侧分碎短发, 前额几缕往一边落, 两鬓短
    hairCap(lineF(0.5, 0.8, 1.02, 1.4, 1.95), 0.5, 0.022);
    for (let i = 0; i < 7; i++) { const a = 0.42 - i * 0.24; clump(Math.sin(a) * 0.098, 0.106 - Math.abs(a + 0.2) * 0.014, Math.cos(a) * 0.098, -0.3, a - 0.15, -0.5 + i * 0.04, 0.062 + 0.012 * (i % 2), 0.028, 0.013, -0.12); }
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) clump(sx * 0.109, 0.052 - i * 0.004, 0.036 - i * 0.03, -0.05, sx * (1.25 + i * 0.25), 0, 0.055, 0.022, 0.011, -0.05);
    for (let i = 0; i < 5; i++) { const u = i / 4 * 2 - 1; clump(u * 0.035 - 0.01, 0.139, 0.015 + (i % 2) * 0.02, 1.25, u * 0.7 - 0.5, 0, 0.07, 0.026, 0.012, 0.5); }
  } else if (hs === 'lowbun') {   // 光滑的侧分低盘发
    hairCap(lineF(-0.4, 0.74, 1.22, 1.75, 2.25), -0.4, 0.015);
    const bun = H(sph(0.05, 28, 20)); bun.position.set(0, -0.02, -0.135); bun.scale.set(1.15, 0.95, 0.9);
    const tie = M(new THREE.TorusGeometry(0.036, 0.007, 8, 24), mat(S.tie || '#d97a8a')); tie.position.set(0, -0.018, -0.108); hairG.add(tie);
  } else if (hs === 'shoulder') {   // 及肩内扣直发
    hairCap(lineF(-0.4, 0.74, 1.2, 1.7, 2.1), -0.4, 0.015);
    const lg = lathe(Array.from({ length: 21 }, (_, i) => { const u = i / 20; return [Math.max(0.0005, Math.pow(Math.min(1, u * 7), 0.5) * Math.sqrt(Math.max(0, 1 - u ** 9))), -u]; }), 14);
    const wv = (a, len, w) => { const g = lg.clone(); g.scale(w, len, 0.017); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = -p.getY(i) / len; p.setZ(i, p.getZ(i) + 0.012 * Math.sin(u * PI * 0.8) - 0.03 * u ** 4); } g.computeVertexNormals(); const c = M(g, hairM); c.position.set(Math.sin(a) * 0.106, 0.05, Math.cos(a) * 0.11 - 0.004); c.rotation.set(-0.02, a, 0, 'YXZ'); hairG.add(c); };
    for (let i = 0; i < 25; i++) { const a = 1.28 + i / 24 * (PI * 2 - 2.56); wv(a, 0.215, 0.03); }
  } else if (hs === 'pigtails') {   // 小姑娘: 齐刘海 + 两个小揪揪
    hairCap((ph) => { const a = Math.abs(ph); return a < 0.8 ? 1.2 : a < 1.3 ? lerp(1.2, 1.72, smooth((a - 0.8) / 0.5)) : lerp(1.72, 2.2, smooth((a - 1.3) / 0.9)); }, PI, 0.014);
    for (const sx of [-1, 1]) { const b = H(sph(0.04, 24, 18)); b.position.set(sx * 0.128, 0.045, -0.03); b.scale.set(0.95, 1.25, 0.95); b.rotation.z = sx * 0.5; const t = M(new THREE.TorusGeometry(0.02, 0.008, 8, 20), mat(S.tie || '#ff6f6f')); t.position.set(sx * 0.105, 0.062, -0.026); t.rotation.set(0, PI / 2, 0); hairG.add(t); }
  } else if (hs === 'boy' || hs === 'short' || hs === 'dad') {
    scalp(1.72, 0.55);
    const nape = H(sph(0.1, 28, 18)); nape.position.set(0, -0.015, -0.035); nape.scale.set(0.98, 0.78, 0.82);
    const L = hs === 'boy' ? 1 : 0.7;
    // 刘海: 沿前额发际线一排往下、往前的发缕 (男孩的长一点, 遮住一半额头)
    for (let i = 0; i < 9; i++) {
      const u = i / 8 * 2 - 1, a = u * 1.05;
      clump(Math.sin(a) * 0.095, 0.112 - Math.abs(u) * 0.03, Math.cos(a) * 0.082, -0.42 - Math.abs(u) * 0.1, a, -u * 0.3 + (r() - 0.5) * 0.2,
        (0.085 + r() * 0.02) * L * (1 - Math.abs(u) * 0.3), 0.034, 0.016, -0.25);
    }
    // 头顶: 再盖一层稍大的球冠 (有体积感), 加几缕往后梳的短发缕, 贴着头皮
    scalp(1.25, 0.35, 0.1265);
    for (let i = 0; i < 5; i++) { const u = i / 4 * 2 - 1; clump(u * 0.045, 0.122, 0.05, 1.62, u * 0.25, 0, 0.11, 0.045, 0.012, 0.7).rotation.z = 0; }
    // 两鬓 + 后脑
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) clump(sx * 0.1, 0.05 - i * 0.01, 0.035 - i * 0.04, -0.1, sx * (0.2 + i * 0.3), -sx * 0.06, 0.07 - i * 0.008, 0.022, 0.01, 0, S.gray > 0.3 && i === 0 ? grayM : hairM);
    for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; clump(u * 0.07, 0.03, -0.11, 0.35, PI + u * 0.6, 0, 0.075, 0.03, 0.012); }
  } else if (hs === 'bun' || hs === 'long' || hs === 'pony' || hs === 'bob' || hs === 'wavy' || hs === 'soft' || hs === 'neat') {
    scalp(1.62, 0.5);
    // 中分偏一侧的刘海: 从发旋往两边垂下来, 盖住额头两角
    const part = 0.02;
    for (let i = 0; i < 6; i++) { const u = i / 5; const a = 0.15 + u * 1.0;
      clump(part + Math.sin(a) * 0.06, 0.13 - u * 0.035, 0.07 + Math.cos(a) * 0.03, -0.55 - u * 0.15, 0.35 + u * 0.9, 0.55 + u * 0.3, 0.12 - u * 0.02, 0.04, 0.016, -0.3, S.gray > 0.3 && u > 0.6 ? grayM : hairM); }
    for (let i = 0; i < 5; i++) { const u = i / 4; const a = -0.1 - u * 1.0;
      clump(part + Math.sin(a) * 0.06, 0.13 - u * 0.035, 0.07 + Math.cos(a) * 0.03, -0.55 - u * 0.15, -0.3 - u * 0.9, -0.55 - u * 0.3, 0.11 - u * 0.015, 0.038, 0.016, -0.3, S.gray > 0.3 && u > 0.5 ? grayM : hairM); }
    // 头顶往后梳的发缕
    if (hs !== 'soft' && hs !== 'neat') for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) { const u = i / 5 * 2 - 1; clump(u * 0.055, 0.118 - row * 0.015, 0.05 - row * 0.06, 1.5 + row * 0.3, u * 0.4, u * 0.3, 0.14, 0.045, 0.016, 0.6); }
    if (hs === 'neat') {   // 光滑的低盘发: 整片发壳 + 贴着头的鬓发 + 圆发髻
      scalp(1.95, 0.95, 0.127);
      const nape = H(sph(0.106, 28, 18)); nape.position.set(0, -0.012, -0.03); nape.scale.set(1.03, 0.92, 0.94);
      const bun = H(sph(0.05, 28, 20)); bun.position.set(0, 0.0, -0.148); bun.scale.set(1.1, 0.95, 0.85);
      const tie = M(new THREE.TorusGeometry(0.034, 0.007, 8, 24), mat(S.tie || '#d97a8a')); tie.position.set(0, 0.0, -0.118); hairG.add(tie);
      for (const sx of [-1, 1]) clump(sx * 0.112, 0.035, 0.035, -0.05, sx * 1.1, sx * 0.03, 0.095, 0.016, 0.008, 0, S.gray > 0.1 ? grayM : hairM);
    } else if (hs === 'bun') {   // 低盘发: 两侧往后收 + 后脑一个发髻
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) clump(sx * 0.1, 0.08 - i * 0.01, 0.05 - i * 0.04, 0, sx * PI / 2, sx * 1.15, 0.13, 0.04, 0.016, 0, S.gray > 0.3 && i === 0 ? grayM : hairM);
      for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; clump(u * 0.075, 0.05, -0.105, 0.5, PI + u * 0.7, 0, 0.11, 0.035, 0.013, 0.2); }
      const bun = H(sph(0.048, 24, 18)); bun.position.set(0, -0.045, -0.13); bun.scale.set(1.1, 0.9, 0.85);
      const tw = H(new THREE.TorusGeometry(0.03, 0.016, 10, 20)); tw.position.set(0, -0.045, -0.15); tw.scale.z = 0.6;
      const tie = M(new THREE.TorusGeometry(0.03, 0.006, 8, 20), mat(S.tie || '#d97a8a')); tie.position.set(0, -0.045, -0.103); hairG.add(tie);
      // 鬓角的白发
      if (S.gray > 0) for (const sx of [-1, 1]) { clump(sx * 0.101, 0.05, 0.045, 0, sx * PI / 2, sx * 1.05, 0.085, 0.018, 0.012, 0, grayM); }
    } else if (hs === 'long' || hs === 'bob') {   // 披肩长发 / 短发
      const len = hs === 'long' ? 0.34 : 0.17;
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) clump(sx * (0.1 - i * 0.004), 0.06 - i * 0.004, 0.05 - i * 0.04, -0.12 - i * 0.04, sx * (0.35 + i * 0.35), sx * (0.12 + i * 0.03), len * (0.8 + i * 0.07), 0.04, 0.016, 0.0);
      for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; clump(u * 0.085, 0.06, -0.1, 0.12, PI + u * 0.8, 0, len + 0.03, 0.045, 0.018, -0.15); }
    } else if (hs === 'soft') {   // 温柔的顺直中长发: 头顶一层光滑的发壳, 发缕从耳朵高度垂下来, 发尾微微内扣
      const wv = (x, y, z, rx, ry, rz, len, wid, thick, flip) => { const c = M(waveGeo(len, wid, thick, 0, 0, flip), hairM); c.position.set(x, y, z); c.rotation.set(rx, ry, rz, 'YXZ'); hairG.add(c); return c; };
      scalp(1.95, 0.95, 0.128);
      const nape = H(sph(0.105, 28, 18)); nape.position.set(0, -0.02, -0.035); nape.scale.set(1.04, 0.95, 0.9);
      for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) {   // 两侧: 前面两缕短一点 (修饰脸型), 往后越来越长
        const a = 1.15 + i * 0.22;
        wv(sx * Math.sin(a) * 0.118, 0.025 - i * 0.004, Math.cos(a) * 0.105, -0.04, sx * a, sx * 0.04, i < 2 ? 0.17 + i * 0.04 : 0.24, 0.052, 0.022, -0.05);
      }
      for (let i = 0; i < 13; i++) { const u = i / 12 * 2 - 1;
        wv(u * 0.1, 0.02, -0.1 + Math.abs(u) * 0.02, 0.08, PI + u * 0.9, 0, 0.25, 0.06, 0.024, -0.05);
      }
      if (S.gray > 0) for (const sx of [-1, 1]) { const g = M(waveGeo(0.09, 0.012, 0.006, 0, 0, 0), grayM); g.position.set(sx * 0.119, 0.045, 0.03); g.rotation.set(-0.05, sx * 1.2, sx * 0.03, 'YXZ'); hairG.add(g); }   // 鬓角一缕白发
    } else if (hs === 'wavy') {
      const SO = hs === 'soft', WV = SO ? 0 : 1.6, FL = SO ? -0.9 : 1, LN = SO ? 1.12 : 1;   // 带卷的中长发 (到肩膀): 连续的 S 形波浪, 发尾往外翻
      const wv = (x, y, z, rx, ry, rz, len, wid, thick, amp, waves, flip, m = hairM) => { const c = M(waveGeo(len, wid, thick, amp, waves, flip), m); c.position.set(x, y, z); c.rotation.set(rx, ry, rz, 'YXZ'); hairG.add(c); return c; };
      const nape = H(sph(0.1, 28, 18)); nape.position.set(0, -0.005, -0.04); nape.scale.set(1.0, 0.9, 0.86);
      for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) {
        const gm = !SO && S.gray > 0.1 && i === 0 ? grayM : hairM;
        wv(sx * (0.1 - i * 0.003), 0.065 - i * 0.004, 0.052 - i * 0.026, -0.08 - i * 0.025, sx * (0.28 + i * 0.25), sx * (SO ? 0.05 + i * 0.03 : 0.15 + i * 0.03),
          SO && i < 2 ? 0.2 + i * 0.04 : (0.25 + i * 0.006) * LN, 0.05, 0.022, SO ? 0.004 : 0.016 + r() * 0.006, WV, FL * (0.05 + 0.03 * (i % 2)), gm);
      }
      for (let i = 0; i < 15; i++) { const u = i / 14 * 2 - 1;
        wv(u * 0.092, 0.07, -0.095, 0.12, PI + u * 1.0, (i % 2 ? 1 : -1) * 0.05, 0.27 * LN, 0.058, 0.024, SO ? 0.004 : 0.016 + r() * 0.006, WV, SO ? -0.06 : 0.06, hairM);
      }
      for (let i = 0; i < 5; i++) { const u = i / 4 * 2 - 1; clump(u * 0.06, 0.1, -0.075, 0.6, PI + u * 0.5, 0, 0.1, 0.05, 0.02, -0.2); }
      if (S.gray > 0) for (const sx of [-1, 1]) clump(sx * 0.103, 0.055, 0.045, -0.05, sx * 0.5, sx * 0.25, 0.085, 0.018, 0.012, 0, grayM);
    } else if (hs === 'pony') {   // 高马尾
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) clump(sx * 0.1, 0.08 - i * 0.01, 0.05 - i * 0.04, 0, sx * PI / 2, sx * 1.25, 0.13, 0.04, 0.016);
      for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; clump(u * 0.075, 0.05, -0.105, 0.5, PI + u * 0.7, 0, 0.11, 0.035, 0.013, 0.2); }
      const tie = M(new THREE.TorusGeometry(0.022, 0.008, 8, 20), mat(S.tie || '#ff6f91')); tie.position.set(0, 0.08, -0.128); tie.rotation.x = 0.6; hairG.add(tie);
      for (let i = 0; i < 5; i++) clump((i - 2) * 0.008, 0.085, -0.135, 0.35 + (i % 2) * 0.1, PI + (i - 2) * 0.2, 0, 0.24, 0.035, 0.03, -0.25);
    }
  } else if (hs === 'capped') {
    scalp(1.55, 0.6);
    for (const sx of [-1, 1]) clump(sx * 0.103, 0.03, 0.03, -0.15, sx * 0.4, sx * 0.1, 0.05, 0.022, 0.01);
    for (let i = 0; i < 5; i++) { const u = i / 4 * 2 - 1; clump(u * 0.07, 0.0, -0.11, 0.35, PI + u * 0.6, 0, 0.06, 0.03, 0.012); }
  } else if (hs === 'bald') {
    scalp(0.9, 1.1, 0.1215, grayM);
  }
  if (S.cap) {   // 鸭舌帽
    const cm = mat(S.cap);
    const c = M(sph(0.128, 32, 16, 0, PI * 2, 0, PI / 2), cm); c.scale.set(0.98, 0.8, 1.04); c.position.y = 0.035; c.rotation.x = -0.15; head.add(c);
    const brim = M(new THREE.CylinderGeometry(0.085, 0.085, 0.008, 28, 1, false, -PI / 2, PI), cm); brim.position.set(0, 0.07, 0.09); brim.rotation.x = 0.18; brim.scale.z = 1.1; head.add(brim);
    const logo = M(new THREE.CircleGeometry(0.02, 20), mat('#ffffff'), false); logo.position.set(0, 0.095, 0.105); logo.rotation.x = -0.6; head.add(logo);
  }

  // 手臂 + 手 (锥形肢体 + 关节球, 弯的时候不露缝)
  const TH = S.thin ?? 1;
  function limb(r0, r1, len, m) { r0 *= TH; r1 *= TH;   // 从原点往 -y: 顶端半径 r0, 末端 r1
    const g = G();
    const c = M(new THREE.CylinderGeometry(r0, r1, len, 22, 1, true), m); c.position.y = -len / 2; g.add(c);
    const a = M(sph(r0, 22, 14), m); g.add(a);
    const b = M(sph(r1, 22, 14), m); b.position.y = -len; g.add(b);
    return g;
  }
  const sleeveLong = !['tee', 'polo', 'vest'].includes(kind);
  const shoulderX = F ? 0.136 : 0.152;
  const armTopM = kind === 'knit' ? printM : kind === 'vest' ? mat(S.inner) : topM;
  function makeArm(sx) {
    const sh = G(); sh.position.set(sx * shoulderX, 0.39, 0); chest.add(sh);
    const up = limb(F ? 0.043 : 0.05, F ? 0.034 : 0.039, 0.27, sleeveLong || kind === 'vest' ? armTopM : skinM); sh.add(up);
    if (!sleeveLong) { const sl = limb(F ? 0.05 : 0.057, F ? 0.046 : 0.052, 0.1, armTopM); sh.add(sl); }
    if (kind === 'track') { const st = M(new THREE.BoxGeometry(0.008, 0.25, 0.012), accM); st.position.set(sx * (F ? 0.04 : 0.046), -0.13, 0); sh.add(st); }
    const el = G(); el.position.y = -0.27; sh.add(el);
    const fo = limb(F ? 0.034 : 0.039, F ? 0.026 : 0.03, 0.235, sleeveLong ? armTopM : skinM); el.add(fo);
    if (kind === 'track') { const st = M(new THREE.BoxGeometry(0.008, 0.2, 0.012), accM); st.position.set(sx * (F ? 0.031 : 0.035), -0.11, 0); el.add(st); }
    if (sleeveLong) { const cuff = M(new THREE.TorusGeometry(F ? 0.027 : 0.031, 0.007, 8, 20), kind === 'track' ? accM : kind === 'knit' ? mat(S.inner) : topM); cuff.rotation.x = PI / 2; cuff.position.y = -0.225; el.add(cuff);
      const wrist = M(cap(0.022, 0.02, 6), skinM); wrist.position.y = -0.235; el.add(wrist); }
    const wr = G(); wr.position.y = -0.24; el.add(wr);
    const hand = G(); wr.add(hand); hand.scale.setScalar(S.cute ? 1.06 : F ? 0.92 : 1.02);
    const palm = M(sph(0.034, 18, 14), skinM); palm.scale.set(0.5, 1.15, 0.95); palm.position.y = -0.035; hand.add(palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = G(); f.position.set(0, -0.068, 0.022 - i * 0.0145); hand.add(f);
      const len = [0.03, 0.034, 0.032, 0.026][i];
      const a = M(cap(0.0078, len * 0.5, 5), skinM); a.position.y = -len * 0.25; f.add(a);
      const k2 = G(); k2.position.y = -len * 0.5; f.add(k2);
      const b = M(cap(0.0072, len * 0.45, 5), skinM); b.position.y = -len * 0.22; k2.add(b);
      fingers.push([f, k2]);
    }
    const th = G(); th.position.set(-sx * 0.004, -0.02, 0.03); th.rotation.set(0.6, 0, -sx * 0.3); hand.add(th);
    const tm = M(cap(0.0085, 0.03, 5), skinM); tm.position.y = -0.02; th.add(tm);
    if (S.old > 0.5 && !S.cute) {   // 手背青筋
      const vm = new THREE.MeshStandardMaterial({ color: '#e6bfae', roughness: 0.8 });
      for (let i = 0; i < 3; i++) { const c = new THREE.CatmullRomCurve3([[0.013, -0.008, 0.004 - i * 0.006], [0.0185, -0.035, 0.012 - i * 0.012], [0.0105, -0.064, 0.016 - i * 0.0145]].map(([x, y, z]) => new THREE.Vector3(sx * x, y, z))); hand.add(M(new THREE.TubeGeometry(c, 12, 0.0016, 6), vm, false)); }
    }
    return { sh, el, wr, hand, fingers, th };
  }
  const arms = [makeArm(1), makeArm(-1)];   // [左, 右] (人物自己的左 = +x)
  // 腿 + 鞋
  function makeLeg(sx) {
    const hp = G(); hp.position.set(sx * (F ? 0.074 : 0.072), -0.045, 0); hips.add(hp);
    const wide = S.wide ? 1.15 : 1;
    hp.add(limb((F ? 0.074 : 0.076) * wide, (F ? 0.052 : 0.056) * wide, 0.39 * LK, pantsM));
    if (S.stripe) { const st = M(new THREE.BoxGeometry(0.008, 0.36, 0.012), mat(S.stripe)); st.position.set(sx * 0.068, -0.19, 0); st.rotation.z = sx * 0.05; hp.add(st); }
    const kn = G(); kn.position.y = -0.39 * LK; hp.add(kn);
    const legBare = S.skirt && !S.tights;
    kn.add(limb((F ? 0.052 : 0.056) * wide, (legBare ? 0.033 : 0.046) * wide, 0.355 * LK, legBare ? skinM : pantsM));
    if (S.stripe) { const st = M(new THREE.BoxGeometry(0.008, 0.33, 0.012), mat(S.stripe)); st.position.set(sx * 0.052, -0.18, 0); kn.add(st); }
    const an = G(); an.position.y = -0.37 * LK; kn.add(an);
    const ank = M(sph(0.036, 14, 10), legBare ? skinM : pantsM); an.add(ank);
    const shoe = M(sph(0.05, 20, 14), shoeM); shoe.scale.set(0.82, 0.62, 1.85); shoe.position.set(0, -0.025, 0.04); an.add(shoe);
    const sole = M(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 20), soleM); sole.scale.set(1, 1, 2.2); sole.position.set(0, -0.051, 0.04); an.add(sole);
    if (S.slippers) { shoe.scale.set(0.85, 0.45, 1.9); }
    return { hp, kn, an };
  }
  const legs = [makeLeg(1), makeLeg(-1)];

  // 老花镜: 挂在胸前 / 戴上;  耳机: 挂脖子 / 戴上;  银镯子 (左手)
  const wear = {};
  if (S.reading) {
    const gm = mat('#8a5a34', { roughness: 0.35 }), lens = mat('#eaf4ff', { transparent: true, opacity: 0.16, roughness: 0.05 });
    const pair = (arms) => { const g = G(); for (const sx of [-1, 1]) { const r = M(new THREE.TorusGeometry(0.0345, 0.0028, 8, 36), gm, false); r.position.x = sx * 0.044; g.add(r); const l = new THREE.Mesh(new THREE.CircleGeometry(0.033, 28), lens); l.position.x = sx * 0.044; g.add(l); if (arms) { const a = M(cap(0.0022, 0.1, 4), gm, false); a.rotation.x = PI / 2; a.rotation.z = sx * 0.12; a.position.set(sx * 0.09, 0.004, -0.052); g.add(a); } } const br = M(cap(0.0024, 0.014, 4), gm, false); br.rotation.z = PI / 2; g.add(br); return g; };
    const on = pair(true); on.position.set(0, -0.012, 0.128); head.add(on);
    const off = G(), pr = pair(false); pr.position.set(0, 0.25, 0.112); pr.rotation.x = -0.12; pr.scale.setScalar(0.95); off.add(pr);
    for (const sx of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[0.075, 0.255, 0.112], [0.078, 0.32, 0.108], [0.068, 0.4, 0.092], [0.055, 0.465, 0.03], [0.03, 0.475, -0.045], [0, 0.475, -0.055]].map(([x, y, z]) => new THREE.Vector3(sx * x, y, z))); off.add(M(new THREE.TubeGeometry(c, 30, 0.0018, 6), mat('#c9a45c', { metalness: 0.4, roughness: 0.4 }), false)); }
    chest.add(off); wear.glasses = (v) => { on.visible = v; off.visible = !v; }; wear.glasses(false);
  }
  if (S.headphones) {
    const hm = mat('#e8e6e2', { roughness: 0.4 }), pm = mat('#5b5f70', { roughness: 0.7 });
    const cup = (g, x, y, z, ry) => { const c = G(); c.position.set(x, y, z); c.rotation.y = ry; const a = M(new THREE.CylinderGeometry(0.033, 0.036, 0.022, 28), hm); a.rotation.z = PI / 2; c.add(a); const b = M(new THREE.TorusGeometry(0.026, 0.011, 10, 24), pm); b.rotation.y = PI / 2; b.position.x = -Math.sign(x) * 0.014; c.add(b); g.add(c); };
    const on = G(); const arc = M(new THREE.TorusGeometry(0.137, 0.0085, 10, 40, PI), hm); arc.scale.set(0.97, 1.1, 1); arc.position.y = 0.004; on.add(arc); for (const sx of [-1, 1]) cup(on, sx * 0.13, -0.006, -0.002, 0); head.add(on);
    const off = G(); const a2 = M(new THREE.TorusGeometry(0.086, 0.0085, 10, 36, PI * 1.25), hm); a2.rotation.set(PI / 2 - 0.35, 0, PI * 0.875 + PI); a2.scale.set(1, 1, 1); a2.position.set(0, 0.478, 0.012); off.add(a2); for (const sx of [-1, 1]) { const c = G(); c.position.set(sx * 0.064, 0.44, 0.088); c.rotation.set(1.2, 0, sx * 0.25); const a = M(new THREE.CylinderGeometry(0.031, 0.034, 0.02, 28), hm); c.add(a); const b = M(new THREE.TorusGeometry(0.024, 0.01, 10, 24), pm); b.rotation.x = PI / 2; b.position.y = -0.012; c.add(b); off.add(c); }
    chest.add(off); wear.phones = (v) => { on.visible = v; off.visible = !v; }; wear.phones(false);
  }
  if (S.bangle) { const b = M(new THREE.TorusGeometry(0.0345, 0.0052, 12, 36), new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 0.55, roughness: 0.22 })); b.rotation.x = PI / 2 + 0.12; b.position.y = -0.243; arms[0].el.add(b); }

  // 道具挂点
  const hands = arms.map(a => a.hand);
  const blinkR = rng(S.seed * 31 + 7); const blinks = []; { let tb = 0.5 + blinkR() * 2; while (tb < 400) { blinks.push(tb); tb += 2.2 + blinkR() * 3.2; } }
  function blinkAt(t) { for (const b of blinks) { if (b > t) break; const d = t - b; if (d < 0.16) return Math.sin(d / 0.16 * PI); } return 0; }

  const api = {
    root, body, hips, spine, chest, neck, headG, head, arms, legs, hands, eyes, spec: S, mouthG, wear,
    // pose: 见 POSE;  face: FACE 名 或 mixFace 结果;  o: { look:[x,y], blink:false, talk: 0..1 (说话嘴动), breath }
    update(t, pose = {}, face = 'neutral', o = {}) {
      root.visible = true;
      const p = { ...POSE.stand };
      for (const k in pose) if (pose[k] !== undefined) p[k] = pose[k];
      const br = Math.sin(t * 2.1 + S.seed) * (o.breath ?? 1);
      const drop = p.drop || 0;
      hips.position.y = HIPY - drop + (p.bob || 0) + br * 0.002;
      hips.position.x = p.sway || 0;
      hips.rotation.set(p.hipRot?.[0] || 0, p.hipRot?.[1] || 0, p.hipRot?.[2] || 0);
      const sp = p.spine || [0, 0, 0];
      spine.rotation.set(sp[0] + br * 0.008, sp[1], sp[2]);
      chest.scale.set(1, 1 + br * 0.006, 1 + br * 0.01);
      const hd = p.head || [0, 0, 0];
      neck.rotation.set(hd[0] * 0.35, hd[1] * 0.35, hd[2] * 0.3);
      headG.rotation.set(hd[0] * 0.65 + br * 0.006, hd[1] * 0.65, hd[2] * 0.7);
      for (let i = 0; i < 2; i++) {
        const sx = i === 0 ? 1 : -1, a = p.arm[i], A = arms[i];
        A.sh.rotation.set(-a[0], sx * (a[2] || 0), sx * a[1]);
        A.el.rotation.set(-(a[3] || 0), 0, 0);
        const wr = (p.wrist && p.wrist[i]) || [0, 0, 0];
        A.wr.rotation.set(wr[0], sx * wr[1], sx * wr[2]);
        const curl = (p.curl && p.curl[i] !== undefined) ? p.curl[i] : 0.35;
        A.fingers.forEach(([f, k2], j) => { f.rotation.z = -sx * (curl * 1.2 + j * 0.04 * curl); k2.rotation.z = -sx * curl * 1.3; f.rotation.x = (1.5 - j) * 0.06 * (1 - curl); });
        A.th.rotation.x = 0.6 + curl * 0.5;
        const l = p.leg[i], Lg = legs[i];
        Lg.hp.rotation.set(-l[0], sx * (l[3] || 0), sx * l[1]);
        Lg.kn.rotation.set(l[2] || 0, 0, 0);
        Lg.an.rotation.set((p.foot && p.foot[i]) || 0, 0, 0);
      }
      if (apronSk) { const fl = Math.max(0, Math.max(p.leg[0][0], p.leg[1][0])); apronSk.rotation.x = -0.75 * fl; apronSk.position.z = 0.012 + 0.05 * fl; apronSk.scale.y = 1 - 0.3 * Math.min(1, fl / 1.5); }
      body.rotation.set(p.bodyRot?.[0] || 0, p.bodyRot?.[1] || 0, p.bodyRot?.[2] || 0);
      if (p.ground) {   // 蹲/跪: 把最低的脚底 (或跪地的膝盖) 对齐到地面, 不陷进地板也不悬空
        root.updateMatrixWorld(true); let lo = Infinity; const v = new THREE.Vector3();
        for (const Lg of legs) {
          for (const q of [[0, -0.057, -0.03], [0, -0.057, 0.12]]) { v.set(...q); Lg.an.localToWorld(v); root.worldToLocal(v); lo = Math.min(lo, v.y); }
          v.set(0, 0, 0); Lg.kn.localToWorld(v); root.worldToLocal(v); lo = Math.min(lo, v.y - 0.05);
        }
        hips.position.y -= lo;
      }
      // 表情
      const fc = typeof face === 'string' ? mixFace(face, face, 0) : face;
      const bl = o.blink === false ? 0 : blinkAt(t);
      const lidOpen = clamp(fc.lid * (1 - bl), 0, 1.3);
      const lowA = (S.cute ? 1.0 : 0.72) - (fc.low || 0) * (S.cute ? 0.42 : 0.5);
      const upA = lerp(lowA + 0.02, S.cute ? -0.92 : -0.42, S.cute ? Math.pow(lidOpen, 0.62) : lidOpen) - (lidOpen > 1 ? (lidOpen - 1) * 1.2 : 0);
      const look = o.look || fc.look || [0, 0];
      eyes.forEach((e, i) => { e.up.rotation.z = S.cute ? (i ? -1 : 1) * clamp(fc.brow[1], -0.6, 1) * 0.2 : 0; });
      for (const e of eyes) {
        e.up.rotation.x = upA; e.lo.rotation.x = lowA;
        e.ball.rotation.set(-look[1] * 0.3, look[0] * 0.38, 0);
      }
      const [bUp, bIn] = fc.brow;
      brows.forEach((b, i) => { const sx = i === 0 ? 1 : -1; b.position.y = (S.cute ? 0.044 : 0.036) + bUp * 0.007 + (lidOpen - 0.9) * 0.004; b.children[0].rotation.z = sx * bIn * (S.cute ? 0.42 : -0.28); b.children[0].position.x = sx * bIn * 0.002; });
      let [ms, mo] = fc.mouth;
      if (o.talk) { mo = Math.max(mo, o.talk * (0.15 + 0.3 * Math.abs(Math.sin(t * 13) * Math.sin(t * 7.3 + 1)))); }
      const mg = mouthGeos(ms, mo, (S.female ? 0.018 : 0.02) * (1 + Math.max(0, ms) * 0.15 + mo * 0.35));
      mouthM.geometry = mg.mouth; teethM.geometry = mg.teeth || new THREE.BufferGeometry(); tongueM.geometry = mg.tongue || new THREE.BufferGeometry();
      lipM.visible = mo < 0.15; lipM.position.y = -0.0035 - Math.max(0, -ms) * 0.002 + Math.max(0, ms) * 0.0015;
      jaw.position.y = -0.045 - mo * 0.008;
      blushM.opacity = clamp(fc.blush || 0) * 0.45;
      const red = fc.red || 0;
      lidLM.color.set(S.skin).lerp(new THREE.Color('#e88f8f'), red * 0.8); lidUM.color.set(S.skin).lerp(new THREE.Color('#ec9c96'), red * 0.45);
      const tr = fc.tears || 0;
      streakM.opacity = S.cute ? 0 : tr * 0.35;
      for (const { d, sx, k } of tears) {
        const u = ((t * 0.55 + k * 0.5 + (sx > 0 ? 0.23 : 0)) % 1);
        d.visible = tr > 0.05; tearM.opacity = 0.85 * tr;
        const y = -0.03 - u * 0.066; d.position.set(sx * (0.05 - u * 0.004), y, 0.1 + 0.004 * Math.sin(u * PI) - u * u * 0.016);
        d.scale.setScalar(0.42 + 0.5 * Math.sin(u * PI)); d.scale.y *= 1.4;
      }
      return api;
    },
    attach(obj, hand = 0, off = [0, -0.07, 0.03], rot = [0, 0, 0]) { arms[hand].hand.add(obj); obj.position.set(...off); obj.rotation.set(...rot); return obj; },
  };
  return api;
}
