// 芒果本尊: 德文卷毛猫 (现在是笑脸: 圆眼睛、嘴角上翘), 坐姿 / 趴姿, 各月帽子
import { THREE, clamp, lerp, group, ball, rbox, cyl, cone, mesh, fur, fball, taper, ringGeo, blob } from './furlib.js';
import { makePlushCat } from './plushcat.js';
import { santaHat, beanie } from './pup.js';
export const M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const arcG = (r, tube, a0, a1) => { const g = new THREE.TorusGeometry(r, tube, 8, 28, a1 - a0); g.rotateZ(a0); return g; };
export function makeMango(o = {}) {
  const c = makePlushCat('rex', { hat: false, ...o }), ink = M('#6b4238'), lidM = M('#f0d2ad');
  // 去掉 w 形的微笑, 换成嘴角向下的一条弧
  const [line, w1, w2] = c.muz.children.slice(3, 6); c.muz.remove(line, w1, w2); const mo = c.muz.children[3], moY = mo.position.y;
  const z = 0.225 * 0.62 + 0.062, frown = group(mesh(arcG(0.082, 0.0135, 0.14 * Math.PI, 0.86 * Math.PI), ink, 0, -0.105, z)), smile = group(mesh(arcG(0.066, 0.0135, 0.98 * Math.PI, 2 * Math.PI), ink, -0.066, -0.005, z), mesh(arcG(0.066, 0.0135, Math.PI, 2.02 * Math.PI), ink, 0.066, -0.005, z)); c.muz.add(frown, smile);
  // 上眼皮 + 眉头
  const CUT = 0.40, lidG = new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI * CUT), edge = new THREE.TorusGeometry(Math.sin(Math.PI * CUT), 0.05, 8, 40); edge.rotateX(Math.PI / 2); edge.translate(0, Math.cos(Math.PI * CUT), 0);
  const lids = c.eyes.map(e => { const g = group(new THREE.Mesh(lidG, lidM), new THREE.Mesh(edge, ink)); g.scale.set(0.176, 0.212, 0.088); e.g.add(g); return { g, k: e.k }; });
  const brows = [-1, 1].map(k => { const b = fball('#e8bd8c', k * 0.26, 0.2, 0.575, 0.06, 0.022, 0.026, { len: 0.02, n: 5, d: 6 }); c.head.add(b); return { b, k }; });
  const up = c.update; let hats = {};
  c.wear = (name, h) => { c.head.add(h); hats[name] = h; h.visible = false; };
  c.act = (t, a = {}) => {
    up(t, a); const gr = 0, ey = a.eyes ?? 'open';
    if (ey === 'peek') c.eyes.forEach(e => { const op = e.k > 0; e.o.visible = op; e.o.scale.y = 0.158 * 1.22; e.hp.visible = false; e.sl.visible = !op; });   // 半睁一只眼
    lids.forEach(({ g, k }, i) => { const o = c.eyes[i].o; g.visible = o.visible && gr > 0.4; g.rotation.set(-(1 - gr) * 0.75, 0, k * 0.27 * gr); g.position.y = (1 - gr) * 0.05; g.scale.y = 0.212 * Math.max(0.35, o.scale.y / 0.193); });
    brows.forEach(({ b, k }) => { b.rotation.z = -k * 0.2; b.position.y = 0.235 + (a.browUp ?? 0) * 0.05; b.position.z = 0.585; });
    const open = (a.mouth ?? 0) > 0.04; frown.visible = false; smile.visible = !(open && a.round); mo.position.y = moY + (a.round ? 0 : 0.012); if (open && !a.round) { mo.scale.x = 0.074; mo.scale.y *= 1.25; }   // ω 嘴下面张开 = 笑
    for (const n in hats) hats[n].visible = n === a.hat;
    if (o.lie) { c.bodyG.scale.set(1.12, 0.6, 1.5); c.bodyG.position.set(0, 0, -0.5); c.neck.position.set(0, 0.24 + 0.012 * Math.sin(t * 2.6), 0.4); c.arms.forEach((p, i) => { const k = i ? 1 : -1; p.position.set(k * 0.6, 0.15, 0.55); p.rotation.set(-1.5, 0, k * 0.35); }); c.tail.position.set(0.25, 0.1, -0.9); }
  };
  c.act(0); return c;
}
const P = { len: 0.022, n: 5, freq: 110, bend: [0, 0, 0] };
export function knitCone(c, c2, lean = 0) { const g = group(); g.add(fur(taper([[0, -0.02, 0], [0.01, 0.22, 0], [0.04 + lean, 0.46, 0], [0.1 + lean * 2, 0.7, 0]], [0.4, 0.31, 0.17, 0.05], 26), p => [Math.floor((p.y + 1) * 14) % 2 ? c : new THREE.Color(c).multiplyScalar(0.86), 1], P)); g.add(fur(ringGeo(0.4, 0.085, 1.2), c2, { ...P, len: 0.03 })); g.add(fball('#fffaf2', 0.11 + lean * 2, 0.74, 0, 0.095, 0.095, 0.095, { len: 0.05, n: 8 })); return g; }
export const place = (h, y, s = 0.74, rx = -0.06, rz = 0) => { const g = group(h); h.scale.setScalar(s); h.rotation.set(rx, 0, rz); g.position.set(0, y, 0.02); return g; };
export const smallBeanie = (a, b) => beanie(a, b);
export function strawHat() { const g = group(), m = M('#efc873'), m2 = M('#dfae55'); g.add(cyl(0.72, 0.76, 0.035, m)); for (let i = 1; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.42 + i * 0.1, 0.014, 6, 48), m2, 0, 0.022, 0); r.rotation.x = Math.PI / 2; g.add(r); } const d = ball(m, 0, 0.02, 0, 0.42, 0.36, 0.42); g.add(d, cyl(0.424, 0.43, 0.1, M('#e2574c'), 0, 0.07, 0)); return g; }
export function bucketHat() { const g = group(), m = M('#6fb7c9'); g.add(cyl(0.33, 0.42, 0.34, m, 0, 0.17, 0), cyl(0.42, 0.66, 0.17, M('#5aa3b6', { side: 2 }), 0, -0.05, 0), ball(m, 0, 0.33, 0, 0.33, 0.06, 0.33), cyl(0.425, 0.43, 0.05, M('#fff3dc'), 0, 0.04, 0)); return g; }
export function bunnyHat() { const g = beanie('#fff4f4', '#ffe1e6'); for (const k of [-1, 1]) { const e = fball('#fffafa', k * 0.2, 0.78, 0, 0.11, 0.36, 0.08, { len: 0.03, n: 6 }); e.rotation.z = -k * 0.2; const i = ball(M('#ffb3c4'), k * 0.2, 0.78, 0.075, 0.055, 0.25, 0.04); i.rotation.z = -k * 0.2; g.add(e, i); } return g; }
export function glasses() { const g = group(), f = M('#5b3a2c'); for (const k of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.205, 0.021, 10, 40), f, k * 0.27, 0, 0); r.rotation.y = k * 0.3; g.add(r); } g.add(rbox(0.13, 0.03, 0.03, f, 0, 0.02, 0.06)); return g; }
export { santaHat };
