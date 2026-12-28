// 高傲的儿子 + 掉价的妈: 都是芒果本尊的造型 (奶油色德文卷毛), 走路站姿
import { THREE, clamp, lerp, group, mesh, fball, canvasTex } from './furlib.js';
import { makePlushCat } from './plushcat.js';
import { bow } from './pup.js';
const M = c => new THREE.MeshLambertMaterial({ color: c });
const arcG = (r, tube, a0, a1) => { const g = new THREE.TorusGeometry(r, tube, 8, 28, a1 - a0); g.rotateZ(a0); return g; };
// 儿子的眼睛留一点眼白, 这样斜眼看人才看得出来; k = 眼珠左右位移
const sonEye = (iris, deep) => canvasTex(512, 512, g => {
  g.fillStyle = '#fffaf3'; g.fillRect(0, 0, 512, 512); g.translate(256, 256);
  const d = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  d(0, 0, 176, 200, '#2a171c'); const r = g.createRadialGradient(0, 70, 20, 0, 20, 180); r.addColorStop(0, '#fff'); r.addColorStop(0.25, iris); r.addColorStop(0.8, deep); r.addColorStop(1, '#2a171c'); d(0, 4, 160, 184, r);
  d(0, -4, 108, 128, '#160c10'); d(-52, -34, 46, 46, '#fff'); d(62, 66, 26, 27, '#fff'); d(-60, 72, 13, 13, '#fff');
});
export function makeCat(son) {
  const c = makePlushCat('rex', son
    ? { hat: false, pose: 'walk', leg: 0.62, W: 1.12, seed: 5, eyeTex: sonEye }
    : { hat: false, pose: 'walk', leg: 0.56, W: 0.86, seed: 9, coatMix: { blush: '#ff7f94' } });
  if (son) c.tail.scale.x = -1;   // 儿子的尾巴甩到外侧, 不挡在两只猫中间
  const ink = M('#6b4238'), lidM = M('#eccfa8'), [line, w1, w2] = c.muz.children.slice(3, 6); c.muz.remove(line, w1, w2);
  const mo = c.muz.children[3], moY = mo.position.y, z = 0.225 * 0.62 + 0.062;
  const pout = group(mesh(arcG(0.07, 0.0145, 0.17 * Math.PI, 0.83 * Math.PI), ink, 0, -0.095, z));
  const smile = group(mesh(arcG(0.066, 0.0135, 0.98 * Math.PI, 2 * Math.PI), ink, -0.066, -0.005, z), mesh(arcG(0.066, 0.0135, Math.PI, 2.02 * Math.PI), ink, 0.066, -0.005, z)); c.muz.add(pout, smile);
  // 上眼皮: 往前翻下来盖住半只眼
  const CUT = 0.5, lidG = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI * CUT), edge = new THREE.TorusGeometry(1, 0.055, 8, 40); edge.rotateX(Math.PI / 2);
  const lids = c.eyes.map(e => { const g = group(new THREE.Mesh(lidG, lidM), new THREE.Mesh(edge, ink)); g.scale.set(0.178, 0.212, 0.092); e.g.add(g); return { g, k: e.k }; });
  const brows = [-1, 1].map(k => { const b = fball('#dcae7c', k * 0.27, 0.2, 0.575, 0.075, 0.024, 0.028, { len: 0.02, n: 5, d: 6 }); c.head.add(b); return { b, k }; });
  if (!son) { const b = bow('#ff6f9a', 0.95); b.position.set(0.4, 0.56, 0.3); b.rotation.set(-0.2, 0.3, -0.45); c.head.add(b); c.bow = b; }
  const up = c.update, nx = c.neck.position.x, ny = c.neck.position.y;
  // a.lid 0..1 眼皮放下多少; a.pout 撇嘴; a.look 眼珠左右; a.hx/hy 头的位移
  c.act = (t, a = {}) => {
    up(t, a); const lid = a.lid ?? 0;
    c.em.map.offset.set(-(a.look ?? 0) * 0.15, -(a.lookY ?? 0) * 0.08);
    lids.forEach(({ g, k }, i) => { const o = c.eyes[i].o; g.visible = o.visible && lid > 0.02; g.rotation.set(0, 0, -k * 0.13 * lid); g.position.y = lerp(0.2, 0.012, clamp(lid)); g.scale.y = lerp(0.03, 0.2, clamp(lid)) ; });
    brows.forEach(({ b, k }) => { b.rotation.z = son ? k * 0.22 * lid - k * 0.1 * (1 - lid) : -k * 0.2; b.position.y = 0.225 - 0.03 * lid + (a.browUp ?? 0) * 0.05 + (son && k > 0 ? 0.05 * (a.browR ?? 0) : 0); b.position.z = 0.585; });
    const open = (a.mouth ?? 0) > 0.04; pout.visible = !!a.pout && !open; smile.visible = !a.pout && !(open && a.round);
    mo.position.y = moY + (a.round ? 0 : 0.012); if (open && !a.round) { mo.scale.x = 0.074; mo.scale.y *= 1.25; }
    c.neck.position.x = nx + (a.hx ?? 0); c.neck.position.y = ny + (a.hy ?? 0); c.head.scale.x *= 1 + (a.sqx ?? 0); c.head.scale.y *= 1 - (a.sqx ?? 0) * 0.6;
  };
  c.root.traverse(q => { if (q.isMesh) q.receiveShadow = false; });   // 毛底层不接阴影, 免得毛缝里露出一块块深色
  c.act(0); return c;
}
