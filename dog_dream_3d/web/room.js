// 夜里的暖色客厅 (落地灯 + 月光窗 + 沙发 + 狗窝) 和梦里的阳光草地
import * as THREE from 'three';
import { std, mesh, box, rng, canvasTex, lerp } from './lib.js';
import { bx, cyl, sph, G, glow, makeBed } from './props.js';

export function makeRoom() {
  const g = new THREE.Group(), BZ = -3.8, r = rng(31);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) { const b = box(9.96, 0.1, 0.56, ['#d68f58', '#cf8650', '#dc9862', '#d28b55'][Math.floor(r() * 4)], 0.012); b.position.set(-10 + j * 10 + (i % 2) * 3, -0.05, BZ + i * 0.57); b.castShadow = false; g.add(b); }
  const wall = mesh(new THREE.PlaneGeometry(34, 9), std('#eeb0a4'), false, true); wall.position.set(0, 4.5, BZ); g.add(wall);
  g.add(bx(34, 0.95, 0.08, '#fff1e2', 0, 0.5, BZ + 0.04, 0.02), bx(34, 0.1, 0.14, '#ffffff', 0, 1.0, BZ + 0.07, 0.03));
  for (let i = 0; i < 24; i++) g.add(bx(1.0, 0.56, 0.03, '#ffe3cd', -13.8 + i * 1.2, 0.5, BZ + 0.09, 0.02));
  // 窗外: 深蓝夜空 + 月亮 + 亮着灯的小城
  const night = canvasTex(1024, 720, (c, w, h) => {
    const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#1d2a6b'); s.addColorStop(0.65, '#3d4fa6'); s.addColorStop(1, '#7a6fc4'); c.fillStyle = s; c.fillRect(0, 0, w, h);
    const m = c.createRadialGradient(760, 170, 40, 760, 170, 190); m.addColorStop(0, 'rgba(255,240,190,0.7)'); m.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = m; c.fillRect(500, 0, 524, 420); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(760, 170, 66, 0, 7); c.fill(); c.fillStyle = '#f3e0a2'; for (const [x, y, q] of [[740, 150, 12], [782, 190, 16], [770, 132, 8]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
    const q = rng(7); for (let i = 0; i < 11; i++) { const x = i * 96 - 10, bh = 130 + q() * 190; c.fillStyle = ['#5a4f9c', '#4a5cb0', '#6a56a8'][i % 3]; c.fillRect(x, h - bh, 88, bh); for (let k = 0; k < 8; k++) if (q() > 0.45) { c.fillStyle = q() > 0.3 ? '#ffe08a' : '#ffb98a'; c.fillRect(x + 14 + (k % 2) * 36, h - bh + 22 + Math.floor(k / 2) * 44, 22, 24); } }
  });
  const win = new THREE.Group(); win.position.set(-1.2, 3.2, BZ + 0.05); g.add(win);
  win.add(mesh(new THREE.PlaneGeometry(3.3, 2.3), new THREE.MeshBasicMaterial({ map: night }), false, false));
  for (const [w, h, x, y] of [[3.6, 0.16, 0, 1.2], [3.6, 0.16, 0, -1.2], [0.16, 2.5, -1.72, 0], [0.16, 2.5, 1.72, 0], [0.1, 2.3, 0, 0]]) win.add(bx(w, h, 0.14, '#ffffff', x, y, 0.05, 0.03));
  win.add(bx(3.9, 0.1, 0.36, '#ffffff', 0, -1.3, 0.16, 0.03), bx(5.2, 0.09, 0.09, '#c98a56', 0, 1.42, 0.2, 0.03));
  const stars = []; for (let i = 0; i < 18; i++) { const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), s = mesh(new THREE.CircleGeometry(0.014 + r() * 0.016, 8), m, false, false); s.position.set(-1.5 + r() * 3, -0.1 + r() * 1.1, 0.012); win.add(s); stars.push(m); }
  const cur = []; for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * 1.95, 1.35, 0.16); for (let k = 0; k < 4; k++) c.add(bx(0.17, 2.75, 0.12, k % 2 ? '#b9a0e4' : '#a88dd8', s * k * 0.15, -1.4, (k % 2) * 0.05, 0.06)); win.add(c); cur.push(c); }
  // 沙发
  const sofa = new THREE.Group(); sofa.position.set(-1.2, 0, -2.55); g.add(sofa);
  sofa.add(bx(3.9, 0.5, 1.3, '#f0dcc0', 0, 0.42, 0, 0.12), bx(3.9, 1.05, 0.36, '#ecd4b4', 0, 1.1, -0.5, 0.14));
  for (const x of [-1, 1]) sofa.add(bx(0.4, 0.88, 1.35, '#e6cca8', x * 2.0, 0.6, 0, 0.14), bx(1.75, 0.24, 1.0, '#f8e8d0', x * 0.9, 0.76, 0.1, 0.09));
  const cu = bx(0.66, 0.66, 0.22, '#e8729a', -1.2, 1.18, -0.12, 0.1), cu2 = bx(0.6, 0.6, 0.22, '#8fd0b0', 1.15, 1.14, -0.12, 0.1); cu.rotation.set(-0.2, 0, 0.2); cu2.rotation.set(-0.2, 0, -0.15); sofa.add(cu, cu2);
  // 落地灯
  const lamp = new THREE.Group(); lamp.position.set(3.75, 0, -2.3); g.add(lamp); const shadeM = glow('#ffd79a', 0.9);
  const shade = mesh(new THREE.CylinderGeometry(0.42, 0.66, 0.72, 32, 1, true), shadeM, false, false); shadeM.side = THREE.DoubleSide; shade.position.y = 3.05; lamp.add(cyl(0.42, 0.46, 0.08, '#b57845', 0, 0.04), cyl(0.045, 0.045, 2.8, '#c98a56', 0, 1.45), shade);
  const bulb = new THREE.PointLight('#ffc48a', 16, 16, 1.7); bulb.position.set(0, 2.9, 0.5); lamp.add(bulb);
  // 书架 / 绿植 / 挂画 / 地毯
  const shelf = new THREE.Group(); shelf.position.set(-5.7, 0, -3.2); g.add(shelf); for (const y of [0.05, 1.15, 2.25, 3.3]) shelf.add(bx(2.0, 0.1, 0.7, '#c98a56', 0, y, 0, 0.03)); for (const x of [-1, 1]) shelf.add(bx(0.1, 3.35, 0.7, '#b57845', x, 1.67, 0, 0.03)); for (let i = 0; i < 16; i++) shelf.add(bx(0.12, 0.6 + (i * 7 % 4) * 0.07, 0.46, ['#ff9db0', '#7cc4f0', '#ffd36a', '#b28cff', '#8fd0b0'][i % 5], -0.82 + (i % 8) * 0.15 + (i > 7 ? 0.4 : 0), (i > 7 ? 0.1 : 1.2) + 0.36, 0, 0.02));
  const plant = new THREE.Group(); plant.position.set(5.3, 0, -2.4); g.add(plant); plant.add(cyl(0.36, 0.27, 0.55, '#f08fb2', 0, 0.28)); const lv = []; for (let i = 0; i < 9; i++) { const l = new THREE.Group(); l.position.y = 0.5; l.rotation.set(0, i * 0.7, 0); const s = sph(0.2, i % 2 ? '#4fa56a' : '#66bd7c', 0, 0.62 + (i % 3) * 0.2, 0, 0.7, 2.6, 0.25); l.add(s); const w = new THREE.Group(); w.add(l); plant.add(w); l.userData.t = 0.3 + (i % 3) * 0.12; lv.push(l); }
  for (const [x, y, c] of [[1.9, 3.5, '#8fd0b0'], [2.85, 3.05, '#ffd36a']]) g.add(bx(0.74, 0.74, 0.07, '#ffffff', x, y, BZ + 0.05, 0.02), bx(0.58, 0.58, 0.05, c, x, y, BZ + 0.08, 0.02), sph(0.13, '#ffffff', x, y - 0.04, BZ + 0.1, 1, 0.8, 0.2), ...[-0.13, -0.045, 0.045, 0.13].map((d, i) => sph(0.05, '#ffffff', x + d, y + (i % 3 ? 0.13 : 0.07), BZ + 0.1, 0.8, 1, 0.3)));
  const rug = G(cyl(3.6, 3.6, 0.03, '#e8c890', 0, 0.015, 0, 64), cyl(3.3, 3.3, 0.035, '#8fb6dc', 0, 0.02, 0, 64)); rug.position.set(0.9, 0, 0.9); rug.children.forEach(m => m.castShadow = false); g.add(rug);
  const bed = makeBed(); bed.position.set(1.7, 0, 0.5); g.add(bed);
  return { g, sofa, lamp, bulb, shadeM, bed, plant, win,
    update(t, on = 1) {
      bulb.intensity = 16 * on * (1 + 0.02 * Math.sin(t * 5)); shadeM.emissiveIntensity = lerp(0.05, 0.9, on);
      stars.forEach((m, i) => { m.opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7)); }); cur.forEach((c, i) => { c.rotation.z = 0.018 * Math.sin(t * 1.1 + i); });
      lv.forEach((l, i) => { l.rotation.z = l.userData.t + 0.05 * Math.sin(t * 1.2 + i); });
    } };
}

export function makeMeadow() {
  const g = new THREE.Group(), r = rng(77);
  const tex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#86d060'; c.fillRect(0, 0, w, h); c.fillStyle = '#78c454'; c.fillRect(0, 0, w / 2, h); const q = rng(5); for (let i = 0; i < 260; i++) { c.strokeStyle = ['#9ade72', '#68b548', '#b4ea86'][i % 3]; c.lineWidth = 4; c.lineCap = 'round'; const x = 8 + q() * 496, y = 20 + q() * 480; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q() - 0.5) * 12, y - 15); c.stroke(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(12, 6);
  const gr = mesh(new THREE.PlaneGeometry(96, 48), std('#ffffff', { map: tex }), false, true); gr.rotation.x = -Math.PI / 2; gr.position.z = -8; g.add(gr);
  for (const [x, z, s, c] of [[-16, -30, 11, '#a6dd84'], [0, -34, 14, '#94d47a'], [17, -30, 12, '#a6dd84'], [31, -33, 13, '#8fd07a'], [-32, -33, 13, '#8fd07a']]) { const h = sph(s, c, x, -s * 0.55, z, 1.5, 0.95, 0.5); h.castShadow = false; g.add(h); }
  const objs = [], add = (o, x, z) => { o.position.set(x, 0, z); g.add(o); objs.push({ o, x0: x }); };
  for (let i = 0; i < 90; i++) { const y = i % 3 !== 2, f = new THREE.Group(); f.add(cyl(0.025, 0.025, 0.34, '#4fa84a', 0, 0.17, 0, 6)); for (let k = 0; k < 5; k++) f.add(sph(0.075, y ? '#ffd93b' : '#ffffff', Math.cos(k * 1.257) * 0.085, 0.36, Math.sin(k * 1.257) * 0.085, 1, 0.45, 1)); f.add(sph(0.055, y ? '#ff9d2e' : '#ffd34d', 0, 0.38, 0)); f.traverse(m => { m.castShadow = false; }); const z = r() < 0.2 ? 1.7 + r() * 0.5 : -1.6 - r() * 9; f.scale.setScalar(0.9 + r() * 0.5); add(f, -24 + r() * 48, z); }
  for (let i = 0; i < 9; i++) { const t = G(cyl(0.2, 0.26, 1.5, '#a8724e', 0, 0.75), bx(1.7, 1.4, 1.5, ['#5fbf5a', '#74cc66', '#ffb3c8'][i % 3], 0, 2.1, 0, 0.4), bx(1.1, 0.9, 1.0, ['#74cc66', '#8bd97a', '#ffc8d8'][i % 3], 0.2, 3.0, 0.1, 0.3)); add(t, -24 + i * 5.3 + r() * 1.5, -9 - r() * 4); }
  const clouds = []; for (let i = 0; i < 7; i++) { const c = new THREE.Group(), m = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.35 }); for (const [x, y, s] of [[0, 0, 1.5], [1.5, -0.15, 1.1], [-1.5, -0.2, 1.05], [0.6, 0.6, 1.0]]) { const b = sph(s, m, x, y, 0, 1.15, 0.75, 0.6); b.castShadow = b.receiveShadow = false; c.add(b); } c.position.set(-26 + i * 8.5, 9 + (i * 3 % 4) * 1.4, -34); g.add(c); clouds.push(c); }
  return { g, update(t, s) { tex.offset.x = -(s / 8) % 1; objs.forEach(({ o, x0 }, i) => { o.position.x = ((x0 + s + 24) % 48 + 48) % 48 - 24; o.rotation.z = 0.07 * Math.sin(t * 2.3 + i); }); clouds.forEach((c, i) => { c.position.x = -30 + ((i * 8.5 + t * 0.35 + s * 0.05) % 60); }); } };
}
