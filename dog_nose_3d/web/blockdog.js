// 萌萌方块狗: 大圆角方头 + 水汪汪大眼 + 小嘴 + 短腿. makeBlockDog(key | spec) -> { root, update(t, 姿势), pt(名字) }
import * as THREE from 'three';
import { clamp, lerp, canvasTex, std, mesh, box, rng } from './lib.js';
const INK = '#2b1c1c';
const bx = (w, h, d, m, x, y, z, r = 0.06) => { const b = box(w, h, d, m, r); b.position.set(x, y, z); return b; };

export const DOGS = {
  doubao: { name: '豆包', sub: '立耳小棕 · 主角', fur: '#f2bd7f', dk: '#dd9a58', white: '#fffaf2', ear: 'up', iris: '#c9802f', brow: '#fff3df', mask: 'shiba', tail: 'curl', collar: '#ee3b46', bell: true, lungs: true },
  naigai: { name: '奶盖', sub: '黑白垂耳小短腿', fur: '#46414f', dk: '#332e3b', white: '#fffaf2', ear: 'flop', iris: '#8a5a3a', brow: '#fffaf2', mask: 'blaze', tail: 'short', collar: '#3f8fe6', tag: '#ffd45a', s: 0.82 },
  buding: { name: '布丁', sub: '奶黄小金毛', fur: '#ffdf9e', dk: '#f3bd62', white: '#fff8e6', ear: 'long', iris: '#8a5230', brow: '#f0b75c', mask: 'soft', tail: 'plume', collar: '#4fbf95', bandana: '#6fd3ad' },
  mashu: { name: '麻薯', sub: '雪白小棉花', fur: '#fffaf3', dk: '#f3e6da', white: '#ffffff', ear: 'tiny', iris: '#5a3a34', brow: null, mask: null, cheeks: true, tail: 'plume', collar: '#ff8fb4', bow: '#ff7fa8' },
  lanmei: { name: '蓝莓', sub: '蓝眼睛小二哈', fur: '#8d9bb8', dk: '#6d7a9a', white: '#ffffff', ear: 'up', iris: '#3aa0ee', brow: '#ffffff', mask: 'husky', tail: 'curl', collar: '#8a6be0', bandana: '#a58bf0' },
  keke: { name: '可可', sub: '卷卷小泰迪', fur: '#c07a4c', dk: '#a5633a', white: '#d99a6b', ear: 'curly', iris: '#5a3020', brow: '#a5633a', mask: null, tail: 'pom', collar: '#ffc93f', topknot: true, bell: true },
  // 实验里的假狗: 一看就是玩具 (纽扣眼、缝线、背上有发条)
  toy: { name: '假狗', toy: true, fur: '#a9adb9', dk: '#8d92a1', white: '#eceef2', ear: 'flop', mask: null, tail: 'stick', key: true, stitch: true, spots: true, s: 0.74 },
  plastic: { name: '塑料假狗', toy: true, fur: '#a4a9b6', dk: '#8b90a0', white: '#c3c7d1', ear: 'flop', mask: null, tail: 'stick', plastic: true, s: 0.86 },
};

const wetC = new THREE.Color('#2a1a1f');
// 脸 (640x540): 眼睛低、大、分得开
function drawFace(g, s, D) {
  g.clearRect(0, 0, 640, 540); g.lineCap = g.lineJoin = 'round';
  for (const x of [66, 574]) {
    g.fillStyle = `rgba(255,112,142,${0.62 * (s.blush ?? 1)})`; g.beginPath(); g.ellipse(x, 372, 48, 30, 0, 0, 7); g.fill();
    g.strokeStyle = `rgba(226,72,110,${0.5 * (s.blush ?? 1)})`; g.lineWidth = 7; for (const d of [-13, 13]) { g.beginPath(); g.moveTo(x + d + 5, 361); g.lineTo(x + d - 5, 383); g.stroke(); }
  }
  [158, 482].forEach((ex, i) => {
    const E = s.eyes === 'peek' ? (i ? 'sleep' : 'normal') : s.eyes;
    const sx = i ? 1 : -1, ey = 270; g.strokeStyle = INK; g.lineWidth = 22;
    const line = (...q) => { g.beginPath(); q.forEach(([x, y], k) => k ? g.lineTo(ex + x, ey + y) : g.moveTo(ex + x, ey + y)); g.stroke(); };
    if (D.toy) {     // 纽扣眼睛
      g.fillStyle = '#15141c'; g.beginPath(); g.arc(ex, ey, 62, 0, 7); g.fill(); g.strokeStyle = '#4a4858'; g.lineWidth = 9; g.beginPath(); g.arc(ex, ey, 46, 0, 7); g.stroke();
      g.fillStyle = '#8b8a9b'; for (const [a, b] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { g.beginPath(); g.arc(ex + a, ey + b, 7, 0, 7); g.fill(); }
      g.strokeStyle = '#d9d9e4'; g.lineWidth = 5; g.beginPath(); g.moveTo(ex - 14, ey - 14); g.lineTo(ex + 14, ey + 14); g.moveTo(ex + 14, ey - 14); g.lineTo(ex - 14, ey + 14); g.stroke(); return;
    }
    if (E === 'happy') { g.beginPath(); g.arc(ex, ey + 34, 56, 1.13 * Math.PI, 1.87 * Math.PI); g.stroke(); }
    else if (E === 'sleep') { g.beginPath(); g.arc(ex, ey - 12, 52, 0.16 * Math.PI, 0.84 * Math.PI); g.stroke(); }
    else if (E === 'squint') line([sx * 46, -38], [-sx * 38, 2], [sx * 46, 42]);
    else {
      const K = E === 'wide' || E === 'wet' ? 1.1 : 1, w = 76 * K, h = 92 * K * s.open, lx = s.look * 15, ly = s.lookY * 13;
      if (h < 14) line([-54, 8], [54, 8]);
      else {
        g.save(); g.beginPath(); g.roundRect(ex - w, ey - h, w * 2, h * 2, Math.min(60, h)); g.clip();
        if (E === 'whale') {   // 斜眼瞟, 露出眼白
          g.fillStyle = '#fffdf8'; g.fillRect(ex - w, ey - h, w * 2, h * 2); const px = ex + s.look * 36, py = ey + 6 + s.lookY * 18; g.fillStyle = D.iris; g.beginPath(); g.ellipse(px, py, 53, 66, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(px, py - 4, 43, 55, 0, 0, 7); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.ellipse(px - 15, py - 28, 19, 21, 0, 0, 7); g.fill(); g.beginPath(); g.arc(px + 18, py + 20, 9, 0, 7); g.fill(); g.restore(); g.lineWidth = 15; g.beginPath(); g.roundRect(ex - w, ey - h, w * 2, h * 2, Math.min(60, h)); g.stroke();
          if (D.brow) { g.save(); g.translate(ex - sx * 14, s.brow === 'glare' ? 140 : 122); g.rotate(sx * (s.brow === 'glare' ? -0.22 : 0.5)); g.fillStyle = D.brow; g.beginPath(); g.ellipse(0, 0, 30, 17, 0, 0, 7); g.fill(); g.restore(); } return;
        }
        const gr = g.createLinearGradient(0, ey - 92, 0, ey + 98); gr.addColorStop(0, INK); gr.addColorStop(0.42, '#3a2222'); gr.addColorStop(1, D.iris); g.fillStyle = gr; g.fillRect(ex - w, ey - h, w * 2, h * 2);
        const dot = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }, q = E === 'wet' ? 4 * Math.sin(s.t * 9) : 0;
        if (E === 'wet') { g.fillStyle = '#8fd0ff'; dot(ex, ey + 104 + q, w * 1.1, 42); }
        g.fillStyle = '#fff'; dot(ex - 22 + lx + q, ey - 38 + ly, 32, 35); dot(ex + 32 + lx - q, ey + 26 + ly, 16, 17); dot(ex - 32 + lx, ey + 36 + ly, 9, 9);
        if (E === 'bored' || E === 'glare') { g.fillStyle = D.lid; g.beginPath(); g.moveTo(ex - w - 5, ey - h - 5); g.lineTo(ex + w + 5, ey - h - 5); const m = E === 'glare' ? 13 : 0; g.lineTo(ex + w + 5, ey - 26 - sx * m); g.lineTo(ex - w - 5, ey - 26 + sx * m); g.fill(); g.strokeStyle = INK; g.lineWidth = 18; g.beginPath(); g.moveTo(ex - w - 5, ey - 26 + sx * m); g.lineTo(ex + w + 5, ey - 26 - sx * m); g.stroke(); }
        if (E === 'half') {   // 半眯: 弯弯的眼皮盖住上半边, 放松
          const c = () => { g.beginPath(); g.moveTo(ex - w - 6, ey - 2); g.quadraticCurveTo(ex, ey + 34, ex + w + 6, ey - 2); }; c(); g.lineTo(ex + w + 6, ey - h - 6); g.lineTo(ex - w - 6, ey - h - 6); g.fillStyle = D.lid; g.fill(); c(); g.strokeStyle = INK; g.lineWidth = 20; g.stroke();
          g.fillStyle = '#fff'; dot(ex - 26 + lx, ey + 48, 15, 12);
        }
        g.restore();
      }
    }
    if (D.brow) {
      const [r, dy] = { worried: [0.5, -10], glare: [-0.22, 8], up: [0, -20] }[s.brow] || [0, 0];
      g.save(); g.translate(ex - sx * 14, 132 + dy); g.rotate(sx * r); g.fillStyle = D.brow; g.beginPath(); g.ellipse(0, 0, 30, 17, 0, 0, 7); g.fill(); g.restore();
    }
  });
}
// 嘴 (贴在嘴套正面 300x220, 鼻子盖住上沿)
function drawMouth(g, m, t) {
  g.clearRect(0, 0, 300, 220); g.strokeStyle = '#7a4636'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round';
  const line = (...q) => { g.beginPath(); q.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  if (m === 'none') return;
  if (m === 'tongue') { const d = 7 * Math.sin(t * 13); g.fillStyle = '#f7809b'; g.beginPath(); g.roundRect(120, 116, 60, 70 + d, [6, 6, 30, 30]); g.fill(); g.strokeStyle = '#dc5a78'; g.lineWidth = 6; line([150, 126], [150, 156 + d]); g.strokeStyle = '#7a4636'; g.lineWidth = 11; }
  if (m === 'lick') { const u = Math.sin(t * 7), x = 150 + 58 * u; g.save(); g.translate(x, 108 - 14 * Math.abs(u)); g.rotate(-0.95 * u); g.fillStyle = '#f7809b'; g.beginPath(); g.roundRect(-27, -8, 54, 70, [8, 8, 27, 27]); g.fill(); g.strokeStyle = '#dc5a78'; g.lineWidth = 5; line([0, 2], [0, 34]); g.restore(); g.strokeStyle = '#7a4636'; g.lineWidth = 11; }
  if (m === 'frown') return line([112, 142], [132, 124], [168, 124], [188, 142]);
  if (m === 'pout') { line([150, 80], [150, 104]); g.beginPath(); g.arc(150, 142, 30, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); return; }
  line([150, 76], [150, 106]); g.beginPath(); g.arc(117, 104, 33, 0, 0.85 * Math.PI); g.stroke(); g.beginPath(); g.arc(183, 104, 33, 0.15 * Math.PI, Math.PI); g.stroke();
}
function triEar(w, h, d, m) {   // 圆润的三角立耳
  const s = new THREE.Shape(), q = w / 2; s.moveTo(-q, 0); s.lineTo(q, 0); s.quadraticCurveTo(q * 0.75, h * 0.62, q * 0.22, h * 0.95); s.quadraticCurveTo(0, h * 1.08, -q * 0.22, h * 0.95); s.quadraticCurveTo(-q * 0.75, h * 0.62, -q, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -d / 2); return mesh(g, m);
}

DOGS.puppy = { name: '小奶狗', fur: '#ffe9bb', dk: '#f4cf90', white: '#fffaf0', ear: 'flop', iris: '#7a4a2c', brow: '#f4cf90', mask: 'soft', tail: 'short', collar: '#ffc21f', s: 0.62 };
DOGS.pug = { name: '短鼻子', fur: '#f6dca6', dk: '#8a6a52', white: '#fff1d2', ear: 'flop', iris: '#7a4a2c', brow: '#e2bd7e', mask: 'soft', tail: 'curl', collar: '#4fa8e8', flat: true, noseK: 1.15, s: 0.95 };
DOGS.old = { ...DOGS.doubao, fur: '#dcc4a4', dk: '#bfa585', white: '#ffffff', brow: '#ffffff', iris: '#8d8aa0' };

export function makeBlockDog(key) {
  const D = { ...(typeof key === 'string' ? DOGS[key] : key) }; D.lid = D.mask === 'husky' ? D.white : D.fur;
  const O = D.plastic ? { roughness: 0.28, metalness: 0.05 } : {}, S0 = D.s || 1;
  const spotTex = D.spots && canvasTex(256, 256, g => { g.fillStyle = D.fur; g.fillRect(0, 0, 256, 256); g.fillStyle = D.white; const r = rng(4); for (const [x, y] of [[50, 60], [176, 40], [110, 150], [220, 170], [30, 214]]) { g.beginPath(); g.ellipse(x, y, 24 + r() * 14, 20 + r() * 10, r() * 3, 0, 7); g.fill(); } });
  const fur = D.spots ? std('#ffffff', { map: spotTex }) : std(D.fur, O), plain = std(D.fur, O), dk = std(D.dk, O), wh = std(D.white, O), pink = std('#ffb0b4'), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  // 身体 (原点在屁股, 坐下时绕这里抬起来)
  const trunkM = fur.clone(), trunk = bx(0.78, 0.6, 1.0, trunkM, 0, 0.1, 0.32, 0.17); body.add(trunk);
  if (!D.toy) body.add(bx(0.52, 0.42, 0.1, wh, 0, 0.08, 0.79, 0.05), bx(0.6, 0.1, 0.8, wh, 0, -0.2, 0.32, 0.05));
  const lungs = new THREE.Group(); lungs.visible = false; body.add(lungs); if (D.lungs) { const lm = new THREE.MeshStandardMaterial({ color: '#ff8fa8', emissive: '#ff6f92', emissiveIntensity: 0.35, roughness: 0.45, transparent: true, depthTest: false }), lh = new THREE.MeshBasicMaterial({ color: '#ffe3ea', transparent: true, depthTest: false }), tm = new THREE.MeshStandardMaterial({ color: '#ffd0d8', emissive: '#ffb0bf', emissiveIntensity: 0.4, transparent: true, depthTest: false }); lungs.userData.m = [lm, lh, tm];
    for (const k of [-1, 1]) { const g = new THREE.Group(); g.position.z = k * 0.17; const a = bx(0.1, 0.46, 0.27, lm, 0, 0, 0, 0.049), a2 = bx(0.1, 0.24, 0.33, lm, 0, -0.1, k * 0.02, 0.049), h = bx(0.02, 0.15, 0.045, lh, 0.05, 0.08, k * 0.04, 0.009); a.renderOrder = a2.renderOrder = 10; h.renderOrder = 11; g.add(a, a2, h); lungs.add(g); }
    const w = bx(0.05, 0.28, 0.06, tm, 0, 0.27, 0, 0.024); w.renderOrder = 9; lungs.add(w); lungs.traverse(o => { o.castShadow = false; }); }
  const legs = [];
  for (const [sx, z] of [[-1, 0.62], [1, 0.62], [-1, 0], [1, 0]]) {
    const p = new THREE.Group(); p.position.set(sx * 0.23, -0.06, z); body.add(p);
    p.add(bx(0.25, 0.34, 0.27, plain, 0, -0.14, 0, 0.09), bx(0.29, 0.17, 0.34, wh, 0, -0.34, 0.04, 0.08)); legs.push(p);
  }
  const thighs = [-1, 1].map(sx => { const h = bx(0.2, 0.4, 0.5, plain, sx * 0.36, -0.04, 0.02, 0.1); body.add(h); return h; });
  // 尾巴
  const tail = new THREE.Group(); tail.position.set(0, 0.32, -0.14); body.add(tail); const segs = []; let p = tail;
  const T = { curl: [6, 0.15, 0.19, 0.12, 0.62], short: [3, 0.12, 0.17, 0.12, 0.3], plume: [5, 0.16, 0.2, 0.3, 0.42], pom: [3, 0.14, 0.12, 0.12, 0.1], stick: [3, 0.17, 0.13, 0.12, 0] }[D.tail];
  for (let i = 0; i < T[0]; i++) { const g = new THREE.Group(); g.position.y = i ? T[1] : 0; p.add(g); const w = lerp(T[2], T[3], i / (T[0] - 1)); g.add(bx(w, T[1] * 1.35, w, (i >= T[0] - 2 && !D.toy) ? wh : plain, 0, T[1] / 2, 0, w * 0.4)); segs.push(g); p = g; }
  if (D.tail === 'pom') p.add(bx(0.32, 0.32, 0.32, dk, 0, 0.24, 0, 0.13));
  // 项圈
  const neck = new THREE.Group(); neck.position.set(0, 0.33, 0.7); body.add(neck);
  if (D.collar) { neck.add(bx(0.8, 0.16, 0.6, std(D.collar, { emissive: D.collar, emissiveIntensity: 0.12 }), 0, 0, -0.06, 0.07)); }
  const bell = new THREE.Group(); bell.position.set(0, -0.09, 0.29); neck.add(bell);
  if (D.bell) { const m = std('#ffcf3f', { metalness: 0.35, roughness: 0.3 }); const s = mesh(new THREE.SphereGeometry(0.115, 20, 14), m); s.position.y = -0.03; bell.add(s, bx(0.13, 0.025, 0.03, '#8a5a20', 0, -0.06, 0.09, 0.01)); }
  if (D.tag) { const m = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 20), std(D.tag, { metalness: 0.3, roughness: 0.35 })); m.rotation.x = Math.PI / 2; m.position.y = -0.04; bell.add(m); }
  if (D.bandana) { const b = mesh(new THREE.ConeGeometry(0.42, 0.42, 3), D.bandana.length ? std(D.bandana) : null); b.scale.z = 0.26; b.rotation.x = Math.PI - 0.08; b.position.set(0, -0.17, 0.24); neck.add(b); }
  // 头
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.62); body.add(head);
  const HW = 1.16, HH = 0.94, HD = 0.86, FZ = 0.12 + HD / 2, HY = 0.4, skull = bx(HW, HH, HD, D.spots ? plain : fur, 0, HY, 0.12, 0.2); head.add(skull);
  if (D.mask === 'shiba') for (const sx of [-1, 1]) head.add(bx(0.36, 0.34, 0.12, wh, sx * 0.29, 0.14, FZ - 0.045, 0.055));
  if (D.mask === 'shiba') head.add(bx(0.5, 0.26, 0.12, wh, 0, 0.1, FZ - 0.045, 0.055));
  if (D.mask === 'blaze') head.add(bx(0.17, 0.66, 0.12, wh, 0, 0.5, FZ - 0.045, 0.055), bx(0.8, 0.32, 0.12, wh, 0, 0.13, FZ - 0.045, 0.055), bx(0.17, 0.12, 0.5, wh, 0, HY + HH / 2 - 0.045, 0.24, 0.055));
  if (D.mask === 'husky') { head.add(bx(0.86, 0.34, 0.12, wh, 0, 0.14, FZ - 0.045, 0.055)); for (const sx of [-1, 1]) head.add(bx(0.38, 0.52, 0.12, wh, sx * 0.29, 0.42, FZ - 0.047, 0.055)); }
  if (D.mask === 'soft') head.add(bx(0.7, 0.26, 0.12, wh, 0, 0.1, FZ - 0.048, 0.055));
  if (D.cheeks) for (const sx of [-1, 1]) for (const [x, y, z, s] of [[0.56, 0.16, 0.2, 0.3], [0.6, 0.38, 0.14, 0.26], [0.42, 0.0, 0.26, 0.26]]) head.add(bx(s, s, s, plain, sx * x, y, z, s * 0.38));
  const puffs = D.toy ? [] : [-1, 1].map(sx => { const b = bx(0.34, 0.32, 0.3, D.mask ? wh : plain, sx * 0.43, 0.16, FZ - 0.06, 0.13); b.visible = false; head.add(b); return b; });
  const faceTex = canvasTex(640, 540, () => {}), face = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.86), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.35, emissive: '#ffffff', emissiveMap: faceTex, emissiveIntensity: 0.28 })); face.position.set(0, 0.42, FZ + 0.018); face.renderOrder = 2; head.add(face);
  const muz = new THREE.Group(); muz.position.set(0, 0.17, FZ); head.add(muz);
  const ML = D.toy ? 0.2 : D.flat ? 0.09 : 0.26; muz.add(bx(0.42, 0.25, ML + 0.02, wh, 0, 0, ML / 2 - 0.02, 0.1));
  // 鼻子: wet 1 = 湿 (亮、有高光和小水珠), 0 = 干 (哑光)
  const NK = D.noseK || 1.4, NM = std('#2f2024', { roughness: 0.3 }), noseG = new THREE.Group(), hlM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, toneMapped: false }), dropM = new THREE.MeshStandardMaterial({ color: '#6fc4ff', emissive: '#3fa4f0', emissiveIntensity: 0.3, roughness: 0.1, transparent: true, opacity: 0.9 });
  noseG.position.set(0, 0.115, ML - 0.02); noseG.scale.setScalar(NK); muz.add(noseG); const nose = bx(0.17, 0.115, 0.1, NM, 0, 0, 0, 0.045); noseG.add(nose);
  const hls = [bx(0.07, 0.024, 0.014, hlM, -0.03, 0.033, 0.047, 0.007)]; noseG.add(...hls); for (const k of [-1, 1]) noseG.add(bx(0.034, 0.03, 0.014, '#0c0608', k * 0.042, -0.012, 0.046, 0.006));
  const drops = [[0.062, 0.022, 0.011], [0.006, -0.038, 0.009], [-0.066, -0.014, 0.008]].map(([x, y, r]) => { const d = mesh(new THREE.SphereGeometry(r, 14, 10), dropM, false, false); d.position.set(x, y, 0.05); noseG.add(d); return d; });
  // 灰尘 (舔掉用) 和往上卷的舌头 (一节一节)
  const dust = [[-0.04, 0.02], [0.03, 0.03], [0.055, -0.01], [-0.06, -0.02], [0, -0.005], [0.015, -0.035], [-0.02, 0.045]].map(([x, y], i) => { const d = bx(0.03, 0.026, 0.02, ['#cdbfae', '#b9a792', '#ddd2c4'][i % 3], x, y, 0.053, 0.008); d.visible = false; noseG.add(d); return d; });
  const tongM = std('#f7809b', { roughness: 0.45 }), tg = new THREE.Group(); tg.position.set(0, D.flat ? -0.085 : -0.045, ML - 0.05); tg.visible = false; muz.add(tg); const tsegs = []; { let q = tg; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.z = i ? 0.062 : 0; const w = [0.19, 0.2, 0.2, 0.2, 0.19, 0.17, 0.13][i]; g.add(bx(w, 0.04, 0.085, tongM, 0, 0, 0.031, 0.019)); q.add(g); tsegs.push(g); q = g; } }
  const mouthTex = canvasTex(300, 220, () => {}), mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.293), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.7 })); mouth.position.set(0, -0.02, ML - 0.012); mouth.renderOrder = 3; muz.add(mouth);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.08, 0.02); muz.add(jaw); jaw.add(bx(0.34, 0.09, ML - 0.02, wh, 0, -0.04, ML / 2 - 0.02, 0.04), bx(0.25, 0.03, ML - 0.06, D.toy ? '#c9656f' : '#f7809b', 0, 0.012, ML / 2 - 0.02, 0.014)); const gum = bx(0.3, 0.2, 0.06, '#8c3048', 0, -0.09, 0.02, 0.03); muz.add(gum);
  // 耳朵
  const ears = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); head.add(e); ears.push(e); e.userData.sx = sx;
    if (D.ear === 'up' || D.ear === 'tiny') { const k = D.ear === 'up' ? 1 : 0.72; e.position.set(sx * 0.35, HY + HH / 2 - 0.05, 0.1); const a = triEar(0.4 * k, 0.4 * k, 0.12, plain), b = triEar(0.21 * k, 0.24 * k, 0.05, pink); b.position.set(0, 0.03, 0.085); e.add(a, b); e.userData.z = -sx * 0.2; }
    else { e.position.set(sx * (HW / 2 - 0.02), HY + HH / 2 - 0.13, 0.1); const L = { flop: 0.5, long: 0.62, curly: 0.4 }[D.ear]; e.userData.z = sx * 0.16;
      if (D.ear === 'curly') for (const [x, y, z, s] of [[0.06, -0.1, 0, 0.3], [0.08, -0.32, 0.06, 0.32], [0.08, -0.36, -0.12, 0.28], [0.1, -0.52, -0.02, 0.28]]) e.add(bx(s, s, s, dk, sx * x, y, z, s * 0.36));
      else e.add(bx(0.17, L, 0.36, dk, sx * 0.07, -L / 2 + 0.06, 0, 0.08), bx(0.05, L - 0.14, 0.22, D.toy ? wh : pink, -sx * 0.01, -L / 2 + 0.05, 0.02, 0.02)); }
  }
  if (D.topknot) for (const [x, y, z, s] of [[0, 0.98, 0.12, 0.42], [-0.24, 0.9, 0.14, 0.3], [0.24, 0.9, 0.14, 0.3], [0, 0.9, 0.36, 0.28], [0, 1.14, 0.1, 0.26]]) head.add(bx(s, s, s, dk, x, y, z, s * 0.36));
  if (!D.topknot && !D.toy) { const t = bx(0.1, 0.15, 0.1, plain, 0.03, 0.91, 0.16, 0.045); t.rotation.z = -0.35; head.add(t); }
  if (D.bow) { const b = new THREE.Group(); b.position.set(0.4, 0.9, 0.36); b.rotation.z = -0.3; b.add(bx(0.2, 0.22, 0.1, D.bow, -0.14, 0, 0, 0.045), bx(0.2, 0.22, 0.1, D.bow, 0.14, 0, 0, 0.045), bx(0.12, 0.13, 0.13, '#ff5d8f', 0, 0, 0.02, 0.04)); head.add(b); }
  if (D.spots) head.add(bx(0.4, 0.44, 0.12, wh, 0.29, 0.42, FZ - 0.047, 0.055), bx(0.3, 0.12, 0.3, wh, -0.3, HY + HH / 2 - 0.045, 0.1, 0.055));
  if (D.stitch) { const m = std('#5e6272'); for (let i = 0; i < 6; i++) { const q = bx(0.1, 0.02, 0.02, m, 0, 0.36 + i * 0.09, FZ + 0.012, 0.008); head.add(q); } head.add(bx(0.018, 0.56, 0.02, m, 0, 0.58, FZ + 0.004, 0.008)); for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) body.add(bx(0.02, 0.09, 0.02, m, sx * 0.392, 0.1, 0 + i * 0.11, 0.008)); }
  const key_ = new THREE.Group(); if (D.key) { key_.position.set(0, 0.42, 0.16); const m = std('#ffcf3f', { metalness: 0.35, roughness: 0.35 }); key_.add(bx(0.06, 0.24, 0.06, m, 0, 0.08, 0, 0.02)); for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.09, 0.032, 10, 20), m); r.position.set(sx * 0.1, 0.24, 0); key_.add(r); } body.add(key_); }
  root.traverse(o => { if (o.isMesh) { o.castShadow = o !== face && o !== mouth; o.receiveShadow = o !== face; } });
  const pts = {}; for (const [n, par, x, y, z] of [['crown', head, 0, HY + HH / 2, 0.2], ['cheekL', head, -HW / 2, 0.3, 0.2], ['cheekR', head, HW / 2, 0.3, 0.2], ['back', body, 0, 0.42, 0.3], ['nose', muz, 0, 0.1, ML], ['above', head, 0, 1.35, 0.1], ['butt', body, 0, 0.1, -0.2], ['neck', neck, 0, 0.02, -0.2], ['mid', head, 0, 0.4, 0.1]]) { const o = new THREE.Object3D(); o.position.set(x, y, z); par.add(o); pts[n] = o; }
  const st = {};
  return { tail,
    root, D, head, body, legs, tail, muz, jaw,
    pt(n, v = new THREE.Vector3()) { root.updateWorldMatrix(true, true); return pts[n].getWorldPosition(v); },
    place(x, z, ry = 0, s = 1, y = 0) { root.position.set(x, y, z); root.rotation.set(0, ry, 0); root.scale.setScalar(s * S0); return this; },
    // sit lie walk run hop 0..1; paw (右前爪抬起) pawL; yaw pitch tilt; look lookY; eyes; mouth; open (张嘴 0..1); wag 倍速; lean 前倾; earsBack
    update(t, o = {}) {
      root.visible = true; const sit = o.sit || 0, lie = o.lie || 0, run = o.run || 0, walk = o.walk || 0, still = o.still ? 0 : 1, br = still * Math.sin(t * 2.8 + (o.ph || 0));
      const ph = t * (run ? 15 : 8.5), hop = (o.hop || 0) * Math.abs(Math.sin(t * 5.6)) * 0.32 + run * 0.13 * Math.abs(Math.sin(ph)), a = -0.62 * sit + (o.lean || 0) + run * 0.1 * Math.sin(ph);
      body.position.set(0, 0.485 - 0.19 * sit - 0.2 * lie + hop + 0.006 * br, -0.32); body.rotation.set(a, 0, o.roll || 0); const bt = o.breath || 0; trunk.scale.set(1 + 0.012 * br + 0.24 * bt, 1 + 0.02 * br + 0.3 * bt, 1 + 0.06 * bt); trunk.position.y = 0.1 + 0.07 * bt;
      const xr = o.xray || 0; trunkM.transparent = xr > 0.01; trunkM.opacity = 1 - 0.62 * xr; lungs.visible = xr > 0.02; if (lungs.visible) { lungs.position.set(0.3, 0.12, 0.36); lungs.rotation.x = -a; const q = 0.82 + 0.36 * bt; lungs.scale.set(q, q, q); lungs.userData.m.forEach(m => { m.opacity = xr; }); }
      legs.forEach((l, i) => { const f = i < 2; let r = walk * 0.55 * Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) + run * 0.9 * Math.sin(ph + (f ? 0 : 2.4) + (i % 2) * 0.4);
        r = lerp(r, f ? -a : -a - 1.35, sit); r = lerp(r, f ? -1.42 : -1.25, lie); if (o.lean && !run && !walk && !sit && !lie) r -= a;
        if (i === 1 && o.paw) r = lerp(r, -a - 1.45, o.paw); if (i === 0 && o.pawL) r = lerp(r, -a - 1.45, o.pawL);
        l.rotation.set(r, 0, 0); l.position.y = -0.06 - (f ? 0.225 * sit : -0.02 * sit) - 0.05 * lie; l.position.z = (f ? 0.62 : 0.0) + 0.06 * lie; l.position.x = (i % 2 ? 1 : -1) * (f ? 0.23 : 0.23 + 0.14 * Math.max(sit, lie)); });
      thighs.forEach(h => { h.position.y = -0.04 - 0.03 * sit; h.rotation.x = -a * 0.6; });
      const wag = o.wag ?? 1, wa = (o.wagAmp ?? 0.55);
      if (D.toy) { tail.rotation.set(-0.7, 0, wag ? 0.75 * Math.asin(Math.sin(t * 7)) / 1.57 : 0); segs.forEach((g, i) => { g.rotation.set(0, 0, 0); }); }
      else { tail.rotation.set(({ curl: -0.75, short: -0.7, plume: -0.8, pom: -0.45 }[D.tail]) - a * 0.4 - (o.tailDown || 0) * 1.4, 0, wa * Math.sin(t * 11 * wag)); segs.forEach((g, i) => { if (i) g.rotation.set(T[4] * (1 - (o.tailDown || 0)), 0, 0.12 * wa * Math.sin(t * 11 * wag - i * 0.7)); }); }
      head.rotation.set(-a + (o.pitch || 0) + 0.02 * still * Math.sin(t * 1.9), (o.yaw || 0) + 0.04 * still * Math.sin(t * 1.1), (o.tilt || 0) + 0.02 * still * Math.sin(t * 1.4)); head.position.set(0, 0.47 + (o.up || 0), 0.62 + (o.fwd || 0)); neck.rotation.x = -a * 0.85;
      ears.forEach((e, i) => { const sx = e.userData.sx, fl = still * Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2 + (o.ph || 0))) ** 18, eb = o.earsBack || 0, up = D.ear === 'up' || D.ear === 'tiny';
        e.rotation.set((up ? -0.5 : 0.35) * eb - 0.25 * fl, 0, e.userData.z * (1 + (up ? 2.6 : 0) * eb) + (up ? -sx * 0.18 * fl : sx * (0.05 * still * Math.sin(t * 3 + i) + 0.25 * fl + 0.7 * hop + (run ? 0.35 + 0.25 * Math.sin(ph + i) : 0) + (o.perk || 0) * 0.5))); });
      puffs.forEach(b => { const q = o.puff || 0; b.visible = q > 0.02; b.scale.setScalar(Math.max(0.01, q * (1 + 0.03 * Math.sin(t * 6)))); });
      const op = clamp(o.open || 0); jaw.visible = gum.visible = op > 0.03; jaw.rotation.x = 0.75 * op; gum.scale.y = 0.3 + 0.9 * op; mouth.visible = op <= 0.03 && !D.plastic;
      const sn = o.sniff || 0; noseG.scale.set(NK * (1 + 0.1 * sn * Math.sin(t * 24)), NK * (1 - 0.08 * sn * Math.sin(t * 24)), NK);
      const wet = o.wet ?? 1, lk = o.lick || 0, rc = o.reach ?? 1; NM.roughness = lerp(0.98, 0.25, wet); NM.color.set('#63545a').lerp(wetC, wet); hlM.opacity = wet * (0.92 + 0.08 * Math.sin(t * 5)); hls.forEach(h => { h.visible = wet > 0.03; }); drops.forEach((d, i) => { const q = clamp(wet * 1.6 - 0.25 - i * 0.07); d.visible = q > 0.02; d.scale.setScalar(Math.max(0.01, q * (1 + 0.12 * Math.sin(t * 3 + i * 2)))); }); dust.forEach(d => { d.visible = (o.dust || 0) > 0.5; });
      tg.visible = lk > 0.02; if (tg.visible) { mouth.visible = op <= 0.03; const n = tsegs.length * lk; tsegs.forEach((g, i) => { const q = clamp(n - i); g.visible = q > 0.01; g.scale.setScalar(i ? 1 : Math.max(0.2, Math.min(1, lk * 2))); g.rotation.x = i === 0 ? 0.1 : -[0, 0.1, 0.62, 0.62, 0.3, 0.3, 0.36][i] * rc; g.rotation.z = i === 0 ? (o.lickSide || 0) : 0; }); } bell.rotation.z = 0.25 * Math.sin(t * 5) * still; key_.rotation.y = wag ? t * 4 : 0;
      st.eyes = o.eyes || 'normal'; const bl = (t + (o.ph || 0)) % 3.3; st.open = ['normal', 'wet', 'wide', 'half', 'whale'].includes(st.eyes) && !o.still && bl < 0.14 ? Math.abs(bl - 0.07) / 0.07 : 1; st.look = o.look ?? 0.35 * Math.sin(t * 0.8); st.lookY = o.lookY || 0; st.brow = o.brow || (st.eyes === 'glare' ? 'glare' : 0); st.t = t; st.blush = D.toy ? 0 : o.blush ?? 1;
      drawFace(faceTex.userData.g, st, D); faceTex.needsUpdate = true; drawMouth(mouthTex.userData.g, o.mouth || 'w', t); mouthTex.needsUpdate = true; return this;
    },
  };
}
