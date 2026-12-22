// 猫咪表情包: 16 个透明底循环动图. window.renderSticker(i, p) (p: 0..1 循环进度) -> 960x960 PNG
// 所有动作都写成整数倍频率的正弦, 所以首尾无缝.
import * as THREE from 'three';
import { std, mesh, box, rbox, CAT } from './lib.js';
import { makeCatFor } from './pets.js';
import { drawStickerFace } from './face.js';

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

// ---------------------------------------------------------------- 坐姿猫: 头和配饰用造型 G, 身体换成坐着的
const src = makeCatFor('G'), raw = src.raw;
raw.update(0, {});
const cat = new THREE.Group(); scene.add(cat);
const body = new THREE.Group(); cat.add(body);
const fish = src.fish; const fishMat = std('#ffffff', { map: fish });
const torso = mesh(rbox(0.96, 0.84, 0.72, 0.12), fishMat); torso.position.y = 0.44; body.add(torso);
const head = raw.headPivot; head.position.set(0, 0.84, 0); body.add(head); raw.prop.visible = false; src.acc.userData.cherry.position.set(0, 1.2, 0.3);
const faceMesh = head.children.find(o => o.isMesh && o.material.map === raw.faceTex);
faceMesh.material = new THREE.MeshBasicMaterial({ map: raw.faceTex, transparent: true });
src.bandana.position.set(0, 0.58, 0.4); body.add(src.bandana);
const padMat = std('#f28cae');
const feet = [-1, 1].map(sx => {
  const g = new THREE.Group(); g.position.set(sx * 0.32, 0.15, 0.4); body.add(g);
  g.add(mesh(rbox(0.36, 0.3, 0.44, 0.09), std(CAT.paw)));
  const pad = mesh(rbox(0.16, 0.12, 0.04, 0.02), padMat); pad.position.set(0, -0.03, 0.22); g.add(pad);
  for (const k of [-1, 0, 1]) { const d = mesh(rbox(0.06, 0.06, 0.04, 0.02), padMat); d.position.set(k * 0.09, 0.08, 0.22); g.add(d); }
  return g;
});
const arms = [-1, 1].map(sx => {
  const g = new THREE.Group(); body.add(g);
  const a = mesh(rbox(0.27, 0.56, 0.27, 0.08), fishMat); a.position.y = -0.2; g.add(a);
  const paw = mesh(rbox(0.31, 0.24, 0.31, 0.09), std(CAT.paw)); paw.position.y = -0.46; g.add(paw);
  const pad = mesh(rbox(0.14, 0.12, 0.04, 0.02), padMat); pad.position.set(0, -0.47, -0.155); g.add(pad);  // 举起来时朝前
  g.userData.sx = sx; return g;
});
const tail = raw.chains[0]; body.add(tail.root); tail.root.position.set(0.3, 0.2, -0.35);

// ---------------------------------------------------------------- 3D 道具
const props = {}; const prop = (k, o) => { props[k] = o; body.add(o); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
{
  const sh = new THREE.Shape(); sh.moveTo(0, -0.5); sh.bezierCurveTo(-0.85, 0.05, -0.5, 0.62, 0, 0.25); sh.bezierCurveTo(0.5, 0.62, 0.85, 0.05, 0, -0.5);
  const h = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 20 }), std('#f5486f', { roughness: 0.45 }));
  prop('heart', h);
  const bowl = new THREE.Group();
  const b = mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.26, 32, 1, false), std('#5aa9ee')); bowl.add(b);
  const rim = mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 36), std('#8cc8ff')); rim.rotation.x = PI / 2; rim.position.y = 0.13; bowl.add(rim);
  const ins = mesh(new THREE.CircleGeometry(0.4, 32), std('#2f6da8')); ins.rotation.x = -PI / 2; ins.position.y = 0.135; bowl.add(ins);
  prop('bowl', bowl);
  const lap = new THREE.Group();
  const scr = box(1.1, 0.68, 0.06, '#c9cfe0', 0.05); scr.position.set(0, 0.34, 0.1); scr.rotation.x = 0.12; lap.add(scr);
  const paw = new THREE.Group(); paw.position.set(0, 0.32, 0.145); lap.add(paw); const pm = std('#ffffff');
  const pp = box(0.17, 0.13, 0.03, pm, 0.05); paw.add(pp); for (const k of [-1, 0, 1]) { const d = box(0.07, 0.08, 0.03, pm, 0.03); d.position.set(k * 0.1, 0.13 - Math.abs(k) * 0.03, 0); paw.add(d); }
  prop('laptop', lap);
  const env = new THREE.Group();
  env.add(box(0.62, 0.84, 0.08, '#e5283c', 0.05)); const flap = box(0.62, 0.24, 0.03, '#c81a30', 0.03); flap.position.set(0, 0.3, 0.05); env.add(flap);
  const coin = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 28), std('#ffd24a', { emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0.25 })); coin.rotation.x = PI / 2; coin.position.set(0, 0.17, 0.08); env.add(coin);
  prop('env', env);
  const bl = new THREE.Group();
  const q = mesh(rbox(1.5, 0.72, 0.95, 0.16), std('#a99be8')); bl.add(q);
  const fold = mesh(rbox(1.54, 0.2, 0.99, 0.09), std('#fff3d6')); fold.position.y = 0.32; bl.add(fold);
  prop('blanket', bl);
  prop('upper', mesh(rbox(0.74, 0.26, 0.26, 0.08), fishMat));   // 敬礼时的上臂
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

export const LIST = [
  { id: 'hello', text: '你好呀', c: '#ffd84a',
    pose: p => ({ tilt: 0.1 + 0.05 * sin(p), hop: 0.08 * hump(p, 2), eyes: 'happy', L: REST, R: UP(2.25 + 0.38 * sin(p, 3)) }),
    fx: (g, p) => { star2(g, 66, 120, 1.2 + 0.5 * sin(p, 2), '#ffc928', p * PI / 2); star2(g, 94, 70, 0.9 - 0.4 * sin(p, 2), '#ff8fb4', -p * PI / 2); } },
  { id: 'roger', text: '收到！', c: '#8fe3a0',
    pose: p => { const k = win(p, 0.12, 0.3, 0.09); return { tilt: -0.05, hop: 0.1 * k, eyes: 'normal', L: REST, R: [3.75 + 0.22 * k, 0, 1.0, 0.98 - 0.05 * k, 0.5], show: { upper: [0.74, 0.8 - 0.03 * k, 0.4, 1, 0.62] } }; },
    fx: (g, p) => { const k = win(p, 0.22, 0.8, 0.08); for (let i = 0; i < 3; i++) at(g, 398, 96, k, -0.9 + i * 0.5, () => { g.strokeStyle = '#ffc928'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, 0); g.lineTo(42, 0); g.stroke(); }); } },
  { id: 'thanks', text: '谢谢你', c: '#ffa8c4',
    pose: p => { const b = win(p, 0.15, 0.7, 0.18); return { lean: 0.24 * b, pitch: 0.2 * b, eyes: b > 0.4 ? 'happy' : 'normal', L: [-0.55, -1.15, 0.4, 0.62, 0.3], R: [-0.55, -1.15, 0.4, 0.62, 0.3] }; },
    fx: (g, p) => { for (let i = 0; i < 5; i++) { const q = fr(p + i / 5); heart2(g, [60, 410, 90, 390, 50][i] + 8 * sin(q, 2), 270 - q * 210, 1.7 * Math.sin(PI * q), i % 2 ? '#ff4f7b' : '#ff9dbb'); } } },
  { id: 'love', text: '爱你哟', c: '#ff7d9f',
    pose: p => ({ tilt: 0.1 * sin(p), hop: 0.05 * hump(p, 2), eyes: 'heart', L: [-0.35, -1.0, 0.56, 0.58, 0.34], R: [-0.35, -1.0, 0.56, 0.58, 0.34], show: { heart: [0, 0.47, 0.66, 0.92 + 0.1 * sin(p, 2), 0] } }),
    fx: (g, p) => { for (let i = 0; i < 6; i++) { const q = fr(p + i / 6), s = i % 2 ? 1 : -1; heart2(g, 240 + s * (165 + 25 * sin(q, 1, i / 6)), 300 - q * 240, 2.1 * Math.sin(PI * q), ['#ff4f7b', '#ff9dbb', '#ffc2d6'][i % 3], s * 0.2); } } },
  { id: 'haha', text: '哈哈哈哈', c: '#ffd84a',
    pose: p => ({ pitch: -0.12 + 0.07 * sin(p, 4), tilt: 0.12 * sin(p), hop: 0.07 * hump(p, 4), sq: 0.04 * sin(p, 4), eyes: 'squeeze', mouth: 'laugh', L: [0.5, -1.0 + 0.3 * sin(p, 4), 0.4, 0.6, 0.35], R: [0.5, -1.0 - 0.3 * sin(p, 4), 0.4, 0.6, 0.35] }),
    fx: (g, p) => { for (let i = 0; i < 4; i++) { const q = fr(2 * p + i / 4), s = i % 2 ? 1 : -1; drop(g, 240 + s * (105 + 80 * q), 170 - 60 * Math.sin(PI * q) + 40 * q, 1.3 * Math.sin(PI * Math.min(1, q + 0.15)), s * (0.9 + q)); }
      word(g, 'ha', 56, 100, 40, '#ff8fb4', -0.25, 1 + 0.15 * sin(p, 4)); word(g, 'ha', 424, 84, 40, '#8fd0ff', 0.25, 1 - 0.15 * sin(p, 4)); } },
  { id: 'cry', text: '呜呜呜', c: '#8fd0ff',
    pose: p => ({ pitch: 0.08, tilt: 0.07 * sin(p, 2), ears: 0.8, sq: 0.025 * sin(p, 6), eyes: 'squeeze', mouth: 'cry', L: [-0.1, -0.8, 0.44, 0.6, 0.3], R: [-0.1, -0.8, 0.44, 0.6, 0.3] }),
    fx: (g, p) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = fr(2 * p + i / 5 + (s > 0 ? 0.1 : 0)); drop(g, 240 + s * (72 + 105 * q), 190 - 95 * Math.sin(PI * q * 0.8) + 150 * q * q, 1.0 + 0.7 * q, -s * (1.2 - 1.5 * q)); }
      g.fillStyle = '#8fd4ff'; g.beginPath(); g.ellipse(240, 378, 168 + 8 * sin(p, 2), 18, 0, 0, 7); g.globalCompositeOperation = 'destination-over'; g.fill(); g.globalCompositeOperation = 'source-over'; } },
  { id: 'hmph', text: '哼！', c: '#ffb36b',
    pose: p => { const k = win(p, 0.12, 0.88, 0.12); return { yaw: -0.5 * k, pitch: -0.14 * k, tilt: 0.06 * k, eyes: k > 0.5 ? 'sleep' : 'angry', mouth: 'frown', ears: 0.35, L: [-0.95, -0.85, 0.46, 0.6, 0.34], R: [-1.05, -0.85, 0.46, 0.52, 0.42] }; },
    fx: (g, p) => { const q = Math.max(0, Math.min(1, (p - 0.25) / 0.5)); if (q > 0 && q < 1) { puff(g, 92 - 40 * q, 218 - 26 * q, 0.7 + 1.1 * q, 1); } vein(g, 372, 84, 1.0 + 0.18 * sin(p, 3)); } },
  { id: 'angry', text: '气死我了', c: '#ff6b5e',
    pose: p => ({ x: 0.018 * sin(p, 8), tilt: 0.03 * sin(p, 8, 0.2), ears: 0.9, eyes: 'angry', mouth: 'wave', red: 0.6 + 0.2 * sin(p, 2), hop: 0.06 * hump(p, 4), L: [0.55, -0.9 + 0.55 * sin(p, 4), 0.5, 0.62, 0.3], R: [0.55, -0.9 - 0.55 * sin(p, 4), 0.5, 0.62, 0.3] }),
    fx: (g, p) => { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const q = fr(2 * p + i / 2); puff(g, 240 + s * (120 + 70 * q), 90 - 50 * q, 1.7 * Math.sin(PI * q), 1); } vein(g, 330, 108, 1.15 + 0.25 * sin(p, 4)); } },
  { id: 'what', text: '啊？', c: '#c9a8ff',
    pose: p => { const k = win(p, 0.08, 0.92, 0.1); return { tilt: 0.34 * k * (p < 0.5 ? 1 : 1) + 0.03 * sin(p, 2), eyes: 'normal', open: 1, look: -0.6 * k, lookY: -0.6 * k, mouth: 'o', L: REST, R: [-0.35 + 0 * k, -0.9, 0.42, 0.6, 0.34] }; },
    fx: (g, p) => { [[74, 126, 62, -0.25], [128, 62, 82, -0.05], [400, 110, 58, 0.3]].forEach(([x, y, px, r], i) => { const k = win(p, 0.1 + i * 0.1, 0.94, 0.08); word(g, '？', x, y - 6 * sin(p, 2, i / 3), px, ['#ffd84a', '#ff8fb4', '#8fd0ff'][i], r, k); }); } },
  { id: 'shock', text: '震惊！', c: '#ffe14a',
    pose: p => { const k = win(p, 0.12, 0.9, 0.06); return { x: 0.012 * k * sin(p, 10), hop: 0.2 * win(p, 0.12, 0.34, 0.08), ears: -0.25 * k, eyes: k > 0.5 ? 'wide' : 'normal', mouth: k > 0.5 ? 'cry' : 'w', open: 1, blush: 0.75 - 0.5 * k, L: [0.18 + 1.75 * k, -0.35 * (1 - k), 0.48, 0.62, 0.3], R: [0.18 + 1.75 * k, -0.35 * (1 - k), 0.48, 0.62, 0.3] }; },
    back: (g, p) => { const k = win(p, 0.12, 0.9, 0.06); at(g, 240, 200, k * (1 + 0.04 * sin(p, 6)), 0, () => { g.fillStyle = '#ffd23c'; g.beginPath(); for (let i = 0; i < 36; i++) { const r = i % 2 ? 172 : 222, a = i * PI / 18; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.86); } g.fill(); }); } },
  { id: 'speechless', text: '无语', c: '#c4c9d8',
    pose: p => ({ pitch: 0.05, tilt: 0.03 * sin(p), ears: 0.45, eyes: 'half', mouth: 'flat', look: p > 0.3 && p < 0.8 ? 0.7 : 0, blush: 0.4, L: REST, R: REST }),
    fx: (g, p) => { for (let i = 0; i < 3; i++) at(g, 196 + i * 44, 22, win(p, 0.12 + i * 0.13, 0.95, 0.06), 0, () => { g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); }); const q = Math.min(1, fr(p) * 1.25); drop(g, 352, 104 + 70 * q, 2.2 * win(q, 0, 1, 0.15)); } },
  { id: 'hungry', text: '饭呢？', c: '#ffb36b',
    pose: p => ({ tilt: 0.12 * sin(p), pitch: 0.06, eyes: 'wet', mouth: 'o', ears: 0.2, L: [-0.1, -1.0 + 0.4 * sin(p, 4), 0.56, 0.58, 0.45], R: [-0.1, -1.0 - 0.4 * sin(p, 4), 0.56, 0.58, 0.45], show: { bowl: [0, 0.3 + 0.03 * hump(p, 8), 0.95, 1, 0.12 * sin(p, 4), 0.55] } }),
    fx: (g, p) => { word(g, '咕噜~', 398, 74, 38, '#ffd84a', 0.18, 1 + 0.12 * sin(p, 2)); word(g, '当', 62, 262, 34, '#8fd0ff', -0.3, 0.6 + 0.5 * hump(p, 4)); word(g, '当', 420, 262, 34, '#8fd0ff', 0.3, 0.6 + 0.5 * hump(p, 4, 0.5)); } },
  { id: 'night', text: '晚安', c: '#b9a8ff',
    pose: p => ({ tilt: 0.22 + 0.03 * sin(p), pitch: 0.1 + 0.05 * sin(p), sq: 0.025 * sin(p), ears: 0.25, eyes: 'sleep', L: [-0.1, -1.5, 0.4, 0.74, 0.3], R: [-0.1, -1.5, 0.4, 0.74, 0.3], show: { blanket: [0, 0.32, 0.25, 1 + 0.02 * sin(p), 0] } }),
    fx: (g, p) => { for (let i = 0; i < 3; i++) { const q = fr(p + i / 3); word(g, 'Z', 350 + 70 * q + 10 * sin(q, 2), 120 - 85 * q, 48, ['#8fd0ff', '#c9a8ff', '#ffa8c4'][i], 0.25, 1.05 * Math.sin(PI * Math.min(1, q * 1.1 + 0.02) ** 0.7)); }
      at(g, 74, 84, 1.05, -0.35 + 0.1 * sin(p), () => { g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(0, 0, 38, 0.35 * PI, 1.65 * PI); g.quadraticCurveTo(-18, 0, 17, 34); g.fill(); }); star2(g, 122, 56, 0.9 + 0.4 * sin(p, 2)); } },
  { id: 'work', text: '打工中', c: '#8fd0ff',
    pose: p => ({ pitch: 0.16, tilt: 0.02 * sin(p, 2), ears: 0.4, eyes: 'half', mouth: 'flat', blush: 0.35, look: 0.7 * sin(p), L: [0.1, -1.0 + 0.3 * sin(p, 5), 0.62, 0.56, 0.4], R: [0.1, -1.0 - 0.3 * sin(p, 5), 0.62, 0.56, 0.4], show: { laptop: [0, 0.02, 0.92, 1, 0.01 * sin(p, 10)] } }),
    fx: (g, p) => { for (let i = 0; i < 4; i++) { const q = fr(p + i / 4), s = i % 2 ? 1 : -1; word(g, i % 2 ? '哒' : '嗒', 240 + s * (150 + 45 * q), 260 - 80 * q, 32, i < 2 ? '#ffd84a' : '#ffa8c4', s * 0.3, Math.sin(PI * q)); } drop(g, 356, 96 + 40 * p, 1.7 * win(p, 0, 1, 0.2)); } },
  { id: 'hug', text: '抱抱', c: '#ffa8c4',
    pose: p => ({ tilt: 0.1 * sin(p), hop: 0.1 * hump(p, 2), eyes: 'wet', L: UP(1.62 + 0.3 * sin(p, 2), 0.35), R: UP(1.62 + 0.3 * sin(p, 2), 0.35), z: 0.25 + 0.2 * sin(p, 2) }),
    fx: (g, p) => { heart2(g, 60, 90, 2.0 + 0.5 * sin(p, 2), '#ff4f7b', -0.3); heart2(g, 424, 76, 1.5 - 0.4 * sin(p, 2), '#ff9dbb', 0.3); } },
  { id: 'rich', text: '恭喜发财', c: '#ffd23c',
    pose: p => ({ lean: 0.08 + 0.08 * sin(p, 2), pitch: 0.05 + 0.08 * sin(p, 2, -0.1), eyes: 'happy', mouth: 'laugh', L: [-0.3, -1.3 + 0.15 * sin(p, 2), 0.5, 0.62, 0.42], R: [-0.3, -1.3 + 0.15 * sin(p, 2), 0.5, 0.62, 0.42], show: { env: [0, 0.6 + 0.05 * sin(p, 2), 0.86, 0.78, 0.05 * sin(p, 2)] } }),
    fx: (g, p) => { for (let i = 0; i < 8; i++) { const q = fr(p + i * 0.37), x = [40, 92, 398, 446, 60, 424, 112, 376][i]; at(g, x, 20 + 330 * q, win(q, 0, 1, 0.1), 0, () => { const w = Math.cos(TAU * (2 * q + i * 0.13)); g.scale(0.25 + 0.75 * Math.abs(w), 1); g.fillStyle = '#e89a10'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = '#ffd640'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.fillStyle = '#e89a10'; g.fillRect(-4, -4, 8, 8); }); } } },
];

// ---------------------------------------------------------------- 摆姿势
function applyPose(o, p) {
  cat.position.set(o.x || 0, o.hop || 0, o.z || 0); cat.rotation.x = o.lean || 0;
  const br = 0.012 * sin(p, 2) + (o.sq || 0); body.scale.set(1 - br * 0.6, 1 + br, 1 - br * 0.6);
  head.rotation.set((o.pitch || 0) + 0.02 * sin(p), (o.yaw || 0) + 0.05 * sin(p, 1, 0.2), -(o.tilt || 0));
  raw.ears.forEach((e, i) => {      // 耳朵一直轻轻转, 每圈抖一下
    const sx = i ? 1 : -1, fl = Math.max(0, sin(p, 1, i * 0.35)) ** 16 * sin(p, 8) * 0.25, f = o.ears || 0;
    e.rotation.set(-0.4 * f, sx * 0.15 * sin(p, 1, i / 3), -sx * (0.12 + 0.85 * f + fl + 0.04 * sin(p, 2)));
  });
  [o.L || REST, o.R || REST].forEach((a, i) => {
    const sx = i ? 1 : -1, g = arms[i]; g.position.set(sx * a[2], a[3], a[4]); g.rotation.order = 'ZXY'; g.rotation.set(a[1], 0, sx * a[0]);
  });
  feet.forEach((f, i) => { f.rotation.x = -0.12 + 0.08 * sin(p, 2, i / 2); f.rotation.y = (i ? 1 : -1) * 0.18; });
  tail.root.rotation.set(-0.15, 0, -1.05); tail.segs.forEach((s, j) => { s.rotation.z = 0.19 + 0.13 * sin(p, 2, -j * 0.09); s.rotation.x = 0; });
  src.acc.userData.cherry.rotation.z = 0.25 * sin(p, 2); src.bandana.rotation.z = 0.05 * sin(p, 2);
  for (const k in props) { const v = o.show && o.show[k]; props[k].visible = !!v; if (v) { props[k].position.set(v[0], v[1], v[2]); props[k].scale.setScalar(v[3]); props[k].rotation.set(v[5] || 0, 0, v[4] || 0); } }
  feet.forEach(f => { f.visible = !(o.show && (o.show.blanket)); });
  const blink = o.open ?? (p > 0.6 && p < 0.72 && !o.noBlink ? Math.abs(p - 0.66) / 0.06 : 1);
  drawStickerFace(raw.faceTex.userData.g, { ...o, p, open: blink }); raw.faceTex.needsUpdate = true;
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
await Promise.all([document.fonts.load('80px "ZCOOL KuaiLe"', LIST.map(s => s.text).join('') + '咕噜当哒嗒~haZ!?')]);
window.READY = true;
