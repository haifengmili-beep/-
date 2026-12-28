// 第九集布景: 大球场 (球场、球网、看台、会合上的顶棚、大屏幕)、签退处、咖啡店电视、凌晨的手机
import { THREE, scene, label, zh, at, plane, INK } from './engine.js';
import { canvasTex, std, rbox, mesh, box, rng, lerp, clamp, smooth } from './util.js';
import * as S8 from './sets8.js';
const G = (p = scene) => { const g = new THREE.Group(); p.add(g); return g; }, cyl = S8.cyl, basicM = c => new THREE.MeshBasicMaterial({ color: c });
// 大屏幕 / 电视共用的一张实时画面 (每帧先渲染一遍"回放"到这里)
export const feedRT = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, samples: 4 });
const feedM = new THREE.MeshBasicMaterial({ map: feedRT.texture });
// ------------------------------------------------ 球场. 球网沿 x 轴在 z=0, 近处网柱在 x=0, 场地在左边 (x<0); 芒果蹲在 x=1.1
export const court = G(), roof = G(court), bigScreen = G(court), bench = G(court), umpire = G(court);
export const RX = 15.5;
{
  const gr = plane(70, 60, std('#1fa08e')); gr.rotation.x = -Math.PI / 2; at(gr, 0, 0, -6, court);
  const ct = plane(13.4, 27, std('#2f74d0')); ct.rotation.x = -Math.PI / 2; at(ct, -7.0, 0.006, 0, court);
  const ln = (x, z, w, d) => { const m = plane(w, d, std('#ffffff')); m.rotation.x = -Math.PI / 2; at(m, x, 0.012, z, court); };
  for (const x of [-0.75, -13.2]) ln(x, 0, 0.12, 25); for (const x of [-2.1, -11.85]) ln(x, 0, 0.1, 25); for (const z of [-12.45, 12.45]) ln(-6.98, z, 12.5, 0.16); for (const z of [-6.4, 6.4]) ln(-6.98, z, 9.75, 0.1); ln(-6.98, 0, 0.1, 12.8);
  // 球网
  const nt = canvasTex(128, 32, g => { g.clearRect(0, 0, 128, 32); g.strokeStyle = 'rgba(28,30,52,.85)'; g.lineWidth = 1.3; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8, 32); g.stroke(); } for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * 8); g.lineTo(128, j * 8); g.stroke(); } }); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(7, 2);
  const nm = plane(14, 1.12, new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false })); nm.receiveShadow = false; at(nm, -7, 0.58, 0, court); at(box(14, 0.15, 0.06, '#ffffff', 0.02), -7, 1.16, 0, court);
  for (const x of [0, -14]) { at(cyl(0.1, 1.36, '#ffffff', 20), x, 0.68, 0, court); at(cyl(0.12, 0.06, '#ffd23a', 20), x, 1.38, 0, court); at(cyl(0.2, 0.05, '#ffffff', 24), x, 0.03, 0, court); }
  // 看台: 台阶 + 前墙
  const stp = (x, y, z, w, h, d, c, ry = 0) => { const m = mesh(new THREE.BoxGeometry(w, h, d), std(c), false, true); m.rotation.y = ry; at(m, x, y, z, court); };
  for (let j = 0; j < 9; j++) { const c = j % 2 ? '#2f6fc4' : '#3b82d8', y = 0.85 + 0.78 * j; stp(-3, y - 0.6, -17.6 - 1.15 * j, 56, 2.2, 1.2, c); for (const k of [-1, 1]) stp(-3 + k * (20 + 1.15 * j), y - 0.6, 0, 1.2, 2.2, 36, c); }
  stp(-3, 0.75, -16.9, 41, 1.5, 0.3, '#173f8f'); stp(-3, 1.55, -16.9, 41, 0.14, 0.4, '#ffffff'); for (const k of [-1, 1]) { stp(-3 + k * 19.2, 0.75, 0, 0.3, 1.5, 34, '#173f8f'); stp(-3 + k * 19.2, 1.55, 0, 0.4, 0.14, 34, '#ffffff'); }
  // 大屏幕
  at(bigScreen, 0.4, 11.6, -27.5); at(box(11.0, 6.5, 0.5, '#1d2340', 0.12), 0, 0, 0, bigScreen); const sm = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5.85), feedM); at(sm, 0, 0, 0.27, bigScreen); for (const x of [-4, 4]) at(box(0.4, 8, 0.4, '#dfe6f0', 0.05), x, -6, -0.3, bigScreen);
  // 顶棚: 四周一圈白桁架 + 两块可以合上的板
  for (const k of [-1, 1]) { const r = new THREE.Group(); roof.add(r); at(box(26, 0.7, 60, '#e9eef6', 0.1), 0, 0, 0, r); for (let i = 0; i < 9; i++) at(box(26, 0.35, 0.3, '#aebcd2', 0.05), 0, -0.5, -26 + i * 6.4, r); at(box(0.5, 1.1, 60, '#4bb8e8', 0.06), -k * 13, -0.1, 0, r); r.position.set(-3 + k * 26, 19, -4); r.userData.k = k; }
  // 选手休息区
  at(box(2.6, 0.14, 0.95, '#ffffff', 0.05), 0, 0.86, 0, bench); for (const k of [-1, 1]) at(box(0.12, 0.86, 0.8, '#aebcd2', 0.03), k * 1.1, 0.43, 0, bench); at(box(2.6, 0.7, 0.12, '#ffffff', 0.05), 0, 1.45, -0.46, bench); at(box(0.8, 0.8, 0.7, '#4bb8e8', 0.08), 1.9, 0.4, 0.1, bench); at(box(0.86, 0.12, 0.76, '#ffffff', 0.05), 1.9, 0.83, 0.1, bench);
  // 裁判椅 (空着就行)
  at(box(1.0, 0.12, 0.9, '#ffffff', 0.04), 0, 2.4, 0, umpire); at(box(1.0, 0.9, 0.1, '#ffffff', 0.04), 0, 2.9, -0.4, umpire); for (const [x, z] of [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.45], [0.5, -0.45]]) at(box(0.09, 2.4, 0.09, '#173f8f', 0.02), x, 1.2, z, umpire); for (let i = 0; i < 4; i++) at(box(0.9, 0.07, 0.07, '#173f8f', 0.02), 0, 0.5 + i * 0.5, 0.46, umpire); umpire.position.set(0.9, 0, -2.6);
}
export const setRoof = k => roof.children.forEach(r => { r.position.x = -3 + r.userData.k * lerp(27, 14.2, k); });
// 捡球员的小凳子 (一排, 空的, 上面留着叠好的帽子)
export const stools = G(court); for (let i = 0; i < 5; i++) { const g = new THREE.Group(); at(g, 3.2 + i * 1.5, 0, -0.1, stools); at(cyl(0.42, 0.12, '#ffd23a', 28), 0, 0.62, 0, g); at(cyl(0.07, 0.6, '#ffffff', 14), 0, 0.3, 0, g); at(cyl(0.3, 0.05, '#ffffff', 24), 0, 0.03, 0, g); at(label(150, 60, 0.7, 0.28, (q, w, h) => { q.fillStyle = '#2b4a9c'; q.fillRect(0, 0, w, h); zh(q, '下班 OFF', w / 2, 42, 34, '#fff'); }), 0, 0.95, 0.0, g); at(box(0.05, 0.35, 0.03, '#fff', 0.01), 0, 0.75, -0.03, g); }
// ------------------------------------------------ 白板 (规则一条一条写上去)
export const board = G(court), rules = []; { at(box(3.0, 2.35, 0.1, '#aebcd2', 0.05), 0, 2.35, 0, board); at(plane(2.84, 2.2, std('#ffffff')), 0, 2.35, 0.056, board); for (const k of [-1, 1]) at(box(0.09, 2.5, 0.09, '#aebcd2', 0.02), k * 1.3, 1.2, -0.12, board); at(label(560, 90, 2.7, 0.43, (g, w, h) => { g.fillStyle = '#12a594'; g.fillRect(0, 0, w, h); zh(g, '捡球培训 TRAINING', w / 2, 62, 48, '#fff'); }), 0, 3.2, 0.065, board);
  [['规则1：你不存在', 'You do not exist', '#e0344a'], ['规则2：球没停，不许动', 'Ball moving? Don’t.', INK], ['规则3：不喊收工，不许走', 'No one leaves till I say', INK]].forEach(([a, b, c], i) => { const m = at(label(560, 110, 2.7, 0.53, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); zh(g, a, 14, 52, i ? 46 : 58, c, 'left'); zh(g, b, 14, 98, 34, '#5a78a8', 'left'); }), 0, 2.68 - i * 0.6, 0.07 + i * 0.002, board); rules.push(m); }); }
// ------------------------------------------------ 签退处 (看台底下)
export const desk = G(); export const deskScreen = new THREE.Group();
{
  const f = plane(26, 20, std('#cf9a72')); f.rotation.x = -Math.PI / 2; at(f, 0, 0, 2, desk); at(plane(26, 10, std('#ff9f86')), 0, 5, -3, desk); at(box(26, 1.5, 0.1, '#e8705f', 0.02), 0, 0.75, -2.95, desk); at(box(26, 0.12, 0.16, '#fff6ea', 0.02), 0, 1.54, -2.9, desk);
  for (let i = 0; i < 7; i++) { const b = at(box(26, 0.5, 1.3, i % 2 ? '#2f6fc4' : '#3b82d8', 0.03), 0, 6.9 + i * 0.5, -2.4 + i * 0.7, desk); b.castShadow = false; }
  at(box(4.2, 0.12, 1.0, '#fff6ea', 0.04), 0, 1.12, 1.3, desk); at(box(4.0, 1.06, 0.85, '#12a594', 0.05), 0, 0.53, 1.3, desk); at(label(420, 110, 2.2, 0.58, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); zh(g, '签退 SIGN OUT', w / 2, 74, 56, '#12a594'); }), 0, 0.58, 1.735, desk);
  at(deskScreen, 0.1, 5.0, -2.8, desk); at(box(4.5, 2.72, 0.2, '#1d2340', 0.08), 0, 0, 0, deskScreen); at(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.3625), feedM), 0, 0.05, 0.11, deskScreen);
}
// ------------------------------------------------ 咖啡店墙上的小电视 (挂在黑板的位置)
export const tv = new THREE.Group(); at(tv, 0.95, 4.1, -2.2, S8.bar); at(box(3.1, 1.95, 0.24, '#3a2a48', 0.1), 0, 0, 0, tv); at(new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.575), feedM), 0, 0.06, 0.13, tv); at(box(0.05, 0.6, 0.05, '#3a2a48', 0.01), 0.4, 1.2, 0, tv).rotation.z = -0.5; at(box(0.05, 0.6, 0.05, '#3a2a48', 0.01), -0.4, 1.2, 0, tv).rotation.z = 0.5;
// ------------------------------------------------ 雨: 跟着镜头的一片雨丝
export const rain = (() => { const N = 420, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.022, 0.62), new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.62, depthWrite: false }), N); m.frustumCulled = false; scene.add(m); const M = new THREE.Matrix4(), r = rng(6), a = Array.from({ length: N }, () => { r(); return [r(), r(), r(), r()]; }); m.userData.tick = (t, k, cx = 1, cz = 0) => { m.visible = k > 0; m.count = Math.round(N * k); for (let i = 0; i < m.count; i++) { const [x, y, z, s] = a[i]; M.makeRotationZ(0.09); M.setPosition(cx + (x - 0.5) * 11 - 0.09 * ((t * (11 + 5 * s) + y * 40) % 9), 8.4 - ((t * (11 + 5 * s) + y * 40) % 9), cz - 8 + z * 12); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }; return m; })();
export const splashM = (() => { const N = 60, m = new THREE.InstancedMesh(new THREE.TorusGeometry(0.12, 0.012, 5, 16), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.6 }), N); m.frustumCulled = false; scene.add(m); const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), P = new THREE.Vector3(), Z = new THREE.Vector3(); m.userData.tick = (t, k, cx = 1, cz = 0) => { m.visible = k > 0; for (let i = 0; i < N; i++) { const u = (t * 2.2 + i * 0.618) % 1, c = Math.floor(t * 2.2 + i * 0.618), h = (a, b) => { const q = Math.sin((i + 1) * a + c * b) * 43758.5; return q - Math.floor(q); }; P.set(cx + (h(12.9, 7.1) - 0.5) * 7, 0.03, cz - 1 + (h(4.7, 3.3) - 0.5) * 7); Z.setScalar((0.3 + 1.2 * u) * (u < 0.95 ? 1 : 0.01) * k); M.compose(P, Q, Z); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }; return m; })();
