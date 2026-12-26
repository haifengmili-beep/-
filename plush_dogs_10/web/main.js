// 10 个品种的毛绒小狗, 每只一张竖版图 (无文字). window.shot(i) -> PNG dataURL
import { THREE, V, clamp, smooth, lerp, rng, std, mesh, group, ball, cyl, fur, fball, blob, ringGeo, canvasTex } from './lib.js';
import { makePup, mix, scarf, bow } from './dog.js';
const W = 2160, H = 2880;
const collar = (c, tag = '#ffcf4a', r = 0.375) => () => { const g = group(mesh(ringGeo(r, 0.05, 1.2), std(c, { roughness: 0.5 }))); g.add(ball(std(tag, { roughness: 0.25, metalness: 0.3 }), 0, -0.13, r + 0.085, 0.09)); return g; };
const blaze = (c, w = '#fffaf2', a = 0.11, b = 0.16) => (p, u) => u.z > 0 ? mix(c, w, smooth((a - Math.abs(p.x) + (p.y < -0.05 ? b : 0)) / 0.07)) : null;
const wolf = g => (p, u) => { if (u.z < 0.05) return mix(g, '#fff', smooth((-0.3 - p.y) / 0.12)); const ax = Math.abs(p.x), eye = smooth(1.25 - Math.hypot((ax - 0.29) / 0.24, (p.y - 0.06) / 0.24)), low = smooth((-0.02 - p.y + ax * 0.32) / 0.1); return mix(g, '#fff', Math.max(low, eye * 0.95)); };
// 柴犬: 橘色头顶, 白色脸颊和下巴
const shiba = (p, u) => u.z < 0 ? null : mix('#e0873f', '#fff6ea', smooth((-0.09 - p.y + Math.max(0, Math.abs(p.x) - 0.22) * 0.45) / 0.09));
const curls = (c, list) => list.map(([x, y, z, r]) => [x, y, z, r, c]);
const ringPuffs = (c, n, R, r, z, seed) => { const q = rng(seed), o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.2; o.push([Math.sin(a) * R, 0.03 + Math.cos(a) * R * 0.88, z - 0.05 * q(), r * (0.9 + 0.25 * q()), c]); } return o; };

const DOGS = [
  { id: '01_金毛', bg: ['#a9dcf7', '#7cc3ec'], prop: 'ball', c2: '#ff7f6e', yaw: -0.22, tilt: 0.12, mouth: 0.42, sp: { seed: 3, brow: null, base: '#efbd74', belly: '#ffe9c6', ear: 'flop', earS: 1.3, earOut: 0.085, earW: 0.25, earCol: '#cf8a3c', len: 0.1, tail: 'fluff', tailTip: '#ffe0b0', neck: collar('#e2464b') } },
  { id: '02_柯基', bg: ['#ffd98a', '#fbbf5c'], prop: 'bone', c2: '#ff8f86', yaw: 0.2, tilt: -0.1, mouth: 0.35, sp: { seed: 4, brow: null, base: '#e29a4e', belly: '#fffaf2', ear: 'up', earS: 1.12, len: 0.075, tail: 'stub', tailCol: '#fffaf2', face: blaze('#e29a4e'), neck: collar('#3f9be0') } },
  { id: '03_柴犬', bg: ['#ffc2cf', '#f79db2'], prop: 'ball', c2: '#ffd34d', yaw: -0.2, tilt: -0.13, mouth: 0.2, sp: { seed: 7, base: '#e0873f', belly: '#fff6ea', ear: 'up', earS: 0.86, len: 0.065, tail: 'curl', tailTip: '#fff6ea', brow: '#fff6ea', face: shiba, neck: () => scarf('#35a07c') } },
  { id: '04_哈士奇', bg: ['#c7c4fa', '#a49df0'], prop: 'bone', c2: '#ffd34d', yaw: 0.2, tilt: 0.14, mouth: 0.25, sp: { seed: 16, base: '#7f8b9e', belly: '#ffffff', ear: 'up', earCol: '#5d687c', earS: 0.95, len: 0.1, tail: 'fluff', tailTip: '#fff', iris: '#8fdcff', deep: '#2f86c9', brow: '#fff', face: wolf('#7f8b9e'), neck: collar('#f0505c') } },
  { id: '05_泰迪', bg: ['#b5ead0', '#86d6b0'], prop: 'ball', c2: '#ff9ec4', yaw: -0.18, tilt: 0.1, mouth: 0.15, sp: { seed: 37, base: '#a5673f', belly: '#a5673f', muz: '#bd8257', sock: '#a5673f', ear: 'flop', earS: 1.1, earW: 0.27, earOut: 0.05, earCol: '#8f5532', len: 0.075, curl: 1.6, freq: 58, tail: 'pom', brow: null, puffs: curls('#a5673f', [[0, 0.6, 0.12, 0.25], [-0.25, 0.54, 0.08, 0.22], [0.25, 0.54, 0.08, 0.22], [0, 0.6, -0.2, 0.26]]), extra: h => { const b = bow('#ff7fa8', 0.95); b.position.set(0.36, 0.66, 0.34); b.rotation.z = -0.35; h.add(b); } } },
  { id: '06_比熊', bg: ['#ffb9a8', '#f8937f'], prop: 'bone', c2: '#ffe28a', yaw: 0.16, tilt: -0.1, mouth: 0.3, sp: { seed: 43, base: '#fffaf4', belly: '#ffffff', ear: 'flop', earS: 0.8, earOut: 0.1, len: 0.1, curl: 1.4, freq: 60, tail: 'pom', brow: null, lid: '#ead9cc', puffs: ringPuffs('#fffaf4', 13, 0.66, 0.23, -0.08, 9), neck: collar('#58b8e8') } },
  { id: '07_腊肠', bg: ['#cfe88f', '#a9d163'], prop: 'ball', c2: '#5aa9f0', yaw: -0.5, body: 0.95, tilt: 0.1, mouth: 0.2, sp: { seed: 6, pose: 'stand', L: 1.1, leg: 0.15, base: '#a4552c', belly: '#dd9a5e', ear: 'flop', earS: 1.35, earOut: 0.09, earW: 0.24, earCol: '#6d3519', len: 0.045, tail: 'whip', muzL: 1.25, sock: '#dd9a5e', brow: '#dd9a5e', neck: collar('#e2363c') } },
  { id: '08_法斗', bg: ['#ffe08f', '#fccb55'], prop: 'bone', c2: '#6cc5b4', yaw: 0.18, tilt: 0.12, mouth: 0, sp: { seed: 12, base: '#e3bd92', belly: '#fff3e2', muz: '#7d6257', lip: '#24140f', ear: 'bat', earRound: 1, earS: 0.84, earW: 0, earX: 0.41, earY: 0.44, earR: 0.2, earCol: '#a98468', earIn: '#ffb3ab', RX: 0.84, RY: 0.62, len: 0.03, tail: 'stub', muzL: 0.8, muzS: 1.3, muzW: 1.25, brow: null, face: (p, u) => u.z > 0 ? mix('#e3bd92', '#8d6f61', smooth((1 - Math.hypot(p.x / 0.33, (p.y + 0.2) / 0.27)) / 0.35)) : null, neck: () => scarf('#f2645f') } },
  { id: '09_边牧', bg: ['#a5e3e6', '#74cdd3'], prop: 'ball', c2: '#ffb347', yaw: -0.2, tilt: -0.12, mouth: 0.38, sp: { seed: 15, base: '#3d3a45', belly: '#ffffff', ear: 'tip', earK: 1.25, blush: '#b8636f', earCol: '#4a4654', len: 0.11, tail: 'fluff', tailTip: '#fff', brow: null, lid: '#5a4f58', iris: '#c07a3a', deep: '#5a2e18', face: blaze('#3d3a45', '#fff', 0.12, 0.2), neck: collar('#57c48a') } },
  { id: '10_萨摩耶', bg: ['#e2bdf5', '#c795e8'], prop: 'bone', c2: '#ffd98a', yaw: 0.2, tilt: 0.1, mouth: 0.5, eyes: 'happy', sp: { seed: 21, base: '#fffdf8', belly: '#ffffff', ear: 'up', earS: 0.8, earIn: '#ffc6c0', len: 0.15, tail: 'curl', brow: null, lid: '#eadfd4', neck: collar('#ff7f9e') } },
];

for (const d of DOGS) d.sp.freq ??= 112;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; document.body.append(R.domElement);
const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 100);

function bone(c) { const g = group(), o = { len: 0.035, n: 7, freq: 80 }; const b = fur(blob((u, v) => v.set(u.x * 0.34, u.y * 0.09, u.z * 0.09), 9), c, o); g.add(b); for (const x of [-1, 1]) for (const y of [-1, 1]) g.add(fball(c, x * 0.33, 0, y * 0.085, 0.12, 0.1, 0.11, o)); return g; }
function toyBall(c) { return fur(blob((u, v) => v.copy(u).multiplyScalar(0.23), 16), (p, u) => [Math.abs(u.y + 0.35 * u.x) < 0.2 ? '#ffffff' : c, 1], { len: 0.035, n: 7, freq: 90 }); }

function build(d) {
  const sc = new THREE.Scene(); const [a, b] = d.bg;
  sc.background = canvasTex(64, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, a); l.addColorStop(0.62, mix(a, b, 0.6).getStyle()); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  // 地毯下面一圈柔和的影子
  const st = canvasTex(256, 256, g => { const r = g.createRadialGradient(128, 128, 60, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 3.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, color: mix(b, '#5a3560', 0.55), transparent: true, opacity: 0.5, depthWrite: false })); fl.position.set(0.12, -0.06, -0.02); sc.add(fl);
  // 脚下一块圆形毛绒地毯
  const RW = d.body ? 1.62 : 1.38, RD = d.body ? 1.35 : 1.16;
  const rug = fur(blob((u, o) => { const r = Math.hypot(u.x, u.z) || 1e-4, k = Math.min(1, r * 1.12); o.set(u.x / r * k * RW, u.y * 0.05 * Math.sqrt(Math.max(0, 1 - (k * 0.98) ** 2)) - 0.02, u.z / r * k * RD); }, 40), p => [mix('#fffdf8', mix(a, '#fff', 0.55), smooth((Math.hypot(p.x / RW, p.z / RD) - 0.78) / 0.06)), 1], { len: 0.06, n: 18, freq: 95, bend: [0, -0.2, 0] });
  rug.children.forEach(m => { m.receiveShadow = true; m.castShadow = false; }); sc.add(rug);
  sc.add(new THREE.HemisphereLight('#ffffff', mix(b, '#ffffff', 0.72), 1.6));
  const key = new THREE.DirectionalLight('#fff0dc', 1.75); key.position.set(-3.2, 5.6, 5.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); key.shadow.radius = 9; key.shadow.normalBias = 0.03; sc.add(key);
  const rim = new THREE.DirectionalLight(mix(a, '#ffffff', 0.5), 1.3); rim.position.set(3.5, 3.5, -4); sc.add(rim);
  const p = makePup(d.sp); p.root.position.y = 0.05; p.root.rotation.y = d.body ?? d.yaw * 0.9; sc.add(p.root); if (d.body) p.root.position.x = -0.42;
  const per = 2.7 + (d.sp.seed * 0.37) % 1.3; p.update(per * 40 + 1.2 - d.sp.seed * 1.7, { eyes: d.eyes ?? 'open', mouth: d.mouth, tilt: d.tilt, yaw: d.body ? d.yaw : -d.yaw * 0.5, wag: 0.5, arms: d.sp.pose === 'stand' ? undefined : [0, 0] });
  const side = (d.body ?? d.yaw) > 0 ? -1 : 1, pr = d.prop === 'ball' ? toyBall(d.c2) : bone(d.c2); pr.position.set(side * (d.body ? 1.08 : 0.95), d.prop === 'ball' ? 0.27 : 0.15, d.body ? 0.85 : 0.62); pr.rotation.set(0.1, side * 0.5, d.prop === 'ball' ? 0.4 : 0); sc.add(pr);
  return { sc, p };
}
window.COUNT = DOGS.length; window.NAME = i => DOGS[i].id;
window.shot = i => { const { sc, p } = build(DOGS[i]);
  const box = new THREE.Box3().setFromObject(p.root), cy = (box.min.y + box.max.y) / 2; const y = cy + 0.02;
  const D = DOGS[i].body ? 10.5 : 9.5; cam.position.set(0, y + D * 0.1, D); cam.lookAt(0, y - 0.05, 0); R.render(sc, cam); return R.domElement.toDataURL('image/png'); };
window.READY = true;
