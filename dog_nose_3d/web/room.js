// 暖色客厅 (落地灯 + 大窗 + 米色沙发 + 狗窝)、阳光草地、白色实验室
import * as THREE from 'three';
import { std, mesh, box, rng, canvasTex, lerp } from './lib.js';
import { bx, cyl, sph, G, glow, makeBed } from './props.js';

function makeView() {
  const w = 1150, h = 650, tex = canvasTex(w, h, () => {}), c = tex.userData.g;
  const city = (top, mid, bot, cols, lit) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'), s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, top); s.addColorStop(0.65, mid); s.addColorStop(1, bot); g.fillStyle = s; g.fillRect(0, 0, w, h); const q = rng(7);
    if (lit) for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + q() * 0.5})`; g.beginPath(); g.arc(q() * w, q() * h * 0.6, 1 + q() * 1.6, 0, 7); g.fill(); }
    for (let i = 0; i < 13; i++) { const x = i * 92 - 10, bh = 90 + q() * 130; g.fillStyle = cols[i % 3]; g.beginPath(); g.roundRect(x, h - bh, 84, bh + 20, 10); g.fill(); for (let j = 0; j < 8; j++) if (q() > 0.4) { g.fillStyle = lit ? (q() > 0.3 ? '#ffe08a' : '#ffb98a') : 'rgba(255,255,255,0.75)'; g.fillRect(x + 13 + (j % 2) * 36, h - bh + 18 + Math.floor(j / 2) * 42, 21, 23); } } return k; };
  const nye = city('#121c58', '#2c3d92', '#6a62be', ['#4a4290', '#3d4fa2', '#5a4a9c'], 1), day = city('#6db8f5', '#b5defa', '#e6f5ff', ['#ffb9a8', '#ffe08a', '#c4b0f0'], 0), gray = city('#46506e', '#6b7694', '#8e97ae', ['#59627f', '#646d8b', '#525b78'], 1);
  return { tex, draw(t, mode, fw, flash, dark) {
    c.globalAlpha = 1; c.drawImage(mode === 'day' ? day : mode === 'storm' ? gray : nye, 0, 0);
    if (mode === 'day') for (let i = 0; i < 3; i++) { const x = ((i * 430 + t * 14) % (w + 300)) - 150, y = 110 + i * 70; c.fillStyle = '#ffffff'; for (const [a, b, r] of [[0, 0, 44], [50, 8, 34], [-50, 10, 32], [10, -24, 34]]) { c.beginPath(); c.arc(x + a, y + b, r, 0, 7); c.fill(); } }
    if (mode === 'storm') {
      if (dark < 1) { c.globalAlpha = 1 - dark; c.drawImage(day, 0, 0); c.globalAlpha = 1; }
      for (let i = 0; i < 7; i++) { const x = ((i * 210 + t * 46) % (w + 400)) - 200, y = 40 + (i % 3) * 42; c.fillStyle = ['#3d4560', '#4c5573', '#434c69'][i % 3]; c.globalAlpha = 0.35 + 0.6 * dark; for (const [a, b, r] of [[0, 0, 80], [90, 14, 62], [-90, 16, 60], [20, -34, 62]]) { c.beginPath(); c.arc(x + a, y + b, r, 0, 7); c.fill(); } } c.globalAlpha = 1;
      if (flash > 0.02) { c.globalAlpha = Math.min(1, flash * 1.2); c.strokeStyle = '#fffbe0'; c.lineJoin = c.lineCap = 'round'; const P = [[800, 90], [752, 205], [806, 215], [735, 345], [782, 352], [700, 500]]; for (const [lw, st] of [[26, 'rgba(190,210,255,0.5)'], [11, '#fffbe0']]) { c.lineWidth = lw; c.strokeStyle = st; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.beginPath(); c.moveTo(735, 345); c.lineTo(662, 395); c.lineTo(650, 455); c.stroke(); } c.globalAlpha = 0.28 * flash; c.fillStyle = '#e8eeff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
      for (const [x0, s] of [[215, 1.1], [445, 0.85], [985, 1]]) { const b = (0.5 + 0.12 * Math.sin(t * 5 + x0) + 0.06 * Math.sin(t * 11 + x0)) * (0.4 + 0.6 * dark); c.strokeStyle = '#5a4238'; c.lineWidth = 22 * s; c.lineCap = 'round'; const tx = x0 + 150 * b * s, ty = h - 265 * s; c.beginPath(); c.moveTo(x0, h + 10); c.quadraticCurveTo(x0, h - 150 * s, tx, ty); c.stroke(); for (const [a, d, r, k] of [[-30, 26, 58, '#3f7d58'], [38, 18, 62, '#4a8c63'], [100, 34, 42, '#3f7d58'], [30, -30, 52, '#569a6e']]) { c.fillStyle = k; c.beginPath(); c.ellipse(tx + a * s + 8 * Math.sin(t * 9 + a), ty + d * s, r * s * 1.2, r * s * 0.8, 0.25, 0, 7); c.fill(); } }
      c.strokeStyle = 'rgba(214,228,255,0.62)'; c.lineWidth = 3; const q = rng(3); for (let i = 0; i < 130 * dark; i++) { const x = q() * (w + 300), sp = 900 + q() * 500, y = (q() * h + t * sp) % (h + 60) - 40, X = ((x + (y * 0.45)) % (w + 200)) - 60; c.beginPath(); c.moveTo(X, y); c.lineTo(X + 16, y + 36); c.stroke(); }
    }
    tex.needsUpdate = true;
  } };
}

export function makeRoom() {
  const g = new THREE.Group(), BZ = -3.8, r = rng(31);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) { const b = box(9.96, 0.1, 0.56, ['#d68f58', '#cf8650', '#dc9862', '#d28b55'][Math.floor(r() * 4)], 0.012); b.position.set(-10 + j * 10 + (i % 2) * 3, -0.05, BZ + i * 0.57); b.castShadow = false; g.add(b); }
  const wall = mesh(new THREE.PlaneGeometry(34, 9), std('#eeb0a4'), false, true); wall.position.set(0, 4.5, BZ); g.add(wall);
  g.add(bx(34, 0.95, 0.08, '#fff1e2', 0, 0.5, BZ + 0.04, 0.02), bx(34, 0.1, 0.14, '#ffffff', 0, 1.0, BZ + 0.07, 0.03));
  for (let i = 0; i < 24; i++) g.add(bx(1.0, 0.56, 0.03, '#ffe3cd', -13.8 + i * 1.2, 0.5, BZ + 0.09, 0.02));
  // 窗外: 每帧画在 canvas 上 (模式: nye 跨年夜 / storm 雷雨 / day 白天)
  const view = makeView(), WW = 4.6, WH = 2.6, HW = WW / 2, HH = WH / 2;
  const win = new THREE.Group(); win.position.set(-1.6, 3.3, BZ + 0.05); g.add(win);
  win.add(mesh(new THREE.PlaneGeometry(WW, WH), new THREE.MeshBasicMaterial({ map: view.tex, toneMapped: false }), false, false));
  for (const [w, h, x, y] of [[WW + 0.3, 0.16, 0, HH + 0.05], [WW + 0.3, 0.16, 0, -HH - 0.05], [0.16, WH + 0.2, -HW - 0.07, 0], [0.16, WH + 0.2, HW + 0.07, 0], [0.1, WH, 0, 0]]) win.add(bx(w, h, 0.14, '#ffffff', x, y, 0.05, 0.03));
  win.add(bx(WW + 0.6, 0.1, 0.36, '#ffffff', 0, -HH - 0.15, 0.16, 0.03), bx(WW + 1.7, 0.09, 0.09, '#c98a56', 0, HH + 0.27, 0.24, 0.03));
  const cur = []; for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const c = bx(0.27, WH + 0.55, 0.12, k % 2 ? '#b9a0e4' : '#a88dd8', 0, -0.05, 0.2 + (k % 2) * 0.05, 0.06); win.add(c); cur.push({ c, s, k }); }
  const burstL = new THREE.PointLight('#ffffff', 0, 14, 1.4); burstL.position.set(-1.6, 3.4, BZ + 1.6); g.add(burstL);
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
  const pics = new THREE.Group(); g.add(pics); for (const [x, y, c] of [[2.05, 3.55, '#8fd0b0'], [2.95, 3.95, '#ffd36a']]) pics.add(bx(0.74, 0.74, 0.07, '#ffffff', x, y, BZ + 0.05, 0.02), bx(0.58, 0.58, 0.05, c, x, y, BZ + 0.08, 0.02), sph(0.13, '#ffffff', x, y - 0.04, BZ + 0.1, 1, 0.8, 0.2), ...[-0.13, -0.045, 0.045, 0.13].map((d, i) => sph(0.05, '#ffffff', x + d, y + (i % 3 ? 0.13 : 0.07), BZ + 0.1, 0.8, 1, 0.3)));
  const rug = G(cyl(3.6, 3.6, 0.03, '#e8c890', 0, 0.015, 0, 64), cyl(3.3, 3.3, 0.035, '#8fb6dc', 0, 0.02, 0, 64)); rug.position.set(0.9, 0, 0.9); rug.children.forEach(m => m.castShadow = false); g.add(rug);
  const bed = makeBed(); bed.position.set(1.7, 0, 0.5); g.add(bed);
  return { g, pics, sofa, lamp, bulb, shadeM, bed, plant, win, shelf, burstL, rug,
    // o: mode, close 0..1 (窗帘), fw: 正在炸的烟花 [{x,y,c,age,s}], flash 0..1 (闪电), dark 0..1
    update(t, on = 1, o = {}) {
      const mode = o.mode || 'nye', cl = o.close || 0, fw = o.fw || [];
      bulb.intensity = 16 * on * (1 + 0.02 * Math.sin(t * 5)); shadeM.emissiveIntensity = lerp(0.05, 0.9, on);
      view.draw(t, mode, fw, o.flash || 0, o.dark ?? 1);
      cur.forEach(({ c, s, k }) => { c.position.x = s * (HW + 0.42 - k * lerp(0.075, 0.262, cl)) + 0.012 * Math.sin(t * 1.3 + k * 0.8 + s); c.rotation.z = 0.01 * Math.sin(t * 1.1 + k); });
      let e = 0, best = null; for (const f of fw) { const v = Math.exp(-f.age * 3.2) * Math.min(1, f.age / 0.06) * f.s; if (v > e) { e = v; best = f; } }
      if (mode === 'storm') { burstL.color.set('#cfdcff'); burstL.intensity = 26 * (o.flash || 0); burstL.position.x = -1.6; }
      else { burstL.intensity = 24 * e * (1 - 0.93 * cl); if (best) { burstL.color.set('#fff'); burstL.position.x = -1.6 + (best.x - 0.5) * WW; } }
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
  for (let i = 0; i < 90; i++) { const y = i % 3 !== 2, f = new THREE.Group(); f.add(cyl(0.025, 0.025, 0.34, '#4fa84a', 0, 0.17, 0, 6)); for (let k = 0; k < 5; k++) f.add(sph(0.075, y ? '#ffd93b' : '#ffffff', Math.cos(k * 1.257) * 0.085, 0.36, Math.sin(k * 1.257) * 0.085, 1, 0.45, 1)); f.add(sph(0.055, y ? '#ff9d2e' : '#ffd34d', 0, 0.38, 0)); f.traverse(m => { m.castShadow = false; }); const z = r() < 0.2 ? 2.4 + r() * 0.5 : -1.7 - r() * 9; f.scale.setScalar(0.9 + r() * 0.5); add(f, -24 + r() * 48, z); }
  for (let i = 0; i < 9; i++) { const t = G(cyl(0.2, 0.26, 1.5, '#a8724e', 0, 0.75), bx(1.7, 1.4, 1.5, ['#5fbf5a', '#74cc66', '#ffb3c8'][i % 3], 0, 2.1, 0, 0.4), bx(1.1, 0.9, 1.0, ['#74cc66', '#8bd97a', '#ffc8d8'][i % 3], 0.2, 3.0, 0.1, 0.3)); add(t, -24 + i * 5.3 + r() * 1.5, -9 - r() * 4); }
  for (let i = 0; i < 9; i++) { const c = ['#ffb3a0', '#ffe08a', '#c4b0f0', '#a8d8f0', '#ffc2d6'][i % 5], hh = 3.4 + (i * 7 % 4) * 0.9, b = G(bx(3.2, hh, 2, c, 0, hh / 2, 0, 0.2), bx(3.5, 0.3, 2.3, '#fff6ea', 0, hh, 0, 0.1)); for (let k = 0; k < 6; k++) b.add(bx(0.6, 0.62, 0.06, glow(k * 5 % 3 ? '#ffe9a8' : '#fff6dc', 0.7), -0.85 + (k % 3) * 0.85, hh - 0.9 - Math.floor(k / 3) * 1.15, 1.01, 0.04)); add(b, -24 + i * 5.33, -14.5); }
  const pathM = mesh(new THREE.PlaneGeometry(96, 2.9), std('#f3dcc0'), false, true); pathM.rotation.x = -Math.PI / 2; pathM.position.set(0, 0.012, 0.35); g.add(pathM); for (let i = 0; i < 16; i++) { const l = bx(1.2, 0.02, 0.1, '#fff6ea', 0, 0.02, 0, 0.01); l.castShadow = false; add(l, -24 + i * 3, 0.35); }
  const clouds = []; for (let i = 0; i < 7; i++) { const c = new THREE.Group(), m = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.35 }); for (const [x, y, s] of [[0, 0, 1.5], [1.5, -0.15, 1.1], [-1.5, -0.2, 1.05], [0.6, 0.6, 1.0]]) { const b = sph(s, m, x, y, 0, 1.15, 0.75, 0.6); b.castShadow = b.receiveShadow = false; c.add(b); } c.position.set(-26 + i * 8.5, 9 + (i * 3 % 4) * 1.4, -34); g.add(c); clouds.push(c); }
  return { g, update(t, s) { tex.offset.x = -(s / 8) % 1; objs.forEach(({ o, x0 }, i) => { o.position.x = ((x0 + s + 24) % 48 + 48) % 48 - 24; o.rotation.z = 0.07 * Math.sin(t * 2.3 + i); }); clouds.forEach((c, i) => { c.position.x = -30 + ((i * 8.5 + t * 0.35 + s * 0.05) % 60); }); } };
}

export function makeLab() {
  const g = new THREE.Group(), BZ = -3; const fl = mesh(new THREE.PlaneGeometry(40, 24), std('#dfe5ee'), false, true); fl.rotation.x = -Math.PI / 2; g.add(fl);
  for (let i = 0; i < 16; i++) { const l = bx(0.03, 0.01, 24, '#cdd6e2', -12 + i * 1.6, 0.003, 0, 0.004); l.castShadow = false; g.add(l); } for (let i = 0; i < 9; i++) { const l = bx(40, 0.01, 0.03, '#cdd6e2', 0, 0.003, BZ + i * 1.6, 0.004); l.castShadow = false; g.add(l); }
  const wall = mesh(new THREE.PlaneGeometry(40, 14), std('#fbfcff'), false, true); wall.position.set(0, 7, BZ); g.add(wall, bx(40, 1.3, 0.06, '#c4e6e0', 0, 0.65, BZ + 0.03, 0.02), bx(40, 0.09, 0.1, '#8fcfc4', 0, 1.33, BZ + 0.05, 0.02));
  // 墙上: 大窗 + 爪印挂板 + 小架子和瓶瓶罐罐
  g.add(bx(2.0, 1.9, 0.1, '#ffffff', -1.35, 3.5, BZ + 0.05, 0.05), bx(1.76, 1.66, 0.08, glow('#a9dcff', 0.35), -1.35, 3.5, BZ + 0.08, 0.03), bx(0.08, 1.7, 0.1, '#ffffff', -1.35, 3.5, BZ + 0.1, 0.02), bx(1.8, 0.08, 0.1, '#ffffff', -1.35, 3.5, BZ + 0.1, 0.02));
  const cl = G(sph(0.2, '#ffffff', 0, 0, 0, 1.2, 0.8, 0.2), sph(0.15, '#ffffff', 0.2, -0.03, 0, 1.2, 0.8, 0.2), sph(0.14, '#ffffff', -0.2, -0.04, 0, 1.2, 0.8, 0.2)); g.add(cl);
  g.add(bx(1.2, 1.3, 0.08, '#ffe08a', 1.45, 3.6, BZ + 0.05, 0.05), bx(1.04, 1.14, 0.06, '#fffdf4', 1.45, 3.6, BZ + 0.08, 0.03), sph(0.24, '#ff9fb8', 1.45, 3.45, BZ + 0.12, 1.1, 0.85, 0.15), ...[-0.28, -0.1, 0.1, 0.28].map((d, i) => sph(0.1, '#ff9fb8', 1.45 + d, 3.72 + (i % 3 ? 0.1 : 0), BZ + 0.12, 0.85, 1.1, 0.2)));
  g.add(bx(1.7, 0.08, 0.4, '#e6cfa8', 1.45, 2.25, BZ + 0.22, 0.03)); ['#ff9fb8', '#8fd0b0', '#ffd36a', '#9cc4f2', '#c4b0f0'].forEach((c, i) => g.add(cyl(0.1, 0.12, 0.3 + (i % 3) * 0.08, c, 0.8 + i * 0.32, 2.45 + (i % 3) * 0.04, BZ + 0.24), cyl(0.06, 0.06, 0.08, '#ffffff', 0.8 + i * 0.32, 2.66 + (i % 3) * 0.08, BZ + 0.24)));
  const chair = G(bx(0.9, 0.12, 0.8, '#f4a9bd', 0, 0.74, 0, 0.05), bx(0.9, 0.95, 0.12, '#f4a9bd', 0, 1.25, -0.38, 0.06), ...[-0.36, 0.36].flatMap(x => [-0.32, 0.32].map(z => bx(0.09, 0.7, 0.09, '#d9a97a', x, 0.35, z, 0.03)))); g.add(chair);
  const board = G(bx(0.14, 2.05, 1.9, '#c9d0dc', 0, 1.13, 0, 0.05), bx(0.18, 0.1, 1.96, '#aab4c4', 0, 2.15, 0, 0.04), bx(0.55, 0.1, 0.16, '#aab4c4', 0, 0.05, 0.75, 0.04), bx(0.55, 0.1, 0.16, '#aab4c4', 0, 0.05, -0.75, 0.04)); g.add(board);
  return { g, chair, board, update(t) { cl.position.set(-1.35 + 0.5 * Math.sin(t * 0.25), 3.85, BZ + 0.13); } };
}
