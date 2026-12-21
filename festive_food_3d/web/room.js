// 节日客厅: 木地板 + 暖粉墙 + 米色沙发 + 圣诞树 + 彩灯 + 窗花 + 红灯笼 + 书架 / 高柜
import * as THREE from 'three';
import { std, mesh, box, rng, canvasTex } from './lib.js';
import { bx, cyl, sph, G, glow } from './props.js';

export function makeRoom() {
  const g = new THREE.Group(), BZ = -3.8;
  const r = rng(31);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) { const b = box(9.96, 0.1, 0.56, ['#d68f58', '#cf8650', '#dc9862', '#d28b55'][Math.floor(r() * 4)], 0.012); b.position.set(-10 + j * 10 + (i % 2) * 3, -0.05, BZ + i * 0.57); b.castShadow = false; g.add(b); }
  const wall = mesh(new THREE.PlaneGeometry(34, 9), std('#f4b4ae'), false, true); wall.position.set(0, 4.5, BZ); g.add(wall);
  g.add(bx(34, 0.95, 0.08, '#fff1e2', 0, 0.5, BZ + 0.04, 0.02), bx(34, 0.1, 0.14, '#ffffff', 0, 1.0, BZ + 0.07, 0.03));
  for (let i = 0; i < 24; i++) g.add(bx(1.0, 0.56, 0.03, '#ffe3cd', -13.8 + i * 1.2, 0.5, BZ + 0.09, 0.02));
  // 窗: 夜色将至的马卡龙小城 + 雪
  const city = canvasTex(1024, 720, (c, w, h) => {
    const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#6d8fe0'); s.addColorStop(0.6, '#f0a6c8'); s.addColorStop(1, '#ffd9a8'); c.fillStyle = s; c.fillRect(0, 0, w, h);
    const q = rng(7); for (let i = 0; i < 11; i++) { const x = i * 96 - 10, bh = 180 + q() * 240; c.fillStyle = ['#ff9db0', '#ffd36a', '#a6dcf5', '#c3a8f0', '#a8e0b8'][i % 5]; c.fillRect(x, h - bh, 88, bh); c.fillStyle = '#fff'; c.fillRect(x - 3, h - bh - 14, 94, 16); c.fillStyle = '#fff3b0'; for (let k = 0; k < 10; k++) if (q() > 0.3) c.fillRect(x + 14 + (k % 2) * 36, h - bh + 26 + Math.floor(k / 2) * 46, 22, 26); }
  });
  const win = new THREE.Group(); win.position.set(-0.6, 3.05, BZ + 0.05); g.add(win);
  const pane = mesh(new THREE.PlaneGeometry(3.3, 2.3), new THREE.MeshBasicMaterial({ map: city }), false, false); win.add(pane);
  for (const [w, h, x, y] of [[3.6, 0.16, 0, 1.2], [3.6, 0.16, 0, -1.2], [0.16, 2.5, -1.72, 0], [0.16, 2.5, 1.72, 0], [0.1, 2.3, 0, 0]]) win.add(bx(w, h, 0.14, '#ffffff', x, y, 0.05, 0.03));
  win.add(bx(3.9, 0.1, 0.36, '#ffffff', 0, -1.3, 0.16, 0.03));
  const flower = canvasTex(256, 256, c => {   // 红色窗花: 六瓣对称剪纸
    c.translate(128, 128); c.fillStyle = '#e02b40';
    for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.beginPath(); c.moveTo(0, -18); c.bezierCurveTo(-46, -50, -26, -100, 0, -120); c.bezierCurveTo(26, -100, 46, -50, 0, -18); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(0, -72, 7, 22, 0, 0, 7); c.fill(); c.beginPath(); c.arc(-15, -58, 4, 0, 7); c.arc(15, -58, 4, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; c.beginPath(); c.arc(38, -84, 7, 0, 7); c.fill(); c.restore(); }
    c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos(i * 0.785) * 15, Math.sin(i * 0.785) * 15, 4, 0, 7); c.fill(); }
  });
  for (const x of [-0.85, 0.85]) { const f = mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: flower, transparent: true }), false, false); f.position.set(x, 0.1, 0.03); win.add(f); }
  const snow = []; for (let i = 0; i < 26; i++) { const s = mesh(new THREE.CircleGeometry(0.018 + r() * 0.02, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), false, false); s.position.z = 0.015; s.userData = { x: -1.55 + r() * 3.1, p: r(), v: 0.05 + r() * 0.06 }; win.add(s); snow.push(s); }
  for (const s of [-1, 1]) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) c.add(bx(0.17, 2.75, 0.12, k % 2 ? '#ffe9a8' : '#ffdf8a', s * (1.95 + k * 0.15), -0.05, 0.16 + (k % 2) * 0.05, 0.06)); win.add(c); }
  win.add(bx(5.2, 0.09, 0.09, '#c98a56', 0, 1.42, 0.2, 0.03));
  // 沙发
  const sofa = new THREE.Group(); sofa.position.set(-3.6, 0, -2.75); g.add(sofa);
  sofa.add(bx(3.4, 0.5, 1.2, '#f0dcc0', 0, 0.42, 0, 0.12), bx(3.4, 1.0, 0.36, '#ecd4b4', 0, 1.05, -0.48, 0.14));
  for (const x of [-1, 1]) sofa.add(bx(0.38, 0.85, 1.25, '#e6cca8', x * 1.75, 0.6, 0, 0.14), bx(1.5, 0.22, 0.95, '#f8e8d0', x * 0.78, 0.75, 0.08, 0.09));
  const cu = bx(0.62, 0.62, 0.2, '#e2445c', -0.95, 1.12, -0.15, 0.1), cu2 = bx(0.56, 0.56, 0.2, '#8fd0b0', 0.95, 1.08, -0.15, 0.1); cu.rotation.set(-0.2, 0, 0.2); cu2.rotation.set(-0.2, 0, -0.15); sofa.add(cu, cu2);
  // 圣诞树
  const tree = new THREE.Group(); tree.position.set(4.7, 0, -2.5); g.add(tree); const lights = [];
  tree.add(cyl(0.16, 0.2, 0.6, std('#8a5a3c'), 0, 0.5), cyl(0.42, 0.34, 0.42, std('#d9364f'), 0, 0.21));
  const LC = ['#ffd34d', '#ff6b81', '#7cc4f0', '#ffffff', '#ff9d5c'];
  [[1.25, 1.2, 1.2], [1.02, 1.1, 1.95], [0.76, 1.0, 2.65], [0.46, 0.8, 3.25]].forEach(([R, h, y], k) => {
    const c = mesh(new THREE.ConeGeometry(R, h, 9), std(k % 2 ? '#3f9a5c' : '#368a50', { flatShading: true })); c.position.y = y; tree.add(c);
    const n = 9 - k * 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * 0.5, m = glow(LC[(i + k) % 5], 0.8), b = sph(i % 3 ? 0.06 : 0.1, m, Math.cos(a) * R * 0.86, y - h * 0.38, Math.sin(a) * R * 0.86); b.castShadow = false; tree.add(b); lights.push(m); }
  });
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 0.12 : 0.28, a = i * Math.PI / 5 + Math.PI / 2; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const st = mesh(new THREE.ExtrudeGeometry(star, { depth: 0.08, bevelSize: 0.02, bevelThickness: 0.02 }), glow('#ffd34d', 0.7)); st.position.set(0, 3.8, -0.04); tree.add(st);
  for (const [x, z, s, c, d] of [[-0.9, 0.9, 0.55, '#7cc4f0', '#ffffff'], [-0.3, 1.25, 0.42, '#ffd34d', '#e2445c'], [0.95, 0.9, 0.62, '#b28cff', '#ffd34d']]) tree.add(bx(s, s * 0.8, s, c, x, s * 0.4, z, 0.04), bx(s * 0.18, s * 0.82, s * 1.02, d, x, s * 0.41, z, 0.01), bx(s * 1.02, s * 0.82, s * 0.18, d, x, s * 0.41, z, 0.01), bx(s * 0.4, 0.1, s * 0.2, d, x, s * 0.85, z, 0.04));
  // 墙上彩灯串
  const bulbs = []; for (let i = 0; i < 44; i++) { const x = -9 + i * 0.42, y = 5.0 - 0.32 * Math.abs(Math.sin(i * Math.PI / 11)); const m = glow(LC[i % 5], 0.9), b = sph(0.065, m, x, y, BZ + 0.12); b.castShadow = false; g.add(b); bulbs.push(m); const w = bx(0.44, 0.015, 0.015, '#4f8a5a', x + 0.2, y + 0.05, BZ + 0.1, 0.005); g.add(w); }
  // 红灯笼 (元旦 / 春节)
  const lan = []; for (const x of [-7.1, 2.35]) { const l = new THREE.Group(); l.position.set(x, 5.4, BZ + 0.6); l.add(cyl(0.012, 0.012, 1.0, std('#ffd76a'), 0, -0.5), sph(0.4, glow('#e2303f', 0.35), 0, -1.3, 0, 1.1, 0.85, 1.1), cyl(0.2, 0.2, 0.1, std('#ffd76a'), 0, -0.97), cyl(0.2, 0.2, 0.1, std('#ffd76a'), 0, -1.63)); for (let k = 0; k < 5; k++) l.add(bx(0.025, 0.4, 0.025, '#ffd76a', -0.08 + k * 0.04, -1.88, 0, 0.005)); g.add(l); lan.push(l); }
  // 地毯
  const rug = new THREE.Group(); g.add(rug); rug.add(cyl(3.5, 3.5, 0.03, std('#f2d6a2'), 0, 0.015, 0.5, 64), cyl(3.2, 3.2, 0.035, std('#a9d3ea'), 0, 0.02, 0.5, 64)); rug.children.forEach(m => m.castShadow = false);
  // 高书架 (镜头13) — 坚果放到最上层
  const shelf = new THREE.Group(); g.add(shelf); shelf.add(bx(2.3, 0.1, 0.8, '#c98a56', 0, 2.9, 0, 0.03), bx(2.3, 0.1, 0.8, '#c98a56', 0, 1.75, 0, 0.03), bx(2.3, 0.1, 0.8, '#c98a56', 0, 0.6, 0, 0.03), bx(2.3, 2.9, 0.06, '#e6b98a', 0, 1.45, -0.38, 0.02)); for (const x of [-1.15, 1.15]) shelf.add(bx(0.1, 2.95, 0.8, '#b57845', x, 1.47, 0, 0.03));
  for (let i = 0; i < 12; i++) shelf.add(bx(0.12, 0.6 + (i * 7 % 4) * 0.07, 0.5, ['#ff9db0', '#7cc4f0', '#ffd36a', '#b28cff', '#8fd0b0'][i % 5], -0.95 + (i % 6) * 0.145 + (i > 5 ? 0.95 : 0), (i > 5 ? 0.65 : 1.8) + 0.34, 0, 0.02));
  // 高柜 (镜头17): 上层两扇门
  const cab = new THREE.Group(); g.add(cab); cab.add(bx(2.7, 1.75, 0.95, '#f3dcc0', 0, 0.88, 0, 0.05), bx(2.8, 0.1, 1.05, '#c98a56', 0, 1.8, 0, 0.03), bx(2.7, 1.65, 0.06, '#e8caa4', 0, 2.65, -0.45, 0.02), bx(2.8, 0.12, 1.05, '#c98a56', 0, 3.5, 0, 0.04)); for (const x of [-1.32, 1.32]) cab.add(bx(0.08, 1.65, 0.95, '#f3dcc0', x, 2.65, 0, 0.02));
  for (const x of [-0.66, 0.66]) cab.add(bx(1.2, 1.4, 0.05, '#ffe9d0', x, 0.88, 0.48, 0.03), sph(0.06, std('#ffb03a'), x * 0.25, 1.0, 0.54));
  const doors = [-1, 1].map(s => { const d = new THREE.Group(); d.position.set(s * 1.32, 2.65, 0.5); d.add(bx(1.31, 1.62, 0.07, '#f8e2c6', -s * 0.655, 0, 0, 0.03), bx(1.0, 1.3, 0.03, '#ffeed8', -s * 0.655, 0, 0.04, 0.02), sph(0.06, std('#ffb03a'), -s * 1.2, -0.1, 0.09)); cab.add(d); return d; });
  return { g, sofa, tree, shelf, cab, doors, win, rug,
    update(t) {
      const tw = (m, i) => { m.emissiveIntensity = 0.35 + 0.75 * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.9)); }; lights.forEach(tw); bulbs.forEach(tw);
      snow.forEach((s, i) => { const u = (s.userData.p + t * s.userData.v) % 1; s.position.x = s.userData.x + 0.06 * Math.sin(t + i); s.position.y = 1.1 - u * 2.2; });
      st.rotation.y = 0.35 * Math.sin(t * 1.2); lan.forEach((l, i) => { l.rotation.z = 0.05 * Math.sin(t * 1.3 + i * 2); });
    } };
}
