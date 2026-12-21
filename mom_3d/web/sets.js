// 场景和道具: 家 (玄关/客厅/厨房/卧室) + 教室 + 宿舍 + 科普台子. 全部用圆润的几何体搭.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng, clamp } from './util.js';
import { mat } from './human.js';

const PI = Math.PI;
const _rb = new Map();
const rgeo = (w, h, d, r) => { const k = [w, h, d, r].join(); if (!_rb.has(k)) _rb.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3))); return _rb.get(k); };
export function B(parent, w, h, d, color, x, y, z, r = 0.02, o = {}) {   // 圆角方块, (x,y,z) 是底面中心
  const cast = o.cast ?? true; o = { ...o }; delete o.cast;
  const m = new THREE.Mesh(rgeo(w, h, d, r), typeof color === 'string' ? mat(color, o) : color);
  m.position.set(x, y + h / 2, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function C(parent, rt, rb, h, color, x, y, z, seg = 24, o = {}) {
  const cast = o.cast ?? true; o = { ...o }; delete o.cast;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'string' ? mat(color, o) : color);
  m.position.set(x, y + h / 2, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function S(parent, r, color, x, y, z, o = {}) {
  const cast = o.cast ?? true; o = { ...o }; delete o.cast;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), typeof color === 'string' ? mat(color, o) : color);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function textTex(w, h, draw) { return canvasTex(w, h, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); }); }
export const FONT = '"WenQuanYi Zen Hei", sans-serif';
export function label(parent, w, h, text, o = {}) {   // 带字的平面 (牌子/便利贴/书脊)
  const tex = textTex(o.px || 512, Math.round((o.px || 512) * h / w), (g, W, H) => {
    g.fillStyle = o.bg || '#ffffff'; if (o.round) { g.beginPath(); g.roundRect(0, 0, W, H, o.round); g.fill(); } else g.fillRect(0, 0, W, H);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = W * 0.03; g.strokeRect(W * 0.015, W * 0.015, W - W * 0.03, H - W * 0.03); }
    g.fillStyle = o.fg || '#3a2a3a'; const lines = text.split('\n'); const fs = o.fs || H * 0.5 / lines.length;
    g.font = `${o.bold ? 'bold ' : ''}${fs}px ${FONT}`;
    lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, transparent: !!o.round, side: THREE.DoubleSide }));
  m.receiveShadow = true; if (parent) parent.add(m); m.userData.tex = tex; return m;
}
const woodTex = (c1, c2, rep = [4, 4]) => { const t = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = c1; g.fillRect(0, 0, w, h); const r = rng(4);
  for (let y = 0; y < h; y += 64) { g.fillStyle = c2; g.fillRect(0, y, w, 3); const off = r() * w;
    g.fillRect(off, y, 3, 64); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(255,240,220,${0.05 + r() * 0.08})`; g.fillRect(r() * w, y + 8 + r() * 48, 60 + r() * 140, 2); } g.fillStyle = c2; } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; };
const tileTex = (a, b, n = 8, rep = [3, 3]) => { const t = canvasTex(256, 256, (g) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 256 / n, y * 256 / n, 256 / n, 256 / n); } g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * 256 / n, 0); g.lineTo(i * 256 / n, 256); g.moveTo(0, i * 256 / n); g.lineTo(256, i * 256 / n); g.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; };
const wallTex = (c, stripe) => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); if (stripe) { g.fillStyle = stripe; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 10, h); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1); return t; };

// 墙: 沿 x (axis='x') 或沿 z 的一段, 带门洞 [中心, 宽, 高]
function wall(parent, axis, fixed, from, to, holes, m, H = 2.7, T = 0.12) {
  const segs = []; let a = from;
  for (const [c, w, h] of [...holes].sort((p, q) => p[0] - q[0])) {
    segs.push([a, c - w / 2, 0, H]); segs.push([c - w / 2, c + w / 2, h, H]); a = c + w / 2;
  }
  segs.push([a, to, 0, H]);
  for (const [s0, s1, y0, y1] of segs) { if (s1 - s0 < 0.01) continue;
    const L = s1 - s0, mid = (s0 + s1) / 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? L : T, y1 - y0, axis === 'x' ? T : L), m);
    b.position.set(axis === 'x' ? mid : fixed, (y0 + y1) / 2, axis === 'x' ? fixed : mid); b.receiveShadow = true; b.castShadow = false; parent.add(b); }
}
// 门 (合页在 hinge, 门板朝 +x 方向展开 w 宽); 返回 pivot, 转 rotation.y 开门
function door(parent, x, z, ry, w, color, o = {}) {
  const pv = new THREE.Group(); pv.position.set(x, 0, z); pv.rotation.y = ry; parent.add(pv);
  const g = new THREE.Group(); pv.add(g);
  B(g, w, 2.05, 0.05, color, w / 2, 0, 0, 0.015);
  for (const [yy, hh] of [[0.25, 0.75], [1.15, 0.75]]) B(g, w * 0.7, hh, 0.012, o.panel || color, w / 2, yy, 0.03, 0.01, { roughness: 0.6 });
  const hd = S(g, 0.03, '#d8c08a', w - 0.09, 1.0, 0.06, { metalness: 0.6, roughness: 0.3 }); S(g, 0.03, '#d8c08a', w - 0.09, 1.0, -0.06, { metalness: 0.6, roughness: 0.3 });
  return { pv, g };
}

export function buildHome(scene) {
  const home = new THREE.Group(); scene.add(home);
  const floorM = new THREE.MeshStandardMaterial({ map: woodTex('#c98f62', '#a66e48', [5, 5]), roughness: 0.65 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorM); floor.rotation.x = -PI / 2; floor.position.set(0, 0, -1); floor.receiveShadow = true; home.add(floor);
  const kFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.2), new THREE.MeshStandardMaterial({ map: tileTex('#f4ecdf', '#e7dccb', 8, [2, 2]), roughness: 0.5 }));
  kFloor.rotation.x = -PI / 2; kFloor.position.set(2.4, 0.003, -4.6); kFloor.receiveShadow = true; home.add(kFloor);
  const wallM = new THREE.MeshStandardMaterial({ map: wallTex('#f6e3d8', 'rgba(255,255,255,0.25)'), roughness: 0.9 });
  const roomM = new THREE.MeshStandardMaterial({ color: '#cfe0f2', roughness: 0.9 });   // 他房间: 浅蓝墙
  const kitM = new THREE.MeshStandardMaterial({ color: '#fbf1dc', roughness: 0.9 });
  // 客厅: 后墙 z=-3 (他房间的门 x=-1.6, 妈妈房间的门 x=0.2 贴墙, 厨房门洞 x=2.4), 左墙 x=-4 (大门 z=1), 右墙 x=4
  wall(home, 'x', -3, -4, 4, [[-1.6, 0.92, 2.08], [2.4, 1.3, 2.2]], wallM);
  wall(home, 'z', -4, -6.5, 5, [[1.0, 1.02, 2.1]], wallM);
  wall(home, 'z', 4, -6.2, 5, [[2.0, 1.6, 2.2]], wallM);       // 右墙的大窗 (z=2)
  wall(home, 'x', 4.9, -6.5, 4.0, [], wallM);                    // 前墙 (镜头背后)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshStandardMaterial({ color: '#fbf3ec', side: THREE.DoubleSide })); ceil.rotation.x = PI / 2; ceil.position.set(0, 2.7, -1); ceil.receiveShadow = false; home.add(ceil);
  // 踢脚线
  for (const [x, z, w, d] of [[0, -2.93, 8, 0.02], [-3.93, 1, 0.02, 8], [3.93, 0, 0.02, 10]]) B(home, w || 0.02, 0.1, d || 0.02, '#e9cdb8', x, 0, z, 0.005, { cast: false });
  // 大窗 (右墙): 窗框 + 外面的天空/城市 (贴图, 每帧可换)
  const winTex = canvasTex(512, 512, () => {});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.5), new THREE.MeshBasicMaterial({ map: winTex })); win.position.set(4.06, 1.45, 2.0); win.rotation.y = -PI / 2; home.add(win);
  B(home, 0.08, 0.06, 1.7, '#ffffff', 3.96, 0.67, 2.0, 0.01); B(home, 0.08, 0.06, 1.7, '#ffffff', 3.96, 2.2, 2.0, 0.01); B(home, 0.06, 1.5, 0.05, '#ffffff', 3.96, 0.7, 2.0, 0.01);
  const curtains = [];
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.9, 8, 1), mat('#f4a6b8', { side: THREE.DoubleSide, roughness: 0.95 })); c.position.set(3.88, 1.35, 2.0 + s * 0.95); c.rotation.y = -PI / 2; home.add(c); curtains.push(c); }
  // 大门 (左墙, 合页在 z=0.49, 往屋里开)
  const front = door(home, -3.96, 0.49, -PI / 2, 1.0, '#a86f4c', { panel: '#b97f5a' });
  // 门外的楼道
  const hall = new THREE.Group(); home.add(hall);
  B(hall, 2.4, 0.02, 7, '#d9d2c8', -5.15, 0.0, 0.5, 0.005, { cast: false });
  const hallCeil = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7), new THREE.MeshStandardMaterial({ color: '#f4f0ea', side: THREE.DoubleSide })); hallCeil.rotation.x = PI / 2; hallCeil.position.set(-5.15, 2.7, 0.5); hall.add(hallCeil);
  wall(hall, 'z', -6.3, -3, 4, [], new THREE.MeshStandardMaterial({ color: '#e8e2d8' }));
  B(hall, 0.04, 0.5, 0.5, '#ffffff', -6.22, 1.3, 1.0, 0.01); // 楼道里的消防箱
  B(hall, 0.03, 0.42, 0.42, '#e0563a', -6.2, 1.34, 1.0, 0.01);
  // 他房间的门 (合页 x=-2.06, 关着时沿 +x), 门上的 "请敲门"
  const roomDoor = door(home, -2.06, -2.97, 0, 0.92, '#e8d2b8', { panel: '#f1dfc8' });
  const knock = label(roomDoor.g, 0.32, 0.22, '请敲门', { bg: '#fff3b0', fg: '#c0392b', round: 30, bold: true }); knock.position.set(0.46, 1.5, 0.04);
  const knockBack = label(null, 0.3, 0.2, '', { bg: '#fff3b0' });
  // 妈妈房间的门 (贴在后墙上, 不开)
  const momDoor = door(home, -0.26, -2.93, 0, 0.92, '#e8d2b8', { panel: '#f1dfc8' });
  // 墙上的画 + 全家福
  const pic = (x, y, z, ry, w, h, draw) => { const t = canvasTex(256, Math.round(256 * h / w), draw); const f = B(home, w + 0.06, h + 0.06, 0.03, '#ffffff', x, y - (h + 0.06) / 2, z, 0.01); f.rotation.y = ry;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t })); p.position.set(x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02); p.rotation.y = ry; home.add(p); return p; };
  pic(-3.0, 1.7, -2.92, 0, 0.5, 0.38, (g, w, h) => { g.fillStyle = '#bfe3f7'; g.fillRect(0, 0, w, h); g.fillStyle = '#8fd19e'; g.fillRect(0, h * 0.65, w, h); g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(w * 0.75, h * 0.3, 22, 0, 7); g.fill(); });
  pic(1.2, 1.65, -2.92, 0, 0.42, 0.52, (g, w, h) => { g.fillStyle = '#fbe3ea'; g.fillRect(0, 0, w, h); for (const [x, c, s] of [[0.3, '#5a3a2a', 1], [0.55, '#2a1d19', 0.8], [0.75, '#3a2620', 1.05]]) { g.fillStyle = '#f4d2bd'; g.beginPath(); g.arc(w * x, h * 0.45, 26 * s, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(w * x, h * 0.4, 27 * s, PI, 0); g.fill(); g.fillStyle = ['#6aa58a', '#2f5fb8', '#e58f74'][[0.3, 0.55, 0.75].indexOf(x)]; g.fillRect(w * x - 30 * s, h * 0.6, 60 * s, h); } });
  // 客厅: 沙发 (朝 +x 看电视), 茶几, 地毯, 电视柜 + 电视 (右墙), 落地灯, 绿植
  const living = new THREE.Group(); home.add(living);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), mat('#e7b7c4', { roughness: 1 })); rug.rotation.x = -PI / 2; rug.position.set(2.3, 0.005, 0.9); rug.scale.set(1.2, 1, 1); rug.receiveShadow = true; living.add(rug);
  const sofa = new THREE.Group(); sofa.position.set(1.0, 0, 0.9); living.add(sofa);
  B(sofa, 0.85, 0.42, 2.1, '#7f9cc9', 0, 0, 0, 0.08); B(sofa, 0.25, 0.85, 2.1, '#7f9cc9', -0.33, 0, 0, 0.08);
  B(sofa, 0.85, 0.62, 0.22, '#7f9cc9', 0, 0, 1.0, 0.08); B(sofa, 0.85, 0.62, 0.22, '#7f9cc9', 0, 0, -1.0, 0.08);
  for (const z of [-0.45, 0.45]) B(sofa, 0.62, 0.12, 0.88, '#93b0da', 0.08, 0.42, z, 0.06);
  B(sofa, 0.16, 0.36, 0.36, '#ffd36a', -0.12, 0.5, 0.75, 0.08).rotation.z = 0.2;
  const ctable = B(living, 0.6, 0.38, 1.0, '#e2c4a0', 2.1, 0, 0.9, 0.04);
  B(living, 0.5, 0.06, 1.8, '#d2b08a', 3.65, 0, 0.9, 0.02); B(living, 0.42, 0.42, 1.8, '#e7cfb0', 3.68, 0.06, 0.9, 0.03);
  const tv = B(living, 0.06, 0.72, 1.25, '#1a1c22', 3.8, 0.9, 0.9, 0.02);
  const tvTex = canvasTex(512, 288, () => {});
  const tvScr = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.64), new THREE.MeshBasicMaterial({ map: tvTex })); tvScr.position.set(3.765, 1.26, 0.9); tvScr.rotation.y = -PI / 2; living.add(tvScr);
  C(living, 0.03, 0.03, 1.5, '#d8c08a', -3.4, 0, -2.4, 10); const lampShade = C(living, 0.14, 0.22, 0.28, '#fff1d6', -3.4, 1.45, -2.4, 24, { emissive: '#ffd9a0', emissiveIntensity: 0.4 });
  C(living, 0.17, 0.13, 0.3, '#e58f74', 3.5, 0, -2.5); for (let i = 0; i < 7; i++) { const l = S(living, 0.16, '#5fae6e', 3.5 + Math.sin(i * 2.4) * 0.12, 0.5 + i * 0.09, -2.5 + Math.cos(i * 2.4) * 0.12); l.scale.set(0.6, 1.3, 0.6); l.rotation.z = Math.sin(i) * 0.5; }
  // 鞋柜 (大门边)
  B(home, 0.38, 0.95, 1.1, '#efe3d2', -3.72, 0, 2.3, 0.03);
  // 餐桌 + 椅子
  const dining = new THREE.Group(); dining.position.set(-2.3, 0, -1.5); home.add(dining);
  B(dining, 1.3, 0.05, 0.85, '#d9a87a', 0, 0.72, 0, 0.02); for (const [x, z] of [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]]) C(dining, 0.03, 0.03, 0.72, '#b8865c', x, 0, z, 8);
  const chairs = [];
  for (const [x, z, ry] of [[-0.3, 0.65, PI], [0.35, 0.65, PI], [0.3, -0.65, 0]]) { const ch = new THREE.Group(); ch.position.set(x, 0, z); ch.rotation.y = ry; dining.add(ch);
    B(ch, 0.42, 0.04, 0.42, '#e9c39a', 0, 0.44, 0, 0.02); B(ch, 0.42, 0.45, 0.04, '#e9c39a', 0, 0.48, 0.2, 0.02); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) C(ch, 0.02, 0.02, 0.44, '#c99c70', a, 0, b, 6); chairs.push(ch); }

  // 他的房间 (后墙后面): x[-4,0], z[-6.5,-3]
  const room = new THREE.Group(); home.add(room);
  wall(room, 'x', -6.5, -4, 0, [], roomM); wall(room, 'z', 0, -6.5, -3, [], roomM);
  const rwinTex = canvasTex(512, 512, () => {});
  const rwin = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ map: rwinTex })); rwin.position.set(-2.6, 1.55, -6.43); room.add(rwin);
  B(room, 1.2, 0.06, 0.06, '#ffffff', -2.6, 1.02, -6.42, 0.01); B(room, 1.2, 0.06, 0.06, '#ffffff', -2.6, 2.05, -6.42, 0.01);
  const bed = new THREE.Group(); bed.position.set(-3.25, 0, -5.0); room.add(bed);
  B(bed, 1.0, 0.32, 2.0, '#d7b48d', 0, 0, 0, 0.04); B(bed, 0.96, 0.18, 1.95, '#ffffff', 0, 0.32, 0, 0.06);
  B(bed, 1.0, 0.85, 0.08, '#d7b48d', 0, 0, -1.0, 0.03); B(bed, 0.5, 0.12, 0.32, '#ffffff', 0, 0.5, -0.78, 0.06);
  const blanket = B(bed, 1.0, 0.1, 1.25, '#8ec3e8', 0, 0.48, 0.32, 0.05);
  const desk = new THREE.Group(); desk.position.set(-0.75, 0, -6.05); room.add(desk);
  B(desk, 1.2, 0.05, 0.6, '#f0dcc0', 0, 0.74, 0, 0.02); B(desk, 0.05, 0.74, 0.58, '#e0c8a8', -0.57, 0, 0, 0.01); B(desk, 0.05, 0.74, 0.58, '#e0c8a8', 0.57, 0, 0, 0.01);
  const dChair = new THREE.Group(); dChair.position.set(-0.75, 0, -5.45); room.add(dChair);
  B(dChair, 0.45, 0.06, 0.45, '#5a7fc0', 0, 0.46, 0, 0.03); B(dChair, 0.45, 0.5, 0.06, '#5a7fc0', 0, 0.52, 0.22, 0.03); C(dChair, 0.025, 0.025, 0.46, '#888', 0, 0, 0, 8);
  const deskLamp = new THREE.Group(); deskLamp.position.set(-0.3, 0.77, -6.2); room.add(deskLamp); C(deskLamp, 0.08, 0.09, 0.02, '#ffffff', 0, 0, 0); C(deskLamp, 0.012, 0.012, 0.35, '#ffffff', 0, 0, 0, 8); C(deskLamp, 0.05, 0.1, 0.1, '#ffffff', 0.05, 0.33, 0.03, 16);
  // 书和作业本
  const notebook = B(room, 0.32, 0.015, 0.24, '#ffffff', -0.85, 0.765, -5.98, 0.004);
  const poster = label(room, 0.55, 0.75, '加油!\n★', { bg: '#ffcf5a', fg: '#2f5fb8', bold: true }); poster.position.set(-3.95, 1.6, -4.8); poster.rotation.y = PI / 2;
  // 厨房 (后墙后面): x[0.8,4], z[-6,-3]
  const kit = new THREE.Group(); home.add(kit);
  wall(kit, 'x', -6.0, 0.8, 4, [], kitM); wall(kit, 'z', 0.8, -6, -3, [], kitM);
  B(kit, 3.1, 0.9, 0.62, '#ffffff', 2.4, 0, -5.65, 0.02); B(kit, 3.1, 0.05, 0.66, '#c9b8a8', 2.4, 0.9, -5.65, 0.01);
  B(kit, 3.1, 0.6, 0.35, '#f5d9a8', 2.4, 1.55, -5.78, 0.02);
  for (let i = 0; i < 5; i++) B(kit, 0.58, 0.82, 0.01, '#f2f2f2', 1.15 + i * 0.62, 0.04, -5.33, 0.01);
  const stove = new THREE.Group(); stove.position.set(2.2, 0.95, -5.6); kit.add(stove);
  B(stove, 0.7, 0.03, 0.5, '#2a2a30', 0, 0, 0, 0.01);
  const pan = new THREE.Group(); pan.position.set(0.0, 0.04, 0.02); stove.add(pan);
  C(pan, 0.17, 0.13, 0.07, '#3a3a44', 0, 0, 0, 24, { metalness: 0.4, roughness: 0.4 }); const panH = B(pan, 0.04, 0.03, 0.28, '#3a3a44', 0, 0.04, 0.3, 0.01);
  const food = C(pan, 0.14, 0.14, 0.02, '#f2c94c', 0, 0.045, 0, 20);
  for (let i = 0; i < 6; i++) S(pan, 0.025, i % 2 ? '#e2553f' : '#7cc576', Math.sin(i * 2) * 0.08, 0.07, Math.cos(i * 2) * 0.08);
  const fridge = B(kit, 0.75, 1.85, 0.7, '#dff0f2', 3.55, 0, -5.55, 0.05);
  const pend = C(kit, 0.02, 0.18, 0.14, '#ffcf7a', 2.3, 2.3, -4.4, 24, { emissive: '#ffcf7a', emissiveIntensity: 0.8, cast: false });
  // 散落在地上的书 (镜头7) 和一摞书
  const books = []; const br = rng(8);
  const bookCols = ['#e86f6f', '#5b8fd9', '#f2c94c', '#7cc576', '#b886e0', '#f59a5b'];
  for (let i = 0; i < 6; i++) { const b = new THREE.Group(); living.add(b); B(b, 0.2, 0.035, 0.27, bookCols[i], 0, -0.0175, 0, 0.006); B(b, 0.19, 0.03, 0.005, '#ffffff', 0.004, -0.015, 0.134, 0.002);
    b.userData.floor = [1.25 + br() * 1.1, 0.02, -0.4 + br() * 1.1, br() * PI * 2]; books.push(b); }
  const fallenChair = chairs[2];
  return { home, floor, living, room, kit, hall, front, roomDoor, momDoor, knock, winTex, rwinTex, tvTex, tvScr, curtains, bed, blanket, desk, dChair, notebook, sofa, ctable, dining, chairs, books, stove, pan, food, lampShade, deskLamp, pend };
}

export function buildSchool(scene) {
  const g = new THREE.Group(); g.position.set(40, 0, 0); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: woodTex('#d8b48a', '#b8946c', [4, 4]), roughness: 0.7 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; g.add(floor);
  const wm = new THREE.MeshStandardMaterial({ color: '#eaf3e6', roughness: 0.9 });
  wall(g, 'x', -3.2, -5, 5, [], wm); wall(g, 'z', 4.2, -3.2, 5, [[-1, 1.4, 2.2], [1.2, 1.4, 2.2]], wm, 3);
  wall(g, 'z', -4.2, -3.2, 5, [], wm);
  wall(g, 'x', 4.6, -4.2, 4.2, [], wm, 3);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: '#fbfbf6', side: THREE.DoubleSide })); ceil.rotation.x = PI / 2; ceil.position.y = 3; g.add(ceil);
  B(g, 3.6, 1.2, 0.06, '#2f5a46', 0, 0.95, -3.12, 0.02);   // 黑板
  B(g, 3.7, 0.06, 0.1, '#c9a27a', 0, 0.92, -3.08, 0.01);
  const bb = label(g, 3.4, 1.05, '期中考试 加油！\n3x + 5 = 20', { bg: '#2f5a46', fg: '#f4f4ec', px: 1024 }); bb.position.set(0, 1.55, -3.08);
  const skyTex = canvasTex(256, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fc0f2'); gr.addColorStop(1, '#d9effc'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#9ed58c'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(30 + i * 50, h, 40, 0, 7); c.fill(); } });
  for (const z of [-1, 1.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: skyTex })); w.position.set(4.28, 1.5, z); w.rotation.y = -PI / 2; g.add(w); }
  const desks = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const d = new THREE.Group(); d.position.set(-2.1 + col * 1.15, 0, -1.0 + row * 1.35); g.add(d);
    B(d, 0.62, 0.04, 0.45, '#e8c9a0', 0, 0.7, 0, 0.01); B(d, 0.6, 0.66, 0.04, '#9fb5cc', 0, 0.04, -0.2, 0.01); for (const sx of [-1, 1]) B(d, 0.03, 0.7, 0.4, '#9fb5cc', sx * 0.28, 0, 0, 0.005);
    const ch = new THREE.Group(); ch.position.set(0, 0, 0.45); d.add(ch); B(ch, 0.4, 0.04, 0.38, '#e8c9a0', 0, 0.42, 0, 0.01); B(ch, 0.4, 0.38, 0.03, '#9fb5cc', 0, 0.46, 0.18, 0.01); C(ch, 0.02, 0.02, 0.42, '#888', 0, 0, 0, 6);
    B(d, 0.3, 0.012, 0.22, '#ffffff', 0.08, 0.72, 0.02, 0.003);
    desks.push(d);
  }
  const podium = B(g, 0.8, 0.95, 0.5, '#c9a27a', 2.4, 0, -2.4, 0.03);
  const pencilCase = B(g, 0.18, 0.05, 0.07, '#ff8fab', 0, 0, 0, 0.02);
  return { g, desks, podium, pencilCase };
}

export function buildDorm(scene) {
  const g = new THREE.Group(); g.position.set(0, 0, 40); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: tileTex('#c7c9d6', '#bfc1ce', 8, [3, 3]), roughness: 0.6 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; g.add(floor);
  const wm = new THREE.MeshStandardMaterial({ color: '#c9d3e6', roughness: 0.9 });
  wall(g, 'x', -2.5, -3, 3, [], wm); wall(g, 'z', -2.4, -2.5, 3, [], wm); wall(g, 'z', 2.6, -2.5, 3, [], wm); wall(g, 'x', 3.0, -2.5, 2.6, [], wm);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: '#e8ecf4', side: THREE.DoubleSide })); ceil.rotation.x = PI / 2; ceil.position.y = 2.7; g.add(ceil);
  const winTex = canvasTex(512, 512, () => {});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.2), new THREE.MeshBasicMaterial({ map: winTex })); win.position.set(0.6, 1.5, -2.43); g.add(win);
  B(g, 1.4, 0.06, 0.08, '#e6e6ee', 0.6, 0.87, -2.42, 0.01); B(g, 1.4, 0.06, 0.08, '#e6e6ee', 0.6, 2.1, -2.42, 0.01); B(g, 0.06, 1.2, 0.06, '#e6e6ee', 0.6, 0.9, -2.41, 0.01);
  const bed = new THREE.Group(); bed.position.set(-1.6, 0, -0.9); g.add(bed);
  B(bed, 0.95, 0.42, 2.0, '#8a94a8', 0, 0, 0, 0.03); B(bed, 0.92, 0.14, 1.95, '#eef0f6', 0, 0.42, 0, 0.05); B(bed, 0.88, 0.1, 1.0, '#9fb0d8', 0, 0.55, 0.45, 0.05); B(bed, 0.5, 0.12, 0.3, '#ffffff', 0, 0.56, -0.8, 0.05);
  for (const x of [-0.45, 0.45]) for (const z of [-0.98, 0.98]) C(bed, 0.025, 0.025, 2.1, '#6a7488', x, 0, z, 8);
  B(bed, 0.95, 0.06, 2.0, '#8a94a8', 0, 1.6, 0, 0.02);
  const desk = new THREE.Group(); desk.position.set(1.1, 0, -2.05); g.add(desk); B(desk, 1.4, 0.05, 0.6, '#e3d6c2', 0, 0.74, 0, 0.02); B(desk, 1.4, 0.74, 0.03, '#d2c4ae', 0, 0, -0.28, 0.01);
  const lamp = new THREE.Group(); lamp.position.set(1.6, 0.77, -2.1); g.add(lamp); C(lamp, 0.07, 0.08, 0.02, '#ffdd88', 0, 0, 0); C(lamp, 0.012, 0.012, 0.32, '#ffdd88', 0, 0, 0, 8); C(lamp, 0.05, 0.1, 0.1, '#ffdd88', 0.04, 0.3, 0.04, 16, { emissive: '#ffcf70', emissiveIntensity: 0.9 });
  B(g, 0.3, 0.22, 0.22, '#f2c94c', 0.6, 0.79, -2.05, 0.03); // 方便面盒
  const chair = new THREE.Group(); chair.position.set(0.6, 0, -1.2); g.add(chair); B(chair, 0.45, 0.06, 0.45, '#7a8296', 0, 0.46, 0, 0.03); B(chair, 0.45, 0.55, 0.06, '#7a8296', 0, 0.5, 0.22, 0.03); C(chair, 0.025, 0.025, 0.46, '#666', 0, 0, 0, 8);
  return { g, winTex, bed, chair, lamp };
}

export function buildStage(scene) {
  const g = new THREE.Group(); g.position.set(-40, 0, 0); scene.add(g);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.3, 64), mat('#c8a6e6')); disc.position.y = -0.15; disc.receiveShadow = true; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.05, 8, 80), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.4 })); ring.rotation.x = PI / 2; ring.position.y = 0.0; g.add(ring);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 8, 48, 1, true, -PI * 0.75, PI * 1.5), new THREE.MeshStandardMaterial({ color: '#e7d6f7', side: THREE.BackSide, roughness: 1 })); back.position.set(0, 3.8, 0); back.rotation.y = PI; g.add(back);
  // 天平
  const scale = new THREE.Group(); g.add(scale);
  C(scale, 0.5, 0.6, 0.12, '#f4d27a', 0, 0, 0, 32, { metalness: 0.3, roughness: 0.4 }); C(scale, 0.06, 0.08, 2.1, '#f4d27a', 0, 0.1, 0, 16, { metalness: 0.3, roughness: 0.4 });
  S(scale, 0.12, '#f4d27a', 0, 2.25, 0, { metalness: 0.3, roughness: 0.4 });
  const beam = new THREE.Group(); beam.position.y = 2.2; scale.add(beam);
  B(beam, 3.0, 0.08, 0.1, '#f4d27a', 0, -0.04, 0, 0.03, { metalness: 0.3, roughness: 0.4 });
  const pans = [-1, 1].map(sx => {
    const hang = new THREE.Group(); hang.position.set(sx * 1.4, 0, 0); beam.add(hang);
    for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.27, 6), mat('#d8b45a')); l.position.set(Math.cos(a) * 0.28, -0.625, Math.sin(a) * 0.28); l.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); hang.add(l); }
    const pan = new THREE.Group(); pan.position.y = -1.25; hang.add(pan);
    C(pan, 0.62, 0.5, 0.08, '#f4d27a', 0, 0, 0, 40, { metalness: 0.3, roughness: 0.4 });
    return { hang, pan };
  });
  // 标签方块
  const tagCols = ['#ff8fab', '#ffb36b', '#7cc5f0', '#9edc8a', '#c79bf0', '#ffd36a'];
  const mkTag = (text, color, w = 0.95) => { const t = new THREE.Group(); B(t, w, 0.16, 0.3, color, 0, -0.08, 0, 0.05);
    const l = label(t, w * 0.92, 0.14, text, { bg: color, fg: '#ffffff', bold: true, px: 512 }); l.position.z = 0.152; return t; };
  const momTags = ['按时做饭', '辅导作业', '温柔耐心', '家长会全到', '不能发脾气', '工作也要好'].map((s, i) => { const t = mkTag(s, tagCols[i]); g.add(t); return t; });
  const dadTag = mkTag('爸爸来了就好', '#6aa58a', 1.15); g.add(dadTag);
  return { g, scale, beam, pans, momTags, dadTag, disc, back };
}

// 各种小道具
export function makeProps(scene) {
  const P = {};
  const add = (g) => { scene.add(g); return g; };
  P.parcel = add(new THREE.Group()); B(P.parcel, 0.34, 0.24, 0.26, '#d7a76b', 0, -0.12, 0, 0.015); B(P.parcel, 0.345, 0.05, 0.265, '#f0e2c8', 0, -0.025, 0, 0.005);
  P.bowl = add(new THREE.Group()); C(P.bowl, 0.075, 0.045, 0.07, '#ffffff', 0, -0.035, 0, 24); const rice = S(P.bowl, 0.07, '#fbfbf6', 0, 0.02, 0); rice.scale.y = 0.45; S(P.bowl, 0.012, '#7cc576', 0.02, 0.05, 0.01); S(P.bowl, 0.012, '#e2553f', -0.02, 0.05, -0.01);
  P.eraser = add(new THREE.Group()); B(P.eraser, 0.06, 0.025, 0.035, '#ffffff', 0, -0.012, 0, 0.006); B(P.eraser, 0.03, 0.026, 0.036, '#6fa8ff', 0.015, -0.012, 0, 0.004);
  P.phone = add(new THREE.Group()); B(P.phone, 0.075, 0.15, 0.012, '#2a2a33', 0, -0.075, 0, 0.01);
  P.phoneTex = canvasTex(150, 300, () => {});
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ map: P.phoneTex })); scr.position.set(0, -0.075, 0.0065); P.phone.add(scr);
  P.ctrl = [0, 1].map(() => { const c = add(new THREE.Group()); B(c, 0.16, 0.035, 0.08, '#f2f2f6', 0, -0.017, 0, 0.02); S(c, 0.012, '#ff6f6f', 0.04, 0.005, 0); S(c, 0.012, '#6fa8ff', -0.04, 0.005, 0); return c; });
  P.sign = add(new THREE.Group());
  P.signTex = canvasTex(512, 300, () => {});
  B(P.sign, 0.62, 0.38, 0.02, '#ffffff', 0, -0.19, 0, 0.02);
  const sface = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.34), new THREE.MeshStandardMaterial({ map: P.signTex })); sface.position.set(0, 0, 0.012); P.sign.add(sface); P.signFace = sface;
  P.plate = add(new THREE.Group()); C(P.plate, 0.13, 0.11, 0.02, '#ffffff', 0, -0.01, 0, 28);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; const s = S(P.plate, 0.035, i % 2 ? '#ffe9a8' : '#fff4c8', Math.cos(a) * 0.065, 0.02, Math.sin(a) * 0.065); s.scale.set(1.3, 0.5, 0.6); s.rotation.y = -a;
    const skin = S(P.plate, 0.034, '#e2453f', Math.cos(a) * 0.088, 0.018, Math.sin(a) * 0.088); skin.scale.set(0.3, 0.45, 0.65); skin.rotation.y = -a; }
  P.glass = add(new THREE.Group()); C(P.glass, 0.035, 0.03, 0.11, new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.55, roughness: 0.05 }), 0, 0, 0, 20);
  C(P.glass, 0.032, 0.028, 0.08, new THREE.MeshStandardMaterial({ color: '#fff2d8', transparent: true, opacity: 0.7 }), 0, 0.005, 0, 20);
  P.note = label(null, 0.1, 0.1, '对不起', { bg: '#ffe066', fg: '#5a3a2a', bold: true, fs: 34, px: 128 }); scene.add(P.note);
  P.balloon = add(new THREE.Group());
  const bm = new THREE.MeshStandardMaterial({ color: '#ff5a6e', roughness: 0.25, emissive: '#ff2a44', emissiveIntensity: 0.15 });
  const bball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), bm); bball.scale.set(1, 1.15, 1); P.balloon.add(bball); P.balloonBall = bball;
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 12), bm); knot.position.y = -1.18; knot.rotation.x = PI; P.balloon.add(knot);
  P.string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]), new THREE.LineBasicMaterial({ color: '#ffffff' })); scene.add(P.string);
  P.cloud = add(new THREE.Group());
  for (let i = 0; i < 7; i++) S(P.cloud, 0.1 + (i % 3) * 0.03, '#6c6f80', (i - 3) * 0.08, Math.sin(i * 1.7) * 0.04, Math.cos(i * 2.3) * 0.05, { roughness: 1 });
  P.rain = []; for (let i = 0; i < 8; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 4), new THREE.MeshBasicMaterial({ color: '#9fc4ff' })); P.cloud.add(d); P.rain.push(d); }
  P.photo = add(new THREE.Group()); B(P.photo, 0.16, 0.12, 0.004, '#ffffff', 0, -0.06, 0, 0.002);
  const phT = canvasTex(160, 120, (g, w, h) => { g.fillStyle = '#e8d2b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a5a3a'; g.beginPath(); g.arc(70, 50, 22, 0, 7); g.fill(); g.fillStyle = '#c8a888'; g.beginPath(); g.arc(70, 56, 16, 0, 7); g.fill(); g.fillStyle = '#f0e0c8'; g.beginPath(); g.ellipse(100, 85, 22, 15, 0, 0, 7); g.fill(); });
  const php = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.1), new THREE.MeshStandardMaterial({ map: phT })); php.position.set(0, -0.06, 0.003); P.photo.add(php);
  P.pbooks = add(new THREE.Group());   // 桌上的育儿书
  const titles = [['育儿百科', '#e86f6f'], ['新手妈妈', '#5b8fd9'], ['0-1岁', '#7cc576']];
  titles.forEach(([t, c], i) => { B(P.pbooks, 0.24, 0.04, 0.32, c, 0, i * 0.042, 0, 0.006); const l = label(P.pbooks, 0.04, 0.22, t.split('').join('\n'), { bg: c, fg: '#ffffff', bold: true, px: 64 }); l.position.set(0.121, i * 0.042 + 0.02, 0); l.rotation.y = PI / 2; l.scale.set(0.04 / 0.04, 0.17, 1); l.rotation.z = PI / 2; });
  const open = new THREE.Group(); open.position.set(-0.36, 0, 0.05); P.pbooks.add(open); B(open, 0.2, 0.012, 0.28, '#ffffff', -0.1, 0, 0, 0.003).rotation.z = 0.06; B(open, 0.2, 0.012, 0.28, '#ffffff', 0.1, 0, 0, 0.003).rotation.z = -0.06;
  P.bottle = add(new THREE.Group()); C(P.bottle, 0.03, 0.03, 0.12, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }), 0, 0, 0, 16); C(P.bottle, 0.015, 0.025, 0.04, '#ffd36a', 0, 0.12, 0, 12);
  P.spatula = add(new THREE.Group()); C(P.spatula, 0.008, 0.008, 0.28, '#c9a27a', 0, -0.28, 0, 8); B(P.spatula, 0.07, 0.006, 0.08, '#c9c9d0', 0, -0.33, 0, 0.003, { metalness: 0.5 });
  return P;
}

// 襁褓里哭的小婴儿
export function makeBaby(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 8, 20), mat('#4f86d8', { roughness: 0.95 })); wrap.rotation.z = PI / 2; wrap.castShadow = true; g.add(wrap);
  const fold = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 10, 24), mat('#ffffff')); fold.position.x = 0.16; fold.rotation.y = PI / 2; g.add(fold);
  const head = new THREE.Group(); head.position.set(0.25, 0.02, 0); g.add(head);
  const skin = mat('#f8d8c6', { roughness: 0.6 });
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.085, 28, 20), skin); h.castShadow = true; head.add(h);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 12, 0, PI * 2, 0, PI / 2), mat('#ffffff')); hat.rotation.z = -PI / 2 - 0.3; head.add(hat);
  // 脸朝 +z: 闭着的哭眼 (两条弧) + 张开的嘴
  const ink = mat('#5a3a3a');
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 12, PI), ink); e.position.set(sx * 0.03, 0.012, 0.08); e.rotation.z = PI; head.add(e); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), mat('#8a3040')); mouth.scale.set(1, 0.8, 0.4); mouth.position.set(0, -0.03, 0.08); head.add(mouth);
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), new THREE.MeshBasicMaterial({ color: '#ff8a9a', transparent: true, opacity: 0.5 })); c.position.set(sx * 0.05, -0.01, 0.075); c.rotation.y = sx * 0.5; head.add(c); }
  return { g, head, mouth };
}
