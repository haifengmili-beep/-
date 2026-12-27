// 方块狗表情包: 8 个透明底循环动图. window.renderSticker(i, p) (p: 0..1 循环进度) -> 1080x1080 PNG. 一个循环 = L 秒, 首尾无缝
import * as THREE from 'three';
import { std, mesh, clamp } from './lib.js';
import { makeBlockDog } from './blockdog.js';
import { makeBowl, bx, G, sph } from './props.js';

const L = 3, W = 480, OUT = 1080, S = OUT / W, U = 150, CY = 1.02, PI = Math.PI, TAU = PI * 2, INK = '#5a2f55';
const sin = (p, k = 1, ph = 0) => Math.sin(TAU * (k * p + ph)), hump = (p, k = 1) => Math.abs(Math.sin(PI * k * p));
const fr = v => ((v % 1) + 1) % 1, ss = x => { x = clamp(x); return x * x * (3 - 2 * x); }, win = (p, a, b, e = 0.07) => ss((p - a) / e) * ss((b - p) / e);

const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.setSize(OUT, OUT, false); gl.setClearColor(0, 0); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.12;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 60), CD = W / U / 2 / Math.tan(10 * PI / 180);
cam.position.set(0, CY + 0.9, CD); cam.lookAt(0, CY, 0);
scene.add(new THREE.HemisphereLight('#ffffff', '#ffd9e2', 2.6));
const sun = new THREE.DirectionalLight('#fff6ea', 1.9); sun.position.set(-3, 6, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun);

// ---------------------------------------------------------------- 演员和道具
const dogs = {}; for (const k of ['doubao', 'naigai', 'buding', 'mashu', 'lanmei', 'keke']) { const d = dogs[k] = makeBlockDog(k); d.head.scale.setScalar(1.14); scene.add(d.root); }
const act = (k, p, [x, z, ry = 0, s = 1, y = 0], o) => { const d = dogs[k]; d.place(x, z, ry, s, y); d.update(p * L, { loop: L, look: 0, ...o }); return d; };
const heartGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.75, 0.02, -0.55, 0.62, -0.22, 0.56); s.bezierCurveTo(-0.08, 0.54, 0, 0.42, 0, 0.32); s.bezierCurveTo(0, 0.42, 0.08, 0.54, 0.22, 0.56); s.bezierCurveTo(0.55, 0.62, 0.75, 0.02, 0, -0.5); const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 6, curveSegments: 20 }); g.translate(0, 0, -0.08); return g; })();
const P = { bowl: makeBowl(), hug: G(...[-1, 1].map(k => { const m = bx(0.3, 0.24, 0.3, '#ffffff', k * 0.4, 0, 0, 0.1); m.rotation.z = k * 0.5; return m; })), heart: mesh(heartGeo, std('#ff6f95', { roughness: 0.4 })), pillow: G(bx(2.1, 0.3, 1.3, '#a9c8ff', 0, 0.15, 0, 0.14), bx(1.8, 0.1, 1.05, '#d6e6ff', 0, 0.29, 0, 0.05)) };
for (const k in P) { scene.add(P[k]); P[k].traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }
const put = (k, x, y, z, s = 1, rz = 0, ry = 0, rx = 0) => { const o = P[k]; o.visible = true; o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, ry, rz); };

// ---------------------------------------------------------------- 2D 小图案 (480 坐标)
const at = (g, x, y, r, s, f) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(g); g.restore(); };
const inked = (g, c, w = 5) => { g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = w; g.stroke(); g.fillStyle = c; g.fill(); };
const heart = (g, x, y, s, c = '#ff6f95', r = 0) => s > 0.02 && at(g, x, y, r, s, g => { g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(-30, -2, -20, -24, -8, -20); g.quadraticCurveTo(-1, -18, 0, -10); g.quadraticCurveTo(1, -18, 8, -20); g.bezierCurveTo(20, -24, 30, -2, 0, 18); inked(g, c, 6); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-9, -10, 4, 3, -0.6, 0, 7); g.fill(); });
const star = (g, x, y, s, c = '#ffd34d', r = 0) => s > 0.02 && at(g, x, y, r, s, g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? 8 : 17; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); inked(g, c, 6); });
const glyph = (g, ch, x, y, z, c, r = 0, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(r); g.font = `${z}px "ZCOOL KuaiLe"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = z * 0.2; g.strokeText(ch, 0, 0); g.fillStyle = c; g.fillText(ch, 0, 0); g.restore(); };
const rise = (p, i, n) => { const q = fr(p + i / n); return [q, Math.min(1, q * 6) * Math.min(1, (1 - q) * 5)]; };
const hearts = (g, p, spots) => spots.forEach(([x, y, z], i) => { const [q, k] = rise(p, i, spots.length); heart(g, x + 9 * Math.sin(q * 9 + i), y - 62 * q, z * k, ['#ff6f95', '#ff9ab8', '#ff5d7e'][i % 3], 0.25 * Math.sin(q * 8 + i)); });

// ---------------------------------------------------------------- 8 个表情
const LIST = [
  { id: 'hmph', dog: '豆包', text: '哼！', c: '#ffd34d', key: 0.2, draw(p) {      // 鼓着脸扭过头, 又忍不住偷看你一眼
      const pk = win(p, 0.52, 0.84), pop = Math.max(0, sin(p, 4)) ** 3 * (1 - pk);
      act('doubao', p, [0, 0, 0.0, 0.86, 0.24], { sit: 1, eyes: 'glare', mouth: 'pout', puff: 1 + 0.1 * pop, yaw: 0.42 - 0.24 * pk, tilt: -0.05, pitch: -0.1 + 0.06 * pk, look: pk > 0.5 ? -1.3 : 0.7, wag: 0.5, wagAmp: 0.2 }); },
    fx(g, p) { const k = 1 + 0.14 * sin(p, 4); at(g, 366, 96, 0.12, k, g => { g.lineCap = 'round'; for (const [c, w] of [[INK, 17], ['#ff5a62', 9]]) { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); g.beginPath(); g.arc(17, 17, 12, PI, PI * 1.5); g.stroke(); g.restore(); } } });
      for (const s of [-1, 1]) for (const d of [0, 0.5]) { const q = fr(p * 2 + d); const z = Math.min(1, q * 5) * (1 - q); if (z > 0.06) at(g, 245 + s * (128 + 42 * q), 250 - 18 * q, 0, 1.35 * z, g => { for (const w of [5, 0]) { g.fillStyle = w ? INK : '#efe6fa'; for (const [x, y, r] of [[-12, 3, 11], [11, 4, 10], [0, -7, 13], [0, 6, 10]]) { g.beginPath(); g.arc(x, y, r + w, 0, 7); g.fill(); } } }); } } },
  { id: 'hello', dog: '奶盖', text: '在吗？', c: '#7fd0ff', key: 0.24, draw(p) {   // 歪头歪脑
      const a = win(p, 0.06, 0.46) - win(p, 0.56, 0.96), tap = Math.max(0, sin(p, 4)) * win(p, 0.1, 0.44);
      act('naigai', p, [0, 0.1, 0, 1.2, 0.2], { sit: 1, eyes: 'wide', tilt: 0.3 * a, yaw: -0.1 * a, look: 0, paw: 0.9 * tap, wag: 1, ph: 1.5 }); },
    fx(g, p) { const k = sin(p, 2); glyph(g, '?', 392, 104 + 6 * k, 74, '#ffd34d', 0.18 + 0.12 * sin(p, 2, 0.2)); glyph(g, '?', 88, 118 - 6 * k, 50, '#ff9ab8', -0.22 + 0.12 * sin(p, 2, 0.6)); } },
  { id: 'food', dog: '布丁', text: '开饭啦！', c: '#ff9d3c', key: 0.09, draw(p) {   // 守着饭碗直蹦
      const h = hump(p, 6), y = 0.17 * h; put('bowl', 0, 0.2, 1.15, 1.35 + 0.04 * (1 - h), 0.03 * sin(p, 3));
      act('buding', p, [0, -0.2, 0, 0.9, 0.42 + y], { sit: 1, eyes: sin(p) > -0.2 ? 'wide' : 'happy', mouth: 'tongue', tilt: 0.1 * sin(p, 3), pitch: 0.1, lookY: 0.5, wag: 1.6, perk: 0.9 * h }); },
    fx(g, p) { [[70, 130, 1], [410, 118, 1.1], [58, 250, 0.7], [424, 246, 0.75]].forEach(([x, y, z], i) => star(g, x, y + 7 * sin(p, 3, i / 4), z * (0.85 + 0.25 * sin(p, 3, i / 3)), i % 2 ? '#ffd34d' : '#ffb347', 0.25 * sin(p, 1, i / 4))); } },
  { id: 'love', dog: '麻薯', text: '爱你哟', c: '#ff7fa6', key: 0.17, draw(p) {   // 抱着一颗大爱心
      const b = Math.max(sin(p, 3), 0) ** 2; act('mashu', p, [0, -0.1, 0, 0.94, 0.24], { sit: 1, eyes: 'happy', tilt: 0.13 * sin(p, 1), wag: 1.3, pitch: 0.03 }); const hz = 0.1 * sin(p, 1), hs = 0.7 + 0.07 * b; put('heart', 0, 0.68, 0.86, hs, hz); put('hug', 0.02 * sin(p, 1), 0.68, 1.02, 1 + 0.06 * b, hz); },
    fx(g, p) { hearts(g, p, [[66, 190, 1.05], [414, 200, 1.1], [92, 120, 0.8], [398, 128, 0.75]]); } },
  { id: 'yay', dog: '蓝莓', text: '好耶！', c: '#8fe07a', key: 0.125, draw(p) {   // 原地起跳
      const h = hump(p, 4), sq = 1 - 0.09 * (1 - h) ** 6; const d = act('lanmei', p, [0, 0, 0, 0.8, 0.22 + 0.25 * h], { sit: 1, eyes: 'happy', mouth: 'tongue', paw: 1.05 * h, pawL: 1.05 * h, tilt: 0.12 * sin(p, 2), wag: 1.8 }); d.root.scale.y *= sq; },
    fx(g, p) { const C = ['#ff7fa6', '#ffd34d', '#7fd0ff', '#8fe07a', '#c3a2ff']; for (let i = 0; i < 16; i++) { const q = fr(p + i * 0.383), x = i % 2 ? 372 + (i * 37 % 84) : 24 + (i * 53 % 84), k = Math.min(1, q * 8, (1 - q) * 6); if (k > 0.05) at(g, x + 10 * Math.sin(q * TAU + i), 26 + 310 * q, q * TAU + i, k, g => { g.beginPath(); g.roundRect(-7, -5, 14, 10, 3); g.lineJoin = 'round'; inked(g, C[i % 5], 5); }); } star(g, 62, 74, 1 + 0.2 * sin(p, 4), '#ffd34d', 0.2 * sin(p, 2)); star(g, 418, 74, 1 - 0.2 * sin(p, 4), '#ffd34d', -0.2 * sin(p, 2)); } },
  { id: 'night', dog: '可可', text: '晚安～', c: '#b79bff', key: 0.4, draw(p) {   // 趴在枕头上盖着小被子
      put('pillow', 0, 0.22, 0.2, 1.0); act('keke', p, [0, -0.02, 0, 1.02, 0.42 + 0.012 * sin(p)], { lie: 1, eyes: 'sleep', pitch: 0.06 + 0.04 * sin(p), tilt: 0.1 + 0.03 * sin(p), up: -0.2 + 0.02 * sin(p), fwd: 0.06, wag: 0 }); },
    fx(g, p) { for (let i = 0; i < 3; i++) { const [q, k] = rise(p, i, 3); if (k > 0.03) glyph(g, 'z', 356 + 66 * q, 150 - 96 * q, (36 + 34 * q) * k, '#9fd3ff', 0.15 + 0.12 * Math.sin(q * 9)); }
      at(g, 82, 92 + 4 * sin(p), -0.25 + 0.06 * sin(p), 1.35, g => { g.beginPath(); g.arc(0, 0, 26, 0.35 * PI, 1.75 * PI); g.quadraticCurveTo(-14, 0, 26 * Math.cos(0.35 * PI), 26 * Math.sin(0.35 * PI)); g.closePath(); inked(g, '#ffe27a', 5); }); star(g, 142, 62, 0.62 + 0.14 * sin(p, 2), '#ffe27a'); star(g, 52, 164, 0.5 + 0.14 * sin(p, 2, 0.5), '#ffe27a'); } },
  { id: 'look', dog: '豆包', text: '看看我嘛', c: '#ffb0c6', key: 0.45, draw(p) {   // 水汪汪凑过来
      const n = win(p, 0.12, 0.88, 0.2), b = Math.abs(sin(p, 2)) * n; act('doubao', p, [0, -0.6 + 0.8 * n, 0, 0.93, 0.08], { sit: 1, eyes: 'wet', brow: 'worried', tilt: 0.17 * sin(p, 1), pitch: -0.1 * n, lookY: -0.4, paw: 0.8 + 0.22 * b, pawL: 0.8 + 0.22 * b, earsBack: 0.45 * n, wag: 0.8, wagAmp: 0.35 }); },
    fx(g, p) { [[62, 150, 0.95], [420, 146, 1], [48, 252, 0.6], [434, 250, 0.62]].forEach(([x, y, z], i) => { const k = 0.6 + 0.4 * sin(p, 2, i / 4); at(g, x, y, 0, z * k + 0.2, g => { g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * PI / 4, q = j % 2 ? 6 : 20; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); inked(g, '#fff3b0', 5); }); }); } },
  { id: 'cuddle', dog: '豆包 + 奶盖', text: '贴贴', c: '#ff8f7a', key: 0.12, draw(p) {   // 脸贴脸蹭蹭
      const r = sin(p, 3), q = 0.035 * r; act('doubao', p, [-0.55 + q, 0, 0.12, 0.8, 0.22], { sit: 1, eyes: 'happy', tilt: -0.1 + 0.05 * r, yaw: 0.05, up: 0.02 * sin(p, 3, 0.25), wag: 1.4 }); act('naigai', p, [0.55 + q, 0, -0.12, 1.02, 0.22], { sit: 1, eyes: 'happy', tilt: 0.1 + 0.05 * r, yaw: -0.05, up: -0.02 * sin(p, 3, 0.25), wag: 1.4 }); },
    fx(g, p) { heart(g, 240, 72 + 5 * sin(p, 2), 1.45 + 0.2 * Math.max(0, sin(p, 3)), '#ff6f95', 0.08 * sin(p, 2)); hearts(g, p, [[48, 170, 0.75], [432, 176, 0.8], [120, 90, 0.6], [362, 92, 0.62]]); } },
];

const mk = () => { const c = document.createElement('canvas'); c.width = c.height = OUT; return c; }, art = mk(), sil = mk(), out = mk();
function text(g, s, c, p) {
  const px = s.length > 3 ? 80 : 92, step = px * 1.03, chars = [...s], half = ch => '！？～'.includes(ch) ? 0.66 : 1, tot = chars.reduce((a, ch) => a + step * half(ch), 0);
  g.font = `${px}px "ZCOOL KuaiLe"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const pass of [0, 1]) { let x = 240 - tot / 2; chars.forEach((ch, i) => { const w = step * half(ch), k = { '！': '!', '？': '?', '～': '~' }[ch] || ch; g.save(); g.translate(x + w / 2, 420 - 8 * Math.max(0, sin(p, 3, -i * 0.12))); g.rotate(0.05 * sin(p, 1, i * 0.25)); if (pass) { g.fillStyle = c; g.fillText(k, 0, 0); } else { g.strokeStyle = INK; g.lineWidth = 19; g.strokeText(k, 0, 0); } g.restore(); x += w; }); }
}
window.renderSticker = (i, p, withText = true) => {
  for (const k in dogs) dogs[k].root.visible = false; for (const k in P) P[k].visible = false;
  const s = LIST[i]; s.draw(p); gl.render(scene, cam);
  const g = art.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, OUT, OUT); { const m = 0.94, o = (1 - m) * OUT / 2; g.setTransform(S * m, 0, 0, S * m, o, o); } g.drawImage(gl.domElement, 0, 0, W, W); s.fx(g, p); if (withText) text(g, s.text, s.c, p);
  const q = sil.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(art, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, OUT, OUT);   // 贴纸白边
  const o = out.getContext('2d'), R = 6 * S; o.clearRect(0, 0, OUT, OUT); for (let a = 0; a < 40; a++) o.drawImage(sil, R * Math.cos(a * PI / 20), R * Math.sin(a * PI / 20)); o.drawImage(sil, 0, 0); o.drawImage(art, 0, 0);
  return out.toDataURL('image/png');
};
window.LIST = LIST.map(({ id, text, key, dog }) => ({ id, text, key, dog }));
await document.fonts.load('80px "ZCOOL KuaiLe"', LIST.map(s => s.text).join('') + '!?~z'); window.READY = true;
