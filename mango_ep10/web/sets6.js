// 第六集布景: 商场大门 (卷帘门 + 玻璃门)、员工通道、退货台、合租屋洗衣房; 咖啡店门牌
import { THREE, scene, lane, label, zh, at, plane, boards, basic, INK, RED } from './engine.js';
import { canvasTex, std, rbox, mesh, box, rng, lerp } from './util.js';
import { stripes } from './cast6.js';
const G = () => { const g = new THREE.Group(); scene.add(g); return g; }, cyl = (r, h, c, n = 28) => mesh(new THREE.CylinderGeometry(r, r, h, n), typeof c === 'string' ? std(c) : c);
const tile = (a, b, n, rx, ry, w, d) => { const t = canvasTex(256, 256, g => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 256 / n, y * 256 / n, 256 / n, 256 / n); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); const f = plane(w, d, std('#ffffff', { map: t })); f.rotation.x = -Math.PI / 2; return f; };
const sale = (g, w, h, a, b, bg = '#e0344a', c1 = '#ffe14a', s = 1) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); zh(g, a, w / 2, h * 0.56, h * 0.42 * s, '#ffffff'); zh(g, b, w / 2, h * 0.86, h * 0.2 * s, c1); };
// 货架: 一排排彩色盒子
function shelf(p, x, y, z, w, rows, ry = 0, seed = 1) { const g = new THREE.Group(); at(g, x, y, z, p); g.rotation.y = ry; const r = rng(seed * 91 + 7), cols = ['#5ab0ee', '#ff9fc2', '#ffd23a', '#7ed08a', '#b79ce8', '#ff8a5a', '#fffaf2']; for (let i = 0; i < 9; i++) r(); at(box(w + 0.1, rows * 0.95 + 0.1, 0.08, '#f3dcc6', 0.02), 0, rows * 0.475, -0.36, g); for (let j = 0; j <= rows; j++) at(box(w + 0.1, 0.07, 0.75, '#fff6ea', 0.02), 0, j * 0.95, 0, g); for (let j = 0; j < rows; j++) { let q = -w / 2 + 0.05; while (q < w / 2 - 0.3) { const bw = 0.3 + r() * 0.35, bh = 0.35 + r() * 0.42; at(box(bw, bh, 0.45, cols[Math.floor(r() * 7)], 0.03), q + bw / 2, j * 0.95 + 0.04 + bh / 2, 0.02, g); q += bw + 0.05; } } return g; }

// ------------------------------------------------ 商场大门内 (门在 z=-6, 开口 x -3.6..3.6, 高 4.4)
export const store = G(), shutterG = new THREE.Group(), glassG = new THREE.Group(), banners = [], stand = new THREE.Group(), inside = new THREE.Group(), front = new THREE.Group(); store.add(shutterG, glassG, stand, inside, front); export const DZ = -6;
{
  at(tile('#fbeadb', '#f2b9a6', 4, 7, 9, 28, 36), 0, 0, 2, store); at(plane(60, 30, std('#cfc3c6')), 0, -0.02, -28, store).rotation.x = -Math.PI / 2;
  const wall = '#ff9a86'; for (const k of [-1, 1]) { at(box(6, 9, 0.5, wall, 0.02), k * 6.75, 4.5, DZ, front); at(box(0.55, 4.6, 0.7, '#fff6ea', 0.04), k * 3.95, 2.3, DZ + 0.05, front); }
  at(box(20, 4.8, 0.5, wall, 0.02), 0, 7.0, DZ, front); at(box(8.6, 0.4, 0.8, '#fff6ea', 0.04), 0, 4.7, DZ + 0.05, front);
  at(label(760, 190, 6.8, 1.7, (g, w, h) => { sale(g, w, h, '节礼日大减价', 'BOXING DAY SALE'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); }), 0, 6.15, DZ + 0.28, front);
  for (const k of [-1, 1]) { shelf(front, k * 5.6, 0, DZ + 0.75, 2.3, 4, 0, 3 + k); }
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(); at(p, [-4.6, 4.6, -5.4, 5.4][i], 8.2, [-3, -3, 0.5, 0.5][i], front); at(label(200, 330, 1.25, 2.06, (g, w, h) => { g.fillStyle = i % 2 ? '#ffe14a' : '#e0344a'; g.fillRect(0, 0, w, h); zh(g, '-50%', w / 2, h * 0.42, 74, i % 2 ? '#e0344a' : '#fff'); zh(g, '半价', w / 2, h * 0.72, 74, i % 2 ? '#e0344a' : '#ffe14a'); }, { side: THREE.DoubleSide }), 0, -1.1, 0, p); banners.push(p); }
  // 卷帘门: 整块往上卷 (贴图是横条), 底边一根粗杆
  const st = canvasTex(64, 512, (g, w, h) => { for (let i = 0; i < 26; i++) { const y = i * h / 26, gr = g.createLinearGradient(0, y, 0, y + h / 26); gr.addColorStop(0, '#dfe6f0'); gr.addColorStop(0.7, '#aeb9cc'); gr.addColorStop(1, '#6d7890'); g.fillStyle = gr; g.fillRect(0, y, w, h / 26 + 1); } }); at(plane(7.5, 4.6, std('#ffffff', { map: st, side: THREE.DoubleSide })), 0, 2.3, 0, shutterG); at(box(7.5, 0.2, 0.22, '#5e6880', 0.04), 0, 0.08, 0, shutterG); at(box(0.9, 0.12, 0.14, '#ffd23a', 0.03), 0, 0.1, 0.12, shutterG);
  // 玻璃门 (只有镜头 4 用)
  glassG.position.z = DZ + 0.5; const gm = new THREE.MeshLambertMaterial({ color: '#d8f2ff', transparent: true, opacity: 0.16, depthWrite: false }); for (const x of [-3.7, 0, 3.7]) at(box(0.2, 4.5, 0.16, '#e0344a', 0.03), x, 2.25, 0, glassG); for (const y of [0.1, 4.4]) at(box(7.4, 0.2, 0.16, '#e0344a', 0.03), 0, y, 0, glassG); for (const x of [-1.85, 1.85]) at(plane(3.5, 4.2, gm), x, 2.25, 0, glassG); const sh = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false }); for (const [x, w] of [[-2.7, 0.35], [-2.1, 0.14], [1.3, 0.35], [1.9, 0.14]]) { const m = at(plane(w, 5, sh), x, 2.2, 0.02, glassG); m.rotation.z = -0.35; m.receiveShadow = false; }
  // 门外: 街对面的房子 + 树
  const r = rng(12), cs = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882']; for (let i = 0; i < 9; i++) { const h = 5 + r() * 5; at(box(3.2, h, 2, cs[i % 6], 0.04), -13 + i * 3.3, h / 2, -31, store); for (let j = 0; j < 6; j++) at(box(0.7, 0.8, 0.1, '#fff3c4', 0.02), -13.7 + i * 3.3 + (j % 2) * 1.4, 1.4 + Math.floor(j / 2) * 1.5, -29.95, store); }
  // 展示台
  at(mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.34, 40), std('#e0344a')), 0, 0.17, 0, stand); at(mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.07, 40), std('#ffe14a')), 0, 0.36, 0, stand);
  // 反打方向 (朝店里看): 电器货架 + 招牌, 平时藏起来
  at(box(20, 10, 0.4, '#ffb39c', 0.02), 0, 5, -4.4, inside); for (let i = 0; i < 4; i++) shelf(inside, -4.6 + i * 3.05, 0, -3.8, 2.7, 4, 0, 11 + i); at(label(640, 150, 5.4, 1.27, (g, w, h) => sale(g, w, h, '电器区 半价风扇', 'ELECTRICAL · HALF PRICE FAN', '#2f7fd6', '#ffe14a', 0.95)), 0, 5.1, -4.15, inside); inside.visible = false;
}
// ------------------------------------------------ 员工通道
export const corridor = G();
{
  at(tile('#d6dcea', '#eef2f9', 4, 5, 6, 20, 24), 0, 0, 2, corridor); at(box(16, 9, 0.3, '#8fc7dd', 0.02), 0, 4.5, -3, corridor); at(box(16, 0.22, 0.34, '#ffffff', 0.02), 0, 1.7, -2.98, corridor); at(box(16, 1.6, 0.32, '#5fa5c4', 0.02), 0, 0.8, -2.98, corridor);
  for (let i = 0; i < 4; i++) { at(box(0.85, 3.2, 0.6, ['#ff9fc2', '#ffd23a', '#7ed08a', '#b79ce8'][i], 0.04), -3.7 + i * 0.9, 1.6, -2.5, corridor); for (let j = 0; j < 3; j++) at(box(0.45, 0.05, 0.02, INK, 0.005), -3.7 + i * 0.9, 2.75 - j * 0.13, -2.19, corridor); at(box(0.07, 0.25, 0.06, '#fff', 0.01), -3.42 + i * 0.9, 1.7, -2.18, corridor); }
  at(label(560, 130, 3.6, 0.84, (g, w, h) => { g.fillStyle = '#42263f'; g.fillRect(0, 0, w, h); zh(g, '员工通道 STAFF ONLY', w / 2, 84, 50, '#ffe14a'); }), -0.35, 4.75, -2.8, corridor);
  at(box(2.4, 4.0, 0.12, '#e9eef7', 0.03), 2.6, 2.0, -2.8, corridor); at(box(1.4, 1.1, 0.08, '#cfeaff', 0.03), 2.6, 3.0, -2.72, corridor); at(box(2.2, 0.16, 0.1, '#ffd23a', 0.02), 2.6, 1.5, -2.7, corridor);
  const ck = at(cyl(0.5, 0.1, '#ffffff', 36), 2.6, 5.1, -2.75, corridor); ck.rotation.x = Math.PI / 2; at(box(0.06, 0.4, 0.03, INK, 0.01), 2.6, 5.28, -2.68, corridor); const hh = at(box(0.07, 0.28, 0.03, '#e0344a', 0.01), 2.52, 5.0, -2.67, corridor); hh.rotation.z = -0.55;
}
// ------------------------------------------------ 退货台: 左边柜台, 右边一条长长的队伍通道
export const returnsS = G(), closeG = new THREE.Group(), counterB = new THREE.Group(); returnsS.add(closeG, counterB); export const policy = new THREE.Group(), heap = new THREE.Group(); counterB.add(heap);
{
  at(tile('#fbeadb', '#f2b9a6', 4, 8, 14, 32, 56), 0, 0, -16, returnsS); at(box(7.6, 9, 0.3, '#ffb39c', 0.02), -3.7, 4.5, -2.4, returnsS); at(box(0.3, 9, 40, '#ffc9a8', 0.02), 0.05, 4.5, -22.3, returnsS); at(box(0.3, 9, 60, '#9ed6c4', 0.02), 6.6, 4.5, -20, returnsS); at(box(9, 9, 0.3, '#ffd9b8', 0.02), 3, 4.5, -42, returnsS);
  shelf(returnsS, -3.0, 0, -1.95, 5.4, 3, 0, 21);
  at(label(560, 170, 4.0, 1.21, (g, w, h) => { sale(g, w, h, '退货台', 'RETURNS', '#2f7fd6'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); }), -0.98, 4.4, -2.2, returnsS).scale.setScalar(0.48);
  for (let i = 0; i < 7; i++) { shelf(returnsS, 6.1, 0, -3 - i * 5, 4.2, 3, -Math.PI / 2, 31 + i); at(label(420, 130, 3, 0.93, (g, w, h) => sale(g, w, h, i % 2 ? '半价 SALE' : '排队 QUEUE', i % 2 ? '-50%' : '← 退货 RETURNS', i % 2 ? '#e0344a' : '#8464c4')), 3.4, 6.4, -4 - i * 6, returnsS); }
  at(box(4.4, 1.12, 1.0, '#e0344a', 0.05), -2.1, 0.56, 1.2, counterB); at(box(4.6, 0.1, 1.15, '#fff6ea', 0.03), -2.1, 1.16, 1.2, counterB); for (let i = 0; i < 6; i++) at(box(0.36, 0.9, 0.04, '#fffaf2', 0.01), -3.95 + i * 0.74, 0.55, 1.71, counterB);
  const sg = policy; at(sg, -3.35, 1.2, 1.35, counterB); sg.rotation.y = 0.12; at(box(1.0, 1.0, 0.06, '#8464c4', 0.03), 0, 0.55, 0, sg); at(label(270, 260, 0.92, 0.89, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); zh(g, '退货政策', w / 2, 54, 46, '#e0344a'); zh(g, 'RETURNS', w / 2, 92, 32, INK); zh(g, '改变主意', w / 2, 146, 42, INK); zh(g, '凭小票可退', w / 2, 194, 42, INK); zh(g, 'with receipt', w / 2, 232, 30, '#8464c4'); }), 0, 0.55, 0.035, sg);
  // 柜台上的退货堆
  const r = rng(77); for (let i = 0; i < 9; i++) { const m = i % 3 === 1 ? new THREE.MeshLambertMaterial({ map: stripes }) : ['#5ab0ee', '#ffd23a', '#7ed08a', '#ff9fc2'][i % 4]; const w = 0.42 + r() * 0.2; const b = at(box(w, 0.32, 0.42, m, 0.03), -4.25 + (i % 3) * 0.1 - 0.05, 1.37 + Math.floor(i) * 0.33, 1.0, heap); b.rotation.y = (r() - 0.5) * 0.5; }
}
// ------------------------------------------------ 合租屋洗衣房 (夜)
export const laundry = G(), washer = new THREE.Group(), homeBox = new THREE.Group(), doorway = new THREE.Group(), rosterP = new THREE.Group(); export let drum; const winM = new THREE.MeshBasicMaterial({ color: '#27315f' }), nightG = new THREE.Group(); export const setDay = d => { nightG.visible = !d; winM.color.set(d ? '#8fd6ff' : '#27315f'); };
{
  at(tile('#b98a6a', '#c99a78', 4, 5, 5, 20, 20), 0, 0, 3, laundry); const w = plane(16, 9, std('#ffffff', { map: boards('#8fb8c9', '#7aa5b8', 9) })); at(w, 0, 4.5, -1.9, laundry); at(box(16, 0.25, 0.1, '#fff6ea', 0.02), 0, 0.12, -1.83, laundry);
  at(washer, -1.95, 0, -0.95, laundry); at(box(1.7, 1.95, 1.4, '#f7f7fb', 0.08), 0, 0.98, 0, washer); at(box(1.6, 0.3, 0.05, '#cfd8e8', 0.02), 0, 1.72, 0.7, washer); drum = at(mesh(new THREE.TorusGeometry(0.48, 0.08, 12, 40), std('#9aa8c0')), 0, 0.85, 0.72, washer); const dg = at(cyl(0.44, 0.05, '#3a4a68', 36), 0, 0.85, 0.7, washer); dg.rotation.x = Math.PI / 2; for (const [x, c] of [[-0.6, '#ffd23a'], [-0.35, '#7ed08a'], [0.55, '#e8588a']]) { const k = at(cyl(0.08, 0.05, c, 16), x, 1.72, 0.74, washer); k.rotation.x = Math.PI / 2; } at(box(0.4, 0.55, 0.3, '#ff8a5a', 0.05), -0.4, 2.23, -0.1, washer); at(box(0.32, 0.45, 0.3, '#5ab0ee', 0.05), 0.1, 2.18, -0.1, washer);
  at(box(2.4, 0.1, 0.5, '#c98b5a', 0.02), -1.9, 3.6, -1.6, laundry); [['#ffd23a', 0.5], ['#ff9fc2', 0.7], ['#7ed08a', 0.45], ['#b79ce8', 0.6]].forEach(([c, h], i) => at(box(0.38, h, 0.32, c, 0.04), -2.8 + i * 0.55, 3.65 + h / 2, -1.6, laundry));
  // 夜窗 + 月亮
  at(box(1.9, 1.9, 0.12, '#fff6ea', 0.03), 0.65, 4.2, -1.86, laundry); at(plane(1.65, 1.65, winM), 0.65, 4.2, -1.78, laundry); laundry.add(nightG); const mn = at(mesh(new THREE.CircleGeometry(0.28, 30), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), false, false), 0.95, 4.5, -1.76, nightG); for (let i = 0; i < 6; i++) at(mesh(new THREE.CircleGeometry(0.025, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), false, false), 0.05 + (i * 0.37) % 1.2, 3.6 + (i * 0.53) % 1.2, -1.75, nightG); for (const [a, b] of [[0.07, 1.7], [1.7, 0.07]]) at(box(a, b, 0.05, '#fff6ea', 0.01), 0.65, 4.2, -1.74, laundry);
  // 纸箱: 前面矮一截, 能露出脚
  const cd = '#e2bd8c', c2 = '#cfa26e'; laundry.add(homeBox); at(box(1.9, 0.08, 1.5, cd, 0.02), 0, 0.05, 0, homeBox); at(box(0.07, 0.95, 1.5, cd, 0.02), -0.95, 0.5, 0, homeBox); at(box(0.07, 0.95, 1.5, cd, 0.02), 0.95, 0.5, 0, homeBox); at(box(1.9, 1.15, 0.07, c2, 0.02), 0, 0.58, -0.75, homeBox); at(box(1.9, 0.5, 0.07, cd, 0.02), 0, 0.28, 0.75, homeBox); at(box(1.7, 0.34, 1.3, '#ff9fc2', 0.12), 0, 0.2, 0, homeBox); at(label(300, 74, 1.2, 0.3, (g, W, H) => { g.fillStyle = cd; g.fillRect(0, 0, W, H); zh(g, '芒果的家 HOME', W / 2, 50, 38, '#7a3f22'); }), 0, 0.28, 0.79, homeBox);
  // 门框 + 黑乎乎的走廊 (室友从这里探头)
  laundry.add(doorway); doorway.position.set(3.3, 0, -1.75); at(box(2.4, 5.4, 0.1, '#5a3f66', 0.02), 0, 2.7, 0, doorway); at(box(0.3, 5.6, 0.36, '#fff6ea', 0.03), -1.3, 2.8, 0.1, doorway); at(box(0.3, 5.6, 0.36, '#fff6ea', 0.03), 1.3, 2.8, 0.1, doorway); at(box(2.9, 0.3, 0.36, '#fff6ea', 0.03), 0, 5.5, 0.1, doorway);
}
// 塑封值班表 (贴在风扇上的小卡)
export const NAMES6 = [['第1晚', '芒果', 'Mango'], ['第2晚', '无毛猫', 'Sphynx'], ['第3晚', '三花', 'Calico'], ['第4晚', '黑猫博士', 'Dr Black'], ['第5晚', '暹罗A', 'Siamese A'], ['第6晚', '暹罗B', 'Siamese B'], ['第7晚', '二房东', 'Landlord']];
export function rosterDraw(g, w, h) { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5f8a6b'; g.fillRect(0, 0, w, h * 0.16); zh(g, '风扇值班表', w / 2, h * 0.115, h * 0.085, '#fff'); NAMES6.forEach(([a, b], i) => { const y = h * (0.255 + i * 0.112); if (i === 0) { g.fillStyle = '#ffe14a'; g.fillRect(w * 0.04, y - h * 0.075, w * 0.92, h * 0.1); } zh(g, `${a}  ${b}`, w / 2, y, h * 0.066, i ? INK : '#e0344a'); }); }
{ at(box(0.72, 0.9, 0.02, '#e8f6ff', 0.02), 0, 0, 0, rosterP); at(label(240, 300, 0.64, 0.8, rosterDraw), 0, 0, 0.015, rosterP); scene.add(rosterP); }
// ------------------------------------------------ 咖啡店门牌 (巷子里那扇门)
export const doorSign = new THREE.Group(); lane.add(doorSign); { at(box(1.5, 1.0, 0.05, '#fffaf2', 0.04), 0, 0, 0, doorSign); at(label(420, 270, 1.42, 0.91, (g, w, h) => { g.fillStyle = '#e0344a'; g.fillRect(0, 0, w, h); zh(g, '节礼日休息', w / 2, 82, 66, '#fff'); zh(g, 'CLOSED BOXING DAY', w / 2, 126, 34, '#ffe14a'); g.fillStyle = '#fffaf2'; g.fillRect(16, 150, w - 32, 104); zh(g, '27日照常营业', w / 2, 200, 48, INK); zh(g, 'OPEN 27 DEC', w / 2, 240, 32, '#2f8f62'); }), 0, 0, 0.03, doorSign); const bk = at(label(420, 270, 1.42, 0.91, (g, w, h) => { g.fillStyle = '#2f8f62'; g.fillRect(0, 0, w, h); zh(g, '营业中', w / 2, 140, 96, '#fff'); zh(g, 'OPEN', w / 2, 220, 60, '#ffe14a'); }), 0, 0, -0.03, doorSign); bk.rotation.y = Math.PI; }
