// 第十集(新版)新增: 过年红毛衣芒果、负鼠、豁口碗、烤鸡、冰块、三张钱、铁盒
import { THREE, std, mesh, group, rbox, ball, cyl, fball, canvasTex } from './furlib.js';
import { makePlushCat } from './plushcat.js';
import { makePup, scarf } from './pup.js';
import { dress } from './cast.js';
import * as K from './cast6.js';
import * as M from './cast10.js';
const MB = { eyeX: 0.3, eyeY: -0.075, browCol: '#a8506a' }, lam = M.lam;
const wrap = p => { p.root.visible = false; p.root.traverse(q => { if (q.isMesh) q.frustumCulled = false; }); return p; };
const zh = (g, s, x, y, z, c) => { g.font = `bold ${z}px "WenQuanYi Zen Hei"`; g.textAlign = 'center'; g.fillStyle = c; g.fillText(s, x, y); };
const cherry = () => { const g = group(), sc = scarf('#9cc98a', 0.36, 0.0); g.add(sc); for (const k of [-1, 1]) g.add(ball(std('#e0344a'), k * 0.075, -0.2, 0.52, 0.06)); return g; };
export const makeMangoD = () => wrap(dress(makePlushCat('pink', { hat: false, neck: cherry, coat: q => q.y < 0.28 ? '#fff4e6' : Math.abs(q.y - 0.52) < 0.05 && Math.sin(q.x * 22) > 0 ? '#ffd9a0' : '#d8303c' }), MB));
export function makePossum() {   // 负鼠: 灰毛、大粉耳朵、粉鼻头
  const p = makePup({ seed: 44, base: '#8f8a9a', belly: '#efe9e2', sock: '#6d6878', ear: 'round', earCol: '#7d788a', earIn: '#ff9fb2', earS: 0.95, len: 0.09, tail: 'none', brow: null, muzS: 0.6, muzL: 0.8, muzY: -0.22, muz: '#e9e2dc', nose: '#ff8fa6', eye: 1.15, eyeX: 0.32, eyeY: -0.02, iris: '#5a3a2a', deep: '#1c1013', lipT: 0.012, lipZ: 0.045, furO: { bend: [0, -0.6, 0], dark: 0.72 } }); return wrap(dress(p, { eyeX: 0.32, eyeY: -0.02 }));
}
// 小时候啃过的碗: 碗边有个豁口 (朝 +z)
export function chipBowl(name = '芒果', chip = 1) {
  const g = group(), R = 0.3, dip = a => { const d = Math.abs(Math.atan2(Math.sin(a - 0.35), Math.cos(a - 0.35))); return chip && d < 0.24 ? 0.085 * (1 - (d / 0.24) ** 2) ** 0.6 : 0; };
  const s = new THREE.CylinderGeometry(R, 0.17, 0.25, 96, 8, true), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = (y + 0.125) / 0.25, r = 0.17 + (R - 0.17) * Math.pow(u, 0.6), a = Math.atan2(x, z); P.setXYZ(i, r * Math.sin(a), y + 0.125 - dip(a) * u, r * Math.cos(a)); } s.computeVertexNormals();
  g.add(mesh(s, lam('#fffdf8', { side: THREE.DoubleSide }))); const t = new THREE.TorusGeometry(R, 0.014, 8, 120), Q = t.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), a = Math.atan2(x, y); Q.setXYZ(i, x, 0.25 + z - dip(a), y); } t.computeVertexNormals(); g.add(mesh(t, lam(chip ? '#ff8fa6' : '#4a8fd6')));
  g.add(cyl(0.15, 0.16, 0.05, lam('#fffdf8'), 0, 0.02, 0, 32), cyl(0.27, 0.2, 0.1, lam('#fff6e6'), 0, 0.12, 0, 32));
  if (name) { const c = K.card(120, 60, 0.24, 0.12, q => { q.fillStyle = '#fffdf8'; q.fillRect(0, 0, 120, 60); zh(q, name, 60, 44, 44, '#e8588a'); }); c.position.set(-0.05, 0.115, 0.262); c.rotation.set(0.42, -0.18, 0); g.add(c); }
  return g;
}
export function roast() { const m = lam('#d98232'), g = group(ball(m, 0, 0.24, 0, 0.36, 0.24, 0.28), ball(lam('#e89a48'), 0, 0.36, 0.04, 0.24, 0.14, 0.2)); for (const k of [-1, 1]) { const l = ball(m, k * 0.28, 0.2, 0.14, 0.14, 0.12, 0.13), b = cyl(0.035, 0.04, 0.2, lam('#fff3dc'), k * 0.42, 0.26, 0.2, 10); b.rotation.z = -k * 1.0; g.add(l, b, ball(lam('#fff3dc'), k * 0.51, 0.31, 0.2, 0.055)); } g.add(cyl(0.5, 0.36, 0.06, lam('#ffffff'), 0, 0.03, 0, 36)); return g; }
export const iceCube = () => { const g = group(rbox(0.52, 0.42, 0.46, new THREE.MeshLambertMaterial({ color: '#bfeaff', transparent: true, opacity: 0.82, emissive: '#6fc4f0', emissiveIntensity: 0.3 }), 0, 0.21, 0, 0.07)); g.add(rbox(0.09, 0.2, 0.01, new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.13, 0.27, 0.235, 0.004)); return g; };
export const note100 = () => { const g = group(), c = K.card(200, 100, 0.62, 0.31, q => { q.fillStyle = '#ef6a72'; q.fillRect(0, 0, 200, 100); q.strokeStyle = '#ffd9dc'; q.lineWidth = 5; q.strokeRect(6, 6, 188, 88); q.fillStyle = '#ffb3b8'; q.beginPath(); q.arc(52, 50, 26, 0, 7); q.fill(); zh(q, '100', 130, 66, 46, '#fff6ea'); }); c.material.side = THREE.DoubleSide; g.add(c); return g; };
export function tin() { const g = group(rbox(0.96, 0.56, 0.62, lam('#4a8fd6'), 0, 0.28, 0, 0.05), rbox(0.72, 0.012, 0.36, lam('#1f3a6a'), 0, 0.562, 0, 0.005)); const c = K.card(240, 130, 0.82, 0.44, q => { q.fillStyle = '#fff6e0'; q.fillRect(0, 0, 240, 130); q.strokeStyle = '#e3303a'; q.lineWidth = 7; q.strokeRect(5, 5, 230, 120); zh(q, '芒果的机票', 120, 66, 42, '#e3303a'); zh(q, "Mango's ticket", 120, 104, 25, '#42263f'); }); c.position.set(0, 0.28, 0.313); g.add(c); return g; }
export const lid = () => rbox(1.0, 0.1, 0.66, lam('#3a78c0'), 0, 0, 0, 0.04);
export function button4() { const g = group(cyl(0.16, 0.16, 0.05, lam('#8464c4'), 0, 0, 0, 28)); for (let i = 0; i < 4; i++) g.add(cyl(0.024, 0.024, 0.056, lam('#3a2a60'), 0.05 * Math.cos(i * 1.57 + 0.78), 0, 0.05 * Math.sin(i * 1.57 + 0.78), 10)); return g; }
export function biscuit() { const s = new THREE.Shape(); s.absarc(0, 0, 0.24, 0.35, Math.PI - 0.1); for (let i = 0; i < 5; i++) s.lineTo(-0.2 + i * 0.1, i % 2 ? 0.07 : 0.0); const g = group(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), lam('#d9964a'))); for (const [x, y] of [[-0.08, 0.12], [0.06, 0.16], [0.1, 0.07]]) g.add(ball(lam('#6a3a1c'), x, y, 0.08, 0.026)); return g; }
// 涨价方块
export const PRICES = [980, 1180, 1420, 1690, 1990, 2350, 2780, 3300];
export const priceBlock = i => { const c = ['#ffd23a', '#ffbe3a', '#ffab3c', '#ff983f', '#ff8442', '#ff7044', '#ff5c48', '#e8303a'][i], g = group(rbox(1.3, 0.56, 0.9, lam(c), 0, 0.28, 0, 0.07)), t = K.card(260, 104, 1.2, 0.48, q => { q.fillStyle = c; q.fillRect(0, 0, 260, 104); zh(q, '$' + PRICES[i], 130, 74, 66, i > 4 ? '#ffffff' : '#7a2a1c'); }); t.position.set(0, 0.28, 0.456); g.add(t); return g; };
// 韭菜鸡蛋馅
export function filling() { const g = group(cyl(0.56, 0.4, 0.3, lam('#8fd0f5'), 0, 0.15, 0, 40)), r = mesh(new THREE.TorusGeometry(0.56, 0.03, 8, 44), lam('#ffffff')); r.rotation.x = Math.PI / 2; r.position.y = 0.3; g.add(r); for (let i = 0; i < 70; i++) { const a = i * 2.4, q = Math.sqrt(i / 70) * 0.48, y = 0.3 + 0.14 * (1 - (q / 0.48) ** 2); const b = i % 3 ? rbox(0.12, 0.03, 0.045, lam(['#3f9f3a', '#5cc04c', '#2f8a34'][i % 3 + (i % 2 ? 0 : -1)] || '#3f9f3a'), 0, 0, 0, 0.012) : ball(lam('#ffd23a'), 0, 0, 0, 0.065, 0.045, 0.055); b.position.set(q * Math.cos(a), y, q * Math.sin(a)); b.rotation.set(0.4 * Math.sin(i), i * 1.9, 0.4 * Math.cos(i * 2)); g.add(b); } return g; }
export function vinegar() { const g = group(cyl(0.16, 0.17, 0.62, lam('#4a2018'), 0, 0.31, 0, 24), cyl(0.06, 0.13, 0.2, lam('#4a2018'), 0, 0.71, 0, 20), cyl(0.075, 0.075, 0.1, lam('#e3303a'), 0, 0.85, 0, 20)); const c = K.card(110, 120, 0.26, 0.28, q => { q.fillStyle = '#ffe14a'; q.fillRect(0, 0, 110, 120); zh(q, '醋', 55, 72, 70, '#a01c24'); zh(q, 'VINEGAR', 55, 104, 22, '#42263f'); }); c.position.set(0, 0.33, 0.175); g.add(c); return g; }
// 大特写的爪子 (手背朝镜头): 四个脚趾 + 长胳膊
export function bigPaw() { const c = '#f7bccb', F = { len: 0.06, n: 11, d: 10 }, g = group(fball(c, 0, 0.18, 0, 0.25, 0.17, 0.27, F)); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.44; g.add(fball('#fffaf5', 0.27 * Math.sin(a), 0.15, 0.08 + 0.24 * Math.cos(a), 0.09, 0.11, 0.12, { ...F, len: 0.045, d: 8 })); } for (let i = 0; i < 4; i++) g.add(fball(i % 2 ? '#ec9bb1' : c, 0, 0.42 + i * 0.27, -0.14 - i * 0.05, 0.19 + 0.012 * i, 0.22, 0.19, F)); g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return g; }
