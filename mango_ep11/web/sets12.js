// 第十一集布景: 花店 / 街道 / 换颜色的门口 / 考拉奶奶家的客厅 / 打烊后的咖啡店 / 摊卡片的桌面
import { THREE, scene, label, zh, at, plane, INK } from './engine.js';
import { canvasTex, std, mesh, box, rng } from './util.js';
import * as F from './cast12.js';
const G = (p = scene) => { const g = new THREE.Group(); p.add(g); return g; }, cyl = (r, h, c, n = 28, r2 = r) => mesh(new THREE.CylinderGeometry(r, r2, h, n), typeof c === 'string' ? std(c) : c), basicM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), ballM = (r, c) => mesh(new THREE.SphereGeometry(r, 20, 14), typeof c === 'string' ? std(c) : c);
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const wood = (h, s, l) => canvasTex(256, 256, g => { const r = rng(12); g.fillStyle = `hsl(${h},${s}%,${l - 12}%)`; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 4; x++) for (let y = -1; y < 3; y++) { r(); g.fillStyle = `hsl(${h + r() * 5},${s + r() * 8}%,${l + r() * 7}%)`; g.fillRect(x * 64 + 1, y * 100 + (x % 2) * 45 + 1, 62, 98); } });
const tiles = (h, s, l, n = 4) => canvasTex(128, 128, g => { g.fillStyle = `hsl(${h},${s}%,${l + 8}%)`; g.fillRect(0, 0, 128, 128); const r = rng(3), q = 128 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { r(); g.fillStyle = `hsl(${h + r() * 8},${s}%,${l + r() * 5}%)`; g.fillRect(x * q + 1, y * q + 1, q - 2, q - 2); } });
const floor = (p, t, w, d, x, z, k) => { const m = plane(w, d, std('#ffffff', { map: rep(t, w / k, d / k) })); m.rotation.x = -Math.PI / 2; return at(m, x, 0, z, p); };
const stripes = (a, b) => canvasTex(128, 128, g => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; g.fillRect(0, 0, 64, 128); });
// ================================================= 花店
export const shop = G(), phoneS = G(shop);
{
  floor(shop, tiles(20, 60, 66, 2), 18, 16, 0, 3, 2.4); at(plane(18, 10, std('#ffffff', { map: rep(stripes('#ffb9cb', '#ffc8d6'), 12, 1) })), 0, 5, -2.6, shop); at(box(18, 0.2, 0.12, '#fff6ea', 0.02), 0, 0.1, -2.5, shop);
  for (const [y, s] of [[1.15, 0], [2.6, 3]]) { at(box(9, 0.12, 0.85, '#e09a62', 0.03), 0, y, -2.1, shop); for (let i = 0; i < 7; i++) { const x = -3 + i * 1.0; at(cyl(0.3, 0.5, ['#5ab8d8', '#ffd66a', '#8fd8a8'][(i + s) % 3], 24, 0.23), x, y + 0.31, -2.05, shop); const b = F.bouquet((i + s) % 6, 9, i + s); b.scale.setScalar(0.98); at(b, x, y + 0.4, -2.05, shop); } }
  at(label(760, 170, 3.6, 0.8, (g, w, h) => { g.fillStyle = '#35b98a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); zh(g, '花店 FLOWER SHOP', w / 2, 112, 80, '#ffffff'); }), 0, 4.6, -2.5, shop);
  for (let i = 0; i < 9; i++) { const h = F.petals(1)[0]; h.scale.setScalar(2); at(h, -2.4 + i * 0.6, 5.3 - 0.35 * Math.sin(i / 8 * Math.PI), -2.4, shop); }
  phoneS.position.set(-1.15, 1.0, 0.9); at(box(0.6, 0.18, 0.5, '#e8455f', 0.06), 0, 0.09, 0, phoneS); const hs = at(new THREE.Group(), 0, 0.27, 0, phoneS); phoneS.userData.h = hs; at(box(0.62, 0.1, 0.14, '#ff6f85', 0.05), 0, 0.04, 0, hs); for (const k of [-1, 1]) at(ballM(0.1, '#ff6f85'), k * 0.27, -0.01, 0, hs);
}
export const counterS = G(shop); at(box(4.6, 0.95, 0.9, '#ff8fa6', 0.06), 0, 0.48, 0.9, counterS); at(box(4.8, 0.1, 1.1, '#fff6ea', 0.04), 0, 0.98, 0.9, counterS); counterS.position.x = 1.8;
// ================================================= 街道 (人行道 + 会往后退的小房子)
export const street = G(), houses = G(street), HW = 3.2, HN = 7, bins = G(street);
{
  const r = plane(60, 5, std('#8d86a6')); r.rotation.x = -Math.PI / 2; at(r, 0, -0.12, 4.2, street); floor(street, tiles(28, 36, 74, 2), 60, 4.2, 0, -0.4, 1.6); at(box(60, 0.16, 0.26, '#fff0dc', 0.03), 0, -0.05, 1.72, street); { const l = plane(60, 14, std('#8fd46a')); l.rotation.x = -Math.PI / 2; at(l, 0, -0.03, -9, street); }
  const cs = ['#ff9fb2', '#ffd66a', '#8fd0ee', '#b8a4ee', '#8fd8a8', '#ffb07a', '#f7a8d0']; for (let i = 0; i < HN; i++) { const g = at(new THREE.Group(), (i - 3) * HW, 0, -3.6, houses), h = 2.9 + 0.5 * (i % 3); at(box(2.8, h, 1.6, cs[i], 0.05), 0, h / 2, 0, g); const rf = mesh(new THREE.CylinderGeometry(0.02, 2.15, 1.2, 4), std(['#d9556a', '#6a78c8', '#d98a4a'][i % 3])); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.62; at(rf, 0, h + 0.55, 0, g); at(box(0.75, 1.5, 0.1, ['#ffffff', '#e8455f', '#35806a'][i % 3], 0.04), 0.65, 0.75, 0.82, g); at(ballM(0.05, '#ffd23a'), 0.42, 0.75, 0.9, g); for (const y of [1.15, 2.35]) { at(box(0.95, 0.8, 0.08, '#ffffff', 0.03), -0.6, y, 0.8, g); at(plane(0.78, 0.63, basicM('#9fdcff')), -0.6, y, 0.85, g); } at(box(0.95, 0.12, 0.3, '#fff0dc', 0.03), 0.65, 1.62, 0.9, g); const t = at(new THREE.Group(), 1.6, 0, 0.7, g); at(cyl(0.09, 1.2, '#9a6a44', 12), 0, 0.6, 0, t); for (const [x, y, q] of [[0, 1.7, 0.55], [0.35, 1.45, 0.38], [-0.35, 1.5, 0.4]]) at(ballM(q, i % 2 ? '#b48cf0' : '#5fc46a'), x, y, 0, t); }
  for (let i = 0; i < 22; i++) at(ballM(0.42, i % 2 ? '#56b85e' : '#6ccb6a'), -10 + i * 0.95, 0.2, -2.15, street);
  // 一对垃圾桶 (绿盖 + 黄盖)
  [['#e84a5a', -0.62], ['#ffd23a', 0.62]].forEach(([c, x]) => { const g = at(new THREE.Group(), x, 0, 0, bins); at(cyl(0.52, 1.35, '#3f8a5c', 4, 0.42), 0, 0.72, 0, g).rotation.y = Math.PI / 4; const l = at(new THREE.Group(), 0, 1.42, 0, g); at(box(0.98, 0.13, 0.95, c, 0.05), 0, 0, 0, l); for (const k of [-1, 1]) { at(ballM(0.075, '#ffffff'), k * 0.17, 1.12, 0.37, g); at(ballM(0.045, INK), k * 0.17, 1.12, 0.43, g); } const s = mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 18, Math.PI), std(INK)); s.rotation.z = Math.PI; at(s, 0, 0.98, 0.4, g); g.userData.l = l; }); bins.position.set(0, 0, 0.2);
}
// ================================================= 门口: 一套, 换颜色
export const door = G(), panelG = new THREE.Group(), DM = { wall: std('#ff9fb2'), door: std('#35806a'), in: std('#ffd08a'), trim: std('#fff6ea') }, bell = new THREE.Group(), lampB = basicM('#fff3c4'), brick = {}; export const DX = 0.78;
{
  const L = -0.22, R = 1.78, TP = 3.35;
  DM.wall.map = rep(canvasTex(256, 256, g => { g.fillStyle = '#e2dcdc'; g.fillRect(0, 0, 256, 256); const r = rng(4); for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) { const v = 240 + r() * 15; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 2, y + 2, 60, 28); } }), 0.55, 0.55); for (const [a, b, c, d] of [[-6, L, 0, 9], [R, 7, 0, 9], [L, R, TP, 9], [L, R, 0, 0.12]]) { const S = new THREE.Shape(); S.moveTo(a, c); S.lineTo(b, c); S.lineTo(b, d); S.lineTo(a, d); S.lineTo(a, c); const w = mesh(new THREE.ExtrudeGeometry(S, { depth: 0.2, bevelEnabled: false }), DM.wall); w.position.z = -1.2; door.add(w); }
  at(plane(7, 7, DM.in), 0.8, 3, -4.2, door); { const s = plane(3.0, 7, DM.in); s.rotation.y = -Math.PI / 2; at(s, 2.6, 3, -2.6, door); const s2 = plane(3.0, 7, DM.in); s2.rotation.y = Math.PI / 2; at(s2, -1.0, 3, -2.6, door); } { const f = plane(4, 3.4, std('#c98a5a')); f.rotation.x = -Math.PI / 2; at(f, 0.8, 0.12, -2.6, door); } at(box(1.1, 0.85, 0.06, '#fff6ea', 0.03), 0.8, 2.75, -4.12, door); at(label(120, 90, 0.95, 0.7, (g, a, b) => { g.fillStyle = '#ff8fa6'; g.fillRect(0, 0, a, b); g.fillStyle = '#fff'; g.beginPath(); g.arc(44, 40, 18, 0, 7); g.arc(76, 40, 18, 0, 7); g.fill(); g.beginPath(); g.moveTo(28, 48); g.lineTo(60, 82); g.lineTo(92, 48); g.fill(); }), 0.8, 2.75, -4.08, door);
  for (const x of [L - 0.08, R + 0.08]) at(box(0.18, TP, 0.34, DM.trim, 0.03), x, TP / 2, -1.05, door); at(box(R - L + 0.5, 0.2, 0.36, DM.trim, 0.03), (L + R) / 2, TP + 0.06, -1.05, door);
  at(panelG, R, 0.12, -1.1, door); at(box(R - L, TP - 0.14, 0.12, DM.door, 0.04), -(R - L) / 2, (TP - 0.14) / 2, 0, panelG); for (const [x, y, a, b] of [[-0.55, 2.3, 0.6, 1.1], [-1.45, 2.3, 0.6, 1.1], [-0.55, 0.85, 0.6, 1.0], [-1.45, 0.85, 0.6, 1.0]]) at(box(a, b, 0.04, DM.door, 0.02), x, y, 0.07, panelG); at(ballM(0.09, '#ffd23a'), -1.82, 1.5, 0.12, panelG); at(box(0.6, 0.12, 0.04, '#ffd23a', 0.02), -1.0, 1.55, 0.08, panelG);
  { const s = plane(14, 9, std('#ffffff', { map: rep(tiles(28, 36, 74, 2), 7, 4.5) })); s.rotation.x = -Math.PI / 2; at(s, 0, 0, 3.4, door); } at(box(2.7, 0.12, 0.8, '#fff0dc', 0.04), DX, 0.06, -0.62, door); at(label(300, 130, 1.5, 0.6, (g, a, b) => { g.fillStyle = '#c98a4a'; g.fillRect(0, 0, a, b); zh(g, '欢迎 WELCOME', a / 2, 78, 40, '#fff4d6'); }), DX, 0.13, -0.5, door).rotation.x = -Math.PI / 2;
  at(bell, -0.62, 1.75, -0.96, door); at(box(0.26, 0.42, 0.08, '#fff6ea', 0.05), 0, 0, 0, bell); const bt = at(cyl(0.075, 0.06, '#e8455f', 20), 0, -0.02, 0.06, bell); bt.rotation.x = Math.PI / 2; bell.userData.b = bt;
  at(box(0.32, 0.5, 0.3, '#4a3a58', 0.05), -0.62, 3.0, -0.85, door); at(ballM(0.16, lampB), -0.62, 2.82, -0.68, door); at(box(1.5, 1.7, 0.1, '#fff6ea', 0.04), -2.0, 2.4, -0.98, door); at(plane(1.3, 1.5, basicM('#a8dcf5')), -2.0, 2.4, -0.92, door); at(box(0.06, 1.5, 0.06, '#fff6ea', 0.01), -2.0, 2.4, -0.9, door);
  for (const [x, z, c] of [[-1.85, -0.5, '#ff7a4a'], [2.25, -0.4, '#5ab0ee']]) { at(cyl(0.34, 0.5, c, 28, 0.25), x, 0.25, z, door); for (let i = 0; i < 9; i++) at(ballM(0.22, i % 2 ? '#4fb35c' : '#7ed86a'), x + 0.24 * Math.cos(i * 1.7), 0.7 + 0.13 * (i % 3), z + 0.2 * Math.sin(i * 1.7), door); for (let i = 0; i < 5; i++) at(ballM(0.07, '#ffffff'), x + 0.32 * Math.cos(i * 1.3), 0.98 + 0.06 * (i % 2), z + 0.2 + 0.1 * Math.sin(i), door); }
}
export const setDoor = (wall, dr, inn, op) => { DM.wall.color.set(wall); DM.door.color.set(dr); DM.in.color.set(inn); panelG.rotation.y = -1.5 * op; };
// ================================================= 考拉奶奶家
export const gh = G(), photoG = G(gh), photoM = basicM('#ffffff'), duskW = basicM('#ff9f7a'); export const TH = 1.02;
{
  floor(gh, wood(24, 40, 58), 18, 16, 0, 3, 3); at(plane(18, 10, std('#ffffff', { map: rep(canvasTex(128, 128, g => { g.fillStyle = '#ffd59a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffc27e'; for (const [x, y] of [[32, 32], [96, 96]]) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + 11 * Math.cos(i * 1.257), y + 11 * Math.sin(i * 1.257), 8, 0, 7); g.fill(); } }), 14, 8) })), 0, 5, -2.4, gh); at(box(18, 1.3, 0.1, '#e88a6a', 0.02), 0, 0.65, -2.34, gh); at(box(18, 0.12, 0.16, '#fff6ea', 0.02), 0, 1.33, -2.3, gh);
  // 墙上的相框: 两只考拉 + 一束玫瑰
  photoG.position.set(0, 3.55, -2.26); at(box(1.75, 1.75, 0.12, '#b8743c', 0.05), 0, 0, 0, photoG); at(box(1.55, 1.55, 0.05, '#fffaf0', 0.02), 0, 0, 0.06, photoG); at(new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.34), photoM), 0, 0, 0.095, photoG);
  // 窗 (傍晚)
  at(box(1.7, 2.1, 0.12, '#fff6ea', 0.04), 2.2, 3.4, -2.32, gh); at(plane(1.46, 1.86, duskW), 2.2, 3.4, -2.25, gh); at(ballM(0.3, basicM('#fff0b8')), 2.3, 3.1, -2.5, gh).scale.z = 0.1; for (const k of [-1, 1]) at(box(0.42, 2.4, 0.16, '#ff8fa6', 0.08), 2.2 + k * 0.85, 3.35, -2.12, gh); at(box(0.07, 1.9, 0.06, '#fff6ea', 0.01), 2.2, 3.4, -2.2, gh);
  at(cyl(0.05, 3.0, '#8a5a30', 14), -2.15, 1.5, -1.6, gh); at(cyl(0.36, 0.7, basicM('#ffe2a0'), 32, 0.62), -2.15, 3.2, -1.6, gh);
}
export const tableH = G(gh); { at(cyl(1.55, 0.1, '#ffffff', 56), 0, TH - 0.05, 0, tableH); const c = at(cyl(1.54, 0.42, '#ff9fb2', 56, 1.62), 0, TH - 0.28, 0, tableH); void c; at(cyl(0.18, 0.7, '#a86a3c', 20, 0.3), 0, 0.35, 0, tableH); tableH.position.set(0, 0, 0.55); }
// ================================================= 摊开的卡片 (俯拍)
export const cardsG = G(), cardsA = []; { const m = plane(12, 14, std('#ffffff', { map: rep(wood(24, 38, 60), 3, 3.5) })); m.rotation.x = -Math.PI / 2; cardsG.add(m); for (let i = 0; i < 9; i++) { const c = F.cardM(i), g = new THREE.Group(); g.add(c); at(g, ((i % 3) - 1) * 1.06, 0.03 + 0.002 * i, -1.0 + Math.floor(i / 3) * 0.82, cardsG); g.rotation.y = [0.02, -0.03, 0.02, -0.02, 0.03, -0.06, 0.08, -0.09, 0.07][i]; cardsA.push(g); } }
// ================================================= 打烊后的咖啡店 (Steve 写卡片)
export const cafe = G();
{
  floor(cafe, tiles(18, 40, 46, 2), 18, 16, 0, 3, 2.4); at(plane(18, 10, std('#4a8a7a')), 0, 5, -2.4, cafe); at(box(18, 1.4, 0.1, '#8a5a3a', 0.02), 0, 0.7, -2.34, cafe); at(box(4.4, 0.12, 1.5, '#d99a5c', 0.04), 0, 1.02, 0.75, cafe); at(box(4.2, 0.95, 0.12, '#b8743c', 0.03), 0, 0.48, 1.35, cafe);
  for (const y of [2.9, 3.9]) { at(box(5.2, 0.1, 0.6, '#c98a4a', 0.02), 0, y, -2.0, cafe); for (let i = 0; i < 8; i++) at(cyl(0.17, 0.28, ['#ffffff', '#ffd23a', '#ff8fa6', '#5ab0ee'][(i + (y > 3 ? 1 : 0)) % 4], 20, 0.13), -2.1 + i * 0.6, y + 0.2, -1.95, cafe); }
  at(label(460, 120, 2.3, 0.6, (g, w, h) => { g.fillStyle = '#2d3a34'; g.fillRect(0, 0, w, h); zh(g, '已打烊 CLOSED', w / 2, 80, 58, '#ffe7a6'); }), 0, 5.0, -2.3, cafe); at(cyl(0.02, 2.2, '#3a2a30', 8), 0.95, 5.6, 0.2, cafe); at(cyl(0.1, 0.36, '#e8455f', 28, 0.45), 0.95, 4.4, 0.2, cafe); at(ballM(0.16, basicM('#fff3c4')), 0.95, 4.2, 0.2, cafe);
}
export const pinkG = G(); { const m = plane(40, 40, std('#ff9fb6')); at(m, 0, 0, -6, pinkG); }
[shop, street, door, gh, cardsG, cafe, pinkG].forEach(g => g.visible = false); void INK;
