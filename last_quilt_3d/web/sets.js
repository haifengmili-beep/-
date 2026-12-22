// 布景: 病房 (原点) / 护士站 (x=-30) / 童年卧室 (x=30). 单位米, 圆润几何.
import * as THREE from 'three';
import { rbox, canvasTex, rng } from './util.js';
import { mat } from './human.js';
const PI = Math.PI;
const add = (g, geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; g.add(o); return o; };
const cyl = (r, h, r2 = r, s = 24) => new THREE.CylinderGeometry(r, r2, h, s);

// 房间壳: 单面墙 (只从里面看得见)
function shell(g, x0, x1, z0, z1, h, wall, low, floorTex) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const fl = add(g, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }), cx, 0, cz, false); fl.rotation.x = -PI / 2;
  const ce = add(g, new THREE.PlaneGeometry(w, d), '#f4efe8', cx, h, cz, false); ce.rotation.x = PI / 2;
  for (const [ww, x, z, ry] of [[w, cx, z0, 0], [w, cx, z1, PI], [d, x0, cz, PI / 2], [d, x1, cz, -PI / 2]]) {
    const n = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    const p = add(g, new THREE.PlaneGeometry(ww, h), wall, x, h / 2, z, false); p.rotation.y = ry;
    const q = add(g, new THREE.PlaneGeometry(ww, 1.05), low, x + n.x * 0.006, 0.525, z + n.z * 0.006, false); q.rotation.y = ry;
    const s = add(g, rbox(ww, 0.05, 0.03, 0.01), '#ffffff', x + n.x * 0.012, 1.06, z + n.z * 0.012, false); s.rotation.y = ry;
  }
}
const tile = (a, b, n) => { const t = canvasTex(512, 512, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = 'rgba(90,70,90,0.12)'; g.strokeRect(i * 128, j * 128, 128, 128); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };
const wood = (n) => { const t = canvasTex(512, 512, (g) => { const r = rng(5); for (let i = 0; i < 8; i++) { g.fillStyle = ['#c68a58', '#bd8050', '#cf9564'][i % 3]; g.fillRect(i * 64, 0, 64, 512); g.strokeStyle = 'rgba(80,40,20,0.35)'; g.strokeRect(i * 64, 0, 64, 512); for (let k = 0; k < 8; k++) { g.strokeStyle = 'rgba(100,55,25,0.16)'; const x = i * 64 + r() * 60; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + r() * 6, 512); g.stroke(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };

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

// 床: 床垫顶面 y=top, z 从 -1 (床头) 到 1; incl = 床头抬起斜率 (z<-0.2)
export function bedY(z, top, incl) { return top + (z < -0.2 ? (-0.2 - z) * incl : 0); }
function hospitalBed(g, top, incl) {
  const sheet = '#f2f5fa', L = Math.hypot(0.82, 0.82 * incl), a = Math.atan(incl);
  add(g, rbox(0.98, 0.14, 1.22, 0.05), sheet, 0, top - 0.07, 0.4);
  const up = add(g, rbox(0.98, 0.14, L, 0.05), sheet, 0, top - 0.07 + 0.41 * incl, -0.6); up.rotation.x = a;
  add(g, rbox(0.94, 0.06, 2.0, 0.02), '#b9c6d8', 0, top - 0.2, 0);
  const pil = add(g, new THREE.SphereGeometry(1, 32, 20), '#fbfcff', 0, bedY(-0.78, top, incl) + 0.05, -0.8); pil.scale.set(0.33, 0.075, 0.2); pil.rotation.x = a;
  for (const [z, h] of [[-1.05, 1.12], [1.05, 0.86]]) { add(g, rbox(0.98, 0.42, 0.045, 0.04), '#e8c9a6', 0, h - 0.21, z); for (const x of [-0.46, 0.46]) add(g, cyl(0.02, h), '#cfd6e0', x, h / 2, z); }
  for (const x of [-0.44, 0.44]) for (const z of [-0.95, 0.95]) { const wh = add(g, cyl(0.05, 0.03), '#5a6272', x, 0.05, z); wh.rotation.z = PI / 2; }
  // 远侧 (-x) 护栏
  for (const y of [top + 0.08, top + 0.2]) { const b = add(g, new THREE.CapsuleGeometry(0.012, 0.8, 6, 12), '#cfd6e0', -0.54, y, 0.15); b.rotation.x = PI / 2; }
  for (const z of [-0.2, 0.15, 0.5]) add(g, cyl(0.009, 0.3), '#cfd6e0', -0.54, top + 0.07, z);
}
function stool(g, x, z, h, c = '#7fa6b8') { const s = new THREE.Group(); s.position.set(x, 0, z); g.add(s); add(s, cyl(0.17, 0.05), c, 0, h - 0.025, 0); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; const l = add(s, cyl(0.013, h - 0.04), '#c9ced8', 0.12 * Math.cos(a), h / 2 - 0.02, 0.12 * Math.sin(a)); } return s; }

export function buildWard(scene, TOP, INCL, SEATH) {
  const g = new THREE.Group(); scene.add(g);
  shell(g, -2.4, 2.4, -1.45, 3.4, 2.9, '#efe6da', '#b9d3cf', tile('#e6ddd2', '#dcd3ca', 2));
  const win = windowX(g, 2.39, 1.65, 0.1, 1.7, 1.45, '#e9b9a6');
  hospitalBed(g, TOP, INCL);
  const st = stool(g, 0.9, -0.2, SEATH);
  // 床头设备带 + 壁灯
  add(g, rbox(1.9, 0.16, 0.05, 0.02), '#dfe7ee', 0, 1.42, -1.42); for (const x of [-0.6, -0.45, 0.5]) add(g, cyl(0.025, 0.03), '#8fa6bd', x, 1.42, -1.385).rotation.x = PI / 2;
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff1d0', emissive: '#ffcf8a', emissiveIntensity: 1 }); add(g, rbox(0.5, 0.07, 0.09, 0.03), lampM, 0, 1.86, -1.39, false);
  // 床头柜: 保温桶 + 水杯 + 工牌 + 母女旧合影
  const c = new THREE.Group(); c.position.set(-0.86, 0, -1.08); g.add(c);
  add(c, rbox(0.46, 0.74, 0.44, 0.03), '#e3bd92', 0, 0.37, 0); for (const y of [0.2, 0.52]) { add(c, rbox(0.4, 0.28, 0.02, 0.01), '#eccba4', 0, y, 0.222); add(c, rbox(0.1, 0.015, 0.02, 0.005), '#9aa3b2', 0, y + 0.06, 0.24); }
  add(c, cyl(0.055, 0.17), '#d97f73', -0.11, 0.825, 0.05); add(c, cyl(0.058, 0.04), '#f3efe8', -0.11, 0.93, 0.05);
  add(c, cyl(0.032, 0.09, 0.027), '#ffffff', 0.03, 0.785, 0.12);
  const ph = canvasTex(256, 200, (x) => { x.fillStyle = '#f6e3c0'; x.fillRect(0, 0, 256, 200); x.fillStyle = '#c9594f'; x.beginPath(); x.ellipse(105, 190, 55, 70, 0, 0, 7); x.fill(); x.fillStyle = '#ffe08a'; x.beginPath(); x.ellipse(172, 195, 34, 45, 0, 0, 7); x.fill(); for (const [a, b, r] of [[105, 92, 32], [170, 128, 27]]) { x.fillStyle = '#2a1a15'; x.beginPath(); x.arc(a, b - 5, r + 5, 0, 7); x.fill(); x.fillStyle = '#f4d2bd'; x.beginPath(); x.arc(a, b + 3, r - 3, 0, 7); x.fill(); x.strokeStyle = '#8a4a40'; x.lineWidth = 3; x.beginPath(); x.arc(a, b + 8, 9, 0.3, 2.8); x.stroke(); } });
  add(c, rbox(0.2, 0.16, 0.015, 0.008), '#a9713f', 0.12, 0.83, -0.08).rotation.set(-0.15, 0.25, 0); const pp = add(c, new THREE.PlaneGeometry(0.17, 0.13), new THREE.MeshStandardMaterial({ map: ph }), 0.1225, 0.832, -0.0705, false); pp.rotation.set(-0.15, 0.25, 0);
  // 输液架 (远侧): 药袋 + 滴壶 + 管子 -> 右手
  const iv = new THREE.Group(); iv.position.set(-0.72, 0, -0.55); g.add(iv);
  add(iv, cyl(0.012, 1.95), '#cfd6e0', 0, 0.975, 0); for (let i = 0; i < 4; i++) { const b = add(iv, rbox(0.24, 0.02, 0.025, 0.008), '#cfd6e0', 0.12 * Math.cos(i * PI / 2), 0.04, 0.12 * Math.sin(i * PI / 2)); b.rotation.y = -i * PI / 2; }
  add(iv, rbox(0.2, 0.012, 0.012, 0.004), '#cfd6e0', 0.05, 1.94, 0);
  const bagM = new THREE.MeshStandardMaterial({ color: '#dff0fb', transparent: true, opacity: 0.75, roughness: 0.2 }); add(iv, rbox(0.12, 0.2, 0.05, 0.025), bagM, 0.12, 1.81, 0, false);
  add(iv, cyl(0.014, 0.06), bagM, 0.12, 1.62, 0, false); const drop = add(iv, new THREE.SphereGeometry(0.0055, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfe8ff', emissiveIntensity: 0.8 }), 0.12, 1.6, 0, false);
  const tube = add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.6, 1.59, -0.55], [-0.585, 1.2, -0.5], [-0.5, 0.86, -0.3], [-0.34, 0.75, -0.1], [-0.2, 0.775, 0.03]].map(p => new THREE.Vector3(...p))), 40, 0.003, 6), new THREE.MeshStandardMaterial({ color: '#f2f8ff', transparent: true, opacity: 0.8 }), 0, 0, 0, false);
  // 门 + 女儿的包 + 小沙发
  add(g, rbox(0.05, 2.1, 0.95, 0.02), '#d9b48a', -2.38, 1.05, 2.2); add(g, rbox(0.02, 0.6, 0.3, 0.02), '#cfe0ea', -2.345, 1.5, 2.2); add(g, new THREE.SphereGeometry(0.03, 16, 12), '#b9bfca', -2.33, 1.0, 1.86);
  const bag = new THREE.Group(); bag.position.set(1.9, 0, -1.1); g.add(bag); add(bag, rbox(0.34, 0.28, 0.16, 0.05), '#7a5a4a', 0, 0.15, 0); const hd = add(bag, new THREE.TorusGeometry(0.09, 0.011, 8, 24, PI), '#5e4438', 0, 0.28, 0); add(bag, rbox(0.07, 0.1, 0.006, 0.003), '#ffffff', 0.08, 0.19, 0.086); add(bag, rbox(0.05, 0.035, 0.007, 0.002), '#5b8fd0', 0.08, 0.205, 0.088);
  // 墙钟 (护栏侧墙)
  const ck = new THREE.Group(); ck.position.set(-2.375, 2.0, 0.6); ck.rotation.y = PI / 2; g.add(ck); add(ck, cyl(0.17, 0.03, 0.17, 40), '#ffffff', 0, 0, 0, false).rotation.x = PI / 2; add(ck, new THREE.TorusGeometry(0.17, 0.014, 10, 40), '#8fb0b0', 0, 0, 0.012, false);
  const hands = [[0.085, 0.012], [0.125, 0.008]].map(([l, w]) => { const p = new THREE.Group(); p.position.z = 0.024; ck.add(p); add(p, rbox(w, l, 0.004, 0.002), '#4a3a52', 0, l / 2, 0, false); return p; });
  return { g, win, lampM, drop, tube, stool: st, clock(h) { hands[0].rotation.z = -h / 12 * PI * 2; hands[1].rotation.z = -(h % 1) * PI * 2; } };
}

export function buildKid(scene, X, TOP) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  shell(g, -2.0, 2.1, -1.4, 3.0, 2.7, '#f6d9b4', '#e6a98c', wood(2));
  const win = windowX(g, 2.09, 1.55, 0.1, 1.4, 1.2, '#d9736a');
  add(g, rbox(0.98, 0.14, 2.0, 0.05), '#fbf1e2', 0, TOP - 0.07, 0); add(g, rbox(1.04, 0.16, 2.08, 0.03), '#b97a48', 0, TOP - 0.2, 0);
  for (const [z, h] of [[-1.04, 1.0], [1.04, 0.66]]) add(g, rbox(1.06, h, 0.06, 0.03), '#c68a56', 0, h / 2, z);
  const pil = add(g, new THREE.SphereGeometry(1, 32, 20), '#ffd6d0', 0, TOP + 0.05, -0.74); pil.scale.set(0.32, 0.08, 0.19);
  // 床头柜 + 台灯 + 布娃娃小兔
  add(g, rbox(0.42, 0.55, 0.42, 0.03), '#c68a56', -0.8, 0.275, -1.05); add(g, cyl(0.05, 0.03), '#c9594f', -0.8, 0.565, -1.05); add(g, cyl(0.012, 0.2), '#c9594f', -0.8, 0.67, -1.05);
  const shM = new THREE.MeshStandardMaterial({ color: '#ffe6b0', emissive: '#ffb95e', emissiveIntensity: 1.1, side: THREE.DoubleSide }); add(g, new THREE.CylinderGeometry(0.07, 0.13, 0.15, 32, 1, true), shM, -0.8, 0.82, -1.05, false);
  const b = new THREE.Group(); b.position.set(-0.32, TOP + 0.09, -0.62); g.add(b); add(b, new THREE.SphereGeometry(0.06, 20, 14), '#fffaf2'); add(b, new THREE.SphereGeometry(0.05, 20, 14), '#fffaf2', 0, 0.02, -0.09); for (const s of [-1, 1]) { const e = add(b, new THREE.CapsuleGeometry(0.013, 0.07, 6, 12), '#ffd6d0', s * 0.022, 0.03, -0.165); e.rotation.x = PI / 2; add(b, new THREE.SphereGeometry(0.006, 8, 8), '#3d2140', s * 0.018, 0.063, -0.095); }
  // 墙上的画
  for (const [x, c, d] of [[-0.45, '#8fc3e8', '#ffe08a'], [0.35, '#a9d59a', '#ff9f9a']]) { add(g, rbox(0.42, 0.34, 0.02, 0.01), '#fff6ea', x, 1.62, -1.385); add(g, new THREE.CircleGeometry(0.1, 28), c, x - 0.05, 1.6, -1.372, false); add(g, new THREE.CircleGeometry(0.055, 28), d, x + 0.09, 1.68, -1.371, false); }
  return { g, win, shM };
}

export function buildDesk(scene, X) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  shell(g, -2.2, 2.2, -2.2, 2.4, 2.8, '#dfe3ea', '#a9c4c6', tile('#dfd8d0', '#d5cec8', 2));
  add(g, rbox(1.7, 0.05, 0.7, 0.02), '#e3bd92', 0, 0.74, 0.62); for (const x of [-0.8, 0.8]) add(g, rbox(0.05, 0.72, 0.62, 0.01), '#cfa679', x, 0.36, 0.62);
  // 显示器 (屏幕朝 -z, 对着人)
  const scr = canvasTex(640, 400, () => {}); add(g, rbox(0.7, 0.45, 0.035, 0.015), '#2f3444', 0, 1.12, 0.78); add(g, cyl(0.02, 0.16), '#2f3444', 0, 0.84, 0.79); add(g, rbox(0.26, 0.015, 0.16, 0.006), '#2f3444', 0, 0.772, 0.78);
  const p = add(g, new THREE.PlaneGeometry(0.66, 0.4125), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false }), 0, 1.12, 0.7605, false); p.rotation.y = PI;
  add(g, rbox(0.4, 0.02, 0.14, 0.008), '#f0f2f6', 0, 0.775, 0.46); add(g, cyl(0.035, 0.09, 0.03), '#f3a9b0', 0.5, 0.81, 0.5);
  stool(g, -0.28, -0.12, 0.44); stool(g, -0.8, -0.26, 0.44, '#d9b3bd');
  add(g, rbox(1.1, 1.9, 0.35, 0.03), '#c9d3dd', -1.0, 0.95, -2.0); for (let i = 0; i < 9; i++) add(g, rbox(0.07, 0.3, 0.22, 0.008), ['#d98f86', '#8fb0d6', '#e7c27a', '#8fbfae'][i % 4], -1.4 + i * 0.1, 1.3, -1.86);
  add(g, rbox(0.9, 0.6, 0.02, 0.01), '#d8b48a', 0.75, 1.75, -2.18); const r = rng(8); for (let i = 0; i < 7; i++) add(g, rbox(0.15, 0.18, 0.006, 0.003), ['#fff6c8', '#ffe0e4', '#dff0ff'][i % 3], 0.42 + (i % 4) * 0.21, 1.86 - (i / 4 | 0) * 0.24, -2.165, false).rotation.z = r() * 0.12 - 0.06;
  return { g, scr };
}
