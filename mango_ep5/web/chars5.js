// 第五集道具: 方块圣诞服 (正面两扇门, 拉链一拉就开) / 棉花胡子 (0 蓬松 .. 1 湿透) / 圣诞帽 / 透明伞 / 冰块 / 冰雹 / 温度计 / 圣诞树
import * as THREE from 'three';
import { clamp, lerp, rng, canvasTex, std, rbox, mesh, box } from './util.js';
const at = (m, x, y, z, p) => { m.position.set(x, y, z); if (p) p.add(m); return m; };
const zh = (g, s, x, y, size, col, al = 'center') => { g.font = `bold ${size}px "WenQuanYi Zen Hei"`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y); };
const tagT = canvasTex(260, 150, g => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 260, 150); g.strokeStyle = '#c9b48f'; g.lineWidth = 6; g.strokeRect(5, 5, 250, 140); zh(g, 'SIZE 尺码', 130, 50, 34, '#8a5a7a'); zh(g, '袋熊', 130, 118, 62, '#42263f'); });
const fragT = canvasTex(300, 200, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 300, 200); g.strokeStyle = '#e8455f'; g.lineWidth = 14; g.strokeRect(9, 9, 282, 182); zh(g, '易碎 ↑↑', 150, 92, 64, '#e8455f'); zh(g, 'FRAGILE', 150, 158, 52, '#42263f'); });

export const SW = 1.72, SH = 1.28, SD = 1.36;
export function makeSuit() {   // 原点在衣服底边中心
  const root = new THREE.Group(), red = std('#e0344a'), redD = std('#a81f36'), wh = std('#fffdfa'), blk = std('#2b2330'), gold = std('#ffc93a'), T = 0.06;
  at(box(SW, SH, T, red, 0.025), 0, SH / 2, -SD / 2 + T / 2, root); for (const s of [-1, 1]) { at(box(T, SH, SD, red, 0.025), s * (SW / 2 - T / 2), SH / 2, 0, root); at(box(0.08, 0.2, SD + 0.06, wh, 0.035), s * SW / 2, 0.1, 0, root); at(box(0.05, 0.17, SD + 0.02, blk, 0.012), s * SW / 2, 0.52, 0, root); }
  at(box(SW - 0.04, T, SD - 0.04, red, 0.02), 0, SH - T / 2, 0, root); at(box(SW + 0.06, 0.2, 0.08, wh, 0.035), 0, 0.1, -SD / 2, root); at(box(SW + 0.02, 0.17, 0.05, blk, 0.012), 0, 0.52, -SD / 2, root); at(box(1.3, 0.16, 1.06, wh, 0.07), 0, SH + 0.03, 0, root);
  const tag = mesh(new THREE.PlaneGeometry(0.66, 0.38), std('#ffffff', { map: tagT })); tag.rotation.y = Math.PI; at(tag, -0.42, 1.0, -SD / 2 - 0.012, root);
  const doors = []; for (const s of [-1, 1]) { const p = new THREE.Group(); at(p, s * SW / 2, 0, SD / 2 - T / 2, root); const w = SW / 2; at(box(w, SH, T, red, 0.02), -s * w / 2, SH / 2, 0, p); at(box(w - 0.02, SH - 0.1, 0.02, redD, 0.005), -s * w / 2, SH / 2, -T / 2 - 0.004, p); at(box(w + 0.03, 0.2, 0.09, wh, 0.035), -s * (w / 2 - 0.015), 0.1, 0.01, p); at(box(w, 0.17, 0.05, blk, 0.01), -s * w / 2, 0.52, 0.02, p); at(box(0.11, SH, 0.08, wh, 0.03), -s * (w - 0.055), SH / 2, 0.01, p); doors.push(p); }
  const bk = at(box(0.34, 0.28, 0.06, gold, 0.03), SW / 2 * -1 + 0.02, 0.52, 0.045, doors[1]); at(box(0.2, 0.14, 0.02, blk, 0.01), 0, 0, 0.03, bk);
  for (const y of [0.8, 1.08]) at(mesh(new THREE.SphereGeometry(0.08, 16, 12), wh), -SW / 2, y, 0.06, doors[1]);
  const pull = at(box(0.06, 0.14, 0.04, '#d5dae3', 0.015), 0, 1.16, SD / 2 + 0.06, root);
  const frag = mesh(new THREE.PlaneGeometry(0.72, 0.48), std('#ffffff', { map: fragT }), false); at(frag, -0.4, 0.96, SD / 2 + 0.02, root); frag.rotation.z = 0.12; frag.visible = false;
  root.traverse(o => { if (o.isMesh && o !== frag && o !== tag) o.castShadow = true; });
  return { root, frag, tag, set(open = 0, zip = 0) { doors[0].rotation.y = -1.9 * open; doors[1].rotation.y = 1.9 * open; pull.visible = zip > 0 && open < 0.05; pull.position.y = lerp(1.16, 0.12, zip); } };
}
export function sleeve(w, h, d) { const g = new THREE.Group(); at(box(w, h, d, '#e0344a', 0.03), 0, -h / 2 + 0.08, 0, g); at(box(w + 0.06, 0.13, d + 0.06, '#fffdfa', 0.05), 0, -h + 0.08, 0, g); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }

// 棉花胡子: 挂在头上, 原点 = 下巴 (头前面中央). 每一撮单独缩放
export function makeBeard() {
  const root = new THREE.Group(), m = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.08 }), T = [];
  const add = (x, y, z, r, sy = 1) => { const p = new THREE.Group(); at(p, x, y, z, root); const b = mesh(new THREE.SphereGeometry(r, 18, 14), m); b.scale.set(1, sy, 0.75); b.position.y = -r * sy * 0.4; p.add(b); T.push({ p, x, r }); };
  for (const [x, y] of [[-0.55, 0.25], [-0.46, 0.08], [0.46, 0.08], [0.55, 0.25]]) add(x, y, 0.0, 0.15); for (const x of [-0.32, -0.11, 0.11, 0.32]) add(x, -0.02, 0.06, 0.17); for (const x of [-0.24, 0, 0.24]) add(x, -0.18, 0.13, 0.17); add(-0.1, -0.33, 0.16, 0.14, 1.2); add(0.1, -0.33, 0.16, 0.14, 1.2);
  const c0 = new THREE.Color('#ffffff'), c1 = new THREE.Color('#c3d6ea');
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, set(wet, t) { m.color.lerpColors(c0, c1, wet); T.forEach(({ p, x }, i) => { p.scale.set(lerp(1, 0.46, wet), lerp(1, 1.75 + 0.25 * Math.sin(i * 2.7), wet), lerp(1, 0.6, wet)); p.rotation.z = -x * 0.3 * wet + 0.05 * Math.sin(t * 2.2 + i); }); } };
}
export function makeSantaHat() {   // 原点 = 头顶
  const root = new THREE.Group(), red = std('#e0344a'), wh = std('#fffdfa'); at(box(1.32, 0.24, 1.04, wh, 0.1), 0, 0.05, 0, root);
  const segs = []; let par = root; for (let i = 0; i < 4; i++) { const s = new THREE.Group(); s.position.y = i ? 0.2 : 0.14; const w = 0.86 - i * 0.2; at(box(w, 0.28, w * 0.86, red, 0.09), 0, 0.1, 0, s); par.add(s); par = s; segs.push(s); } const pom = at(mesh(new THREE.SphereGeometry(0.17, 18, 14), wh), 0, 0.28, 0, par);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, set(t, wind = 0) { segs.forEach((s, i) => s.rotation.z = -(i ? 0.36 : 0.12) - 0.07 * Math.sin(t * 2.6 - i * 0.6) + wind * 0.25 * Math.sin(t * 19 - i)); } };
}
export function makeUmbrella() {   // 透明伞, 原点 = 握把
  const root = new THREE.Group(), clr = new THREE.MeshLambertMaterial({ color: '#dff3ff', transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }), wh = std('#ffffff'); at(box(0.05, 1.9, 0.05, '#ffffff', 0.02), 0, 0.85, 0, root); at(box(0.09, 0.24, 0.09, '#ff8fab', 0.04), 0, -0.06, 0, root);
  const top = new THREE.Group(); at(top, 0, 1.25, 0, root); const R = 1.05, dome = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 12, 0, 6.2832, 0, 1.15), clr); dome.scale.y = 0.75; dome.position.y = -0.12; top.add(dome); at(box(0.06, 0.16, 0.06, '#ff8fab', 0.02), 0, R * 0.75 - 0.08, 0, top);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; for (let k = 0; k < 6; k++) { const q = (k + 0.5) / 6 * 1.15, b = box(0.024, 0.024, R * 1.15 / 6 * 0.98, wh, 0.006); b.position.set(Math.sin(a) * Math.sin(q) * R, Math.cos(q) * R * 0.75 - 0.12, Math.cos(a) * Math.sin(q) * R); b.lookAt(top.position.x + Math.sin(a) * Math.sin(q + 0.1) * R, Math.cos(q + 0.1) * R * 0.75 - 0.12, Math.cos(a) * Math.sin(q + 0.1) * R); b.castShadow = false; top.add(b); } }
  const rim = mesh(new THREE.TorusGeometry(R * Math.sin(1.15), 0.02, 8, 48), wh); rim.rotation.x = Math.PI / 2; rim.position.y = Math.cos(1.15) * R * 0.75 - 0.12; top.add(rim);
  return { root, top, set(k) { top.scale.set(lerp(0.12, 1, k), lerp(1.5, 1, k), lerp(0.12, 1, k)); } };
}
export function makeIce(s = 0.46) { const r = new THREE.Group(); const b = mesh(rbox(s, s, s, 0.07), new THREE.MeshLambertMaterial({ color: '#a9e0ff', transparent: true, opacity: 0.82, emissive: '#7cc8f5', emissiveIntensity: 0.35 })); r.add(b); const h = mesh(new THREE.PlaneGeometry(s * 0.2, s * 0.6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }), false, false); h.rotation.z = -0.35; at(h, -s * 0.22, s * 0.08, s / 2 + 0.006, r); const h2 = h.clone(); h2.scale.setScalar(0.45); at(h2, s * 0.2, -s * 0.2, s / 2 + 0.006, r); return r; }
// 冰雹: 实例化小球, 落地弹一下. tops = 会挡住冰雹的台面 [x,z,r,y]
export function makeHail(n = 170) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), std('#ffffff', { emissive: new THREE.Color('#dff0ff'), emissiveIntensity: 0.35 }), n), m = new THREE.Matrix4(), R = rng(31); im.castShadow = false; im.frustumCulled = false; const P = Array.from({ length: n }, () => [R(), R(), R(), R(), R()]);
  return { root: im, set(t, t0, area, tops = []) { im.visible = t > t0; P.forEach((p, i) => { const per = 1.15 + p[4] * 0.3, u = (t - t0) + p[2] * per * 1.0 - per, cyc = Math.floor(u / per), a = u - cyc * per; const h = (Math.sin((cyc + 3) * 12.9898 + i * 78.233) * 43758.5453) % 1, x = area[0] + (((p[0] + Math.abs(h)) % 1) - 0.5) * area[2], z = area[1] + (((p[1] + Math.abs(h) * 1.7) % 1) - 0.5) * area[3]; let y0 = 0.05; for (const [tx, tz, r, ty] of tops) if (Math.hypot(x - tx, z - tz) < r) y0 = ty; const fall = 0.42; let y, dx = 0, k = 0.7 + p[3] * 0.8; if (cyc < 0) y = -9; else if (a < fall) { y = lerp(7.5, y0, a / fall); dx = -0.5 * (1 - a / fall); } else { const b = a - fall; y = y0 + (2.3 + p[3]) * b - 6.5 * b * b; dx = (p[4] - 0.5) * 1.6 * b; if (y < y0) y = y0 > 0.1 ? y0 - 5 * (b - 0.4) : 0.05; if (a > per - 0.12) k *= (per - a) / 0.12; } m.makeScale(k, k, k); m.setPosition(x + dx, y, z); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; } };
}
export function makeThermo(r = 0.52) {   // 老式圆温度计: 指针 + 中间大数字
  const root = new THREE.Group(), tex = canvasTex(300, 300, () => {}); const c = mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.12, 48), std('#c98a3a')); c.rotation.x = Math.PI / 2; root.add(c); const f = mesh(new THREE.CircleGeometry(r, 48), std('#ffffff', { map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.22 }), false); f.position.z = 0.066; root.add(f); let last = null;
  return { root, set(v) { v = Math.round(v * 5) / 5; if (v === last) return; last = v; const g = tex.userData.g, C = 150; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 300, 300); const A = q => (135 + q / 50 * 270) * Math.PI / 180; const seg = [['#58b8ff', 0, 15], ['#7ed08a', 15, 26], ['#ffc53a', 26, 34], ['#ff5a4a', 34, 50]]; g.lineWidth = 24; g.lineCap = 'butt'; for (const [col, a, b] of seg) { g.strokeStyle = col; g.beginPath(); g.arc(C, C, 126, A(a), A(b)); g.stroke(); }
    g.strokeStyle = '#42263f'; g.lineWidth = 4; for (let q = 0; q <= 50; q += 10) { g.beginPath(); g.moveTo(C + 112 * Math.cos(A(q)), C + 112 * Math.sin(A(q))); g.lineTo(C + 98 * Math.cos(A(q)), C + 98 * Math.sin(A(q))); g.stroke(); }
    g.strokeStyle = '#e8455f'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(C + 62 * Math.cos(A(v)), C + 62 * Math.sin(A(v))); g.lineTo(C + 112 * Math.cos(A(v)), C + 112 * Math.sin(A(v))); g.stroke(); zh(g, `${Math.round(v)}°`, C + 10, C + 34, 96, v > 33 ? '#e0344a' : v < 26 ? '#2f7fd0' : '#c9822a'); zh(g, 'MELBOURNE', C, 250, 22, '#8a5a7a'); tex.needsUpdate = true; } };
}
export function makeTree() { const root = new THREE.Group(); at(box(0.24, 0.4, 0.24, '#8a5634', 0.04), 0, 0.2, 0, root); const cols = ['#e8455f', '#ffd23a', '#5ab0ee', '#ff9fc2'], R = rng(8), g1 = std('#3f9a62'); for (let i = 0; i < 4; i++) { const w = 1.4 - i * 0.32; at(box(w, 0.42, w * 0.8, g1, 0.12), 0, 0.6 + i * 0.4, 0, root); for (let k = 0; k < 3 - (i > 2); k++) at(mesh(new THREE.SphereGeometry(0.075, 12, 10), std(cols[(i + k) % 4])), (k - 1 + R() * 0.3) * w * 0.3, 0.55 + i * 0.4, w * 0.4 + 0.03, root); at(box(w + 0.03, 0.05, w * 0.8 + 0.03, '#fffdfa', 0.02), 0, 0.42 + i * 0.4, 0, root); } const s = at(box(0.24, 0.24, 0.08, '#ffd23a', 0.03), 0, 2.2, 0, root); s.rotation.z = 0.785; root.traverse(o => { if (o.isMesh) o.castShadow = true; }); return root; }
// 炸开的毛球
export function makeFluff(col, n = 520) {
  const g = new THREE.Group(), RX = 1.12, RY = 0.92, RZ = 1.0; const core = mesh(new THREE.SphereGeometry(1, 32, 24), std(col)); core.scale.set(RX * 0.93, RY * 0.93, RZ * 0.93); g.add(core);
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 12, 9), std('#ffffff'), n), o = new THREE.Object3D(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), R = rng(17); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), v = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); o.position.set(v.x * RX, v.y * RY, v.z * RZ); o.quaternion.setFromUnitVectors(up, new THREE.Vector3(v.x + (R() - 0.5) * 0.5, v.y - 0.15 + (R() - 0.5) * 0.5, v.z).normalize()); { const q = 0.75 + R() * 0.45; o.scale.set(q, q * 1.75, q); } o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(['#fbd3e0', '#fde0e9', '#f9c3d5'][i % 3])); } im.castShadow = true; im.receiveShadow = true; g.add(im); return g;
}
