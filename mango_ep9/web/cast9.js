// 第九集角色: 均码制服的芒果 (拖到脚踝 + 大帽子 + 毛巾 + 球印)、袋鼠选手、鸸鹋选手、小沙袋鼠捡球员、挂三张工牌的鹦鹉、墨镜渔夫帽缅因猫
import { THREE, V, clamp, smooth, lerp, std, mesh, group, rbox, ball, cyl, fur, fball, taper, ringGeo, blob, canvasTex } from './furlib.js';
import { makePup, scarf } from './pup.js';
import { makePlushCat, shades } from './plushcat.js';
import { dress } from './cast.js';
import * as K from './cast6.js';
export const NAVY = '#2b4a9c', NAVY2 = '#1f3777', TEAL = '#12a594', FELT = '#d6f03a';
const C = c => new THREE.Color(c), F0 = { bend: [0, 0, 0] }, MB = { eyeX: 0.3, eyeY: -0.075, browCol: '#a8506a' };
const CLOTH = { len: 0.022, n: 5, freq: 110, ...F0 };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
// ---------------- 网球: 绒毛 + 白缝线
const seam = canvasTex(512, 256, (g, w, h) => { g.fillStyle = FELT; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 15; g.beginPath(); for (let i = 0; i <= 128; i++) { const u = i / 128, y = h * (0.5 + 0.27 * Math.sin(u * Math.PI * 4)); i ? g.lineTo(u * w, y) : g.moveTo(0, y); } g.stroke(); });
export function makeBall(r = 0.16) { const g = group(), m = mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshLambertMaterial({ map: seam, emissive: '#5a6a00', emissiveIntensity: 0.3 })); m.scale.setScalar(r); g.add(m); const f = fur(new THREE.IcosahedronGeometry(r * 0.98, 5), FELT, { len: r * 0.1, n: 5, freq: 120, ...F0 }); f.children[0].visible = false; g.add(f); g.userData.r = r; return g; }
// ---------------- 帽子: 半球 + 帽檐, 可以滑下来盖住眼睛
const capGeo = (rx, ry, rz) => blob((u, o) => o.set(u.x * rx, Math.max(u.y, -0.12) * ry, u.z * rz), 16);
function makeCap(col = NAVY, s = 1) {
  const g = group(); g.add(fur(capGeo(0.86 * s, 0.6 * s, 0.8 * s), (p) => [Math.abs(p.x) < 0.012 || Math.abs(p.z) < 0.012 ? NAVY2 : col, 1], CLOTH));
  const br = fur(blob((u, o) => { const z = Math.max(u.z, -0.05); o.set(u.x * 0.6 * s, u.y * 0.045 - 0.1 * u.x * u.x, 0.55 * s + z * 0.62 * s); }, 12), NAVY2, CLOTH); br.position.y = -0.02; br.rotation.x = 0.1; g.add(br); g.add(ball(std('#ffffff'), 0, 0.6 * s, 0, 0.06, 0.04, 0.06)); return g;
}
// 脸上的球印: 贴着脸颊的一小块曲面, 圆圈 + 两道缝线
function makeMark() {
  const t = canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.fillStyle = 'rgba(236,62,96,.5)'; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill(); g.strokeStyle = 'rgba(214,30,72,.95)'; g.lineWidth = 15; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.lineWidth = 13; g.strokeStyle = 'rgba(255,240,236,.95)'; for (const k of [-1, 1]) { g.beginPath(); g.arc(128 + k * 128, 128, 92, k < 0 ? -0.95 : Math.PI - 0.95, k < 0 ? 0.95 : Math.PI + 0.95); g.stroke(); } });
  const g = new THREE.PlaneGeometry(0.5, 0.5, 14, 14), p = g.attributes.position, c = V(0.47, -0.16, 0), R = [0.76 + 0.115, 0.665 + 0.115, 0.655 + 0.125];
  for (let i = 0; i < p.count; i++) { const x = c.x + p.getX(i), y = c.y + p.getY(i), q = 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2; p.setXYZ(i, x, y, R[2] * Math.sqrt(Math.max(0.02, q))); } g.computeVertexNormals();
  const m = mesh(g, new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false); m.renderOrder = 2; return m;
}
// 毛巾: 搭在帽子上, 两边垂下来
export function towelGeo() {
  const nx = 40, nz = 14, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, R = 0.93;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, w = p.getY(i) * 2, L = u * 2.15, a = clamp(L / R, -1.45, 1.45), rest = Math.abs(L) - Math.abs(a) * R, sg = Math.sign(u);
    let x = R * Math.sin(a), y = R * 0.93 * Math.cos(a); if (rest > 0) { y -= rest; x += sg * rest * 0.1; } const drop = smooth(Math.abs(u) * 1.3); p.setXYZ(i, x + 0.025 * Math.sin(w * 7 + u * 3) * drop, y - 0.1 * w * w * (1 - drop) - 0.04 * Math.cos(w * 6) * drop, w * lerp(0.74, 0.44, drop) + 0.02 * Math.sin(u * 12)); }
  g.computeVertexNormals(); return g;
}
export const towelM = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#8f93a4', map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(150,170,205,${0.1 + 0.12 * ((i * 37) % 10) / 10})`; g.fillRect((i * 97.3) % w, (i * 53.7) % h, 3, 3); } g.fillStyle = '#4bb8e8'; for (const x of [34, 58, w - 46, w - 70]) g.fillRect(x, 0, 12, h); }) });
export const makeTowelHead = () => mesh(towelGeo(), towelM);
export function makeTowelHand() { const g = new THREE.PlaneGeometry(0.62, 0.9, 10, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 14) + 0.03 * Math.sin(p.getY(i) * 6)); g.computeVertexNormals(); const m = mesh(g, towelM.clone()); m.material.map = towelM.map.clone(); m.material.map.rotation = Math.PI / 2; m.material.map.center.set(0.5, 0.5); return m; }

// 均码制服: 上身 polo + 一直拖到脚踝的下摆 + 过长的袖子
export function makeMangoU() {
  const polo = q => q.y > 0.9 ? '#fffaf2' : (q.z > 0 && Math.abs(q.x) < 0.03 && q.y > 0.68) ? '#fffaf2' : NAVY;
  const p = dress(makePlushCat('pink', { hat: false, coat: polo }), MB);
  const g = blob((u, o) => { const k = (1 - u.y) / 2, y = lerp(0.86, 0.02, k), r = lerp(0.42, 0.78, smooth(k * 1.15)), q = Math.hypot(u.x, u.z) || 1, f = Math.min(1, Math.sqrt(Math.max(0, 1 - u.y * u.y)) * 2.4), a = Math.atan2(u.z, u.x), w = 1 + 0.045 * Math.sin(a * 9) * k; o.set(u.x / q * r * f * w, y, u.z / q * r * f * w * 0.98 + 0.06); }, 22);
  const skirt = fur(g, q => [q.y < 0.085 ? '#fffaf2' : (q.z > 0 && Math.abs(q.x) < 0.02 && q.y > 0.6) ? '#fffaf2' : Math.abs(((q.y * 6) % 1) - 0.5) < 0.0 ? NAVY2 : NAVY, 1], CLOTH); p.hop.add(skirt); p.skirt = skirt;
  p.arms.forEach(a => { const s = fur(blob((u, o) => { const k = (1 - u.y) / 2; o.set(u.x * lerp(0.15, 0.215, k), 0.06 - k * 0.42, u.z * lerp(0.15, 0.215, k)); }, 9), q => [q.y < -0.32 ? '#fffaf2' : NAVY, 1], CLOTH); a.add(s); });
  const bg = K.card(200, 80, 0.36, 0.145, c => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 200, 80); c.fillStyle = '#2b2733'; c.textAlign = 'center'; c.font = 'bold 30px "WenQuanYi Zen Hei"'; c.fillText('均码 ONE SIZE', 100, 51); }); bg.position.set(0.17, 0.56, 0.655); bg.rotation.set(-0.33, 0.15, 0.05); p.hop.add(bg);
  p.cap = makeCap(NAVY, 1); p.head.add(p.cap); p.towel = makeTowelHead(); p.head.add(p.towel); p.mark = makeMark(); p.head.add(p.mark); p.steam = 0;
  const act = p.act; p.act = (t, a = {}) => {   // cap 0 正常 .. 1 盖到鼻子; towel, mark: 有没有
    act(t, a); const k = a.cap ?? 0; p.cap.visible = a.nocap !== true; p.cap.position.set(0, lerp(0.2, 0.09, k), lerp(-0.06, 0.03, k)); p.cap.rotation.set(lerp(-0.2, 0.4, k), 0, 0.03 * Math.sin(t * 1.7) + (a.capTilt || 0));
    p.towel.visible = !!a.towel; p.towel.position.set(0, 0.02 + (a.towelY || 0), -0.02); p.towel.scale.setScalar(1.045); p.towel.rotation.set(a.towelRx ?? -0.06, 0, 0.04 * Math.sin(t * 2.1)); p.mark.visible = !!a.mark;
    const es = a.towel ? lerp(0.35, 1.5, a.earUp || 0) : 1; p.ears.forEach(e => { e.pv.scale.setScalar(es); if (a.earUp) e.pv.rotation.z += 0.3 * Math.sin(t * 38 + e.k); }); p.hop.rotation.x = a.fwd || 0; p.root.rotation.z = 0;
    p.arms.forEach((m, i) => { const r = m.rotation, o = Math.abs(r.z), up = clamp((-r.x - 2.0) / 0.6) * (o > 0.4 ? 1 : 0); if (r.x > -1.02 && o < 0.6) r.x = -1.02; if (m.userData.z0 === undefined) m.userData.z0 = m.position.z; m.position.z = m.userData.z0 + 0.12 * (1 - up); m.scale.y = 1 + 0.75 * up; });
    p.hop.scale.y *= a.crouch ? 1 - 0.13 * a.crouch : 1; if (a.big) p.eyeMat.color.setScalar(1);
  }; p.root.visible = false; return p;
}
// 不穿衣服的芒果 (洗衣房), 脸上可以有球印
export function makeMangoN() { const p = dress(makePlushCat('pink', { hat: false }), MB); p.mark = makeMark(); p.head.add(p.mark); const act = p.act; const fs = []; p.root.traverse(o => { if (o.userData.un) fs.push(o); }); p.act = (t, a = {}) => { act(t, a); p.mark.visible = !!a.mark; const b = a.blow || 0; fs.forEach((o, i) => { o.userData.un.uBend.value.z = b ? -1.5 * b * (1 + 0.3 * Math.sin(t * 23 + i)) : 0; }); }; p.root.visible = false; return p; }

// ---------------- 球拍
export function makeRacket(col = '#e8455f') { const g = group(), f = std(col), r = mesh(new THREE.TorusGeometry(0.4, 0.035, 10, 44), f, 0, 0.95, 0); r.scale.set(0.82, 1.08, 1); g.add(r); const st = canvasTex(256, 256, q => { q.clearRect(0, 0, 256, 256); q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 3.4; for (let i = 0; i < 17; i++) { q.beginPath(); q.moveTo(i * 16, 0); q.lineTo(i * 16, 256); q.moveTo(0, i * 16); q.lineTo(256, i * 16); q.stroke(); } }); const c = mesh(new THREE.CircleGeometry(0.4, 40), new THREE.MeshBasicMaterial({ map: st, transparent: true, side: THREE.DoubleSide, depthWrite: false }), 0, 0.95, 0, false); c.scale.set(0.82, 1.08, 1); g.add(c); for (const k of [-1, 1]) { const b = mesh(taper([[k * 0.17, 0.57, 0], [k * 0.08, 0.42, 0], [0, 0.3, 0]], [0.03, 0.03, 0.035], 10, 8), f); g.add(b); } g.add(cyl(0.045, 0.05, 0.42, std('#fffaf2'), 0, 0.1, 0, 14)); return g; }
// ---------------- 袋鼠选手: 大长腿 + 粗尾巴 + 白球衣 + 头带护腕
export function makeRoo() {
  const B = '#cf8350', W = '#fbe6cc';
  const p = makePup({ seed: 31, base: B, belly: W, ear: 'long', earS: 0.7, earIn: '#ffc1b0', len: 0.07, tail: 'none', brow: null, muzS: 0.86, muzL: 1.12, muzY: -0.22, nose: '#4a2f2a', eye: 0.95, eyeX: 0.32, eyeY: -0.02, iris: '#c98a4a', deep: '#5a3418', lipZ: 0.03, furO: { bend: [0, -0.6, 0], dark: 0.74 }, coat: q => q.y < 0.36 ? '#ffffff' : (q.y > 0.9 || Math.abs(q.y - 0.4) < 0.025 || Math.abs(Math.abs(q.x) - 0.2) < 0.022) ? '#ff7a4a' : '#ffffff' });
  p.tail.clear(); const band = fur(ringGeo(0.71, 0.085, 1.0), '#ffffff', { len: 0.022, n: 5, freq: 100, ...F0 }); band.position.set(0, 0.33, -0.02); band.rotation.x = -0.12; band.scale.set(1.0, 1, 0.94); p.head.add(band);
  // 肌肉: 肩膀 + 粗一点的胳膊
  p.arms.forEach((a, i) => { const k = i ? 1 : -1; a.position.x = k * 0.4; a.position.y = 0.72; a.scale.set(1.3, 1.3, 1.3); a.add(fball('#ffffff', 0, -0.02, 0, 0.165, 0.17, 0.165, { len: 0.022, n: 5, freq: 110, d: 7, ...F0 })); a.add(fball(B, k * 0.03, -0.2, -0.01, 0.15, 0.13, 0.15, { len: 0.045, n: 8, d: 7 })); });
  p.bands = p.arms.map(a => { const w = fur(ringGeo(0.115, 0.05, 1.5), '#ffffff', { len: 0.02, n: 5, freq: 110, ...F0 }); w.position.set(0, -0.36, 0.01); a.add(w); return w; });
  const feet = p.hop.children.filter(o => Math.abs(Math.abs(o.position.x) - 0.44) < 0.01 && Math.abs(o.position.z - 0.42) < 0.01), th = p.hop.children.filter(o => Math.abs(Math.abs(o.position.x) - 0.4) < 0.001 && Math.abs(o.position.y - 0.2) < 0.01);
  p.legG = group(); p.hop.add(p.legG); p.shanks = [-1, 1].map(k => { const l = group(), f = { len: 0.05, n: 10, freq: 70, bend: [0, -0.5, 0], dark: 0.75 }; l.position.set(k * 0.3, 0.2, 0); l.add(fur(taper([[0, 0.05, 0], [k * 0.03, -0.3, 0.1], [k * 0.03, -0.62, -0.1], [k * 0.03, -1.0, 0.02]], [0.27, 0.25, 0.15, 0.13], 22), q => [q.y > -0.2 ? '#ffffff' : B, q.y > -0.2 ? 0.4 : 1], f)); l.add(fball('#ffffff', k * 0.03, -1.05, 0.26, 0.17, 0.12, 0.44, { len: 0.03, n: 6, d: 8, ...F0 })); l.add(rbox(0.34, 0.07, 0.84, std('#ff7a4a'), k * 0.03, -1.15, 0.26, 0.03)); p.legG.add(l); return l; });
  const tl = fur(taper([[0, 0.25, -0.3], [0, -0.25, -0.75], [0.08, -0.8, -1.15], [0.2, -1.05, -1.75]], [0.24, 0.2, 0.15, 0.07], 26), B, { len: 0.06, n: 10, freq: 70, bend: [0, -0.5, 0] }); p.legG.add(tl); p.sitTail = fur(taper([[0, 0.25, -0.35], [0.5, 0.12, -0.55], [0.95, 0.1, -0.25], [1.2, 0.14, 0.2]], [0.2, 0.19, 0.14, 0.07], 24), B, { len: 0.06, n: 10, freq: 70, bend: [0, -0.5, 0] }); p.hop.add(p.sitTail);
  p.racket = makeRacket(); p.arms[1].add(p.racket); p.racket.position.set(0, -0.46, 0.16); p.racket.scale.setScalar(0.95);
  // 冰毛巾
  p.ice = group(fur(ringGeo(0.45, 0.13), q => [Math.sin(Math.atan2(q.x, q.z) * 9) > 0 ? '#ffffff' : '#8fdcff', 1], { len: 0.025, n: 5, freq: 100, ...F0 })); p.ice.position.y = -0.02; p.neck.add(p.ice);
  const d = dress(p, { eyeX: 0.32, eyeY: 0.0, browCol: '#6a3a20' }), act = d.act; p.LIFT = 1.0;
  d.act = (t, a = {}) => { act(t, a); const sit = !!a.sit; p.legG.visible = !sit; p.sitTail.visible = sit; feet.forEach(o => o.visible = sit); th.forEach(o => o.visible = sit); p.ice.visible = !!a.ice; p.racket.visible = a.racket !== false; p.racket.rotation.set(a.rrx ?? 2.7, a.rry ?? 0, a.rrz ?? 0); p.bands[0].visible = a.band !== false; p.shanks.forEach((l, i) => { l.rotation.x = (a.legs || [0, 0])[i]; }); if (!sit) p.hop.position.y += p.LIFT; };
  p.root.visible = false; return d;
}
// ---------------- 小沙袋鼠捡球员: 制服正合身
export function makeJoey(seed = 41) {
  const p = makePup({ seed, base: '#b98a72', belly: '#f7e4d2', ear: 'long', earS: 0.56, earIn: '#ffc1b0', len: 0.07, tail: 'stub', brow: null, muzS: 0.72, muzL: 0.8, muzY: -0.22, nose: '#4a2f2a', eye: 1.1, eyeX: 0.31, eyeY: -0.04, iris: '#a8703a', deep: '#4a2a14', lipZ: 0.03, furO: { bend: [0, -0.6, 0], dark: 0.74 }, coat: q => q.y > 0.9 || (q.z > 0 && Math.abs(q.x) < 0.03 && q.y > 0.68) ? '#fffaf2' : NAVY });
  const c = makeCap(NAVY, 0.88); c.position.set(0, 0.24, -0.03); c.rotation.x = -0.2; p.head.add(c); const d = dress(p, { eyeX: 0.31, eyeY: -0.04 }); p.root.visible = false; return d;
}
// ---------------- 鸸鹋选手 (只在远景): 圆身子、长脖子、遮阳帽
export function makeEmu() {
  const B = '#7d6a5c', D = '#5c4c42', root = group(), hop = group(); root.add(hop); const F = { len: 0.17, n: 14, freq: 40, bend: [0, -0.9, 0], dark: 0.6 };
  hop.add(fball(B, 0, 1.55, 0, 0.62, 0.6, 0.72, F)); hop.add(fur(blob((u, o) => o.set(u.x * 0.68, 1.62 + u.y * 0.42, u.z * 0.7 + 0.04), 16), q => [Math.abs(q.y - 1.5) < 0.03 ? '#4bb8e8' : '#ffffff', 1], CLOTH));
  const legs = [-1, 1].map(k => { const l = group(); l.position.set(k * 0.26, 1.1, 0); l.add(mesh(taper([[0, 0, 0], [0, -0.5, 0.06], [0, -1.02, 0]], [0.11, 0.06, 0.06], 14, 10), std('#8a7a70'))); l.add(rbox(0.26, 0.09, 0.5, std('#ffffff'), 0, -1.05, 0.12, 0.03)); hop.add(l); return l; });
  const nk = group(); nk.position.set(0, 1.95, 0.3); hop.add(nk); nk.add(fur(taper([[0, -0.1, -0.05], [0, 0.4, 0.12], [0, 0.95, 0.1]], [0.2, 0.13, 0.12], 18), q => [q.y > 0.35 ? '#8fb4d4' : D, 1], { ...F, len: 0.07 }));
  const hd = group(); hd.position.set(0, 1.12, 0.14); nk.add(hd); hd.add(fball(D, 0, 0, 0, 0.27, 0.24, 0.27, { len: 0.07, n: 10, d: 8, freq: 60 })); hd.add(mesh(taper([[0, -0.02, 0.2], [0, -0.05, 0.42], [0, -0.1, 0.56]], [0.12, 0.09, 0.03], 12, 14), std('#3f3a44')));
  for (const k of [-1, 1]) { hd.add(ball(std('#ff9a3c'), k * 0.17, 0.06, 0.17, 0.085), ball(std('#1c1013'), k * 0.185, 0.06, 0.225, 0.052), ball(new THREE.MeshBasicMaterial({ color: '#fff' }), k * 0.175, 0.09, 0.27, 0.018)); }
  const v = mesh(ringGeo(0.27, 0.05, 1.3), std('#ffffff'), 0, 0.13, 0); hd.add(v); const br = rbox(0.42, 0.03, 0.3, std('#ffffff'), 0, 0.14, 0.36, 0.014); hd.add(br);
  const wings = [-1, 1].map(k => { const w = group(); w.position.set(k * 0.6, 1.85, 0.05); w.add(fball(B, 0, -0.32, 0, 0.12, 0.42, 0.24, { ...F, len: 0.12, d: 8 })); hop.add(w); return w; }); const rk = makeRacket('#4bb8e8'); rk.position.set(0.05, -0.66, 0.1); rk.rotation.x = 2.7; wings[1].add(rk);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); root.visible = false;
  return { root, hop, head: hd, act: (t, a = {}) => { root.visible = true; hop.position.y = a.hop || 0; hop.rotation.z = a.lean || 0; nk.rotation.set(0.12 * Math.sin(t * 5) + (a.pitch || 0), a.yaw || 0, 0); legs.forEach((l, i) => l.rotation.x = (a.run ? 0.7 * Math.sin(t * 13 + i * Math.PI) : 0)); wings[0].rotation.set(0, 0, -0.35 - 0.2 * Math.abs(Math.sin(t * 7))); wings[1].rotation.set(...(a.arm || [-0.5, 0, 0.4])); } };
}
// ---------------- 凤头鹦鹉: 青绿员工衫 + 三张工牌 + 哨子
export function makeBoss9() {
  const p = K.makeCockatoo(q => q.y > 0.9 || (q.z > 0 && Math.abs(q.x) < 0.03 && q.y > 0.66) ? '#fffaf2' : TEAL); const bd = p.hop.children.filter(o => Math.abs(o.position.x - 0.2) < 0.01 && Math.abs(o.position.y - 0.6) < 0.01); bd.forEach(o => { o.visible = false; });
  p.tags = [['商场', 'STORE', '#e5333f', -0.27, 0.5], ['酒吧', 'BAR', '#3a3448', 0.0, 0.4], ['球场', 'COURT', '#2b4a9c', 0.27, 0.5]].map(([a, b, c, x, y], i) => {
    const g = group(); g.add(rbox(0.27, 0.34, 0.025, std(c), 0, 0, 0, 0.03)); const t = K.card(130, 165, 0.24, 0.305, q => { q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 130, 165); q.fillStyle = c; q.fillRect(0, 0, 130, 36); q.textAlign = 'center'; q.font = 'bold 50px "WenQuanYi Zen Hei"'; q.fillText(a, 65, 98); q.font = 'bold 28px "WenQuanYi Zen Hei"'; q.fillText(b, 65, 142); }); t.position.z = 0.016; g.add(t); g.position.set(x, y, 0.615 - 0.12 * Math.abs(x) + (i === 1 ? 0.03 : 0)); g.rotation.set(-0.2, x * 0.7, 0); p.hop.add(g);
    for (const k of [-1, 1]) { const s = mesh(taper([[x, y + 0.17, 0.6], [lerp(x, k * 0.3, 0.6), 0.82, 0.5], [k * 0.3, 1.0, 0.24]], [0.014, 0.014, 0.014], 14, 6), std(c)); s.castShadow = false; p.hop.add(s); } return g; });
  const act = p.act; p.act = (t, a = {}) => { act(t, a); bd.forEach(o => { o.visible = false; }); p.tags.forEach((g, i) => { g.rotation.z = 0.07 * Math.sin(t * 4 + i); }); }; return p;
}
// ---------------- 缅因猫: 墨镜 + 渔夫帽
export function makeMaine9() { const p = K.makeMaine(), s = shades(); s.scale.setScalar(1.18); s.position.set(0, -0.06, 0.78); p.head.add(s); const c = '#ffd23a', h = group(); h.add(fur(blob((u, o) => o.set(u.x * 0.62, Math.max(u.y, -0.1) * 0.46, u.z * 0.6), 14), c, CLOTH)); h.add(fur(ringGeo(0.74, 0.12, 0.42), '#f0b428', CLOTH)); h.position.set(0, 0.42, -0.04); h.rotation.x = -0.1; p.head.add(h); return p; }

// ---------------- 小道具
export function makeWrist() { return fur(ringGeo(0.2, 0.085, 1.5), q => [Math.abs(q.y) < 0.03 ? '#ffffff' : '#ff5a3a', 1], { len: 0.025, n: 6, freq: 100, ...F0 }); }
export function makePeel() { const g = group(), y = lam('#ffd52e'), i = lam('#fff3b8'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, m = mesh(taper([[0, 0.05, 0], [0.16 * Math.cos(a), 0.1, 0.16 * Math.sin(a)], [0.36 * Math.cos(a), -0.1, 0.36 * Math.sin(a)], [0.44 * Math.cos(a), -0.3, 0.44 * Math.sin(a)]], [0.07, 0.085, 0.07, 0.02], 14, 10), k % 2 ? y : i); g.add(m); const n = m.clone(); n.material = y; n.position.y = 0.025; g.add(n); } g.add(cyl(0.035, 0.05, 0.2, lam('#a8741a'), 0, 0.16, 0, 10)); return g; }
export function makeBottle() { const g = group(); g.add(cyl(0.15, 0.15, 0.5, lam('#59c3f2'), 0, 0.27, 0), cyl(0.155, 0.155, 0.2, lam('#ffffff'), 0, 0.27, 0), cyl(0.06, 0.14, 0.12, lam('#59c3f2'), 0, 0.58, 0), cyl(0.075, 0.075, 0.1, lam('#ff7a4a'), 0, 0.68, 0)); const t = K.card(160, 60, 0.26, 0.1, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 160, 60); c.fillStyle = '#2f8fd0'; c.textAlign = 'center'; c.font = 'bold 34px "WenQuanYi Zen Hei"'; c.fillText('水 WATER', 80, 42); }); t.position.set(0, 0.27, 0.158); g.add(t); return g; }
export function makeTrophy() { const g = group(), m = lam('#ffc62e', { emissive: '#7a4a00', emissiveIntensity: 0.35 }); g.add(mesh(new THREE.LatheGeometry([[0, 0.3], [0.05, 0.3], [0.06, 0.42], [0.2, 0.52], [0.34, 0.78], [0.38, 1.05], [0.35, 1.05], [0.3, 0.8], [0, 0.6]].map(q => new THREE.Vector2(...q)), 32), m)); g.add(cyl(0.2, 0.25, 0.14, lam('#6a3a24'), 0, 0.07, 0), cyl(0.12, 0.17, 0.12, m, 0, 0.2, 0)); for (const k of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(0.17, 0.032, 10, 24), m, k * 0.42, 0.84, 0); g.add(t); } return g; }
export function makeMic() { const g = group(cyl(0.035, 0.03, 0.4, lam('#2b2733'), 0, 0, 0, 14), ball(lam('#8a8fa0'), 0, 0.24, 0, 0.085)); return g; }
export function makeIceBag() { const g = group(), m = new THREE.MeshLambertMaterial({ color: '#9fdcff', transparent: true, opacity: 0.62, emissive: '#3f8fc8', emissiveIntensity: 0.25 }); for (let i = 0; i < 9; i++) { const b = rbox(0.13, 0.13, 0.13, lam('#e6f8ff'), 0.17 * Math.cos(i * 2.4) * Math.sqrt(i / 9), 0.17 * Math.sin(i * 2.4) * Math.sqrt(i / 9), 0.02 * (i % 3), 0.03); b.rotation.set(i, i * 2, i * 3); g.add(b); } g.add(ball(m, 0, 0, 0.0, 0.3, 0.29, 0.16)); g.add(mesh(taper([[0, 0.24, 0], [0, 0.34, 0], [0, 0.44, 0]], [0.1, 0.05, 0.13], 10, 14), m), mesh(new THREE.TorusGeometry(0.06, 0.025, 8, 18), lam('#ff5c86'), 0, 0.34, 0)); g.children.at(-1).rotation.x = Math.PI / 2; return g; }
export function makeClip() { const g = group(); g.add(rbox(0.72, 0.95, 0.04, lam('#a8653a'), 0, 0, 0, 0.03), rbox(0.3, 0.1, 0.08, lam('#aebfd2'), 0, 0.46, 0.02, 0.03)); const pg = () => { const c = K.card(200, 260, 0.62, 0.8, q => { q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 200, 260); q.textAlign = 'center'; q.fillStyle = '#42263f'; q.font = 'bold 30px "WenQuanYi Zen Hei"'; q.fillText('签退名单', 100, 38); for (let i = 0; i < 7; i++) { q.fillStyle = i % 2 ? '#c9d2e4' : '#dfe5f0'; q.fillRect(18, 56 + i * 28, 120, 14); q.fillStyle = '#35b46a'; q.fillRect(152, 54 + i * 28, 18, 18); } }); c.geometry = c.geometry.clone(); c.geometry.translate(0, -0.4, 0); c.material.side = THREE.DoubleSide; return c; }; g.userData.pages = [0, 1, 2].map(i => { const c = pg(); c.position.set(0, 0.38, 0.03 + i * 0.006); g.add(c); return c; }); return g; }
export function makeFanHand() { const g = group(); g.add(mesh(new THREE.CircleGeometry(0.5, 32, 0.35, Math.PI - 0.7), lam('#ff9fc2', { side: THREE.DoubleSide }), 0, 0.1, 0)); for (let i = 0; i < 7; i++) { const a = 0.4 + i * (Math.PI - 0.8) / 6, s = rbox(0.5, 0.02, 0.02, lam('#fffaf2'), 0.25 * Math.cos(a), 0.1 + 0.25 * Math.sin(a), 0.01, 0.008); s.rotation.z = a; g.add(s); } g.add(cyl(0.035, 0.035, 0.4, lam('#fffaf2'), 0, -0.08, 0, 12)); return g; }
export function makeUmbrella(a = '#4bb8e8', b = '#ffffff', s = 1, h = 2.6) { const g = group(); const G = new THREE.ConeGeometry(1.5, 0.6, 12, 1, true).toNonIndexed(), n = G.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const p = G.attributes.position, x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)), z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)), k = Math.floor((Math.atan2(x, z) + Math.PI + 0.01) / (Math.PI / 6)) % 2, c = C(k ? a : b); for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3); } G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.computeVertexNormals(); const m = mesh(G, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0, h, 0); g.add(m, cyl(0.035, 0.035, h, lam('#fffaf2'), 0, h / 2, 0, 12), ball(lam('#ff7a4a'), 0, h + 0.32, 0, 0.07)); g.scale.setScalar(s); return g; }
