// 《故乡的灯》3D MV — three.js 场景 + 2D 歌词/仪表盘层. window.renderAt(t) 决定性渲染一帧.
// 分镜 (导演思路): 异乡的夜 (冷蓝紫, 下雨) → 屋里想家 → 副歌进入故乡回忆 (暖金色黄昏, 雨停) → 回到现实 (辣酱) → 望月 → 结尾卡
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles,
         makeCat, makePerson, makeMan } from './lib.js';

const W = 1080, H = 1920, FPS = 30;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '家');
const SONG = await (await fetch('song.json')).json();
const MOUTH = await (await fetch('mouth.json')).json();
const BAR = SONG.bar, BEAT = BAR / 4;
const SEC = Object.fromEntries(SONG.sections.map(s => [s.name, s]));
const INK = '#2c2346';

// ------------------------------------------------------------------ 分镜表: [起始小节, 镜头名, HUD状态]
const SHOTS = [
  [0, 'intro', ''], [2, 'window', '下班回到出租屋'], [4, 'close', '没人等我吃饭'], [6, 'phone', '和妈妈通电话'], [8, 'tear', '忍住不哭'],
  [10, 'moon', '回忆中…'], [12, 'tree', '回忆中…'], [14, 'sea', '回忆中…'], [16, 'door', '回忆中…'],
  [18, 'jar', '舍不得吃'], [20, 'hug', '想家'], [22, 'outro', '抬头看月亮'], [24, 'end', ''],
].map(([b, name, hud], i, a) => ({ name, hud, t0: b * BAR, t1: (i + 1 < a.length ? a[i + 1][0] : 26) * BAR }));

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.6, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#c9d2ff', '#5a4a6e', 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight('#dfe4ff', 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-4, 9, 6); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const lamp = new THREE.PointLight('#ffb36b', 0, 9, 1.6); lamp.castShadow = false; scene.add(lamp);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, mid, bot; varying vec3 vP; void main(){ float y = vP.y;
    vec3 c = y < 0.12 ? mix(bot, mid, smoothstep(-0.05, 0.12, y)) : mix(mid, top, smoothstep(0.12, 0.6, y)); gl_FragColor = vec4(c, 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b, c) => { const u = skyDome.material.uniforms; u.top.value.set(a); u.mid.value.set(b); u.bot.value.set(c); };

// 月亮 (所有场景共用一个: 同一个月亮)
const moonTex = canvasTex(256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 120); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#f6e7b8');
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  const r = rng(4); g.fillStyle = 'rgba(214,196,150,0.35)';
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(60 + r() * 140, 60 + r() * 140, 8 + r() * 22, 0, 7); g.fill(); }
});
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, color: '#ffffff', fog: false })); scene.add(moon);
const haloTex = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(halo);
function placeMoon(x, y, z, s, col = '#ffffff') { moon.position.set(x, y, z); moon.scale.setScalar(s); halo.position.set(x, y, z - 0.1); halo.scale.setScalar(s * 3.2); moon.material.color.set(col); }

// ------------------------------------------------------------------ 异乡的城市 (夜, 一盏盏亮起来的窗户)
const city = new THREE.Group(); scene.add(city);
const winOn = [];   // 每个窗户的亮灯时间
let winMesh;
const lamps = [];
{
  const ground = mesh(new THREE.PlaneGeometry(300, 300), std('#454a6a'), false, true); ground.rotation.x = -Math.PI / 2; city.add(ground);
  const road = mesh(new THREE.PlaneGeometry(300, 5), std('#33364f', { roughness: 0.35 }), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 4); city.add(road);
  const walk = mesh(new THREE.PlaneGeometry(300, 2), std('#6a6d8c'), false, true); walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.02, 1); city.add(walk);
  const cols = ['#4c5a8c', '#5d508a', '#41708a', '#6c5d92', '#56658f', '#3f4f7a'];
  const r = rng(31), wins = [];
  const bld = [];
  // 街道两侧 + 远处的楼
  for (let i = 0; i < 46; i++) {
    let x, z, w = 2.2 + r() * 2, d = 2 + r() * 1.5, h = 4 + r() * 14;
    if (i < 14) { x = -16 + i * 2.6 + r() * 0.4; z = -2.5 - d / 2; h = 5 + r() * 9; }
    else if (i < 28) { x = (r() - 0.5) * 70; z = -16 - r() * 20; h = 10 + r() * 16; }
    else { x = (r() - 0.5) * 60; z = -10 - r() * 30; h = 8 + r() * 22; }
    if (i < 14 && Math.abs(x) < 3.2 || i >= 14 && Math.abs(x) < 7) continue;   // 正中留一条视线: 窗外能看到月亮
    const b = mesh(rbox(w, h, d, 0.06), std(cols[i % 6])); b.position.set(x, h / 2, z); city.add(b);
    bld.push(b);
    // 窗户: 朝街道的一面
    const face = z > 4 ? -1 : 1;
    for (let wy = 1.0; wy < h - 0.6; wy += 0.9) for (let wx = -w / 2 + 0.45; wx < w / 2 - 0.3; wx += 0.62) {
      wins.push([x + wx, wy, z + face * (d / 2 + 0.01), face]);
    }
    // 楼顶水箱/天线
    if (r() < 0.4) { const a = box(0.06, 1.2, 0.06, '#9aa0c0', 0.02); a.position.set(x + 0.5, h + 0.6, z); city.add(a); }
  }
  const wg = new THREE.PlaneGeometry(0.34, 0.5);
  winMesh = new THREE.InstancedMesh(wg, new THREE.MeshBasicMaterial({ color: '#ffffff' }), wins.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  wins.forEach((w_, i) => {
    e.set(0, w_[3] > 0 ? 0 : Math.PI, 0); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(w_[0], w_[1], w_[2]), q, new THREE.Vector3(1, 1, 1)); winMesh.setMatrixAt(i, m4);
    winOn.push(r() < 0.18 ? -1 : 2 + r() * 12);   // -1 = 一开始就亮着; 其余在 2~14 秒之间一盏盏亮
    winMesh.setColorAt(i, new THREE.Color('#2d3352'));
  });
  city.add(winMesh);
  // 路灯
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); g.position.set(-12 + i * 3.2, 0, 1.6); city.add(g);
    const p = box(0.1, 3.2, 0.1, '#2a2d40', 0.03); p.position.y = 1.6; g.add(p);
    const arm = box(0.6, 0.08, 0.08, '#2a2d40', 0.03); arm.position.set(0.28, 3.2, 0); g.add(arm);
    const bulb = mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#555' }), false, false); bulb.position.set(0.55, 3.08, 0); g.add(bulb);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: '#ffc77a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.copy(bulb.position); glow.scale.setScalar(1.6); g.add(glow);
    lamps.push({ bulb, glow, on: 3 + i * 0.9 });
  }
}
function updateCity(gt) {
  const c = new THREE.Color(), off = new THREE.Color('#2d3352'), warm = ['#ffd27a', '#ffe7a8', '#ffc46b', '#fff1c9'];
  for (let i = 0; i < winOn.length; i++) {
    const t0 = winOn[i], k = t0 < 0 ? 1 : clamp((gt - t0) / 0.15);
    c.copy(off).lerp(new THREE.Color(warm[i % 4]), k); winMesh.setColorAt(i, c);
  }
  winMesh.instanceColor.needsUpdate = true;
  lamps.forEach(l => { const k = clamp((gt - l.on) / 0.2); l.bulb.material.color.set(k > 0.5 ? '#fff0c8' : '#555566'); l.glow.material.opacity = k * (0.9 + 0.1 * Math.sin(gt * 13 + l.on)); });
}

// ------------------------------------------------------------------ 出租屋 (屋里暖台灯, 窗外是城市)
const room = new THREE.Group(); scene.add(room);
const ROOM_Z = 12;  // 屋子放在城市前面 (街对面楼里), 窗户朝向城市 -z
let jar, frame;
{
  room.position.set(0, 6, ROOM_Z);
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a77a5a'; g.fillRect(0, 0, w, h); const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(80,50,40,${0.2 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.1)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(2, 2);
  const floor = mesh(new THREE.PlaneGeometry(9, 8), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; floor.position.z = 1; room.add(floor);
  const wall = std('#8b86b8'), wall2 = std('#7a76a8');
  // 后墙 (z=-2.6), 中间开一个大窗户 x∈[-1.5,1.5], y∈[1.0,3.6]
  const Z = -2.6;
  for (const [w, h, x, y] of [[3, 4.4, -3.0, 2.2], [3, 4.4, 3.0, 2.2], [3.0, 1.0, 0, 0.5], [3.0, 0.8, 0, 4.0]]) { const p = mesh(new THREE.BoxGeometry(w, h, 0.2), wall, false, true); p.position.set(x, y, Z); room.add(p); }
  const side = mesh(new THREE.PlaneGeometry(8, 4.4), wall2, false, true); side.rotation.y = Math.PI / 2; side.position.set(-4.0, 2.2, 1); room.add(side);
  const side2 = mesh(new THREE.PlaneGeometry(8, 4.4), wall2, false, true); side2.rotation.y = -Math.PI / 2; side2.position.set(4.0, 2.2, 1); room.add(side2);
  // 窗框 + 窗台
  for (const [w, h, x, y] of [[3.2, 0.12, 0, 3.6], [3.2, 0.12, 0, 1.0], [0.12, 2.7, -1.55, 2.3], [0.12, 2.7, 1.55, 2.3], [0.08, 2.6, 0, 2.3]]) { const f = box(w, h, 0.16, '#e8e2f0', 0.03); f.position.set(x, y, Z + 0.02); room.add(f); }
  const sill = box(3.4, 0.12, 0.6, '#efe9f4', 0.04); sill.position.set(0, 0.98, Z + 0.3); room.add(sill);
  // 书桌 + 台灯 + 辣酱 + 相框
  const desk = box(1.8, 0.1, 0.9, '#c79a6c', 0.03); desk.position.set(2.2, 1.0, -1.4); room.add(desk);
  for (const [x, z] of [[1.4, -1.75], [3.0, -1.75], [1.4, -1.05], [3.0, -1.05]]) { const l = box(0.08, 1.0, 0.08, '#a87e56', 0.02); l.position.set(x, 0.5, z); room.add(l); }
  const lb = box(0.3, 0.06, 0.3, '#444a66', 0.02); lb.position.set(2.8, 1.08, -1.6); room.add(lb);
  const la = box(0.05, 0.55, 0.05, '#444a66', 0.02); la.position.set(2.8, 1.36, -1.6); room.add(la);
  const shade = mesh(new THREE.ConeGeometry(0.2, 0.22, 4, 1, true), std('#f2c98a', { emissive: new THREE.Color('#ffb060'), emissiveIntensity: 0.6, side: THREE.DoubleSide })); shade.position.set(2.75, 1.65, -1.5); room.add(shade);
  jar = new THREE.Group(); jar.position.set(1.85, 1.05, -1.25); room.add(jar);
  const glass = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 16), std('#b8241c', { roughness: 0.25, emissive: new THREE.Color('#5a0d08'), emissiveIntensity: 0.4 })); glass.position.y = 0.15; jar.add(glass);
  const lid = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16), std('#e0b030', { metalness: 0.4, roughness: 0.4 })); lid.position.y = 0.33; jar.add(lid);
  const lbl = canvasTex(256, 128, (g) => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#b8241c'; g.font = `bold 52px ${FONT}`; g.textAlign = 'center'; g.fillText('妈妈牌', 128, 58); g.font = `40px ${FONT}`; g.fillText('辣酱', 128, 108); });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.133, 0.133, 0.14, 16, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ map: lbl })); label.position.y = 0.15; jar.add(label);
  frame = new THREE.Group(); frame.position.set(2.45, 1.05, -1.7); frame.rotation.y = -0.3; room.add(frame);
  const fr = box(0.36, 0.3, 0.04, '#7a5a3c', 0.02); fr.position.y = 0.16; fr.rotation.x = -0.15; frame.add(fr);
  const photo = canvasTex(160, 128, (g) => { g.fillStyle = '#f6c58a'; g.fillRect(0, 0, 160, 128); g.fillStyle = '#e88a5a'; g.fillRect(0, 80, 160, 48);
    for (const [x, c, hgt] of [[52, '#c45a4f', 60], [100, '#3c4a72', 66]]) { g.fillStyle = c; g.fillRect(x - 14, 128 - hgt, 28, hgt); g.fillStyle = '#f7d3bd'; g.fillRect(x - 11, 128 - hgt - 22, 22, 22); g.fillStyle = '#2a2026'; g.fillRect(x - 12, 128 - hgt - 26, 24, 8); } });
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.24), new THREE.MeshBasicMaterial({ map: photo })); ph.position.set(0, 0.16, 0.025); ph.rotation.x = -0.15; frame.add(ph);
  // 床角 + 行李箱
  const bed = box(2.0, 0.5, 2.4, '#e9e4f4', 0.1); bed.position.set(-2.8, 0.25, 0.4); room.add(bed);
  const blanket = box(2.04, 0.12, 1.6, '#6f7fb8', 0.05); blanket.position.set(-2.8, 0.55, 0.8); room.add(blanket);
  const suit = box(0.7, 1.0, 0.35, '#d36b5a', 0.06); suit.position.set(-3.3, 0.5, -1.9); room.add(suit);
  const suitH = box(0.3, 0.08, 0.08, '#333', 0.02); suitH.position.set(-3.3, 1.05, -1.9); room.add(suitH);
}
// 窗户玻璃上的雨: 用 2D 画在窗户投影区域里 (见 drawRain)
const winCorners = [[-1.5, 1.05], [1.5, 1.05], [1.5, 3.55], [-1.5, 3.55]].map(([x, y]) => new THREE.Vector3(x, y + 6, ROOM_Z - 2.6));

// ------------------------------------------------------------------ 故乡 (暖金色黄昏的小巷: 白墙黑瓦, 红灯笼, 老槐树, 妈妈在家门口)
const home = new THREE.Group(); scene.add(home);
const lanterns = [];
let tree, leaves;
{
  const stone = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b9ab98'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let y = 0; y < h; y += 48) for (let x = (y / 48 % 2) * 40; x < w; x += 80) { g.fillStyle = `rgba(${150 + r() * 40},${135 + r() * 30},${115 + r() * 30},1)`; g.fillRect(x + 3, y + 3, 74, 42); }
  });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(4, 12);
  const g0 = mesh(new THREE.PlaneGeometry(200, 200), std('#9a8e72'), false, true); g0.rotation.x = -Math.PI / 2; home.add(g0);
  const alley = mesh(new THREE.PlaneGeometry(3.6, 40), std('#ffffff', { map: stone }), false, true); alley.rotation.x = -Math.PI / 2; alley.position.set(0, 0.01, -8); home.add(alley);
  const wallM = std('#f1e8d8'), roofM = std('#4a4e5e'), doorM = std('#8a5436'), baseM = std('#9a9488');
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) {
    const z = 2 - i * 4.2, hgt = 2.6 + (i % 2) * 0.5;
    const hs = new THREE.Group(); hs.position.set(sx * 3.4, 0, z); home.add(hs);
    const w = mesh(rbox(3, hgt, 3.8, 0.04), wallM); w.position.y = hgt / 2; hs.add(w);
    const bs = box(3.04, 0.5, 3.84, baseM, 0.02); bs.position.y = 0.25; hs.add(bs);
    for (const s2 of [-1, 1]) { const rf = box(1.9, 0.12, 4.2, roofM, 0.03); rf.position.set(s2 * 0.75, hgt + 0.45, 0); rf.rotation.z = -s2 * 0.5; hs.add(rf); }
    const ridge = box(0.25, 0.2, 4.3, '#383b48', 0.04); ridge.position.y = hgt + 0.88; hs.add(ridge);
    const d = box(0.06, 1.7, 1.0, doorM, 0.02); d.position.set(-sx * 1.52, 0.85, 0.3); hs.add(d);
    const wn = box(0.05, 0.6, 0.8, '#ffcf7a', 0.02); wn.material = std('#ffd58a', { emissive: new THREE.Color('#ffb44a'), emissiveIntensity: 0.9 }); wn.position.set(-sx * 1.52, 1.7, -1.1); hs.add(wn);
    // 红灯笼
    const lg = new THREE.Group(); lg.position.set(-sx * 1.75, hgt - 0.1, 1.1); hs.add(lg);
    const str = box(0.02, 0.3, 0.02, '#222', 0.005); str.position.y = -0.15; lg.add(str);
    const ln = mesh(new THREE.SphereGeometry(0.2, 14, 10), std('#ff3d2e', { emissive: new THREE.Color('#ff2a1a'), emissiveIntensity: 1.4 })); ln.scale.y = 1.2; ln.position.y = -0.48; lg.add(ln);
    for (const yy of [-0.24, -0.72]) { const cap = box(0.16, 0.05, 0.16, '#e2b13a', 0.02); cap.position.y = yy; lg.add(cap); }
    lanterns.push(lg);
  }
  // 老槐树 (秋天, 金黄叶子)
  tree = new THREE.Group(); tree.position.set(-1.25, 0, -2.5); home.add(tree);
  const bark = std('#6b4a35');
  const trunk = box(0.5, 2.6, 0.5, bark, 0.08); trunk.position.y = 1.3; tree.add(trunk);
  for (const [x, y, rz] of [[-0.4, 2.6, 0.6], [0.45, 2.8, -0.5], [0.1, 3.1, 0.1]]) { const br = box(0.24, 1.2, 0.24, bark, 0.06); br.position.set(x, y, 0); br.rotation.z = rz; tree.add(br); }
  const leafCols = ['#e8a33a', '#d9822b', '#f0c24e', '#c9692a'];
  const r = rng(12);
  for (let i = 0; i < 16; i++) { const c = box(0.9 + r() * 0.6, 0.7 + r() * 0.4, 0.9 + r() * 0.6, leafCols[i % 4], 0.2); c.position.set((r() - 0.5) * 2.6, 3.3 + r() * 1.4, (r() - 0.5) * 2.0); tree.add(c); }
  // 家门 (巷子尽头): 暖光的门
  const endH = new THREE.Group(); endH.position.set(0, 0, -15); home.add(endH);
  const ew = mesh(rbox(5, 3.2, 1, 0.04), wallM); ew.position.y = 1.6; endH.add(ew);
  for (const s2 of [-1, 1]) { const rf = box(3.0, 0.14, 1.6, roofM, 0.03); rf.position.set(s2 * 1.2, 3.55, 0); rf.rotation.z = -s2 * 0.4; endH.add(rf); }
  const door = mesh(new THREE.PlaneGeometry(1.2, 2.0), new THREE.MeshBasicMaterial({ color: '#ffd89a' })); door.position.set(0, 1.0, 0.51); endH.add(door);
  for (const s2 of [-1, 1]) { const c = new THREE.Group(); c.position.set(s2 * 0.95, 2.35, 0.7); endH.add(c); const ln = mesh(new THREE.SphereGeometry(0.22, 14, 10), std('#ff3d2e', { emissive: new THREE.Color('#ff2a1a'), emissiveIntensity: 1.4 })); ln.scale.y = 1.2; c.add(ln); lanterns.push(c); }
  const fu = canvasTex(128, 128, (g) => { g.fillStyle = '#d4302a'; g.save(); g.translate(64, 64); g.rotate(Math.PI / 4); g.fillRect(-42, -42, 84, 84); g.restore(); g.fillStyle = '#ffd34d'; g.font = `bold 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 64, 68); });
  const fuP = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: fu, transparent: true })); fuP.position.set(0, 2.25, 0.52); endH.add(fuP);
}
leaves = makeSparkles(70, [10, 7, 14], '#f2a541', 1.6, 17, -0.45); scene.add(leaves);

// ------------------------------------------------------------------ 海 (隔着海: 码头, 对岸是故乡的灯)
const sea = new THREE.Group(); scene.add(sea);
let water;
{
  water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, deep: { value: new THREE.Color('#2b3f7a') }, shallow: { value: new THREE.Color('#6a7fc0') }, moonCol: { value: new THREE.Color('#ffe9b0') }, mx: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime, mx; uniform vec3 deep, shallow, moonCol; varying vec3 vW;
      void main(){ float d = clamp(-vW.z/120.0, 0.0, 1.0);
        float wv = sin(vW.x*1.3 + uTime*1.2)*0.5 + sin(vW.z*2.1 - uTime*1.7 + vW.x*0.4)*0.5;
        vec3 c = mix(shallow, deep, d) + 0.04*wv;
        float streak = exp(-pow((vW.x - mx)/(1.2 + 0.03*abs(vW.z)), 2.0)) * smoothstep(0.2, 1.0, 0.5+0.5*sin(vW.z*3.0 + uTime*2.0 + wv*2.0));
        c += moonCol * streak * 0.7 * smoothstep(2.0, 20.0, -vW.z);
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0; sea.add(water);
  const pierM = std('#7a5a44');
  for (let i = 0; i < 7; i++) { const p = box(2.4, 0.12, 0.55, pierM, 0.02); p.position.set(0, 0.45, 2 - i * 0.6); sea.add(p); }
  for (const [x, z] of [[-1.1, 2], [1.1, 2], [-1.1, -1.6], [1.1, -1.6]]) { const p = box(0.16, 1.2, 0.16, '#5c4232', 0.03); p.position.set(x, 0.2, z); sea.add(p); }
  // 对岸的故乡: 一排小房子 + 灯笼灯光
  const r = rng(51);
  for (let i = 0; i < 30; i++) {
    const h = 0.8 + r() * 1.2, x = -30 + i * 2 + r(), z = -60 - r() * 4;
    const b = box(1.6, h, 1, '#3d3550', 0.03); b.position.set(x, h / 2, z); sea.add(b);
    const rf = box(1.9, 0.18, 1.2, '#2c2738', 0.03); rf.position.set(x, h + 0.08, z); sea.add(rf);
    if (r() < 0.7) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: r() < 0.5 ? '#ff6a4a' : '#ffcf7a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); l.position.set(x + (r() - 0.5), h * 0.6, z + 0.6); l.scale.setScalar(1.6); sea.add(l); }
  }
}

// ------------------------------------------------------------------ 角色
const man = makeMan(); scene.add(man.root);
const mom = makePerson({ hair: '#2a2026', hairHi: '#3b2f36', dress: '#c45a4f', dressDk: '#9e4038', shoe: '#5a4a44', bun: true, apron: true, noBow: true }); scene.add(mom.root);
const cat = makeCat(); scene.add(cat.root); cat.root.scale.setScalar(0.42);
const stars = makeSparkles(120, [80, 40, 40], '#fff6dc', 1.4, 7, 0.0); stars.position.set(0, 10, -40); scene.add(stars);
const dust = makeSparkles(50, [8, 5, 8], '#ffe3b8', 0.7, 9, 0.06); scene.add(dust);
const hearts = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false, opacity: 0.85 })); scene.add(s); hearts.push(s); }

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 2.5);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; }

// 雨: 全屏 (室外) 或只在窗户区域 (室内)
function drawRain(gt, mode, alpha = 1) {
  if (!mode) return;
  ctx.save();
  if (mode === 'window') {
    const pts = winCorners.map(projW); if (pts.some(p => p[2] > 1)) { ctx.restore(); return; }
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip();
  }
  const r = rng(99);
  ctx.strokeStyle = `rgba(210,220,255,${0.35 * alpha})`; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 160; i++) {
    const x0 = r() * (W + 300), sp = 1500 + r() * 700, ph = r(), len = 40 + r() * 50;
    const y = ((gt * sp / H + ph) % 1) * (H + 200) - 100, x = x0 - y * 0.18;
    ctx.moveTo(x, y); ctx.lineTo(x - len * 0.18, y + len);
  }
  ctx.stroke();
  if (mode === 'window') {   // 玻璃上的水珠, 慢慢往下滑
    for (let i = 0; i < 70; i++) {
      const x = r() * W, sp = 20 + r() * 60, y = ((r() * H + gt * sp) % H), s = 3 + r() * 6;
      ctx.fillStyle = `rgba(230,240,255,${0.35 * alpha})`; ctx.beginPath(); ctx.ellipse(x, y, s * 0.7, s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.5 * alpha})`; ctx.beginPath(); ctx.arc(x - s * 0.2, y - s * 0.3, s * 0.25, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

// 左侧仪表盘: 离家天数
const DAY = (gt) => Math.round(lerp(1, 1095, smooth(clamp((gt - SEC.verse.t0) / (SEC.outro.t1 - SEC.verse.t0)))));
function drawHUD(shot, lt, gt) {
  if (!shot.hud) return;
  const x = 34, y = 470;
  ctx.globalAlpha = clamp(lt / 0.4) * 0.97;
  txt('离家', x, y, 44, '#fff', INK, 8, 'left');
  txt('DAYS AWAY', x, y + 34, 20, '#ffe6b0', INK, 4, 'left');
  const d = DAY(gt).toLocaleString('en-US'), ns = 90 * (0.85 + 0.15 * back(lt / 0.4));
  txt(d, x, y + 104, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(d).width;
  txt('天', x + w + 10, y + 120, 40, '#fff', INK, 8, 'left');
  const memory = shot.hud === '回忆中…';
  const lines = [`距离: 8,000 公里`, `时差: 8 小时`, `状态: ${shot.hud}`];
  lines.forEach((l, i) => txt(l, x, y + 178 + i * 42, 31, '#fff', INK, 7, 'left'));
  ctx.fillStyle = memory ? '#e2a13a' : '#e0566f'; ctx.beginPath(); ctx.roundRect(x, y + 306, 210, 48, 24); ctx.fill();
  txt(memory ? '梦里回家' : '想家 +1', x + 105, y + 331, 30, '#fff');
  ctx.globalAlpha = 1;
}

// 卡拉 OK 歌词: 黄字 + 唱到的字变成暖白, 下面一行英文
function drawLyrics(gt) {
  const L = SONG.lines.find(l => gt >= l.t0 - 0.45 && gt <= l.t1 + 0.6);
  if (!L) return;
  const age = gt - (L.t0 - 0.45), fade = clamp((L.t1 + 0.6 - gt) / 0.35);
  let fs = 74; ctx.font = `${fs}px ${FONT}`;
  while (ctx.measureText(L.text).width > 980) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const s = back(age / 0.4) * (1 + 0.012 * Math.sin(gt * 2));
  const y = 1590;
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(540, y); ctx.scale(s, s);
  const total = ctx.measureText(L.text).width; let x = -total / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const [ch, t0, t1] of L.chars) {
    const cw = ctx.measureText(ch).width;
    ctx.strokeStyle = '#3a2350'; ctx.lineWidth = 14; ctx.strokeText(ch, x, 0);
    ctx.fillStyle = '#ffe14a'; ctx.fillText(ch, x, 0);
    const k = clamp((gt - t0) / Math.max(0.15, (t1 - t0) * 0.6));
    if (k > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x, -fs, cw * k, fs * 2); ctx.clip(); ctx.fillStyle = '#fff4ea'; ctx.fillText(ch, x, 0); ctx.restore(); }
    x += cw;
  }
  ctx.restore();
  ctx.globalAlpha = fade * clamp((age - 0.2) / 0.3);
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(L.en).width > 1000) { ew--; ctx.font = `${ew}px ${FONT}`; }
  txt(L.en, 540, y + 74, ew, '#fff', INK, 6);
  ctx.globalAlpha = 1;
}
const DANMAKU = ['想家了', '看哭了', '妈妈的饭最好吃', '我也在国外', '三年没回家了', '+1', '破防了', '月亮是同一个', '今年一定回家',
  '辣酱我也舍不得吃', '巷口的树还在', '给妈妈打个电话吧', '泪目', '异乡人+1', '等我回家'];
function drawDanmaku(gt) {
  const start = SEC.chorus.t0 + 1.5, end = SEC.chorus.t1;
  if (gt < start || gt > end + 6) return;
  const dens = clamp((gt - start) / 4) * clamp((end + 6 - gt) / 3), r = rng(2026);
  const cols = ['#ffffff', '#ffe9a8', '#ffd0b0', '#d8e4ff'];
  for (let i = 0; i < 40; i++) {
    const t0 = start + r() * (end - start + 4) - 2, sp = 220 + r() * 120, y = 120 + Math.floor(r() * 7) * 50;
    const col = cols[Math.floor(r() * 4)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    ctx.globalAlpha = 0.85; txt(s, x, y, 36, col, INK, 6, 'left'); ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ 镜头
function env(kind) {
  city.visible = kind === 'city' || kind === 'room';
  room.visible = kind === 'room';
  home.visible = kind === 'home';
  sea.visible = kind === 'sea';
  leaves.visible = kind === 'home';
  dust.visible = kind === 'room';
  stars.visible = kind !== 'home';
  if (kind === 'city' || kind === 'room') {
    setSky('#1f2a5c', '#5a4f8c', '#9a7fb6'); hemi.color.set('#b7c2ff'); hemi.groundColor.set('#4a3d60'); hemi.intensity = 1.1;
    sun.color.set('#c8d0ff'); sun.intensity = 0.9; sun.position.set(-4, 12, 4);
  } else if (kind === 'home') {
    setSky('#8a6cb4', '#f39a73', '#ffc98a'); hemi.color.set('#ffe0c0'); hemi.groundColor.set('#8a6a5a'); hemi.intensity = 1.5;
    sun.color.set('#ffc890'); sun.intensity = 2.2; sun.position.set(6, 5, -6);
  } else if (kind === 'sea') {
    setSky('#26336e', '#6a5f9e', '#e39a8a'); hemi.color.set('#c8c8ff'); hemi.groundColor.set('#40406a'); hemi.intensity = 1.3;
    sun.color.set('#ffd8b0'); sun.intensity = 1.2; sun.position.set(0, 6, -10);
  } else if (kind === 'end') {
    setSky('#2a3570', '#6b5c9c', '#c895b8'); hemi.intensity = 1.2;
  }
}
const mouthAt = (gt) => MOUTH.man[clamp(Math.round(gt * FPS), 0, MOUTH.man.length - 1)];
// 手臂姿势 [肩前后(负=向前), 肩外展, 肘弯(负=向前弯), 肩内旋]
const POSE = {
  idle: null,
  phoneL: [-0.35, -0.42, -2.55, 0.5],
  chest: [-0.55, 0.42, -1.95, -0.65],
  reach: [-1.25, 0.15, -0.25, 0],
  reachL: [-1.25, -0.15, -0.25, 0],
  holdL: [-0.55, -0.12, -1.35, 0.55], holdR: [-0.55, 0.12, -1.35, -0.55],
  down: [0.05, 0.1, -0.1, 0], downL: [0.05, -0.1, -0.1, 0],
};
let labels = [];
const L = fn => labels.push(fn);
const W0 = new THREE.Vector3(0, 6, ROOM_Z);   // 屋子原点 (世界坐标)

function setup(shot, lt, dur, gt) {
  const name = shot.name, p = lt / dur;
  [man, mom, cat].forEach(o => o.root.visible = false);
  hearts.forEach(h => h.visible = false);
  lamp.intensity = 0; bloom.strength = 0.35;
  man.root.position.set(0, 0, 0); man.root.rotation.set(0, 0, 0); man.root.scale.setScalar(1);
  cat.root.rotation.set(0, 0, 0);
  const sway = gt / BEAT * Math.PI;
  const mo = mouthAt(gt);
  let cam = [0, 2.4, 11], tgt = [0, 1.6, 0], rain = null, rainA = 1;
  const inRoom = (x, y, z) => [W0.x + x, W0.y + y, W0.z + z];
  const roomLights = () => { lamp.position.set(...inRoom(2.6, 2.0, -1.0)); lamp.intensity = 6; };
  switch (name) {
    case 'intro': {      // 异乡的夜: 从月亮摇下来, 城市一盏盏亮灯
      env('city'); placeMoon(-8, 26, -60, 9);
      const e = smooth(p);
      cam = [lerp(-2, 1, e), lerp(18, 6, e), lerp(30, 22, e)]; tgt = [0, lerp(18, 4, e), -10];
      rain = 'full'; rainA = 0.6;
      break;
    }
    case 'window': {     // 屋里: 他背对镜头站在窗前看外面, 唱到一半转过身来
      env('room'); placeMoon(-6, 24, -40, 7); roomLights();
      man.root.position.set(...inRoom(-0.2, 0, -1.3));
      const turn = smooth(clamp((lt - 1.2) / 1.6));
      man.root.rotation.y = lerp(Math.PI * 0.92, Math.PI * 0.15, turn);
      man.update(gt, { mouth: mo, sway, sad: 0.55, yaw: 0.2 * (1 - turn), pitch: -0.05 });
      cat.root.position.set(...inRoom(0.9, 1.04, -2.35)); cat.root.rotation.y = -0.6 + 0.4 * turn;
      cat.update(gt, { yaw: 0.3 * Math.sin(lt * 0.8), tilt: 0.15, look: -0.5, tails: { mode: 'single' } });
      cam = inRoom(0.9, 2.5, 7.0); tgt = inRoom(-0.1, 2.0, -1.6);
      rain = 'window';
      L(() => pill('窗外的灯 一盏盏亮了', 760, 880, 36, 'rgba(60,50,110,0.85)', '#ffe7b0', lt - 1.0));
      break;
    }
    case 'close': {      // 近景: 正面唱, 猫在窗台看着他
      env('room'); placeMoon(-3, 22, -40, 7); roomLights();
      man.root.position.set(...inRoom(-0.3, 0, -1.2)); man.root.rotation.y = 0.12;
      man.update(gt, { mouth: mo, sway, sad: 0.6, yaw: 0.08 * Math.sin(lt * 1.5), tilt: 0.06, lookY: 0.15 });
      cat.root.position.set(...inRoom(0.85, 1.04, -2.35)); cat.root.rotation.y = -0.9;
      cat.update(gt, { yaw: -0.3, tilt: 0.2 * Math.sin(lt), look: -0.8, tails: { mode: 'single' } });
      cam = inRoom(0.3, 2.95, 3.6); tgt = inRoom(-0.15, 2.6, -1.2);
      rain = 'window';
      break;
    }
    case 'phone': {      // 打电话给妈妈: 手机贴在耳边, 侧身看窗外
      env('room'); placeMoon(-5, 24, -40, 7); roomLights();
      man.root.position.set(...inRoom(0.2, 0, -1.0)); man.root.rotation.y = -0.35;
      const smile = lt > 2.4 && lt < 4.6;     // 听到 "都好" 勉强笑一下
      man.update(gt, { mouth: mo, sway: sway * 0.5, sad: smile ? 0.2 : 0.6, armL: POSE.phoneL, phone: true, yaw: 0.25, tilt: -0.12, look: 0.5 });
      cat.root.position.set(...inRoom(1.7, 1.05, -1.25)); cat.root.rotation.y = -0.4;
      cat.update(gt, { yaw: 0.4, look: -0.6, tails: { mode: 'single' } });
      cam = inRoom(-1.1, 2.6, 5.4); tgt = inRoom(0.3, 2.3, -1.0);
      rain = 'window';
      L(() => { const [x, y] = proj(man.phone, [0, 0.1, 0]); pill(`妈妈  通话中 0${Math.floor(1 + lt / 60)}:${String(Math.floor(12 + lt)).padStart(2, '0')}`, clamp(x - 150, 230, 850), y - 120, 34, 'rgba(46,160,110,0.92)', '#fff', lt - 0.4); });
      break;
    }
    case 'tear': {       // 特写: 低头, 一滴眼泪 (唱到 "叹气")
      env('room'); placeMoon(-3, 22, -40, 7); roomLights();
      man.root.position.set(...inRoom(-0.1, 0, -1.2)); man.root.rotation.y = 0.05;
      const tear = clamp((gt - (SONG.lines[3].chars[7][1] - 0.4)) / 2.2);
      man.update(gt, { mouth: mo, sway: sway * 0.4, sad: 0.9, tear, wet: clamp(lt / 1.5), pitch: 0.12, lookY: 0.6, yaw: -0.06 });
      cam = inRoom(0.05, 2.8 + 0.05 * p, lerp(2.6, 2.0, p)); tgt = inRoom(-0.1, 2.66, -1.2);
      rain = 'window';
      break;
    }
    case 'moon': {       // 回忆: 故乡的小巷, 抬头看大月亮
      env('home'); placeMoon(2.2, 10.5 + 1.5 * p, -30, 9, '#fff4d8');
      man.root.position.set(0.3, 0, -1); man.root.rotation.y = 0.25;
      man.update(gt, { mouth: mo, sway, sad: 0.35, pitch: -0.32, yaw: -0.1, lookY: -0.8, look: 0.2, armR: lt > 3 ? POSE.reach : null });
      cam = [-1.0, 1.4, 7.8 - 0.6 * p]; tgt = [0.5, 2.9, -2];
      bloom.strength = 0.5;
      break;
    }
    case 'tree': {       // 巷口的老槐树: 落叶, 他慢慢走到树下, 镜头升起
      env('home'); placeMoon(4, 10, -30, 8, '#fff4d8');
      const w = clamp(lt / 4.2);
      man.root.position.set(lerp(-0.2, -0.4, w), 0, lerp(1.6, -0.6, w)); man.root.rotation.y = lerp(Math.PI * 0.85, Math.PI * 0.7, w);
      man.update(gt, { mouth: mo, sway: sway * 0.3, sad: 0.4, walk: w < 1 ? 1 : 0, yaw: -0.5, pitch: -0.2, look: -0.6, wind: true });
      cam = [lerp(1.2, 1.4, p), lerp(2.0, 3.8, p), lerp(11.0, 10.0, p)]; tgt = [-0.6, lerp(2.4, 3.3, p), -2.0];
      bloom.strength = 0.45;
      break;
    }
    case 'sea': {        // 隔着海: 码头上, 对岸是故乡的灯火
      env('sea'); placeMoon(0, 12, -110, 14, '#ffefc4'); water.material.uniforms.mx.value = 0;
      man.root.position.set(-0.85, 0.51, 0.6); man.root.rotation.y = Math.PI * 0.82;
      man.update(gt, { mouth: mo, sway: sway * 0.5, sad: 0.65, yaw: -0.55, look: 0.7, wind: true, armR: lt > 3.4 ? POSE.reach : null });
      cam = [lerp(-2.4, -2.0, p), 2.8, lerp(11.5, 10.5, p)]; tgt = [0.5, 1.9, -10];
      L(() => pill('对岸 = 故乡', 790, 820, 36, 'rgba(226,161,58,0.92)', '#fff', lt - 1.2));
      break;
    }
    case 'door': {       // 妈妈在家门口挥手, 他走过去 —— 唱到 "回家" 梦醒 (白光)
      env('home'); placeMoon(-3, 9.5, -40, 8, '#fff4d8');
      const w = clamp(lt / 5.2);
      man.root.position.set(0.15, 0, lerp(-6.5, -11.4, smooth(w))); man.root.rotation.y = Math.PI;
      man.update(gt, { mouth: mo, sway: sway * 0.3, walk: w < 1 ? 0.8 : 0, sad: 0.2, armR: lt > 3.2 ? POSE.reach : null });
      mom.root.position.set(0, 0, -14.1); mom.root.rotation.y = 0;
      mom.update(gt, { wave: true, headYaw: 0 });
      cam = [1.8, 5.2, lerp(0.5, -3.0, p)]; tgt = [-0.2, 1.4, -13.5];
      bloom.strength = 0.55;
      L(() => { const [x, y] = proj(mom.root, [0, 3.4, 0]); if (lt > 0.8) { const a = back((lt - 0.8) / 0.4); ctx.save(); ctx.translate(x, y); ctx.scale(a, a); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-150, -48, 300, 96, 40); ctx.fill(); txt('回来啦，饭好了', 0, -2, 40, '#b8241c'); ctx.restore(); } });
      break;
    }
    case 'jar': {        // 回到现实: 书桌上的 "妈妈牌辣酱", 他坐下看着它; 猫凑过来闻
      env('room'); placeMoon(-5, 24, -40, 7); roomLights(); lamp.intensity = 8;
      man.root.position.set(...inRoom(2.05, -0.5, -0.45)); man.root.rotation.y = -1.25;
      man.update(gt, { mouth: mo, sway: sway * 0.4, sad: 0.7, pitch: 0.3, yaw: -0.55, lookY: 0.8, look: 0.6, armR: POSE.down });
      cat.root.position.set(...inRoom(1.5, 1.05, -1.55)); cat.root.rotation.y = 0.9;
      cat.update(gt, { yaw: 0.2, pitch: 0.25, look: -0.3, lookY: 0.6, tails: { mode: 'single' } });
      cam = inRoom(lerp(-1.0, -0.7, p), 2.35, lerp(3.0, 2.6, p)); tgt = inRoom(1.75, 1.95, -0.8);
      L(() => { const [x, y] = proj(jar, [0, 0.55, 0]); pill('最后一瓶', x, y - 30, 36, '#b8241c', '#fff', lt - 1.0); });
      break;
    }
    case 'hug': {        // 把辣酱抱在胸口, 镜头慢慢环绕; 雨还在下
      env('room'); placeMoon(-5, 24, -40, 7); roomLights();
      man.root.position.set(...inRoom(0.4, 0, -1.0)); man.root.rotation.y = 0.15;
      man.update(gt, { mouth: mo, sway: sway * 0.4, sad: 0.8, armL: POSE.holdL, armR: POSE.holdR, pitch: 0.08, lookY: 0.3, closed: lt > 4.2 });
      jar.position.set(0.42, 1.68, -0.62); jar.rotation.set(0, 0.3, 0);
      const a = lerp(-0.5, 0.4, p);
      cam = inRoom(0.4 + Math.sin(a) * 4.2, 2.6, -1.0 + Math.cos(a) * 4.2); tgt = inRoom(0.4, 2.35, -1.0);
      rain = 'window';
      break;
    }
    case 'outro': {      // 等我回家: 他走到窗前, 镜头从屋里穿过窗户, 推向同一个月亮
      env('room'); placeMoon(0, 19, -60, 9); roomLights();
      man.root.position.set(...inRoom(-0.3, 0, -1.6)); man.root.rotation.y = Math.PI * 0.92;
      man.update(gt, { mouth: mo, sway: sway * 0.3, sad: 0.5, pitch: -0.25, armR: lt > 2.4 ? [-1.5, 0.15, -0.05, 0] : null });
      cat.root.position.set(...inRoom(0.9, 1.04, -2.35)); cat.root.rotation.y = Math.PI * 0.9;
      cat.update(gt, { pitch: -0.3, tails: { mode: 'single' } });
      const e = smooth(clamp((lt - 2.2) / (dur - 2.2)));
      cam = inRoom(0.6, lerp(2.5, 3.4, e), lerp(4.2, -9, e)); tgt = inRoom(0.1, lerp(2.4, 9.5, e), -60);
      rain = lt < 4.5 ? 'window' : null;
      break;
    }
    case 'end': {        // 结尾: 月亮 + 一句话
      env('city'); placeMoon(0, 19, -60, 9);
      cam = inRoom(0.6, 3.4 + 0.3 * p, -9 - 1.5 * p); tgt = inRoom(0.1, 9.5 + 3 * smooth(p), -60);
      jar.position.set(1.85, 1.05, -1.25);
      break;
    }
  }
  if (name !== 'hug') jar.position.set(1.85, 1.05, -1.25);
  return { cam, tgt, rain, rainA };
}

window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  const shot = SHOTS[i], dur = shot.t1 - shot.t0, lt = gt - shot.t0;
  labels = [];
  const { cam, tgt, rain, rainA } = setup(shot, lt, dur, gt);
  // 镜头: 切镜轻微冲进去再回弹 (抒情歌幅度小) + 缓慢推近 + 手持式漂移
  const push = 1 - 0.04 * (lt / dur) - 0.07 * (1 - back(lt / 0.6));
  const dir = new THREE.Vector3(...cam).sub(new THREE.Vector3(...tgt));
  const pos = new THREE.Vector3(...tgt).add(dir.multiplyScalar(push));
  pos.x += 0.06 * Math.sin(gt * 0.7 + i) + 0.02 * Math.sin(gt * 1.9); pos.y += 0.04 * Math.sin(gt * 0.9 + i * 2);
  camera.position.copy(pos); camera.lookAt(...tgt);
  updateCity(gt);
  lanterns.forEach((l, k) => { l.rotation.z = 0.08 * Math.sin(gt * 1.3 + k); l.rotation.x = 0.05 * Math.sin(gt * 1.1 + k * 2); });
  stars.material.uniforms.uTime.value = gt; leaves.material.uniforms.uTime.value = gt; dust.material.uniforms.uTime.value = gt;
  leaves.position.set(camera.position.x * 0.6, 0, camera.position.z - 7);
  dust.position.copy(W0).add(new THREE.Vector3(0, 0, -1));
  water.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  // 色调: 现实 = 冷一点 (蓝紫薄雾), 回忆 = 暖金色光晕 + 暗角
  const memory = ['moon', 'tree', 'sea', 'door'].includes(shot.name);
  if (memory) {
    const g = ctx.createRadialGradient(540, 760, 200, 540, 960, 1150); g.addColorStop(0, 'rgba(255,200,120,0.10)'); g.addColorStop(1, 'rgba(120,60,40,0.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createRadialGradient(540, 860, 300, 540, 960, 1200); g.addColorStop(0, 'rgba(40,40,90,0)'); g.addColorStop(1, 'rgba(20,20,60,0.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  drawRain(gt, rain, rainA);
  labels.forEach(f => f());
  if (shot.name === 'intro') {
    const a = back(clamp((lt - 0.3) / 0.6));
    ctx.save(); ctx.translate(540, 600); ctx.scale(a, a);
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(-380, -150, 760, 300, 36); ctx.fill();
    txt('假如你在国外', 0, -62, 64, INK); txt('想家的时候', 0, 30, 78, '#c8423c'); txt('原创歌曲《故乡的灯》', 0, 112, 34, '#7a6a9a'); ctx.restore();
    ctx.globalAlpha = clamp((lt - 1.2) / 0.5); txt('会唱什么？', 540, 830, 72, '#fff', INK, 12); ctx.globalAlpha = 1;
  }
  if (shot.name === 'end') {
    ctx.globalAlpha = smooth(lt / 0.8);
    txt('我们看的', 540, 520, 60, '#fff', INK, 10);
    txt('是同一个月亮', 540, 610, 84, '#ffe7a8', '#5a3a2a', 14);
    ctx.globalAlpha = clamp((lt - 1.0) / 0.6);
    txt('你离开家多久了？', 540, 760, 56, '#fff', INK, 10);
    ctx.globalAlpha = clamp((lt - 1.8) / 0.6);
    txt('评论区说说你的家乡 ↓', 540, 860, 52, '#ffd0b0', INK, 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(shot, lt, gt);
  drawLyrics(gt);
  drawDanmaku(gt);
  // 段落切换白闪 (和 "叮" 同步); 结尾淡出到白
  for (const s of SONG.sections.slice(1)) { const d = gt - s.t0; if (d >= 0 && d < 0.2) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - d / 0.2)})`; ctx.fillRect(0, 0, W, H); } }
  // 镜头内切换: 柔和的叠黑 (不是段落起点的切镜)
  if (i > 0 && !SONG.sections.some(s => Math.abs(s.t0 - shot.t0) < 0.01) && lt < 0.25) { ctx.fillStyle = `rgba(20,16,40,${0.5 * (1 - lt / 0.25)})`; ctx.fillRect(0, 0, W, H); }
  // 梦醒: 副歌最后 "回家" 拖长音时白光吞没画面
  if (shot.name === 'door' && lt > dur - 1.4) { ctx.fillStyle = `rgba(255,248,235,${smooth((lt - dur + 1.4) / 1.4) * 0.9})`; ctx.fillRect(0, 0, W, H); }
  if (gt > SONG.total - 1.0) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - SONG.total + 1.0) / 1.0)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
