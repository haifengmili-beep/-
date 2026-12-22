// 小狗表情包: 14 个透明底循环动图. window.renderSticker(i, p) (p: 0..1 循环进度) -> 960x960 PNG
// 所有动作都写成整数倍频率的正弦, 所以首尾无缝.
import * as THREE from 'three';
import { std, mesh, rbox, rng, canvasTex, DOG } from './lib.js';
import { makeDogFor } from './pets.js';
import { drawDogStickerFace, drawDogMouth } from './face.js';

const S = 2, W = 480, U = 140, CY = 1.05;      // 输出倍率 / 逻辑尺寸 / 每单位像素
const TAU = Math.PI * 2, PI = Math.PI;
const sin = (p, k = 1, ph = 0) => Math.sin(TAU * (k * p + ph));
const hump = (p, k = 1, ph = 0) => Math.abs(Math.sin(PI * (k * p + ph)));
const X = x => 240 + U * x, Y = y => 240 + U * (CY - y);
const fr = v => ((v % 1) + 1) % 1;
const win = (p, a, b, e = 0.08) => { const s = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return s((p - a) / e) * s((b - p) / e); };

const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.setSize(W * S, W * S, false); gl.setClearColor(0, 0);
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
cam.position.set(0, CY + 0.35, W / U / 2 / Math.tan(12 * PI / 180)); cam.lookAt(0, CY, 0);
scene.add(new THREE.HemisphereLight('#ffffff', '#ffc4d8', 2.0));
const sun = new THREE.DirectionalLight('#fff4e6', 1.7); sun.position.set(-2.5, 5, 5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
scene.add(sun);

// ---------------------------------------------------------------- 坐姿小狗: 造型 E (粉色棒球帽 + 天空蓝爱心领巾 + 小骨头花纹)
const src = makeDogFor('E'), raw = src.raw; raw.update(0, {});
const dog = new THREE.Group(); scene.add(dog);
const body = new THREE.Group(); dog.add(body);
const boneMat = raw.body.material, white = std(DOG.white), padMat = std('#f2929f');
const torso = mesh(rbox(0.86, 0.84, 0.68, 0.22, 6), boneMat); torso.position.y = 0.44; body.add(torso);
const head = raw.headPiv; body.add(head); const HS = 1.46; head.scale.setScalar(HS);
const byMap = (root, f) => { let r; root.traverse(o => { if (o.isMesh && f(o)) r = o; }); return r; };
// 脸: 换成表情包贴图; 嘴套放大一点, 正面贴嘴
const oldFace = byMap(head, o => o.geometry.type === 'PlaneGeometry'); oldFace.visible = false;
const faceTex = canvasTex(640, 520, () => {}), mouthTex = canvasTex(300, 260, () => {});
const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.7475), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true })); face.position.set(0, 0.3, 0.486); head.add(face);
head.children.filter(o => o.isMesh && o.position.z > 0.5 && o !== face).forEach(o => { o.visible = false; });   // 旧嘴套/鼻子/舌头
const ball = (sx, sy, sz, m) => { const b = mesh(new THREE.SphereGeometry(1, 36, 26), m); b.scale.set(sx, sy, sz); return b; };
const muzzle = ball(0.185, 0.13, 0.1, white); muzzle.position.set(0, 0.115, 0.5); muzzle.castShadow = false; head.add(muzzle);
const nose = ball(0.056, 0.038, 0.035, std(DOG.nose, { roughness: 0.35 })); nose.position.set(0, 0.2, 0.585); nose.castShadow = false; head.add(nose);
// 圆滚滚的胖脸 + 大软耳朵; 帽子不往脸上投影子
const skull = head.children.find(o => o.isMesh && Math.abs(o.position.y - 0.3) < 1e-6 && o !== face); skull.geometry = rbox(1.0, 0.76, 0.73, 0.25, 8);
raw.ears.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.47; e.position.y = 0.6; e.children[0].geometry = rbox(0.17, 0.5, 0.36, 0.08, 6); e.children[0].position.y = -0.2; e.children[1].position.x *= 2.4; });
const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.295), new THREE.MeshBasicMaterial({ map: mouthTex, transparent: true })); mouth.position.set(0, 0.115, 0.606); head.add(mouth);
const scarf = byMap(raw.bodyPivot, o => o.geometry.type === 'ConeGeometry' && o.material.map); scarf.position.set(0, 0.56, 0.4); body.add(scarf);
const feet = [-1, 1].map(sx => {
  const g = new THREE.Group(); g.position.set(sx * 0.32, 0.15, 0.4); body.add(g);
  g.add(mesh(rbox(0.36, 0.3, 0.44, 0.14, 6), white));
  const pad = mesh(rbox(0.16, 0.12, 0.04, 0.02), padMat); pad.position.set(0, -0.03, 0.22); g.add(pad);
  for (const k of [-1, 0, 1]) { const d = mesh(rbox(0.06, 0.06, 0.04, 0.02), padMat); d.position.set(k * 0.09, 0.08, 0.22); g.add(d); }
  return g;
});
const pom = c => { const g = new THREE.Group(), r = rng(7); for (let i = 0; i < 46; i++) { const b = mesh(rbox(0.09, 0.3, 0.09, 0.03), std(i % 3 ? c : '#ffffff')); b.rotation.set(r() * TAU, r() * TAU, r() * TAU); b.translateY(0.15); g.add(b); } return g; };
const arms = [-1, 1].map(sx => {
  const g = new THREE.Group(); body.add(g);
  const a = mesh(rbox(0.27, 0.56, 0.27, 0.09), boneMat); a.position.y = -0.2; g.add(a);
  const paw = mesh(rbox(0.31, 0.26, 0.31, 0.125, 6), white); paw.position.y = -0.46; g.add(paw);
  const pad = mesh(rbox(0.14, 0.12, 0.04, 0.02), padMat); pad.position.set(0, -0.47, -0.155); g.add(pad);
  const pm = pom(sx < 0 ? '#ffc83c' : '#4fa3f0'); pm.position.y = -0.62; g.add(pm); g.userData.pom = pm; return g;
});
const tail = raw.tailPiv; body.add(tail); tail.scale.setScalar(1.35);
const tailSegs = []; tail.traverse(o => { if (o !== tail && o.type === "Group") tailSegs.push(o); });

const capObj = head.children.find(o => o.isGroup && Math.abs(o.position.y - 0.72) < 1e-6);   // 粉色棒球帽
capObj.scale.setScalar(1.08); capObj.traverse(o => { o.castShadow = false; });
// ---------------------------------------------------------------- 3D 道具
const props = {}; const prop = (k, o) => { props[k] = o; body.add(o); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
{
  const wall = new THREE.Group(); const w = mesh(rbox(1.9, 0.8, 0.2, 0.08), std('#7fc4f5')); wall.add(w);
  const top = mesh(rbox(1.98, 0.14, 0.28, 0.06), std('#fff6e4')); top.position.y = 0.38; wall.add(top); prop('wall', wall);
  const bone = new THREE.Group(), bm = std('#fff3da'); bone.add(mesh(rbox(1.0, 0.24, 0.24, 0.09), bm));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(0.2, 24, 18), bm); b.position.set(sx * 0.52, sy * 0.14, 0); bone.add(b); } prop('bone', bone);
  const fishG = new THREE.Group(), fm = std('#5fb4f2'); const fb = mesh(new THREE.SphereGeometry(0.3, 28, 20), fm); fb.scale.set(1.45, 0.85, 0.55); fishG.add(fb);
  const ft = mesh(new THREE.ConeGeometry(0.26, 0.34, 4), std('#3f8fd8')); ft.rotation.z = -PI / 2; ft.scale.z = 0.4; ft.position.x = 0.52; fishG.add(ft);
  const e1 = mesh(new THREE.SphereGeometry(0.075, 16, 12), std('#ffffff')); e1.position.set(-0.24, 0.06, 0.13); fishG.add(e1); const e2 = mesh(new THREE.SphereGeometry(0.04, 12, 10), std('#2b1c1c')); e2.position.set(-0.26, 0.06, 0.2); fishG.add(e2);
  prop('fish', fishG);
  const cape = new THREE.Group(); for (let i = 0; i < 5; i++) { const c = mesh(rbox(0.4, 1.25, 0.06, 0.03), std(i % 2 ? '#f0466e' : '#ff6b8c')); const a = (i - 2) * 0.3; c.rotation.z = a; c.position.set((i - 2) * 0.12 + Math.sin(a) * 0.6, -Math.cos(a) * 0.6, -Math.abs(i - 2) * 0.03); cape.add(c); } prop('cape', cape);
  const hand = new THREE.Group(), sk = std('#ffd9c2'); hand.add(mesh(rbox(0.52, 0.2, 0.42, 0.09), sk));   // 主人的手: 天空蓝袖口
  for (let i = 0; i < 4; i++) { const f = mesh(rbox(0.3, 0.13, 0.1, 0.045), sk); f.position.set(-0.34, -0.03, -0.155 + i * 0.105); f.rotation.z = 0.25; hand.add(f); }
  const th = mesh(rbox(0.24, 0.12, 0.12, 0.05), sk); th.position.set(-0.06, -0.09, 0.24); th.rotation.y = 0.5; hand.add(th);
  const sl = mesh(rbox(0.8, 0.36, 0.44, 0.1), std('#86bdf0')); sl.position.set(0.58, 0.05, 0); sl.rotation.z = 0.12; hand.add(sl); prop('hand', hand);
  const glass = new THREE.Group(), gm = std('#1c1a26', { roughness: 0.25 }); for (const sx of [-1, 1]) { glass.add(Object.assign(mesh(rbox(0.32, 0.21, 0.05, 0.04), gm), {})); glass.children.at(-1).position.x = sx * 0.19; const gl_ = mesh(rbox(0.09, 0.03, 0.02, 0.01), std('#ffffff')); gl_.position.set(sx * 0.19 - 0.06, 0.05, 0.03); gl_.rotation.z = 0.5; glass.add(gl_); }
  glass.add(mesh(rbox(0.8, 0.05, 0.05, 0.02), gm)); glass.children.at(-1).position.y = 0.07; prop('glass', glass); head.add(glass);
  // 一束小花 (谢谢)
  const bq = new THREE.Group(); const wrap = mesh(new THREE.ConeGeometry(0.34, 0.62, 4), std('#ffe9c9')); wrap.rotation.set(PI, PI / 4, 0); wrap.position.y = -0.16; bq.add(wrap);
  const tie = mesh(rbox(0.3, 0.09, 0.3, 0.03), std('#ff8fab')); tie.position.y = -0.27; bq.add(tie);
  [[-0.27, 0.2, 0.06, '#ff7d9f'], [0, 0.32, 0, '#ffc83c'], [0.27, 0.2, 0.06, '#86bdf0'], [-0.12, 0.12, 0.2, '#ffffff'], [0.14, 0.1, 0.2, '#ff9fb8']].forEach(([x, y, z, c]) => {
    const fl = new THREE.Group(); fl.position.set(x, y, z); for (let i = 0; i < 5; i++) { const a = i * TAU / 5, pt = mesh(new THREE.SphereGeometry(0.09, 14, 10), std(c)); pt.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0); pt.scale.z = 0.6; fl.add(pt); }
    const ce = mesh(new THREE.SphereGeometry(0.065, 12, 10), std(c === '#ffc83c' ? '#ff8f3c' : '#ffd84a')); ce.position.z = 0.05; fl.add(ce); bq.add(fl); });
  prop('bouquet', bq);
  // 大元宝 (祝你发财)
  const yb = new THREE.Group(), gold = std('#ffc62e', { roughness: 0.4, emissive: new THREE.Color('#ff9d00'), emissiveIntensity: 0.18 });
  const sh = new THREE.Shape(); sh.moveTo(-0.36, -0.26); sh.lineTo(0.36, -0.26); sh.quadraticCurveTo(0.62, -0.1, 0.72, 0.26); sh.quadraticCurveTo(0.42, 0.04, 0, 0.04); sh.quadraticCurveTo(-0.42, 0.04, -0.72, 0.26); sh.quadraticCurveTo(-0.62, -0.1, -0.36, -0.26);
  const hull = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.26, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 5, curveSegments: 20 }), gold); hull.position.z = -0.13; yb.add(hull);
  const dome = mesh(new THREE.SphereGeometry(0.3, 28, 20), gold); dome.scale.set(1, 0.85, 0.7); dome.position.y = 0.08; yb.add(dome); prop('ingot', yb);
  // 圣诞帽 + 礼物盒
  const hat = new THREE.Group(), red = std('#e8354a'), wh = std('#ffffff'); hat.add(mesh(rbox(0.96, 0.16, 0.8, 0.07), wh));
  [[0.78, 0.62, 0, 0.13], [0.6, 0.48, 0.06, 0.25], [0.4, 0.34, 0.16, 0.36], [0.24, 0.24, 0.3, 0.4]].forEach(([w1, d1, x, y], i) => { const b = mesh(rbox(w1, 0.18, d1, 0.06), red); b.position.set(x, y, 0); b.rotation.z = -0.13 * i; hat.add(b); });
  const pb = mesh(rbox(0.2, 0.2, 0.2, 0.08), wh); pb.position.set(0.47, 0.33, 0.02); hat.add(pb); prop('santa', hat); head.add(hat); hat.traverse(o => { o.castShadow = false; });
  const gift = new THREE.Group(), gr = std('#3fae6a'), rb = std('#ffd84a'); gift.add(mesh(rbox(0.74, 0.52, 0.5, 0.05), gr)); const lid = mesh(rbox(0.82, 0.16, 0.58, 0.05), std('#56c47f')); lid.position.y = 0.26; gift.add(lid);
  const v1 = mesh(rbox(0.13, 0.72, 0.6, 0.02), rb); v1.position.y = 0.0; gift.add(v1);
  for (const sx of [-1, 1]) { const lp = mesh(new THREE.TorusGeometry(0.1, 0.04, 10, 20), rb); lp.scale.x = 1.35; lp.position.set(sx * 0.13, 0.43, 0.05); lp.rotation.z = sx * 0.4; gift.add(lp); } prop('gift', gift);
}

// ---------------------------------------------------------------- 2D 小特效
const INK = '#4a1f4f';
const at = (g, x, y, s, r, f) => { if (s < 0.3) return; g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore(); };
const heart2 = (g, x, y, s, c = '#ff4f7b', r = 0) => at(g, x, y, s, r, () => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-16, -1, -9, -12, 0, -4); g.bezierCurveTo(9, -12, 16, -1, 0, 9); g.fill(); });
const star2 = (g, x, y, s, c = '#ffc928', r = 0) => at(g, x, y, s, r, () => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 4 : 13, a = i * PI / 4; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); });
const drop = (g, x, y, s, r = 0) => at(g, x, y, s, r, () => { g.fillStyle = '#5bbcff'; g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(12, 2, 10, 12, 0, 12); g.bezierCurveTo(-10, 12, -12, 2, 0, -14); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-3, 4, 2, 4, 0.3, 0, 7); g.fill(); });
const word = (g, s, x, y, px, c, r = 0, k = 1) => at(g, x, y, k, r, () => { g.font = `${px}px "ZCOOL KuaiLe"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = px * 0.2; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); });
const vein = (g, x, y, s) => at(g, x, y, s, 0.2, () => { g.strokeStyle = '#e5203e'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(5, 18); g.quadraticCurveTo(5, 5, 18, 5); g.stroke(); } });
const puff = (g, x, y, s, a) => at(g, x, y, s, 0, () => { g.globalAlpha = a; g.fillStyle = '#ffb3bd'; for (const [a1, b1, r1] of [[-9, 0, 9], [4, -5, 12], [13, 3, 8]]) { g.beginPath(); g.arc(a1, b1, r1, 0, 7); g.fill(); } });

// ---------------------------------------------------------------- 手臂姿势: [向外抬角度, 前摆角度, x, y, z]
const REST = [0.18, -0.35, 0.44, 0.66, 0.2];
const UP = (a, z = 0.3) => [a, 0, 0.5, 0.62, z];
const spark = (g, x, y, r, k) => at(g, x, y, k, r, () => { g.strokeStyle = '#ffc928'; g.lineWidth = 8; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.save(); g.rotate(-0.5 + i * 0.5); g.beginPath(); g.moveTo(22, 0); g.lineTo(42, 0); g.stroke(); g.restore(); } });

export const LIST = [
  { id: 'there', text: '在吗？', c: '#8fd0ff',
    pose: p => { const k = win(p, 0.12, 0.9, 0.12); return { headY: -0.5 + 0.5 * k, tilt: 0.12 * k * sin(p), look: 0.9 * sin(p, 2) * k, brow: 'up', mouth: 'w', ears: 0.15 + 0.5 * win(p, 0.12, 0.3, 0.08), wag: 6, noTorso: true,
      L: [0, -1.45, 0.62, 0.76, 0.72], R: [0, -1.45, 0.62, 0.76, 0.72], show: { wall: [0, 0.32, 1.04, 0.95] } }; },
    fx: (g, p) => { const k = win(p, 0.25, 0.88, 0.08); at(g, 408, 66, k, 0.08, () => { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-46, -30, 92, 56, 24); g.moveTo(-28, 24); g.lineTo(-38, 44); g.lineTo(-8, 26); g.stroke(); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = '#ff7d9f'; g.beginPath(); g.arc(-22 + i * 22, -2 - 6 * Math.max(0, sin(p, 4, -i * 0.15)), 7, 0, 7); g.fill(); } }); } },
  { id: 'yay', text: '好耶！', c: '#ffd84a',
    pose: p => ({ hop: 0.24 * hump(p, 2), sq: 0.03 * sin(p, 4), tilt: 0.09 * sin(p), eyes: 'happy', brow: 'up', mouth: 'laugh', ears: 0.35 + 0.75 * hump(p, 2), wag: 8, L: UP(2.2 + 0.25 * sin(p, 4)), R: UP(2.2 + 0.25 * sin(p, 4)) }),
    fx: (g, p) => { const cs = ['#ff6b8c', '#ffc928', '#5bbcff', '#7ed491', '#b49cff']; for (let i = 0; i < 14; i++) { const q = fr(p + i * 0.381), s = i % 2 ? 1 : -1; at(g, 240 + s * (138 + (i * 37) % 76), 20 + 320 * q, 1.2 * win(q, 0, 1, 0.12), TAU * q * (i % 3 + 1), () => { g.fillStyle = cs[i % 5]; g.fillRect(-9, -5, 18, 10); }); } } },
  { id: 'pat', text: '摸摸头', c: '#ffa8c4',
    pose: p => { const s = sin(p, 2); return { tilt: 0.09 * s, pitch: 0.06, headY: -0.15 - 0.03 * sin(p, 4), eyes: 'happy', mouth: 'tongue', ears: 0.15 + 0.1 * sin(p, 4), blush: 0.85, wag: 6, L: REST, R: REST, show: { hand: [0.14 + 0.17 * s, 2.04 - 0.03 * sin(p, 4), 0.42, 1.15, -0.1 * s] } }; },
    fx: (g, p) => { for (let i = 0; i < 4; i++) { const q = fr(p + i / 4), s = i % 2 ? 1 : -1; heart2(g, 240 + s * (150 + 28 * q), 280 - q * 170, 2 * Math.sin(PI * q), i < 2 ? '#ff4f7b' : '#ff9dbb', s * 0.25); } } },
  { id: 'miss', text: '想你了', c: '#ff8fb0',
    pose: p => ({ tilt: 0.16 + 0.05 * sin(p), pitch: -0.05, eyes: 'wet', brow: 'worried', mouth: 'frown', ears: 0.02, wag: 2, lookY: -0.3, L: [-0.55, -1.15, 0.4, 0.62, 0.3], R: [-0.55, -1.15, 0.4, 0.62, 0.3] }),
    fx: (g, p) => { const c = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; g.fillStyle = '#ffe3ec'; c(140, 112, 6 + sin(p, 2)); c(118, 92, 10 + sin(p, 2, 0.2)); at(g, 74, 52, 1 + 0.03 * sin(p, 2), 0, () => { c(-26, 6, 26); c(0, -8, 30); c(28, 4, 27); c(0, 14, 28); }); heart2(g, 74, 52, 2.0 + 0.45 * sin(p, 3), '#ff4f7b'); drop(g, 366, 150 + 90 * p, 1.6 * win(p, 0, 1, 0.2)); } },
  { id: 'sorry', text: '我错了', c: '#c9b3ff',
    pose: p => { const b = win(p, 0.45, 0.85, 0.12); return { pitch: 0.12 + 0.16 * b, lean: 0.14 * b, tilt: 0.03 * sin(p, 2), x: 0.006 * sin(p, 8), eyes: 'wet', brow: 'worried', mouth: 'wave', ears: -0.12, lookY: 0.4 - 0.8 * b, look: 0.5 * sin(p), wag: 1, L: [-0.42, -1.75, 0.34, 0.5, 0.42], R: [-0.42, -1.75, 0.34, 0.5, 0.42] }; },
    fx: (g, p) => { const q = fr(p); drop(g, 372, 90 + 80 * q, 2 * win(q, 0, 1, 0.2)); g.strokeStyle = '#8f7fc9'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(52 + i * 20, 60); g.lineTo(52 + i * 20, 100 + 12 * sin(p, 2, i / 4)); g.stroke(); } } },
  { id: 'go', text: '冲呀！', c: '#ff7a5c',
    pose: p => ({ lean: 0.1, x: 0.02 * sin(p, 4), hop: 0.08 * hump(p, 4), tilt: -0.1 + 0.03 * sin(p, 4), eyes: 'normal', open: 1, brow: 'angry', mouth: 'laugh', ears: 0.95 + 0.25 * sin(p, 6), wag: 8, L: [-0.5, -0.85, 0.54, 0.56, 0.3], R: [2.55 + 0.08 * sin(p, 4), 0, 0.66, 0.66, 0.3], show: { cape: [0.1 * sin(p, 2), 0.98, -0.42, 1 + 0.03 * sin(p, 4), 0.1 * sin(p, 4), 0.35 + 0.12 * sin(p, 4)] } }),
    back: (g, p) => { for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + 0.1, q = fr(3 * p + i * 0.37), r0 = 150 + 50 * q; g.strokeStyle = i % 2 ? '#ffc928' : '#ff9a6b'; g.lineWidth = 9; g.lineCap = 'round'; const L = 34 * Math.sin(PI * q); if (L < 8) continue; g.beginPath(); g.moveTo(240 + Math.cos(a) * r0, 205 + Math.sin(a) * r0 * 0.85); g.lineTo(240 + Math.cos(a) * (r0 + L), 205 + Math.sin(a) * (r0 + L) * 0.85); g.stroke(); } } },
  { id: 'eat', text: '开饭啦', c: '#ffb04a',
    pose: p => ({ hop: 0.07 * hump(p, 4), tilt: 0.1 * sin(p, 2), eyes: 'star', brow: 'up', mouth: 'tongue', ears: 0.3 + 0.2 * sin(p, 4), wag: 8, L: [-0.1, -1.2, 0.6, 0.52, 0.42], R: [-0.1, -1.2, 0.6, 0.52, 0.42], show: { bone: [0, 0.42, 0.88, 1.12, 0.08 * sin(p, 2)] } }),
    fx: (g, p) => { drop(g, 266, 236 + 24 * p, 0.95 * win(p, 0.05, 0.95, 0.2)); star2(g, 64, 110, 1.4 + 0.5 * sin(p, 2), '#ffc928', p * PI / 2); star2(g, 414, 90, 1.3 - 0.5 * sin(p, 2), '#ffc928', p * PI / 2); word(g, '香！', 416, 180, 38, '#ff8fb4', 0.2, 1 + 0.12 * sin(p, 3)); } },
  { id: 'slack', text: '摸鱼中', c: '#7fd6e8',
    pose: p => ({ lean: -0.05, tilt: 0.1 * sin(p, 2), pitch: 0.03, eyes: 'normal', open: 1, brow: 'up', mouth: 'w', ears: 0.1, wag: 2, L: [-0.35, -1.1, 0.5, 0.56, 0.4], R: [-0.45 + 0.18 * sin(p, 3), -1.25, 0.52, 0.62, 0.44], show: { glass: [0, 0.3, 0.53, 1.16, 0], fish: [-0.04, 0.38, 0.86, 1, 0.12 * sin(p, 6)] } }),
    fx: (g, p) => { const n = (x, y, s, r, c) => at(g, x, y, s, r, () => { g.strokeStyle = g.fillStyle = c; g.lineWidth = 6; g.beginPath(); g.ellipse(-6, 14, 10, 7, -0.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(3, 12); g.lineTo(3, -20); g.quadraticCurveTo(8, -8, 18, -8); g.stroke(); }); for (let i = 0; i < 4; i++) { const q = fr(p + i / 4), s = i % 2 ? 1 : -1; n(240 + s * (150 + 30 * sin(q)), 260 - 200 * q, 1.35 * Math.sin(PI * q), 0.2 * sin(p, 2), ['#ff8fb4', '#5bbcff', '#ffc928', '#b49cff'][i]); } } },
  { id: 'cheer', text: '加油！', c: '#8fe3a0',
    pose: p => ({ hop: 0.13 * hump(p, 4), tilt: 0.12 * sin(p, 2), eyes: 'normal', open: 1, brow: 'angry', mouth: 'laugh', ears: 0.3 + 0.4 * hump(p, 4), wag: 6, pom: true, L: UP(1.75 + 0.5 * sin(p, 2)), R: UP(1.75 - 0.5 * sin(p, 2)) }),
    fx: (g, p) => { spark(g, 88, 70, -2.4, 0.8 + 0.35 * sin(p, 4)); spark(g, 392, 70, -0.75, 0.8 - 0.35 * sin(p, 4)); } },
  { id: 'tired', text: '累瘫了', c: '#b9c4d8',
    pose: p => ({ flat: true, sq: 0.03 * sin(p), tilt: 0.05, pitch: 0.06, eyes: 'dizzy', brow: 'worried', mouth: 'tongue', ears: 0.25, blush: 0.35, wag: 0, L: [1.45, 0, 0.52, 0.44, 0.2], R: [1.45, 0, 0.52, 0.44, 0.2] }),
    fx: (g, p) => { const q = p; at(g, 250 + 26 * sin(q, 1), 54 + 5 * sin(q, 2), 0.8, 0.12 * sin(q, 1, 0.25), () => {      // 飘出来的小狗魂
      g.fillStyle = '#eef4ff'; g.strokeStyle = '#8d9cc4'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-34, 0); g.bezierCurveTo(-34, -46, 34, -46, 34, 0); g.quadraticCurveTo(36, 26, 22, 34 + 3 * sin(q, 4)); g.quadraticCurveTo(10, 26, 2, 40); g.quadraticCurveTo(-6, 52, 10, 62); g.quadraticCurveTo(-22, 58, -18, 34); g.quadraticCurveTo(-36, 28, -34, 0); g.stroke(); g.fill();
      for (const s of [-1, 1]) { g.save(); g.translate(s * 34, -18); g.rotate(s * (-0.35 + 0.15 * sin(q, 2))); g.beginPath(); g.ellipse(0, 12, 9, 19, 0, 0, 7); g.stroke(); g.fill(); g.restore(); }
      g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 14, -4, 7, 0.1 * PI, 0.9 * PI); g.stroke(); } g.fillStyle = INK; g.beginPath(); g.ellipse(0, 7, 5, 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,130,160,.6)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 24, 10, 6, 4, 0, 0, 7); g.fill(); } }); } },
  { id: 'thanks', text: '谢谢', c: '#ffa8c4',
    pose: p => { const b = win(p, 0.15, 0.68, 0.16); return { lean: 0.15 * b, pitch: 0.1 * b, tilt: 0.05 * sin(p), eyes: b > 0.4 ? 'happy' : 'normal', open: 1, brow: 'up', mouth: 'w', blush: 0.8, ears: 0.1 + 0.25 * b, wag: 6, L: [-0.42, -1.15, 0.46, 0.56, 0.4], R: [-0.42, -1.15, 0.46, 0.56, 0.4], show: { bouquet: [0, 0.38, 0.92, 0.92, 0.06 * sin(p, 2)] } }; },
    fx: (g, p) => { for (let i = 0; i < 6; i++) { const q = fr(p + i / 6), s = i % 2 ? 1 : -1; heart2(g, 240 + s * (158 + 22 * sin(q, 1, i / 6)), 290 - q * 210, 2 * Math.sin(PI * q), ['#ff4f7b', '#ff9dbb', '#ffc2d6'][i % 3], s * 0.2); } } },
  { id: 'rich', text: '祝你发财', c: '#ffd23c',
    pose: p => ({ hop: 0.07 * hump(p, 4), tilt: 0.09 * sin(p, 2), eyes: 'happy', brow: 'up', mouth: 'laugh', ears: 0.35 + 0.25 * sin(p, 4), wag: 8, L: [-0.1, -1.2, 0.58, 0.5, 0.42], R: [-0.1, -1.2, 0.58, 0.5, 0.42], show: { ingot: [0, 0.42 + 0.03 * sin(p, 4), 0.92, 0.95, 0.07 * sin(p, 2)] } }),
    fx: (g, p) => { for (let i = 0; i < 9; i++) { const q = fr(p + i * 0.37), x = [40, 92, 398, 446, 58, 424, 104, 382, 30][i]; at(g, x, 20 + 330 * q, win(q, 0, 1, 0.1), 0, () => { g.scale(0.25 + 0.75 * Math.abs(Math.cos(TAU * (2 * q + i * 0.13))), 1); g.fillStyle = '#e89a10'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.fillStyle = '#ffd640'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.fillStyle = '#e89a10'; g.fillRect(-4, -4, 8, 8); }); }
      star2(g, 172, 292, 1.1 * hump(p, 2), '#ffffff'); star2(g, 306, 276, 1.1 * hump(p, 2, 0.5), '#ffffff'); } },
  { id: 'xmas', text: '圣诞快乐', c: '#ff6b6b',
    pose: p => ({ hop: 0.06 * hump(p, 2), tilt: 0.1 * sin(p), eyes: 'happy', brow: 'up', mouth: 'laugh', ears: 0.2 + 0.15 * sin(p, 2), blush: 0.8, wag: 6, L: [-0.1, -1.2, 0.56, 0.5, 0.42], R: [-0.1, -1.2, 0.56, 0.5, 0.42], show: { santa: [0, 0.69, 0.1, 1.0, 0.03 * sin(p, 2)], gift: [0, 0.28, 0.9, 0.9, 0.06 * sin(p, 2)] } }),
    fx: (g, p) => {
      at(g, 62, 262, 1, 0.04 * sin(p, 2), () => { g.lineJoin = 'round'; g.fillStyle = '#9a6240'; g.fillRect(-9, 40, 18, 24); for (const [y, w] of [[44, 44], [12, 36], [-18, 27]]) { g.fillStyle = g.strokeStyle = y === 12 ? '#4cb876' : '#36a062'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, y - 44); g.lineTo(w, y); g.lineTo(-w, y); g.closePath(); g.fill(); g.stroke(); }
        [[-20, 36, '#ff6b8c'], [16, 38, '#ffd84a'], [-8, 6, '#8fd0ff'], [14, -2, '#ff6b8c'], [0, -28, '#ffd84a']].forEach(([x, y, c], i) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 6 + 1.8 * sin(p, 2, i / 5), 0, 7); g.fill(); }); star2(g, 0, -68, 1.5 + 0.25 * sin(p, 2), '#ffc928'); });
      for (let i = 0; i < 9; i++) { const q = fr(p + i * 0.37), x = [96, 372, 34, 430, 400, 120, 452, 60, 384][i] + 10 * sin(q, 1, i / 9), low = x < 150 ? 130 : 330; at(g, x, 14 + low * q, 1.15 * win(q, 0, 1, 0.12), TAU * q / 6, () => { g.strokeStyle = '#7cc4ff'; g.lineWidth = 4.5; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.stroke(); } }); } } },
  { id: 'love', text: '爱你哦', c: '#ff7d9f',      // 飞吻: 爪子从嘴边送出去, 爱心越飞越大
    pose: p => { const a = win(p, 0.04, 0.4, 0.1), k = win(p, 0.3, 0.9, 0.1); return { tilt: 0.12 * k - 0.04 * a, pitch: -0.05 * k, hop: 0.07 * win(p, 0.32, 0.56, 0.1), eyes: 'happy', brow: 'up', mouth: a > 0.5 ? 'o' : k > 0.5 ? 'laugh' : 'w', blush: 0.9, ears: 0.12 + 0.35 * k, wag: 6, L: REST,
      R: [0.18 - 0.28 * a + 1.75 * k, -0.35 - 1.85 * a + 0.35 * k, 0.44 - 0.26 * a * (1 - k) + 0.06 * k, 0.66 + 0.04 * a, 0.2 + 0.4 * a * (1 - k) + 0.1 * k] }; },
    fx: (g, p) => { const q = Math.max(0, Math.min(1, (p - 0.34) / 0.5)), e = 1 - (1 - q) ** 2; if (q > 0 && q < 1) heart2(g, 300 + 104 * e, 226 - 134 * q * q, (0.8 + 4.2 * e) * win(q, 0, 1, 0.12), '#ff3f6e', 0.25 + 0.1 * sin(p, 4));
      for (let i = 0; i < 4; i++) { const u = fr(p + i / 4); heart2(g, 72 + 26 * sin(u, 1, i / 4), 290 - 220 * u, 1.9 * Math.sin(PI * u), i % 2 ? '#ff9dbb' : '#ffc2d6', -0.2); } } },
];

// ---------------------------------------------------------------- 摆姿势
function applyPose(o, p) {
  dog.position.set(o.x || 0, o.hop || 0, o.z || 0); dog.rotation.x = o.lean || 0;
  const br = 0.012 * sin(p, 2) + (o.sq || 0); body.scale.set(1 - br * 0.6, 1 + br, 1 - br * 0.6);
  head.position.set(0, (o.flat ? 0.42 : 0.84) + (o.headY || 0), o.flat ? 0.25 : 0);
  head.rotation.set((o.pitch || 0) + 0.02 * sin(p), (o.yaw || 0) + 0.05 * sin(p, 1, 0.2), -(o.tilt || 0));
  raw.ears.forEach((e, i) => { const sx = i ? 1 : -1, fl = Math.max(0, sin(p, 1, i * 0.35)) ** 16 * 0.2; e.rotation.set(0.05 * sin(p, 2, i / 3), 0, sx * (0.06 + (o.ears || 0) + fl + 0.05 * sin(p, 2))); });
  [o.L || REST, o.R || REST].forEach((a, i) => {
    const sx = i ? 1 : -1, g = arms[i]; g.position.set(sx * a[2], a[3], a[4]); g.rotation.order = 'ZXY'; g.rotation.set(a[1], 0, sx * a[0]); g.userData.pom.visible = !!o.pom;
  });
  torso.visible = scarf.visible = !o.noTorso && !o.flat;
  feet.forEach((f, i) => { f.visible = !o.noTorso && !o.flat; f.rotation.x = -0.12 + 0.08 * sin(p, 2, i / 2); f.rotation.y = (i ? 1 : -1) * 0.18; });
  tail.visible = !o.noTorso && !o.flat; const wag = o.wag ? 0.38 * sin(p, o.wag) : 0;
  tail.position.set(0.38, 0.2, -0.3); tail.rotation.set(-0.1, 0, -1.0 + wag); tailSegs.forEach((s, j) => { if (j) { s.rotation.x = 0; s.rotation.z = 0.24 + (o.wag ? 0.1 * sin(p, o.wag, -j * 0.08) : 0); } });
  scarf.rotation.z = 0.05 * sin(p, 2); capObj.visible = !(o.show && o.show.santa);
  for (const k in props) { const v = o.show && o.show[k]; props[k].visible = !!v; if (v) { props[k].position.set(v[0], v[1], v[2]); props[k].scale.setScalar(v[3]); props[k].rotation.set(v[5] || 0, 0, v[4] || 0); } }
  const blink = o.open ?? (p > 0.6 && p < 0.72 ? Math.abs(p - 0.66) / 0.06 : 1);
  drawDogStickerFace(faceTex.userData.g, { ...o, p, open: blink }); faceTex.needsUpdate = true;
  drawDogMouth(mouthTex.userData.g, o.mouth || 'w', p); mouthTex.needsUpdate = true;
}

const mk = () => { const c = document.createElement('canvas'); c.width = c.height = W * S; return c; };
const art = mk(), sil = mk(), out = mk();
function textLayer(g, s, c, p) {
  const px = s.length > 3 ? 74 : 82, step = px * 1.02; g.font = `${px}px "ZCOOL KuaiLe"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const chars = [...s], half = ch => (ch === '！' || ch === '？') ? 0.62 : 1, tot = chars.reduce((a, ch) => a + step * half(ch), 0);
  for (const pass of [0, 1]) { let x = 240 - tot / 2;
    chars.forEach((ch, i) => { const w = step * half(ch), y = 424 - 7 * Math.max(0, sin(p, 2, -i * 0.12)), k = ch === '！' ? '!' : ch === '？' ? '?' : ch;
      g.save(); g.translate(x + w / 2, y); g.rotate(0.05 * sin(p, 1, i * 0.25));
      if (pass) { g.fillStyle = c; g.fillText(k, 0, 0); } else { g.strokeStyle = INK; g.lineWidth = 17; g.strokeText(k, 0, 0); } g.restore(); x += w; }); }
}
function compose(i, p, withText = true) {
  const s = LIST[i]; applyPose(s.pose(p), p); gl.render(scene, cam);
  const g = art.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W * S, W * S); g.setTransform(S, 0, 0, S, 0, 0);
  if (s.back) s.back(g, p); g.drawImage(gl.domElement, 0, 0, W, W); if (s.fx) s.fx(g, p); if (withText) textLayer(g, s.text, s.c, p);
  // 贴纸白边
  const q = sil.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(art, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, W * S, W * S);
  const o = out.getContext('2d'); o.clearRect(0, 0, W * S, W * S); const R = 6 * S;
  for (let a = 0; a < 40; a++) o.drawImage(sil, R * Math.cos(a * PI / 20), R * Math.sin(a * PI / 20)); o.drawImage(sil, 0, 0); o.drawImage(art, 0, 0);
  return out;
}
window.renderSticker = (i, p, withText = true) => compose(i, p, withText).toDataURL('image/png');
window.LIST = LIST.map(({ id, text }) => ({ id, text }));
await Promise.all([document.fonts.load('80px "ZCOOL KuaiLe"', LIST.map(s => s.text).join('') + '香！!?')]);
window.READY = true;
