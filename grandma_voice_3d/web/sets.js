// 布景: 现在的厨房 (原点) / 客厅 (x=-30) / 四十多年前的厨房 (x=30). 单位米, 圆润几何.
// 灶台在 z 0.32..0.92, 人站在它后面朝 +z (镜头那边), 所以能看见脸.
import * as THREE from 'three';
import { rbox, canvasTex, rng } from './util.js';
import { mat } from './human.js';
const PI = Math.PI;
export const add = (g, geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; g.add(o); return o; };
export const cyl = (r, h, r2 = r, s = 24) => new THREE.CylinderGeometry(r, r2, h, s);

// 房间壳: 单面墙 (只从里面看得见)
export function shell(g, x0, x1, z0, z1, h, wall, low, floorTex) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const fl = add(g, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }), cx, 0, cz, false); fl.rotation.x = -PI / 2;
  const ce = add(g, new THREE.PlaneGeometry(w, d), '#f4efe8', cx, h, cz, false); ce.rotation.x = PI / 2;
  for (const [ww, x, z, ry] of [[w, cx, z0, 0], [w, cx, z1, PI], [d, x0, cz, PI / 2], [d, x1, cz, -PI / 2]]) {
    const n = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    const p = add(g, new THREE.PlaneGeometry(ww, h), wall, x, h / 2, z, false); p.rotation.y = ry;
    const q = add(g, new THREE.PlaneGeometry(ww, 1.05), low, x + n.x * 0.006, 0.525, z + n.z * 0.006, false); q.rotation.y = ry;
    if (z === z1) continue; const s = add(g, rbox(ww, 0.05, 0.03, 0.01), '#ffffff', x + n.x * 0.012, 1.06, z + n.z * 0.012, false); s.rotation.y = ry;
  }
}
export const tile = (a, b, n) => { const t = canvasTex(512, 512, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = 'rgba(90,70,90,0.12)'; g.strokeRect(i * 128, j * 128, 128, 128); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };
export const wood = (n) => { const t = canvasTex(512, 512, (g) => { const r = rng(5); for (let i = 0; i < 8; i++) { g.fillStyle = ['#c68a58', '#bd8050', '#cf9564'][i % 3]; g.fillRect(i * 64, 0, 64, 512); g.strokeStyle = 'rgba(80,40,20,0.35)'; g.strokeRect(i * 64, 0, 64, 512); for (let k = 0; k < 8; k++) { g.strokeStyle = 'rgba(100,55,25,0.16)'; const x = i * 64 + r() * 60; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + r() * 6, 512); g.stroke(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };

// 墙上的窗 (x = 墙, 朝 -x) + 两片窗帘
function windowX(g, x, y, z, w, h, curtain) {
  const tex = canvasTex(512, 512, () => {}); const pane = add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), x - 0.01, y, z, false); pane.rotation.y = -PI / 2;
  for (const [a, b, dy, dz] of [[0.05, w + 0.1, h / 2, 0], [0.05, w + 0.1, -h / 2, 0], [0.035, w, 0, 0]]) add(g, rbox(0.05, a, b, 0.01), '#ffffff', x - 0.03, y + dy, z + dz, false);
  for (const dz of [-w / 2, 0, w / 2]) add(g, rbox(0.05, h, 0.045, 0.01), '#ffffff', x - 0.03, y, z + dz, false);
  const cs = [-1, 1].map(s => { const geo = new THREE.PlaneGeometry(0.5, h + 0.35, 40, 12); const m = add(g, geo, new THREE.MeshStandardMaterial({ color: curtain, side: THREE.DoubleSide, roughness: 0.95 }), x - 0.12, y, z + s * (w / 2 + 0.1), true); m.rotation.y = -PI / 2; m.userData.base = geo.attributes.position.array.slice(); return m; });
  return { tex, sway(t) { for (const m of cs) { const p = m.geometry.attributes.position, b = m.userData.base; for (let i = 0; i < p.count; i++) { const X = b[i * 3], Y = b[i * 3 + 1], k = 0.5 - Y / (h + 0.35); p.setZ(i, 0.035 * Math.sin(X * 50) + 0.04 * k * Math.sin(t * 0.9 + X * 6 + m.position.z)); } p.needsUpdate = true; m.geometry.computeVertexNormals(); } } };
}
export function drawSky(tex, mode, t) {
  const g = tex.userData.g, w = 512, h = 512, r = rng(4), gr = g.createLinearGradient(0, 0, 0, h);
  const C = { night: ['#0e1638', '#39407c'], predawn: ['#22305f', '#8d86b4'], dawn: ['#7f9fd6', '#ffc9a8'], morning: ['#a9d3f7', '#fff0d6'], rain: ['#141b38', '#3a4468'], snow: ['#1c2550', '#5b6698'] }[mode];
  gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const dark = ['night', 'rain', 'snow', 'predawn'].includes(mode);
  if (mode === 'night') { for (let i = 0; i < 34; i++) { g.fillStyle = `rgba(255,255,230,${0.25 + 0.6 * Math.abs(Math.sin(t * 0.9 + i))})`; g.fillRect(r() * w, r() * 230, 3, 3); } g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(350, 110, 34, 0, 7); g.fill(); }
  if (mode === 'dawn' || mode === 'morning') { const s = g.createRadialGradient(150, 360, 10, 150, 360, 220); s.addColorStop(0, 'rgba(255,244,214,1)'); s.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
  for (let x = 0; x < w; x += 58) { const bh = 90 + r() * 170; g.fillStyle = dark ? ['#20244c', '#282a58', '#1f2b50'][(x / 58) % 3 | 0] : ['#c9a3bd', '#a9abd2', '#dcb3a8'][(x / 58) % 3 | 0]; g.fillRect(x, h - bh, 54, bh);
    for (let wy = h - bh + 16; wy < h - 10; wy += 30) for (let wx = x + 7; wx < x + 46; wx += 15) { const on = r() < (mode === 'night' ? 0.12 : 0.25); if (dark && on) { g.fillStyle = '#ffd98a'; g.fillRect(wx, wy, 8, 13); } } }
  const q = rng(9);
  if (mode === 'rain') { g.strokeStyle = 'rgba(200,220,255,0.5)'; g.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = q() * w, y = (q() * h + t * 700) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 26); g.stroke(); } }
  if (mode === 'snow') { g.fillStyle = '#ffffff'; for (let i = 0; i < 80; i++) { const x = (q() * w + 20 * Math.sin(t + i)) % w, y = (q() * h + t * 50) % h; g.beginPath(); g.arc(x, y, 2 + q() * 4, 0, 7); g.fill(); } }
  tex.needsUpdate = true;
}


export const glow = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k });
function doorway(g, x, z, marks) {   // 后墙上的门洞 + 门框 (门框上刻着女儿的身高)
  add(g, new THREE.PlaneGeometry(0.86, 1.98), '#4a3a4e', x, 0.99, z + 0.012, false);
  for (const s of [-1, 1]) add(g, rbox(0.09, 2.04, 0.07, 0.015), '#c98f5c', x + s * 0.46, 1.02, z + 0.03); add(g, rbox(1.02, 0.09, 0.07, 0.015), '#c98f5c', x, 2.05, z + 0.03);
  if (marks) for (let i = 0; i < 6; i++) add(g, rbox(0.05, 0.008, 0.006, 0.002), '#fff6e4', x + 0.455, 0.7 + i * 0.13 - i * i * 0.006, z + 0.068, false);
}
export function buildKitchen(scene, X, old) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  const Z0 = -2.3, wallC = old ? '#f3dfb4' : '#fdf1dc', low = old ? '#9cc3a2' : '#a8cfe6', wd = old ? '#b9824f' : '#fff3e2', top = old ? '#cfa070' : '#f7ede2';
  shell(g, -2.1, 2.1, Z0, 1.0, 2.7, wallC, low, old ? tile('#d9b48e', '#cfa57d', 2) : wood(2));
  const win = windowX(g, 2.09, 1.6, -0.9, 1.5, 1.25, old ? '#e78f7a' : '#ffc27a');
  doorway(g, -1.35, Z0, true);
  // 后墙: 碗柜 + 挂架 + 日历
  add(g, rbox(1.5, 0.85, 0.42, 0.03), wd, 0.55, 0.43, Z0 + 0.22); for (const x of [0.18, 0.92]) { add(g, rbox(0.68, 0.7, 0.02, 0.015), old ? '#c8935f' : '#ffe2c4', x, 0.43, Z0 + 0.435); add(g, new THREE.SphereGeometry(0.018, 14, 10), old ? '#6a4a34' : '#e08a5c', x + (x < 0.5 ? 0.28 : -0.28), 0.5, Z0 + 0.455); }
  add(g, rbox(1.56, 0.05, 0.46, 0.015), top, 0.55, 0.875, Z0 + 0.23);
  add(g, rbox(1.4, 0.035, 0.22, 0.01), old ? '#a9713f' : '#d99b66', 0.5, 1.92, Z0 + 0.12); const r = rng(old ? 4 : 9);
  for (let i = 0; i < 7; i++) { const h = 0.11 + r() * 0.1, q = 0.04 + r() * 0.02, x = -0.08 + i * 0.19; add(g, cyl(q, h), ['#ef8f7f', '#7cc0b0', '#ffd27a', '#8fb4e3', '#fff6ea'][(i + (old ? 2 : 0)) % 5], x, 1.94 + h / 2, Z0 + 0.12); add(g, cyl(q * 0.85, 0.025), '#a8643c', x, 1.95 + h, Z0 + 0.12); }
  if (!old) { add(g, rbox(0.42, 0.3, 0.32, 0.05), '#f4f4f2', 0.95, 1.05, Z0 + 0.24); add(g, rbox(0.26, 0.2, 0.01, 0.01), '#5d6478', 0.9, 1.05, Z0 + 0.405);
    add(g, rbox(0.62, 1.75, 0.6, 0.06), '#bfe0d8', 1.72, 0.875, Z0 + 0.34); add(g, rbox(0.6, 0.012, 0.01, 0.003), '#8fb8ae', 1.72, 1.12, Z0 + 0.645); for (const y of [0.95, 1.3]) add(g, rbox(0.025, 0.2, 0.03, 0.01), '#ffffff', 1.5, y, Z0 + 0.655); for (const [x, y, c] of [[1.75, 1.45, '#ff9f9a'], [1.86, 1.36, '#ffd86a'], [1.66, 1.33, '#8fb4e3']]) add(g, rbox(0.07, 0.07, 0.01, 0.01), c, x, y, Z0 + 0.65);
  } else { add(g, new THREE.CapsuleGeometry(0.09, 0.16, 8, 20), '#d9534a', 0.95, 1.07, Z0 + 0.24); add(g, cyl(0.05, 0.06), '#f3e6cf', 0.95, 1.26, Z0 + 0.24); for (let i = 0; i < 5; i++) { const c = add(g, new THREE.CapsuleGeometry(0.02, 0.1, 6, 10), i % 2 ? '#d9433a' : '#c8352f', 1.35 + (i % 2) * 0.03, 1.95 - i * 0.09, Z0 + 0.04); c.rotation.z = (i % 2 ? 1 : -1) * 0.5; } }
  const cal = canvasTex(200, 260, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 200, 260); c.fillStyle = '#e06a5a'; c.fillRect(0, 0, 200, 62); c.fillStyle = '#4a3040'; for (let i = 0; i < 28; i++) c.fillRect(20 + (i % 7) * 24, 90 + (i / 7 | 0) * 38, 11, 11); }); add(g, new THREE.PlaneGeometry(0.24, 0.31), new THREE.MeshStandardMaterial({ map: cal }), -0.6, 1.6, Z0 + 0.015, false);
  // 灶台 (正面朝镜头)
  const C = new THREE.Group(); g.add(C);
  add(C, rbox(3.3, 0.74, 0.56, 0.02), wd, 0, 0.38, 0.62); add(C, rbox(3.4, 0.05, 0.66, 0.018), top, 0, 0.775, 0.62);
  for (let i = 0; i < 5; i++) { const x = -1.3 + i * 0.65; add(C, rbox(0.6, 0.6, 0.02, 0.02), old ? '#c8935f' : '#ffe6c8', x, 0.38, 0.905); add(C, new THREE.CapsuleGeometry(0.01, 0.1, 5, 10), old ? '#6a4a34' : '#e08a5c', x, 0.6, 0.925).rotation.z = PI / 2; }
  // 水池: 盆 + 龙头
  const bs = add(C, new THREE.LatheGeometry([[0.001, 0], [0.13, 0], [0.19, 0.09], [0.2, 0.095], [0.185, 0.085], [0.125, 0.012], [0.001, 0.012]].map(p => new THREE.Vector2(...p)), 40), new THREE.MeshStandardMaterial({ color: old ? '#fdf6ec' : '#9fd0e6', roughness: 0.35, side: THREE.DoubleSide }), -0.95, 0.8, 0.6);
  add(C, new THREE.CircleGeometry(0.17, 32), new THREE.MeshStandardMaterial({ color: '#bfe6f2', roughness: 0.1, transparent: true, opacity: 0.8 }), -0.95, 0.865, 0.6, false).rotation.x = -PI / 2;
  // 案板
  add(C, rbox(0.42, 0.03, 0.28, 0.02), '#dca56c', -0.12, 0.815, 0.62);
  // 灶 + 锅
  add(C, rbox(0.52, 0.05, 0.44, 0.02), old ? '#7a6a66' : '#5b6072', 0.66, 0.82, 0.62); add(C, new THREE.TorusGeometry(0.1, 0.012, 8, 28), '#3c3f4c', 0.66, 0.862, 0.62).rotation.x = PI / 2;
  add(C, new THREE.LatheGeometry([[0.001, 0], [0.08, 0.008], [0.16, 0.05], [0.2, 0.1], [0.206, 0.1], [0.165, 0.046], [0.08, 0.0], [0.001, -0.006]].map(p => new THREE.Vector2(...p)), 44), new THREE.MeshStandardMaterial({ color: '#4a4a56', roughness: 0.45, side: THREE.DoubleSide }), 0.66, 0.872, 0.62);
  add(C, new THREE.CapsuleGeometry(0.014, 0.13, 6, 12), '#8a5a3a', 0.94, 0.98, 0.56).rotation.z = PI / 2 - 0.25;
  const fire = []; for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, f = add(C, new THREE.ConeGeometry(0.012, 0.04, 8), new THREE.MeshBasicMaterial({ color: old ? '#ff9a3a' : '#6fb4ff', transparent: true, opacity: 0.8 }), 0.66 + 0.085 * Math.cos(a), 0.872, 0.62 + 0.085 * Math.sin(a), false); fire.push(f); }
  const food = []; for (let i = 0; i < 26; i++) { const c = ['#f4c64a', '#ef6a4c', '#6fbf5e', '#f4c64a'][i % 4], f = add(C, rbox(0.045, 0.022, 0.035, 0.01), c, 0, 0, 0); f.userData = { a: r() * 6.3, q: 0.03 + r() * 0.09, h: r() }; food.push(f); }
  // 调料瓶
  [['#a8432f', 0.2], ['#e8b84a', 0.17], ['#fff', 0.09]].forEach(([c, h], i) => { add(C, cyl(0.03, h), c, 1.12 + i * 0.09, 0.8 + h / 2, 0.5); add(C, cyl(0.014, 0.05), '#e06a5a', 1.12 + i * 0.09, 0.82 + h, 0.5); });
  return { g, C, win, tick(t, stir = 1) { win.sway(t); fire.forEach((f, i) => { f.scale.y = 1 + 0.5 * Math.sin(t * 21 + i * 2); }); food.forEach((f, i) => { const { a, q, h } = f.userData, A = a + 0.5 * stir * Math.sin(t * 3 + h * 5); f.position.set(0.66 + q * Math.cos(A), 0.905 + q * 0.28 + 0.035 * stir * Math.max(0, Math.sin(t * 6 + h * 9)) * h, 0.62 + q * Math.sin(A)); f.rotation.set(t * stir * h * 3, a, 0); }); } };
}

export function buildLiving(scene, X) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g); const Z0 = -1.7;
  shell(g, -2.2, 2.2, Z0, 3.6, 2.7, '#f3d9c0', '#d9a58c', wood(2));
  // 沙发
  const so = '#e0a07e', S = new THREE.Group(); S.position.set(-1.25, 0, -0.35); g.add(S);
  add(S, rbox(1.7, 0.24, 0.72, 0.09), so, 0, 0.2, 0); add(S, rbox(1.7, 0.6, 0.2, 0.09), so, 0, 0.55, -0.34); for (const x of [-0.42, 0.42]) add(S, rbox(0.8, 0.12, 0.6, 0.055), '#efb796', x, 0.34, 0.06); for (const x of [-0.88, 0.88]) add(S, rbox(0.2, 0.5, 0.74, 0.09), so, x, 0.32, 0);
  const pl = add(S, rbox(0.34, 0.34, 0.12, 0.06), '#fff0d8', -0.62, 0.56, -0.14); pl.rotation.set(-0.25, 0.2, 0.1);
  // 茶几 + 杯子 + 遥控器
  add(g, rbox(1.1, 0.045, 0.5, 0.02), '#b97a48', -1.3, 0.36, 0.72); for (const x of [-1.77, -0.83]) for (const z of [0.54, 0.9]) add(g, cyl(0.018, 0.34), '#9a6238', x, 0.17, z); add(g, cyl(0.034, 0.08, 0.028), '#fffaf0', -1.2, 0.42, 0.72);
  // 落地灯
  add(g, cyl(0.13, 0.03), '#8a5a3a', -1.5, 0.015, -0.6); add(g, cyl(0.013, 1.35), '#8a5a3a', -1.5, 0.69, -0.6); const shM = new THREE.MeshStandardMaterial({ color: '#ffe8bd', emissive: '#ffbe6a', emissiveIntensity: 1, side: THREE.DoubleSide }); add(g, new THREE.CylinderGeometry(0.13, 0.22, 0.26, 36, 1, true), shM, -1.5, 1.42, -0.6, false);
  // 吊灯
  add(g, cyl(0.006, 0.4), '#8a5a3a', -0.25, 2.5, 0.3); const ceM = glow('#fff0cf', 1); const cb = add(g, new THREE.SphereGeometry(0.17, 28, 20), ceM, -0.25, 2.25, 0.3, false); cb.scale.y = 0.7;
  // 夜窗
  const sky = canvasTex(512, 512, () => {}); add(g, new THREE.PlaneGeometry(0.95, 1.0), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), -1.2, 1.55, Z0 + 0.012, false); for (const x of [-1.68, -1.2, -0.72]) add(g, rbox(0.05, 1.05, 0.05, 0.01), '#fff6ea', x, 1.55, Z0 + 0.03, false); for (const y of [1.03, 2.07]) add(g, rbox(1.02, 0.05, 0.06, 0.01), '#fff6ea', -1.2, y, Z0 + 0.03, false);
  // 全家福
  const ph = canvasTex(320, 240, (x) => { x.fillStyle = '#ffe9c4'; x.fillRect(0, 0, 320, 240); const who = (cx, cy, s, h, b) => { x.fillStyle = b; x.beginPath(); x.ellipse(cx, cy + 95 * s, 48 * s, 62 * s, 0, 0, 7); x.fill(); x.fillStyle = h; x.beginPath(); x.arc(cx, cy - 4 * s, 37 * s, 0, 7); x.fill(); x.fillStyle = '#fbdcc8'; x.beginPath(); x.arc(cx, cy + 6 * s, 30 * s, 0, 7); x.fill(); }; who(125, 105, 1, '#33211c', '#ef8f9f'); who(215, 150, 0.72, '#4a2e24', '#ffd25e'); });
  add(g, rbox(0.52, 0.4, 0.025, 0.012), '#a9713f', -0.05, 1.6, Z0 + 0.02); add(g, new THREE.PlaneGeometry(0.45, 0.335), new THREE.MeshStandardMaterial({ map: ph }), -0.05, 1.6, Z0 + 0.036, false);
  // 通厨房的门: 门洞里是亮的, 门扇可以关
  const DX = 1.05, kit = canvasTex(256, 512, (c) => { const q = c.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#ffe9bf'); q.addColorStop(0.6, '#ffcf8c'); q.addColorStop(1, '#d9905c'); c.fillStyle = q; c.fillRect(0, 0, 256, 512); c.fillStyle = 'rgba(200,110,70,0.35)'; c.fillRect(20, 300, 216, 160); c.fillRect(40, 110, 130, 12); for (let i = 0; i < 4; i++) c.fillRect(48 + i * 30, 74, 18, 36); });
  const inM = new THREE.MeshBasicMaterial({ map: kit, toneMapped: false }); add(g, new THREE.PlaneGeometry(0.84, 1.98), inM, DX, 0.99, Z0 + 0.012, false);
  for (const s of [-1, 1]) add(g, rbox(0.09, 2.04, 0.08, 0.015), '#c98f5c', DX + s * 0.46, 1.02, Z0 + 0.04); add(g, rbox(1.02, 0.09, 0.08, 0.015), '#c98f5c', DX, 2.05, Z0 + 0.04);
  const hinge = new THREE.Group(); hinge.position.set(DX + 0.42, 0, Z0 + 0.05); g.add(hinge); add(hinge, rbox(0.84, 1.98, 0.04, 0.012), '#dba775', -0.42, 0.99, 0); for (const y of [0.55, 1.4]) add(hinge, rbox(0.6, 0.62, 0.02, 0.02), '#e8bb8c', -0.42, y, 0.018); add(hinge, new THREE.SphereGeometry(0.03, 16, 12), '#e8c46a', -0.77, 1.0, 0.045);
  return { g, sky, shM, ceM, inM, DX, door(k) { hinge.rotation.y = 1.75 * k; } };
}

// ------------------------------------------------------------------ 道具
export function chairGeo(c = '#e39a5e', c2 = '#fff0d8') { const g = new THREE.Group(); add(g, rbox(0.4, 0.045, 0.38, 0.02), c, 0, 0.345, 0); add(g, rbox(0.35, 0.03, 0.33, 0.015), c2, 0, 0.375, 0); for (const x of [-0.17, 0.17]) { for (const z of [-0.16, 0.16]) add(g, cyl(0.016, 0.34), c, x, 0.17, z); add(g, cyl(0.016, 0.46), c, x, 0.58, -0.17); } for (const y of [0.56, 0.74]) add(g, rbox(0.36, 0.09, 0.025, 0.012), c, 0, y, -0.17); return g; }
export function tableGeo() { const g = new THREE.Group(); add(g, rbox(1.15, 0.045, 0.62, 0.02), '#f0c08c', 0, 0.56, 0); add(g, rbox(1.0, 0.07, 0.5, 0.01), '#d99b66', 0, 0.51, 0); for (const x of [-0.48, 0.48]) for (const z of [-0.23, 0.23]) add(g, cyl(0.022, 0.52), '#d99b66', x, 0.26, z); return g; }
export function cleaver() { const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: '#d5dbe6', metalness: 0.35, roughness: 0.3 }); add(g, rbox(0.2, 0.1, 0.006, 0.003), st, -0.1, -0.01, 0); add(g, new THREE.CapsuleGeometry(0.014, 0.12, 6, 14), '#8a4f30', 0.075, 0.025, 0).rotation.z = PI / 2; return g; }
const cloveG = new THREE.LatheGeometry([[0.0005, 0.03], [0.004, 0.022], [0.011, 0.008], [0.012, -0.002], [0.007, -0.013], [0.0005, -0.016]].map(p => new THREE.Vector2(...p)), 14);
export function clove() { const g = new THREE.Group(); add(g, cloveG, new THREE.MeshStandardMaterial({ color: '#fffbea', roughness: 0.45 })); return g; }
export function garlic(k = 1) { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, c = add(g, cloveG, i % 2 ? '#fbeef0' : '#f3dfe6', 0.013 * Math.cos(a), 0, 0.013 * Math.sin(a)); c.scale.setScalar(1.15); c.rotation.set(-0.25 * Math.sin(a), 0, 0.25 * Math.cos(a)); } add(g, cyl(0.004, 0.035, 0.007), '#e9d3b4', 0, 0.045, 0); g.scale.setScalar(k); return g; }
const plateG = new THREE.LatheGeometry([[0.0005, 0], [0.07, 0], [0.085, 0.008], [0.125, 0.022], [0.127, 0.026], [0.085, 0.014], [0.07, 0.007], [0.0005, 0.007]].map(p => new THREE.Vector2(...p)), 44);
const china = new THREE.MeshStandardMaterial({ color: '#fdfdfa', roughness: 0.3, side: THREE.DoubleSide }), rimC = new THREE.MeshStandardMaterial({ color: '#6f9fd8', roughness: 0.3 });
export function plate(food = true) { const g = new THREE.Group(); add(g, plateG, china); const rm = add(g, new THREE.TorusGeometry(0.118, 0.0028, 6, 48), rimC, 0, 0.0235, 0); rm.rotation.x = PI / 2;
  if (food) { const r = rng(6); for (let i = 0; i < 40; i++) { const a = r() * 6.3, q = Math.sqrt(r()) * 0.08, f = add(g, rbox(0.042, 0.02, 0.032, 0.009), ['#f7cc4e', '#ef6a4c', '#6fbf5e', '#f7cc4e'][i % 4], q * Math.cos(a), 0.018 + (0.085 - q) * 0.45 * r() + 0.006, q * Math.sin(a)); f.rotation.set(r() * 0.8, r() * 6, r() * 0.8); } } return g; }
export function shards() {   // 打碎的盘子: 扇形碎片
  const g = new THREE.Group(), r = rng(17), P = []; const N = 11; let a = 0; for (let i = 0; i < N; i++) { const w = PI * 2 / N * (0.7 + r() * 0.6), a1 = i === N - 1 ? PI * 2 : a + w, sh = new THREE.Shape(); const q = r() * 0.03; sh.moveTo(q * Math.cos(a), q * Math.sin(a)); for (let k = 0; k <= 6; k++) { const b = lerpA(a, a1, k / 6); sh.lineTo(0.125 * Math.cos(b), 0.125 * Math.sin(b)); } const e = new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false }); const mid = (a + a1) / 2; e.translate(-0.07 * Math.cos(mid), -0.07 * Math.sin(mid), 0); const m = add(g, e, i % 3 ? china : rimC === 0 ? rimC : china); m.userData = { mid, v: 0.18 + r() * 0.42, s: (r() - 0.5) * 9, h: 0.1 + r() * 0.2, f: false }; P.push(m); a = a1; }
  for (let i = 0; i < 24; i++) { const m = add(g, rbox(0.042, 0.02, 0.032, 0.009), ['#f7cc4e', '#ef6a4c', '#6fbf5e'][i % 3]); m.userData = { mid: r() * 6.3, v: 0.05 + r() * 0.4, s: (r() - 0.5) * 6, h: r() * 0.16, f: true }; P.push(m); }
  g.userData.set = (u) => { for (const m of P) { const { mid, v, s, h, f } = m.userData, k = 1 - Math.exp(-u * 4), R = (f ? 0.03 : 0.07) + v * k, tp = 0.32; m.position.set(R * Math.cos(mid), 0.008 + (f ? 0.006 : 0) + h * 4 * clampA(u / tp) * (1 - clampA(u / tp)), R * Math.sin(mid)); m.rotation.set(-PI / 2 * (f ? 0 : 1), f ? mid : 0, (f ? 0 : 1) * s * k * 0.4); } };
  return g;
}
const lerpA = (a, b, k) => a + (b - a) * k, clampA = (v) => Math.max(0, Math.min(1, v));
export function bokchoy(n = 3) { const g = new THREE.Group(), r = rng(n * 7); for (let i = 0; i < n; i++) { const b = new THREE.Group(); b.position.set((i - (n - 1) / 2) * 0.05, 0.02, 0); b.rotation.y = (r() - 0.5) * 0.5; g.add(b); for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.3, st = add(b, new THREE.CapsuleGeometry(0.011, 0.07, 6, 10), '#eaf6d0', Math.sin(a) * 0.03, 0, -0.03); st.rotation.set(PI / 2, 0, -a); const lf = add(b, new THREE.SphereGeometry(0.034, 16, 12), k % 2 ? '#58b05a' : '#6cc26a', Math.sin(a) * 0.085, 0.006 + (k % 2) * 0.008, 0.035 * Math.cos(a) + 0.025); lf.scale.set(0.85, 0.3, 1.35); lf.rotation.y = a; } } return g; }
export function bowl() { const g = new THREE.Group(); add(g, new THREE.LatheGeometry([[0.001, 0], [0.035, 0], [0.072, 0.045], [0.076, 0.05], [0.07, 0.046], [0.033, 0.007], [0.001, 0.007]].map(p => new THREE.Vector2(...p)), 36), new THREE.MeshStandardMaterial({ color: '#ffb0a0', roughness: 0.35, side: THREE.DoubleSide })); const cs = []; const r = rng(3); for (let i = 0; i < 16; i++) { const c = clove(), q = 0.012 + 0.03 * r(), a = i * 2.4; c.position.set(q * Math.cos(a), 0.018 + i * 0.0022, q * Math.sin(a)); c.rotation.set(1.3 + r() * 0.5, a, 0); g.add(c); cs.push(c); } g.userData.n = (n) => cs.forEach((c, i) => { c.visible = i < n; }); return g; }
export function spatula() { const g = new THREE.Group(); add(g, new THREE.CapsuleGeometry(0.009, 0.24, 6, 12), '#a8643c', 0, -0.12, 0); add(g, rbox(0.075, 0.09, 0.008, 0.004), '#c9ced8', 0, -0.29, 0); return g; }
