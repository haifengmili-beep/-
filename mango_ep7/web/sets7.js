// 第七集布景: 洗杯间 (y 0..5) 正上方就是天台 (y = RY), 中间一块方玻璃上下打通; 员工楼梯; 咖啡店门牌
import { THREE, scene, lane, label, zh, at, plane, boards, INK, RED } from './engine.js';
import { canvasTex, std, rbox, mesh, box, rng, lerp, clamp } from './util.js';
import { foamBlob, FOAM } from './cast6.js';
const G = () => { const g = new THREE.Group(); scene.add(g); return g; }, cyl = (r, h, c, n = 28, r2 = r) => mesh(new THREE.CylinderGeometry(r, r2, h, n), typeof c === 'string' ? std(c) : c);
const glowM = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const noCast = g => { g.traverse(o => { o.castShadow = false; }); return g; };
export const RY = 5.2, HX = 0.5, HZ = 0.1, HS = 2.3;   // 天台高度; 玻璃的中心和边长
const sign = (p, x, y, z, w, h, px, py, draw, back = '#42263f') => { const g = new THREE.Group(); at(g, x, y, z, p); at(box(w + 0.1, h + 0.1, 0.06, back, 0.03), 0, 0, 0, g); at(label(px, py, w, h, draw), 0, 0, 0.035, g); return g; };

// ------------------------------------------------ 杯子: 带菲涅尔边的玻璃 (整塔一个 InstancedMesh)
export const cupGeo = (() => { const p = [[0.0, 0.02], [0.085, 0.02], [0.095, 0.0], [0.105, 0.02], [0.135, 0.29], [0.14, 0.3], [0.128, 0.29], [0.098, 0.05], [0.0, 0.045]].map(q => new THREE.Vector2(...q)); return new THREE.LatheGeometry(p, 18); })();
export const cupMats = []; export function cupMat() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, fw: { value: 0 }, dim: { value: 1 } },
    vertexShader: `varying vec3 vN, vV; varying float vS; varying float vY; void main(){ vec4 p = vec4(position, 1.0); mat3 nm = normalMatrix; vS = 0.0;
      #ifdef USE_INSTANCING
      p = instanceMatrix * p; vS = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.98, 78.2, 37.7))) * 43758.5);
      #endif
      vec4 mv = modelViewMatrix * p; vN = nm * normal; vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float t, fw, dim; varying vec3 vN, vV; varying float vS, vY;
      vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); }
      void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1. - abs(dot(n, v)), 1.7);
        vec3 c = mix(vec3(.62,.86,1.), vec3(.10,.30,.55), f); float a = .10 + .62 * f;
        float hl = smoothstep(.93, .99, dot(n, normalize(vec3(-.45,.35,.82)))) + .6 * smoothstep(.95, .99, dot(n, normalize(vec3(.6,.1,.8)))); c = mix(c, vec3(1.), clamp(hl,0.,1.)); a = max(a, .85 * clamp(hl,0.,1.)); c *= dim;
        vec3 g = hue(fract(vS * 3.7 + t * .22 + vY * .8 + n.x * .22)); float tw = .55 + .45 * sin(t * (4. + 5. * vS) + vS * 40.); g = mix(g, g*g, .6); c = mix(c, g * (.55 + 1.5 * f * tw) + vec3(1.2) * hl * tw, fw * .92); a = mix(a, .16 + .62 * f * tw + .8 * hl * tw, fw);
        gl_FragColor = vec4(c, clamp(a, 0., 1.)); }` }); cupMats.push(m); return m; }
const cupM = cupMat(); export const makeCup = (s = 1) => { const m = new THREE.Mesh(cupGeo, cupMat()); m.scale.setScalar(s); m.renderOrder = 3; return m; };
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = new THREE.Vector3(), P4 = new THREE.Vector3(), E4 = new THREE.Euler();
const LAY = [5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 1]; export const towerSlots = []; LAY.forEach((n, j) => { for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) towerSlots.push([(a - (n - 1) / 2) * 0.285, j * 0.302, (b - (n - 1) / 2) * 0.285, j]); });
export const tower = new THREE.InstancedMesh(cupGeo, cupM, towerSlots.length); tower.frustumCulled = false; tower.renderOrder = 3; scene.add(tower);
// 塔: k = 露出多少 (0..1), 最上面那个正在落; wob = 晃动幅度
export function setTower(x, y, z, k, t, wob = 0, s = 1) { const n = towerSlots.length, q = k * n; let i = 0; for (const [a, h, c, j] of towerSlots) { const u = clamp(q - i), hh = h * s, bend = wob * (h / 3.3) ** 1.6; P4.set(x + a * s + Math.sin(t * 7.5) * bend * 0.42 + Math.sin(t * 43 + j) * wob * 0.012, y + hh + (1 - u) ** 2 * 1.2 - Math.abs(Math.sin(t * 7.5)) * bend * 0.02, z + c * s); E4.set(Math.PI, i * 1.3, -Math.sin(t * 7.5) * bend * 0.12); Q4.setFromEuler(E4); S4.setScalar(u > 0.02 ? s : 0.0001); P4.y += 0.3 * s; M4.compose(P4, Q4, S4); tower.setMatrixAt(i, M4); i++; } tower.instanceMatrix.needsUpdate = true; tower.visible = k > 0; }

// ------------------------------------------------ 洗杯间
export const wash = G(), sink = new THREE.Group(), washer = new THREE.Group(), hatch = new THREE.Group(), door = new THREE.Group(), doorLeaf = new THREE.Group(), tray = new THREE.Group(), rules = new THREE.Group(), hole = new THREE.Group(); scene.add(hole); export let timerDraw, hatchLid; export const BX = 2.75, BZ = -2.3;
{
  const tl = canvasTex(256, 256, g => { g.fillStyle = '#d9f2f6'; g.fillRect(0, 0, 256, 256); const r = rng(6); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(${188 + r() * 8},${46 + r() * 10}%,${70 + r() * 5}%)`; g.beginPath(); g.roundRect(x * 64 + 2, y * 64 + 2, 60, 60, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x * 64 + 8, y * 64 + 8, 22, 5); } }); tl.wrapS = tl.wrapT = THREE.RepeatWrapping;
  const wall = (w, h, x, y, z, ry) => { const t = tl.clone(); t.needsUpdate = true; t.repeat.set(w / 1.5, h / 1.5); const m = plane(w, h, std('#ffffff', { map: t })); m.rotation.y = ry; at(m, x, y, z, wash); };
  wall(BX * 2, 5, 0, 2.5, BZ, 0); wall(14, 5, -BX, 2.5, BZ + 7, Math.PI / 2); wall(14, 5, BX, 2.5, BZ + 7, -Math.PI / 2);
  const ft = canvasTex(256, 256, g => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#ffb3c4' : '#fff0e2'; g.fillRect(x * 64, y * 64, 64, 64); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(2, 5.2); const fl = plane(BX * 2, 14, std('#ffffff', { map: ft })); fl.rotation.x = -Math.PI / 2; at(fl, 0, 0, BZ + 7, wash);
  at(box(BX * 2, 0.22, 0.08, '#e8588a', 0.02), 0, 1.75, BZ + 0.03, wash); for (const k of [-1, 1]) at(box(0.08, 0.22, 14, '#e8588a', 0.02), k * BX, 1.75, BZ + 7, wash);
  // 天花板: 中间留一个方洞, 四块板围起来 (不投影, 否则屋里全黑)
  const c = '#bfe3ea', y = 5.06, d = 14, z0 = BZ, x1 = HX - HS / 2, x2 = HX + HS / 2, z1 = HZ - HS / 2, z2 = HZ + HS / 2; const cb = (xa, xb, za, zb) => { const m = box(xb - xa, 0.12, zb - za, c, 0.01); at(m, (xa + xb) / 2, y, (za + zb) / 2, wash); }; cb(-BX, x1, z0, z0 + d); cb(x2, BX, z0, z0 + d); cb(x1, x2, z0, z1); cb(x1, x2, z2, z0 + d); noCast(wash);
  for (const [w, dd, x, z] of [[HS + 0.3, 0.16, HX, z1 - 0.05], [HS + 0.3, 0.16, HX, z2 + 0.05], [0.16, HS, x1 - 0.05, HZ], [0.16, HS, x2 + 0.05, HZ]]) at(noCast(box(w, 0.36, dd, '#ffb02e', 0.03)), x, 5.1, z, hole);
  const gm = new THREE.MeshLambertMaterial({ color: '#cfeeff', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), gp = plane(HS, HS, gm); gp.receiveShadow = false; gp.rotation.x = Math.PI / 2; at(gp, HX, RY - 0.02, HZ, hole); gp.renderOrder = 2;
  const sm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }); for (const [x, w] of [[-0.6, 0.16], [-0.32, 0.06], [0.62, 0.1]]) { const s = plane(w, 2.2, sm); s.receiveShadow = false; s.rotation.set(Math.PI / 2, 0, 0.5); at(s, HX + x * 0.7, RY - 0.03, HZ, hole); s.scale.y = 0.85; s.renderOrder = 2; }
  // 水池 (在芒果前面)
  wash.add(sink); at(box(2.3, 1.02, 1.0, '#8fb0cc', 0.06), 0, 0.51, 0, sink); at(box(2.42, 0.13, 1.14, '#dbe8f4', 0.04), 0, 1.06, 0, sink); at(box(2.0, 0.05, 0.8, '#5d86ad', 0.02), 0, 1.11, 0, sink); at(box(1.0, 0.06, 0.05, '#e8588a', 0.02), 0, 0.6, 0.51, sink);
  const fm = foamBlob(46, 0.24, 0.85, 0.2, 0.34, 3); at(fm, 0, 1.12, 0, sink); sink.userData.foam = fm; for (let i = 0; i < 7; i++) { const a = foamBlob(4, 0.12, 0.13, 0.05, 0.08, i); at(a, -0.95 + i * 0.32, 0.92 - 0.12 * (i % 3), 0.55, sink); }
  { const m = std('#c9d6e6'), a = mesh(new THREE.TorusGeometry(0.26, 0.055, 12, 24, Math.PI), m); at(a, -0.98, 1.72, -0.1, sink); const b = cyl(0.055, 0.7, m); at(b, -1.24, 1.38, -0.1, sink); at(cyl(0.07, 0.14, m), -0.72, 1.68, -0.1, sink); at(box(0.2, 0.06, 0.08, '#e8455f', 0.02), -1.24, 1.76, 0.02, sink); }
  // 洗杯机 + 亮着的倒计时
  wash.add(washer); at(box(1.35, 1.75, 1.1, '#e6eef7', 0.07), 0, 0.88, 0, washer); at(box(1.12, 0.8, 0.06, '#52708f', 0.04), 0, 0.62, 0.55, washer); at(box(1.0, 0.68, 0.03, '#86c4e4', 0.03), 0, 0.62, 0.585, washer); at(box(0.9, 0.07, 0.09, '#ffffff', 0.02), 0, 1.1, 0.6, washer); for (const [x, q] of [[0.42, '#ffd23a'], [0.55, '#e8588a']]) at(mesh(new THREE.SphereGeometry(0.045, 12, 10), std(q)), x, 1.42, 0.56, washer);
  const T = canvasTex(150, 64, () => { }); timerDraw = (s, col = '#7dffb0') => { const g = T.userData.g; g.fillStyle = '#12281f'; g.fillRect(0, 0, 150, 64); g.font = 'bold 50px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillStyle = col; g.fillText(s, 75, 50); T.needsUpdate = true; }; const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.31), new THREE.MeshBasicMaterial({ map: T })); at(box(0.8, 0.39, 0.05, '#2b2533', 0.03), -0.14, 1.42, 0.55, washer); at(tp, -0.14, 1.42, 0.58, washer);
  for (let i = 0; i < 8; i++) { const cc = makeCup(1); at(cc, -0.42 + (i % 4) * 0.28, 1.76, -0.05 + Math.floor(i / 4) * 0.3, washer); }
  // 小升降窗
  at(hatch, -1.0, 3.5, BZ, wash); at(box(1.5, 1.25, 0.16, '#ffb02e', 0.04), 0, 0, 0.04, hatch); at(box(1.24, 0.98, 0.04, '#3a2f4a', 0.02), 0, 0, 0.12, hatch); hatchLid = box(1.24, 0.98, 0.05, '#dbe8f4', 0.02); at(hatchLid, 0, 0, 0.15, hatch); at(box(0.4, 0.06, 0.05, '#e8588a', 0.02), 0, -0.36, 0.04, hatchLid); const bell = mesh(new THREE.SphereGeometry(0.09, 16, 12), glowM('#ff4a5c', 1.2)); at(bell, 0, 0.74, 0.1, hatch); hatch.userData.bell = bell;
  // 一托盘脏杯子
  scene.add(tray); at(box(1.05, 0.07, 0.62, '#e8588a', 0.03), 0, 0.04, 0, tray); const JU = ['#ff8a3c', '#ffd83a', '#7fe07a', '#ff6f9e', '#8fd8ff']; for (let i = 0; i < 8; i++) { const cc = makeCup(1.05), x = -0.39 + (i % 4) * 0.26, z = -0.14 + Math.floor(i / 4) * 0.28; at(cc, x, 0.08, z, tray); at(noCast(cyl(0.095, 0.07, JU[i % 5], 16)), x, 0.16, z, tray); }
  // 门 (右后) + 规矩牌
  at(door, 1.72, 0, BZ + 0.05, wash); at(box(1.75, 3.4, 0.1, '#4a3560', 0.02), 0, 1.7, -0.02, door); for (const k of [-1, 1]) at(box(0.16, 3.5, 0.24, '#fff6ea', 0.03), k * 0.86, 1.75, 0.06, door); at(box(1.88, 0.18, 0.24, '#fff6ea', 0.03), 0, 3.5, 0.06, door); at(doorLeaf, -0.78, 0, 0.1, door); at(box(1.54, 3.36, 0.1, '#5bbfa5', 0.03), 0.78, 1.68, 0, doorLeaf); at(mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 28), std('#fff6ea')), 0.78, 2.55, 0.06, doorLeaf); at(mesh(new THREE.CircleGeometry(0.26, 28), std('#bfe8ff')), 0.78, 2.55, 0.055, doorLeaf); at(box(0.09, 0.4, 0.1, '#ffd23a', 0.03), 1.38, 1.6, 0.08, doorLeaf);
  const rg = sign(rules, 0, 0, 0, 1.75, 1.2, 420, 288, (g, w, h) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8455f'; g.fillRect(0, 0, w, 74); zh(g, '规矩 RULES', w / 2, 54, 46, '#fff'); zh(g, '十二点最忙', w / 2, 132, 50, INK); zh(g, '谁也不许上天台', w / 2, 190, 50, '#e8455f'); zh(g, 'Midnight is busiest.', w / 2, 230, 29, INK); zh(g, 'Nobody goes to the roof!', w / 2, 264, 29, INK); }); at(rules, 0.62, 4.32, BZ + 0.08, wash);
  // 左右墙上的杯架
  for (const k of [-1, 1]) for (const y1 of [2.5, 3.4]) { at(box(0.6, 0.07, 3.0, '#ffb02e', 0.02), k * (BX - 0.3), y1, 0.6, wash); const im = new THREE.InstancedMesh(cupGeo, cupM, 18); for (let i = 0; i < 18; i++) { M4.compose(P4.set(k * (BX - 0.3) + (i % 2 ? 0.14 : -0.14), y1 + 0.04, -0.7 + Math.floor(i / 2) * 0.32), Q4.identity(), S4.setScalar(1.05)); im.setMatrixAt(i, M4); } im.frustumCulled = false; im.renderOrder = 3; wash.add(im); }
}
// ------------------------------------------------ 天台
export const roof = G(), exitHut = new THREE.Group(), bulbs = []; roof.position.y = RY; export const farGroup = new THREE.Group(); roof.add(farGroup);
{
  const dt = boards('#a8604e', '#8a4a44', 6); const deck = (xa, xb, za, zb) => { const t = dt.clone(); t.needsUpdate = true; t.repeat.set(1, (zb - za) / 2.4); const m = plane(xb - xa, zb - za, std('#ffffff', { map: t })); m.rotation.x = -Math.PI / 2; at(m, (xa + xb) / 2, 0.0, (za + zb) / 2, roof); }; const x1 = HX - HS / 2, x2 = HX + HS / 2, z1 = HZ - HS / 2, z2 = HZ + HS / 2; deck(-14, x1, -8, 9); deck(x2, 14, -8, 9); deck(x1, x2, -8, z1); deck(x1, x2, z2, 9);
  for (let i = 0; i < 9; i++) at(box(0.1, 1.5, 0.1, '#ffb02e', 0.02), -10 + i * 2.5, 0.75, -8, roof); at(box(22, 0.1, 0.14, '#ffb02e', 0.03), 0, 1.5, -8, roof); const rgp = plane(20, 1.3, new THREE.MeshLambertMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.22, depthWrite: false })); at(rgp, 0, 0.75, -8, roof);
  // 天际线: 亮着窗的彩色高楼 (墨尔本, 虚构)
  const r = rng(23), cols = ['#5a4aa8', '#3f66b8', '#8a4a9c', '#c0568a', '#3f7f9c', '#6a58c8']; for (let L = 0; L < 2; L++) for (let i = 0; i < 17; i++) { for (let q = 0; q < 3; q++) r(); const w = 2.4 + r() * 1.8, h = (L ? 9 : 6) + r() * (L ? 9 : 6), col = cols[Math.floor(r() * 6)], t = canvasTex(96, 256, g => { g.fillStyle = col; g.fillRect(0, 0, 96, 256); for (let y = 0; y < 20; y++) for (let x = 0; x < 6; x++) { const a = r(); if (a > 0.42) { g.fillStyle = a > 0.9 ? '#9fe8ff' : a > 0.65 ? '#ffe28a' : '#ffbf6a'; g.fillRect(6 + x * 15, 8 + y * 12.4, 8, 7); } } }); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2), new THREE.MeshBasicMaterial({ map: t, color: L ? '#8f86b8' : '#ffffff' })); at(m, -26 + i * 3.3 + r(), h / 2 - 5, L ? -40 : -30, farGroup); if (r() > 0.6) at(new THREE.Mesh(new THREE.ConeGeometry(0.25, 3, 6), new THREE.MeshBasicMaterial({ color: '#ff8ac0' })), m.position.x, h - 4, m.position.z, farGroup); }
  // 灯串
  for (const [z, y] of [[-5, 4.6], [-1.6, 4.9], [2.2, 5.2]]) for (let i = 0; i < 17; i++) { const u = i / 16, yy = y - 0.8 * Math.sin(Math.PI * ((u * 2) % 1)), b = mesh(new THREE.SphereGeometry(0.1, 12, 10), glowM(['#ffd36a', '#ff8ab0', '#8fe8ff', '#ffe9a0'][i % 4], 1.25), false, false); at(b, -8 + 16 * u, yy, z, roof); bulbs.push(b); if (i < 16) { const y2 = y - 0.8 * Math.sin(Math.PI * (((i + 1) / 16 * 2) % 1)), l = box(1.04, 0.02, 0.02, '#4a3560', 0.005); l.rotation.z = Math.atan2(y2 - yy, 1); at(noCast(l), -7.5 + 16 * u, (yy + y2) / 2 + 0.1, z, roof); } }
  for (const x of [-8, 0.001, 8]) at(box(0.12, 5, 0.12, '#4a3560', 0.02), x, 2.5, -6.6, roof);
  for (const [x, z, c] of [[-3.4, -6.6, '#4caa6a'], [3.2, -6.8, '#6cc47a'], [5.4, -5, '#3f9a62'], [-5.6, -4.4, '#6cc47a']]) { at(cyl(0.42, 0.7, '#ff8a6a', 24, 0.32), x, 0.35, z, roof); for (let i = 0; i < 7; i++) at(mesh(new THREE.SphereGeometry(0.34, 14, 10), std(c)), x + 0.32 * Math.cos(i * 0.9), 1.0 + 0.24 * (i % 3), z + 0.32 * Math.sin(i * 0.9), roof); }
  // 楼梯口小屋 (镜头 5)
  at(exitHut, -1.55, 0, -0.6, roof); at(box(2.5, 3.9, 1.4, '#c0508a', 0.05), 0, 1.95, -0.75, exitHut); at(box(1.7, 3.0, 0.1, '#fff0c0', 0.02), 0, 1.5, -0.02, exitHut); exitHut.children[1].material = glowM('#ffd98a', 0.9); for (const k of [-1, 1]) at(box(0.16, 3.1, 0.22, '#fff6ea', 0.03), k * 0.86, 1.55, 0.02, exitHut); at(box(1.88, 0.18, 0.22, '#fff6ea', 0.03), 0, 3.1, 0.02, exitHut); const lf = new THREE.Group(); at(lf, -0.8, 0, 0.06, exitHut); at(box(1.6, 2.95, 0.1, '#5bbfa5', 0.03), 0.8, 1.48, 0, lf); exitHut.userData.leaf = lf; exitHut.visible = false;
}
// 傍晚的员工门 (镜头 3)
export const alley = G(), aDoor = new THREE.Group();
{
  const bt = canvasTex(256, 256, g => { g.fillStyle = '#8f3f52'; g.fillRect(0, 0, 256, 256); const r = rng(4); for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) { g.fillStyle = `hsl(${345 + r() * 8},${46 + r() * 8}%,${50 + r() * 7}%)`; g.fillRect(x + 2, y + 2, 60, 28); } }); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(8, 5.4); at(plane(14, 9, std('#ffffff', { map: bt })), 0, 4.5, -1.6, alley); const f = plane(20, 18, std('#c79a9a')); f.rotation.x = -Math.PI / 2; at(f, 0, 0, 4, alley);
  at(box(2.3, 3.7, 0.1, '#33264a', 0.02), 1.0, 1.85, -1.56, alley); for (const k of [-1, 1]) at(box(0.2, 3.8, 0.4, '#fff6ea', 0.03), 1.0 + k * 1.15, 1.9, -1.45, alley); at(box(2.5, 0.22, 0.4, '#fff6ea', 0.03), 1.0, 3.85, -1.45, alley); at(aDoor, 2.05, 0, -1.4, alley); at(box(2.1, 3.65, 0.12, '#468cd6', 0.03), -1.05, 1.83, 0, aDoor); at(box(0.12, 0.42, 0.12, '#ffd23a', 0.03), -1.88, 1.7, 0.1, aDoor); const dl = label(300, 150, 1.5, 0.75, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); zh(g, '员工入口', w / 2, 68, 56, '#e8455f'); zh(g, 'STAFF ONLY', w / 2, 122, 40, INK); }); at(dl, -1.05, 2.6, 0.07, aDoor);
  sign(alley, 0.2, 4.75, -1.5, 3.5, 0.85, 620, 150, (g, w, h) => { g.fillStyle = '#33264a'; g.fillRect(0, 0, w, h); zh(g, '屋顶酒吧 ROOFTOP BAR', w / 2, 96, 52, '#ffe14a'); });
  at(box(1.0, 1.25, 0.9, '#4caa6a', 0.05), -1.7, 0.62, -0.95, alley); at(box(1.1, 0.16, 1.0, '#2f7f52', 0.04), -1.7, 1.3, -0.95, alley); const lamp = mesh(new THREE.SphereGeometry(0.17, 16, 12), glowM('#ffd98a', 1.2), false, false); at(lamp, -0.75, 3.7, -1.3, alley);
}
// ------------------------------------------------ 员工楼梯: 从左下往右上
export const stairs = G(); export const stepY = x => clamp((x + 1.7) / 0.62, 0, 7) * 0.44;
{
  const w = plane(16, 14, std('#ffffff', { map: boards('#f7a58a', '#ec8f78', 9) })); at(w, 0, 5, -1.5, stairs); at(box(12, 0.4, 3, '#b98ac8', 0.03), -5.7 - 0.0, -0.2, 0, stairs); for (let i = 0; i < 9; i++) { at(box(0.64, 0.44 * (i + 1), 2.6, i % 2 ? '#8464c4' : '#9a7ad6', 0.03), -1.4 + i * 0.62, 0.22 * (i + 1) , -0.1, stairs); at(box(0.12, 0.08, 2.6, '#ffe14a', 0.02), -1.66 + i * 0.62, 0.44 * (i + 1) - 0.01, -0.1, stairs); }
  const rail = box(6.4, 0.12, 0.12, '#ffd23a', 0.04); rail.rotation.z = Math.atan2(0.44, 0.62); at(rail, 0.7, 3.6, -1.35, stairs);
  sign(stairs, -0.85, 4.9, -1.42, 1.9, 0.95, 420, 210, (g, w, h) => { g.fillStyle = '#2f8f62'; g.fillRect(0, 0, w, h); zh(g, '天台 ↗', w / 2, 100, 84, '#fff'); zh(g, 'ROOFTOP', w / 2, 172, 54, '#ffe14a'); });
}
// ------------------------------------------------ 咖啡店门牌 (两面: 跨年夜打烊 / 营业中; 1月2日用同一块)
export const doorSign = new THREE.Group(); lane.add(doorSign); { at(box(1.5, 1.0, 0.05, '#fffaf2', 0.04), 0, 0, 0, doorSign); at(label(420, 270, 1.42, 0.91, (g, w, h) => { g.fillStyle = '#e0344a'; g.fillRect(0, 0, w, h); zh(g, '跨年夜 3点打烊', w / 2, 74, 54, '#fff'); zh(g, 'NYE: CLOSE 3 PM', w / 2, 122, 38, '#ffe14a'); g.fillStyle = '#fffaf2'; g.fillRect(16, 146, w - 32, 108); zh(g, '1月2日照常营业', w / 2, 198, 46, INK); zh(g, 'OPEN 2 JAN', w / 2, 241, 34, '#2f8f62'); }), 0, 0, 0.03, doorSign); const bk = at(label(420, 270, 1.42, 0.91, (g, w, h) => { g.fillStyle = '#2f8f62'; g.fillRect(0, 0, w, h); zh(g, '营业中', w / 2, 140, 96, '#fff'); zh(g, 'OPEN', w / 2, 220, 60, '#ffe14a'); }), 0, 0, -0.03, doorSign); bk.rotation.y = Math.PI; }
